"""Turn the hand-read names and traced outlines of each old plan into history/YEAR.json, lined up with today.
Usage: build_history.py WORK_DIR [plots] [scan]   WORK_DIR: names_YEAR.json, shapes_YEAR.json (1900, 1910), cells_YEAR.npy (1940), raw/"""
import sys,os,json,cv2,numpy as np
from scipy.interpolate import RBFInterpolator
os.chdir(sys.argv[1]);sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from straight import straighten
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'history');os.makedirs(OUT,exist_ok=True)
W,H=9216,10240;Y=['1900','1910','1929','1940'];N={y:json.load(open(f'names_{y}.json')) for y in Y}
key=lambda c:tuple(sorted((c['a'],c['b'])))
def crossings(y):
    d={}
    for c in N[y].get('crossings',[]):d.setdefault(key(c),[]).append(c['at'])
    return {k:np.array(v[0],float) for k,v in d.items() if len(v)==1}   # a pair met twice is ambiguous
REF=crossings('1940')
def warp(y):
    """smooth shift field: old position -> position on the 1940 plan, which matches today's streets"""
    if y=='1940':return lambda p:np.asarray(p,float)
    C=crossings(y);K=[k for k in C if k in REF]
    if y!='1929':                                  # streets the 1940 reader did not cross: use the 1929 plan
        M=crossings('1929');f=warp.f29;K2=[k for k in C if k in M and k not in REF]
    else:K2=[]
    A=np.array([C[k] for k in K]+[C[k] for k in K2]);B=np.array([REF[k] for k in K]+([*f([M[k] for k in K2])] if K2 else []));names=K+K2
    ok=np.ones(len(A),bool)
    for _ in range(4):                              # drop crossings that disagree with their neighbours (misread pair)
        r=[]
        for i in range(len(A)):
            m=ok.copy();m[i]=False;q=RBFInterpolator(A[m],(B-A)[m],smoothing=5,kernel='linear',neighbors=min(12,m.sum()))(A[i:i+1])[0];r.append(np.hypot(*(q-(B-A)[i])))
        r=np.array(r);bad=r>(180 if y=='1900' else 70)
        if (bad&ok).any():ok[np.argmax(np.where(ok,r,0))]=False
        else:break
    print(y,'control points',ok.sum(),'dropped',[names[i] for i in np.where(~ok)[0]],'typical disagreement px',round(float(np.median(r[ok])),1),'mean shift',np.abs((B-A)[ok]).mean(0).round(1))
    g=RBFInterpolator(A[ok],(B-A)[ok],smoothing=20,kernel='linear');lo,hi=A[ok].min(0)-600,A[ok].max(0)+600
    def go(p):p=np.asarray(p,float).reshape(-1,2);return p+g(np.clip(p,lo,hi))
    return go
F={};
for y in['1940','1929','1910','1900']:
    F[y]=warp(y)
    if y=='1929':warp.f29=F[y]
num=lambda v:int(round(float(v)))
mv=lambda y,ps:[[int(round(a)),int(round(b))] for a,b in F[y](ps)]
def dense(l,step=150):
    o=[l[0]]
    for p,q in zip(l,l[1:]):
        n=max(1,int(np.hypot(q[0]-p[0],q[1]-p[1])//step));o+=[[p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n] for i in range(1,n+1)]
    return o
E=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def blocks(y,wide,small,huge,eps):
    """enclosed cells of a line-drawn plan, minus the roadways"""
    l=np.load(f'cells_{y}.npy',mmap_mode='r');st=np.load(f'cst_{y}.npy');road=np.zeros((H,W),np.uint8);mid=np.zeros((H,W),np.uint8)
    for s in N[y]['streets']:
        if s.get('planned') or s.get('water') or s.get('path'):continue
        q=np.array(s['line'],int);cv2.polylines(road,[q],False,1,s.get('width',wide));cv2.polylines(mid,[q],False,1,9)
    o=[]
    for i in np.argsort(-st[1:,4])+1:
        x,yy,w,h,a=st[i]
        if a<small:break
        if a>huge:continue
        s=np.s_[max(0,yy-4):yy+h+4,max(0,x-4):x+w+4];m=cv2.dilate((np.asarray(l[s])==i).astype(np.uint8),E(5))
        if (m&road[s]).sum()>.5*m.sum():continue
        if (m&mid[s]).sum()>700:m=m&(1-road[s])
        m=cv2.morphologyEx(m,cv2.MORPH_OPEN,E(11 if y=='1940' else 25))
        for c in cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
            if cv2.contourArea(c)<small:continue
            p=straighten(c,*eps);o.append([[num(u+max(0,x-4)),num(v+max(0,yy-4))] for u,v in p])
    return o
def solid(plots):
    """whole city blocks behind the plots, so small gaps inside a block do not look like streets"""
    m=np.zeros((H,W),np.uint8);road=np.zeros((H,W),np.uint8)
    for q in plots:cv2.fillPoly(m,[np.array(q)],1)
    for t in N['1940']['streets']:cv2.polylines(road,[np.array(t['line'],int)],False,1,34)
    m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_CLOSE,E(39))&(1-road),cv2.MORPH_OPEN,E(25))
    return [[[int(u),int(v)] for u,v in straighten(c,6,14)] for c in cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(c)>3000]
def traced(y):
    """automatic outlines after the hand repairs"""
    J=json.load(open(f'shapes_{y}.json'));f=f'fixes_{y}.json';X=json.load(open(f)) if os.path.exists(f) else {};R=set(X.get('remove',[]))
    o={k:[q for i,q in enumerate(v) if f'{k[0]}{i}' not in R] for k,v in J.items()}
    for k,v in X.get('add',{}).items():o.setdefault(k,[]).extend(v)
    return o
if 'plots' in sys.argv or not os.path.exists('poly.json'):
    q=blocks('1940',56,900,900000,(6,14));json.dump({'block':solid(q),'plot':q},open('poly.json','w'))
for y in Y:
    sh=json.load(open('poly.json')) if y=='1940' else traced(y)
    d={k:[mv(y,p) for p in v] for k,v in sh.items() if v}
    d['streets']=[{**{k:s[k] for k in('name','now','planned','water','rail','path') if s.get(k)},**({'sure':False} if s.get('sure') is False else {}),'line':mv(y,dense(s['line']) if y!='1940' else s['line'])} for s in N[y]['streets']]
    d['places']=[{**{k:s[k] for k in('name','kind') if s.get(k)},**({'sure':False} if s.get('sure') is False else {}),'shape':mv(y,s['shape'])} for s in N[y]['places']]
    json.dump(d,open(f'{OUT}/{y}.json','w'),ensure_ascii=False,separators=(',',':'))
    print(y,{k:len(v) for k,v in d.items()},os.path.getsize(f'{OUT}/{y}.json')//1024,'KB')
# the scans get the same shift, so the original and the drawing stay together; cut 8 x 10 with an overview
from PIL import Image
def scan(y):
    im=np.vstack([np.hstack([cv2.imread(f'raw/{y}/{r}_{c}.png') for c in range(8)]) for r in range(10)])
    if y=='1940':im=np.clip((im.astype(np.float32)-105)*1.6,0,255).astype(np.uint8)
    if y!='1940':                                   # inverse shift on a coarse grid, solved by iteration
        gx,gy=np.meshgrid(np.linspace(0,W,97),np.linspace(0,H,107));t=np.stack([gx.ravel(),gy.ravel()],1);s=t.copy()
        for _ in range(12):s+=.8*(t-F[y](s))
        s=s.reshape(107,97,2).astype(np.float32);mp=[]
        for r in range(10):                          # row by row to keep memory low
            yy,xx=np.mgrid[r*1024:r*1024+1024,0:W].astype(np.float32);u=xx/W*96;v=yy/H*106
            mp.append(cv2.remap(im,cv2.remap(s[...,0],u,v,1),cv2.remap(s[...,1],u,v,1),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE))
        im=np.vstack(mp)
    d=os.path.join(OUT,'..','maps',y);os.makedirs(d,exist_ok=True)
    for f in os.listdir(d):os.unlink(os.path.join(d,f))
    im=Image.fromarray(im[...,::-1]);im.resize((1152,1280),Image.LANCZOS).save(d+'/all.webp',quality=72)
    for r in range(10):
        for c in range(8):im.crop((c*1152,r*1024,c*1152+1152,r*1024+1024)).save(f'{d}/{r}_{c}.webp',quality=58,method=3)
if 'scan' in sys.argv:
    for y in [a for a in sys.argv if a in Y] or Y:scan(y)
