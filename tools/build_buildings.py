"""history/buildings.json: every building in today's cadastre with its construction year. Usage: build_buildings.py DIR_OF_WFS_XML"""
import sys,re,glob,json,os,math
import numpy as np,cv2
from pyproj import Transformer
T=Transformer.from_crs(25830,4326,always_xy=True);N=2**17;B={}
for f in glob.glob(sys.argv[1]+'/b_*.xml'):
    for b in open(f,encoding='latin1').read().split('<bu-ext2d:Building ')[1:]:
        i=re.search(r'localId>([^<]+)<',b)[1];y=re.search(r'beginning>(-?\d+)-',b)
        if i in B:continue
        ring=[]
        for r in re.findall(r'<gml:exterior>.*?<gml:posList[^>]*>([^<]+)<',b,re.S):
            v=np.array(r.split(),float).reshape(-1,2);lo,la=T.transform(v[:,0],v[:,1])
            x=((np.array(lo)+180)/360*N-64194)*1024;yy=((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*N-49405)*1024
            if x.max()<0 or yy.max()<0 or x.min()>9216 or yy.min()>10240:continue
            p=cv2.approxPolyDP(np.stack([x,yy],1).astype(np.float32),1.6,True)[:,0]
            if len(p)>2 and cv2.contourArea(p)>60:ring.append([[round(float(a)),round(float(c))] for a,c in p])
        B[i]=(int(y[1]) if y else 0,ring)
o=[[y if 1700<y<2030 else 0,r] for y,rs in B.values() for r in rs]
o.sort(key=lambda b:b[0]);p=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'history','buildings.json')
json.dump(o,open(p,'w'),separators=(',',':'));print(len(o),os.path.getsize(p)//1024,'KB')
import collections;print(sorted(collections.Counter(b[0]//10*10 for b in o).items()))
