"""history/now.json: today's streets (city address file) and landmarks (city open data). Usage: build_now.py cal.csv now_places.json"""
import csv,re,sys,os,json,math,collections
N=2**17;W,H=9216,10240
def px(la,lo):
    y=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*N;x=(lo+180)/360*N;return (x-64194)*1024,(y-49405)*1024
dms=lambda t:(lambda d,m,s,c:(float(d)+float(m)/60+float(s)/3600)*(-1 if c in'WS' else 1))(*re.match(r"\s*(\d+)°(\d+)'([\d.]+)''\s*(\w)",t).groups())
LOW={'de','del','la','las','los','el','y','e','en','al'}
def nice(t):
    w=t.lower().replace('corazónes','corazones').split();return ' '.join(x if x in LOW and i else ('XIII' if x=='xiii' else 'XII' if x=='xii' else 'X' if x=='x' else x[:1].upper()+x[1:]) for i,x in enumerate(w))
S=collections.defaultdict(list)
for r in csv.DictReader(open(sys.argv[1],encoding='cp1252'),delimiter=';'):
    if r['CLASE_APP']!='NUMERO':continue
    try:x,y=px(dms(r['LATITUD']),dms(r['LONGITUD']));n=int(r['NUMERO'])
    except Exception:continue
    if -150<x<W+150 and -150<y<H+150:S[(r['VIA_CLASE'],r['VIA_PAR'],r['VIA_NOMBRE_ACENTOS'])].append((n,x,y))
streets=[]
for (c,p,t),P in S.items():
    P.sort();P=[q for i,q in enumerate(P) if i==0 or q[1:]!=P[i-1][1:]]
    if len(P)<2:continue
    xs=[q[1] for q in P];ys=[q[2] for q in P];mx,my=sum(xs)/len(P),sum(ys)/len(P)
    B=collections.defaultdict(lambda:([],[]))
    for n,x,y in P:B[n//10][n%2].append((x,y))
    av=lambda q:[sum(a for a,_ in q)/len(q),sum(b for _,b in q)/len(q)]
    both=[k for k in B if B[k][0] and B[k][1]];off=[0,0]
    if both:off=[sum((av(B[k][1])[i]-av(B[k][0])[i])/2 for k in both)/len(both) for i in(0,1)]
    l=[]
    for k in sorted(B):
        e,o=B[k]
        if e and o:a,b=av(e),av(o);q=[(a[0]+b[0])/2,(a[1]+b[1])/2]
        elif e:a=av(e);q=[a[0]+off[0],a[1]+off[1]]
        else:a=av(o);q=[a[0]-off[0],a[1]-off[1]]
        l.append(q)
    if len(l)==1:
        a,b=P[0],P[-1];l=[[a[1],a[2]],[b[1],b[2]]]
    cl='' if False else c.capitalize()+' '
    name=(cl+(p.lower()+' ' if p.strip() else '')+nice(t)).replace('  ',' ')
    if c=='AUTOVIA':name=nice(t)
    streets.append({'name':name,'line':[[round(a),round(b)] for a,b in l],**({'square':1} if c in('PLAZA','GLORIETA','PARQUE','JARDIN') else {})})
KIND={'parques-jardines':'leisure','templos-catolicas':'church','mercados':'public','bibliobuses-bibliotecas':'public','centros-culturales':'public','colegios-publicos':'school','centros-educativos':'school'}
pl=[]
for n,(la,lo,k) in json.load(open(sys.argv[2])).items():
    if k not in KIND or re.search('Escuela [Ii]nfantil|Tiempo Libre|Sala de estudio',n):continue
    n=re.sub(r'\. (Calle|Clara).*| \((Chamartín|Salamanca|Alemán|Francés)\)','',n);n=re.sub(r'Instituto de Educación Secundaria \(IES\)','IES',n);n=n.replace('Mercado municipal','Mercado').replace('Biblioteca Pública Municipal','Biblioteca').replace('Biblioteca Pública del Estado','Biblioteca').replace('Colegio Público','CEIP')
    pl.append({'name':re.sub(' +',' ',n),'kind':'health' if 'Hospital Univ' in n else KIND[k],'shape':[[round(v) for v in px(la,lo)]]})
for s in[s for s in streets if s.pop('square',0)]:
    streets.remove(s);l=s['line'];pl.append({'name':s['name'],'kind':'square','shape':[[round(sum(p[i] for p in l)/len(l)) for i in(0,1)]]})
out=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'history');os.makedirs(out,exist_ok=True)
json.dump({'streets':streets,'places':pl},open(out+'/now.json','w'),ensure_ascii=False,separators=(',',':'));print(len(streets),len(pl),[s['name'] for s in streets[:12]],[p['name'] for p in pl if p['kind']=='square'])
