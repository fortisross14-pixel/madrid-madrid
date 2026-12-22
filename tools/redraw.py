import cv2,numpy as np,json,sys
K=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def polys(mask,mn,eps=2.2):
    cs,h=cv2.findContours(mask,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE);o=[];holes=[]
    for c,hh in zip(cs,h[0] if h is not None else []):
        if cv2.contourArea(c)<mn:continue
        (holes if hh[3]>=0 else o).append(cv2.approxPolyDP(c,eps,True))
    return o,holes
def clean(m,op,cl):return cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_CLOSE,K(cl)),cv2.MORPH_OPEN,K(op))
def draw(cv,m,fill,edge,mn,shadow=False):
    o,h=polys(m,mn);layer=np.zeros(m.shape,np.uint8)
    cv2.drawContours(layer,o,-1,255,-1);cv2.drawContours(layer,h,-1,0,-1)
    if shadow:
        s=np.roll(np.roll(layer,5,0),4,1);cv[(s>0)&(layer==0)]=(200,206,210)
    cv[layer>0]=fill;cv2.drawContours(cv,o+h,-1,edge,2,cv2.LINE_AA)
def run(y):
    im=cv2.imread(f'full_{y}.png');b=cv2.GaussianBlur(im,(0,0),2.2);hsv=cv2.cvtColor(b,cv2.COLOR_BGR2HSV);H,S,V=[hsv[...,i].astype(int) for i in range(3)]
    cv=np.full(im.shape,(238,243,245),np.uint8) # BGR ground
    if y==1910:
        B,G,R=[b[...,i].astype(int) for i in range(3)]
        bld=((V>112)&(V<198)&(S<75)).astype(np.uint8)*255
        canal=((B-R>45)&(S>95)).astype(np.uint8)*255
        red=((S>110)&((H<8)|(H>168))&(V>120)).astype(np.uint8)*255
        grn=((H>30)&(H<85)&(S>38)&(V>90)).astype(np.uint8)*255
        dark=((V<120)).astype(np.uint8)*255
    else:
        red=np.zeros(H.shape,np.uint8)
        bld=((S>105)&((H<9)|(H>172))&(V>105)).astype(np.uint8)*255
        grn=((H>26)&(H<80)&(S>45)&(V>70)&(V<205)).astype(np.uint8)*255
        dark=((V<85)).astype(np.uint8)*255;canal=np.zeros(H.shape,np.uint8)
    # tracks and outlines from the original linework, softened
    grey=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);bg=cv2.medianBlur(cv2.resize(grey,None,fx=.25,fy=.25),51);bg=cv2.resize(bg,(grey.shape[1],grey.shape[0]))
    line=np.clip((bg.astype(float)-grey-22)/90,0,1)*(cv2.dilate(clean(bld,17,9),K(5))==0 if y==1910 else 1)*(.34 if y==1910 else .26)
    draw(cv,clean(grn,15,13),(196,229,205),(165,208,178),2500)
    a=line[...,None];cv=(cv*(1-a)+np.array((120,112,104))*a).astype(np.uint8)
    draw(cv,clean(bld,*((17,9) if y==1910 else (21,21))),(203,214,222),(150,165,176),350,True)
    draw(cv,clean(red,11,11),(178,196,240),(120,140,205),500,True)
    if y==1910:draw(cv,clean(canal,3,9),(230,196,150),(214,170,110),300)
    cv2.imwrite(f'clear_{y}.png',cv)
for y in map(int,sys.argv[1:]):run(y)
