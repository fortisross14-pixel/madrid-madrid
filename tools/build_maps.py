"""Cut the downloaded IGN sheets into the pieces the app loads, and write data.js.
Usage: build_maps.py RAW_DIR GEO_MODULE   (RAW_DIR holds full_*.png and raw/YEAR/r_c.jpg)"""
import sys,os,json,math,importlib.util,io,contextlib
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
raw,geo=sys.argv[1:3];os.chdir(raw)
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'maps')
W,H,N=4608,5120,2**17
def full(n):
    if n=='today':return Image.open('full_ov.png').convert('RGBA')
    if n.startswith('clear'):return Image.open(f'{n}.png').convert('RGB')
    im=Image.new('RGB',(W,H))
    for r in range(5):
        for c in range(4):im.paste(Image.open(f'raw/{n}/{r}_{c}.jpg'),(c*1152,r*1024))
    return im
def cut(n):
    im=full(n);d=os.path.join(OUT,n);os.makedirs(d,exist_ok=True)
    if n=='1940':im=im.point([max(0,min(255,int((v-105)*1.75))) for v in range(256)]*3) # very faint original
    im.resize((1152,1280),Image.LANCZOS).save(d+'/all.webp',quality=70,method=4)
    for r in range(5):
        for c in range(4):im.crop((c*1152,r*1024,(c+1)*1152,(r+1)*1024)).save(f'{d}/{r}_{c}.webp',quality=66,method=4)
    return n
lon=lambda x:x/N*360-180
lat=lambda y:math.degrees(math.atan(math.sinh(math.pi*(1-2*y/N))))
B=[lat(49415),lon(64194),lat(49405),lon(64203)]
def px(la,lo):
    y=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*N;x=(lo+180)/360*N
    return (x-64194)*512,(y-49405)*512
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:print(list(ex.map(cut,sys.argv[3:] or ['1900','1910','1929','1940','1956','1997','2006','2014','2023','clear_1900','clear_1910','today'])))
    os.chdir(os.path.dirname(os.path.abspath(geo))+'/../blogs')
    s=importlib.util.spec_from_file_location('g',geo);g=importlib.util.module_from_spec(s)
    with contextlib.redirect_stdout(io.StringIO()):s.loader.exec_module(g)
    # today's street names, only for streets that the old maps already show
    S1900={'LOPEZ DE HOYOS':'López de Hoyos','CARTAGENA':'Cartagena','CANILLAS':'Canillas','JUAN BAUTISTA DE TOLEDO':'Juan Bautista de Toledo','ROS DE OLANO':'Ros de Olano','LUIS CABRERA':'Luis Cabrera','CONSTANCIA':'Constancia'}
    S1910={'MANTUANO':'Mantuano','SUERO DE QUIÑONES':'Suero de Quiñones','VINAROZ':'Vinaroz','EUGENIO SALAZAR':'Eugenio Salazar','ZABALETA':'Zabaleta','ANASTASIO AROCA':'Anastasio Aroca','CARDENAL SILICEO':'Cardenal Silíceo','SANTA HORTENSIA':'Santa Hortensia','GARCIA LUNA':'García Luna','MATILDE DIEZ':'Matilde Díez','MALCAMPO':'Malcampo','MARCENADO':'Marcenado','QUINTILIANO':'Quintiliano','ANTONIO ZAPATA':'Antonio Zapata'}
    S1920={'LUIS VIVES':'Luis Vives'}
    S1950={'PRADILLO':'Pradillo','ALFONSO XIII':'Alfonso XIII','CLARA DEL REY':'Clara del Rey','MATAELPINO':'Mataelpino','NIEREMBERG':'Nieremberg','CABEZA REINA':'Cabeza Reina'}
    names=[]
    for y,D in((1900,S1900),(1910,S1910),(1920,S1920),(1950,S1950)):
        for k,t in D.items():
            P=[(n,*px(a,o)) for n,a,o in sorted(g.S.get(g.N(k),[]))];P=[p for p in P if 60<p[1]<W-60 and 60<p[2]<H-60]
            if len(P)<4:print('few',k);continue
            L=math.hypot(P[-1][1]-P[0][1],P[-1][2]-P[0][2]);n=max(1,min(4,round(L/1100)))
            for i in range(n):
                a=int(len(P)*i/n);b=max(a+4,int(len(P)*(i+1)/n));Q=P[a:b]
                mx=sum(p[1] for p in Q)/len(Q);my=sum(p[2] for p in Q)/len(Q)
                sxx=sum((p[1]-mx)**2 for p in Q);syy=sum((p[2]-my)**2 for p in Q);sxy=sum((p[1]-mx)*(p[2]-my) for p in Q)
                an=math.degrees(.5*math.atan2(2*sxy,sxx-syy))
                names.append(dict(t=t,x=round(mx),y=round(my),a=round((an+90)%180-90),**{'from':y}))
    names+=[dict(t='Alfar de Jaro (pottery works)',x=3263,y=3190,poi=1,**{'from':1900,'to':1900}),dict(t='Alfar del Jaro (pottery works)',x=3016,y=2800,poi=1,**{'from':1920,'to':1930})]
    E={1900:('1900','Facundo Cañada’s plan, 1900','clear_1900'),1910:('1910','Núñez Granés’ plan, 1910','clear_1910'),1920:('1929','City plan, 1929'),1930:('1929','City plan, 1929 (closest map)'),1940:('1940','Plot-by-plot plan, 1940–60'),1950:('1956','Aerial photo, 1956–57'),1960:('1956','Aerial photo, 1956–57 (closest map)'),1970:('1956','Aerial photo, 1956–57 (closest map)'),1980:('1997','Aerial photo, 1997–98 (closest map)'),1990:('1997','Aerial photo, 1997–98'),2000:('2006','Aerial photo, 2006'),2010:('2014','Aerial photo, 2014'),2020:('2023','Aerial photo, 2023')}
    eras={y:dict(map=e[0],text=e[1],**({'clear':e[2]} if len(e)>2 else {})) for y,e in E.items()}
    open(os.path.join(OUT,'..','data.js'),'w').write('const DATA='+json.dumps(dict(bounds=B,eras=eras,names=names),ensure_ascii=False)+';\n')
