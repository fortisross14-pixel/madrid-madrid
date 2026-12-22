{
const $=i=>document.getElementById(i),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const D=[...Array(13)].map((_,i)=>1900+i*10),B=DATA.bounds; // [south,west,north,east]
let photos=null,cur=0,modern=false,mode='both',list=[],at=0,filter=0,ask=0;
const box=L.latLngBounds([B[0],B[1]],[B[2],B[3]]);
const map=L.map('map',{zoomControl:false,minZoom:14,maxZoom:20,zoomSnap:.25,maxBounds:box.pad(.15),maxBoundsViscosity:.8,attributionControl:false}).setView([40.4445,-3.6732],16);
const credit=L.control.attribution({prefix:false,position:'bottomleft'}).addTo(map);
map.createPane('base').style.zIndex=200;map.createPane('today').style.zIndex=300;map.createPane('drawn').style.zIndex=250;map.createPane('names').style.zIndex=350;for(const p of['drawn','names'])map.getPane(p).style.pointerEvents='none';

// A base map is one small overview plus sharp pieces (20, or 80 for the finely printed plans), and only the pieces on screen are loaded.
const merc=a=>Math.log(Math.tan(Math.PI/4+a*Math.PI/360)),inv=y=>(2*Math.atan(Math.exp(y))-Math.PI/2)*180/Math.PI;
const yN=merc(B[2]),yS=merc(B[0]),cell=(r,c,R,C)=>L.latLngBounds([inv(yN-(r+1)*(yN-yS)/R),B[1]+c*(B[3]-B[1])/C],[inv(yN-r*(yN-yS)/R),B[1]+(c+1)*(B[3]-B[1])/C]);
function sheet(name,pane,opacity=1){
 const has={},g=L.layerGroup(),opt={pane,opacity},[R,C]=DATA.fine.includes(name)?[10,8]:[5,4];g.addLayer(L.imageOverlay(`maps/${name==='now'?'today':name}/all.webp`,box,opt));
 g.refresh=()=>{const near=map.getZoom()>=16,v=map.getBounds();for(let r=0;r<R;r++)for(let c=0;c<C;c++){const k=r+'_'+c,b=cell(r,c,R,C),want=near&&v.intersects(b);
  if(want&&!has[k])g.addLayer(has[k]=L.imageOverlay(`maps/${name==='now'?'today':name}/${k}.webp`,b,opt));else if(!want&&has[k]){g.removeLayer(has[k]);delete has[k]}}};
 g.fade=o=>{opt.opacity=o;g.eachLayer(l=>l.setOpacity(o))};return g}
// 'now' is today's map on plain paper; the 'today' sheet is the same map with nothing behind it, to lay over the others.
const today=sheet('today','today',.35);let base=null,baseName='',names=null;let stories=[];const pins=L.layerGroup().addTo(map),notes=L.layerGroup().addTo(map);
map.on('moveend',()=>{base?.refresh();if(modern)today.refresh()});

// What each old map says: street lines, landmarks and outlines, in one shared 9216 x 10240 grid (history/YEAR.json).
const W=9216,H=10240,NS='http://www.w3.org/2000/svg',svg=(t,a={})=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
const toLL=p=>[inv(yN-p[1]/H*(yN-yS)),B[1]+p[0]/W*(B[3]-B[1])],toXY=l=>[(l.lng-B[1])/(B[3]-B[1])*W,(yN-merc(l.lat))/(yN-yS)*H];
const past={};const load=y=>past[y]??=fetch(`history/${y}.json`).then(r=>r.ok?r.json():Promise.reject(Error(r.status))).then(h=>{for(const l of[h.streets,h.places])for(const q of l)if(/\.\.|…/.test(q.name))q.name='';return h}).catch(e=>{delete past[y];throw e});
let drawn=null,labels=null,turn=0,raised=null;
const buildings=()=>raised??=fetch('history/buildings.json').then(r=>r.ok?r.json():Promise.reject(Error(r.status))).catch(e=>{raised=null;throw e});
// Later decades have no plan, so they are drawn from the cadastre: today's buildings that already stood by the end of that decade.
function drawStanding(s,all,y){const d=f=>path(all.filter(f).map(b=>b[1]));s.append(svg('path',{d:d(b=>b[0]&&b[0]<y),class:'stood'}),svg('path',{d:d(b=>b[0]>=y&&b[0]<y+10),class:'fresh'}))}
const path=(ps,close=true)=>ps.map(p=>'M'+p.map(q=>q.join(' ')).join('L')+(close?'Z':'')).join('');
function drawShapes(h,over){const s=svg('svg',{viewBox:`0 0 ${W} ${H}`,class:over?'plan over':'plan'});
 if(!over)s.append(svg('rect',{width:W,height:H,class:'paper'}));
 if(!over){const l=(h.streets||[]).filter(x=>!x.planned&&!x.path&&!x.water&&!x.rail).map(x=>x.line);s.append(svg('path',{d:path(l,false),class:'edge'}),svg('path',{d:path(l,false),class:'road'}))}
 for(const k of['block','plot','green','building','yard','public'])if(h[k]?.length&&!(over&&(k==='plot'||k==='green'||k==='yard')))s.append(svg('path',{d:path(h[k]),class:k}));
 const way=(f,c)=>{const l=h.streets.filter(f).map(x=>x.line);if(l.length&&!over)s.append(svg('path',{d:path(l,false),class:c}))};
 way(x=>x.planned,'planned');way(x=>x.path,'track');way(x=>x.water,'water');way(x=>x.rail,'rail');
 const pl=h.places.filter(p=>p.shape.length>2);if(pl.length)s.append(svg('path',{d:path(pl.map(p=>p.shape)),class:'mark'}));
 return s}
const mid=l=>{let best=0,r;for(let i=1;i<l.length;i++){const d=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);if(d>best){best=d;r=[l[i-1],l[i]]}}return r};
function along(line,step){const o=[];let tot=0;const seg=line.slice(1).map((q,i)=>{const p=line[i],d=Math.hypot(q[0]-p[0],q[1]-p[1]);tot+=d;return[p,q,d]});const n=Math.max(1,Math.round(tot/step));
 for(let i=0;i<n;i++){let t=tot*(i+.5)/n;for(const[p,q,d]of seg){if(t<=d){o.push([p[0]+(q[0]-p[0])*t/d,p[1]+(q[1]-p[1])*t/d,Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI]);break}t-=d}}return o}
const centre=s=>s.length<3?s[0]:s.reduce((a,p)=>[a[0]+p[0]/s.length,a[1]+p[1]/s.length],[0,0]);
const short=n=>n.replace(/^(Calle|Paseo|Avenida|Plaza)( de(l| la| los| las)?)? /,(m,t)=>t==='Calle'?'':m);
const PLAIN=/^(Huertos?|Estanques?|Abrevadero|Pozo|Ruinas|Casa|Pilas?|Pilones|Hornos?|Noria|Fuente|Depósito|Huertas?|Piscina)$/; // common words, only worth a label close up
// Labels keep a readable size on screen. Landmarks go first; a name that would touch another waits for a closer zoom.
function drawNames(h){const z=map.getZoom(),k=map.getZoomScale(19,z),size=(z<16?11:13)*k,put=[],s=svg('svg',{viewBox:`0 0 ${W} ${H}`,class:'names'});s.style.fontSize=size+'px';s.style.strokeWidth=size*.3+'px';
 const add=(t,x,y,a,c)=>{if(!t)return;a=((a+90)%180+180)%180-90;const lines=c==='poi'&&t.length>16?t.replace(/(.{8,}?) /g,'$1\n').split('\n'):[t],w=Math.max(...lines.map(l=>l.length))*size*.29,r=a*Math.PI/180,n=Math.max(2,Math.ceil(w/size)),d=[];
  for(let i=-n;i<=n;i++)for(let j=0;j<lines.length;j++)d.push([x+i/n*w*Math.cos(r),y+i/n*w*Math.sin(r)+(j-(lines.length-1)/2)*size*1.1]);
  if(d.some(p=>put.some(q=>Math.abs(p[0]-q[0])<size&&Math.abs(p[1]-q[1])<size)))return;put.push(...d);
  const e=svg('text',{class:c,transform:`translate(${x} ${y}) rotate(${a})`});lines.forEach((l,j)=>{const q=svg('tspan',{x:0,y:(j-(lines.length-1)/2)*size*1.1});q.textContent=l;e.append(q)});s.append(e)};
 for(const p of h.places)if(p.kind!=='area'&&(z>=17||!PLAIN.test(p.name)))add(p.name,...centre(p.shape),0,'poi');
 for(const x of h.streets)for(const[a,b,r]of along(x.line,Math.max(900,260*k)))add(short(x.name),a,b,r,x.water?'wet':'st');
 for(const p of h.places)if(p.kind==='area')add(p.name,...centre(p.shape),0,'area');
 return s}
const clearLayer=l=>l&&map.removeLayer(l);
async function drawPast(){const n=++turn,y=DATA.eras[D[cur]].names;if(mode==='original'||!y){clearLayer(drawn);clearLayer(labels);drawn=labels=null;return}
 let h;try{h=await load(y)}catch{if(n===turn)say(t('The drawn map did not load. Check your connection.'));return}if(n!==turn)return;
 const dec=D[cur],stand=mode==='drawn'&&dec>=1960&&dec<2020,key=y+mode+(stand?dec:'');if(!drawn||drawn.key!==key){let all=[];if(stand){try{all=await buildings()}catch{say(t('The buildings did not load. Check your connection.'))}if(n!==turn)return}
  const o=drawn,shape=drawShapes(stand&&y!=='now'?{...h,plot:[]}:h,mode==='both'||y==='now');if(stand){if(y==='now')shape.prepend(svg('rect',{width:W,height:H,class:'veil'}));drawStanding(shape,all,dec)}
  drawn=L.svgOverlay(shape,box,{pane:'drawn'}).addTo(map);drawn.key=key;clearLayer(o)}
 const o=labels;labels=L.svgOverlay(drawNames(h),box,{pane:'names'}).addTo(map);clearLayer(o)}
map.on('zoomend',()=>{if(drawn)drawPast()});

// Tap a spot: what every map calls it.
const inside=(p,g)=>{let c=false;for(let i=0,j=g.length-1;i<g.length;j=i++){const[a,b]=g[i],[x,y]=g[j];if(b>p[1]!==y>p[1]&&p[0]<(x-a)*(p[1]-b)/(y-b)+a)c=!c}return c};
const toSeg=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)};
const lineDist=(p,l)=>{let d=1e9;for(let i=1;i<l.length;i++)d=Math.min(d,toSeg(p,l[i-1],l[i]));return d};
const area=g=>Math.abs(g.reduce((a,p,i)=>{const q=g[(i+1)%g.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2);
// plot = the smallest named ground, on any map, that holds the tapped point; whatever another map names inside it counts as the same spot
function at_(h,p,plot){let st=null,sd=230;for(const s of h.streets)if(s.name){const d=lineDist(p,s.line);if(d<sd){sd=d;st=s}}
 const near=h.places.filter(q=>q.name&&q.kind!=='area').map(q=>{const c=centre(q.shape);return[q,q.shape.length>2?(inside(p,q.shape)?0:lineDist(p,[...q.shape,q.shape[0]])+25):Math.hypot(p[0]-c[0],p[1]-c[1]),plot&&(inside(c,plot)||q.shape.length<3&&lineDist(c,[...plot,plot[0]])<70)]}).filter(q=>q[1]<110||q[2]).sort((a,b)=>a[1]-b[1]).slice(0,3).map(q=>q[0]);return{st,near}}
const YEARS=[['now','Today',12],['1940','1940–60',4],['1929','1929',2],['1910','1910',1],['1900','1900',0]];let ring=null,asked=0;
async function spot(ll){const n=++asked,p=toXY(ll);clearLayer(ring);ring=L.circleMarker(ll,{radius:11,color:'#17357a',weight:4,fillColor:'#f2b705',fillOpacity:.75,interactive:false}).addTo(map);
 const[bs,...hs]=await Promise.all([buildings().catch(()=>[]),...YEARS.map(([y])=>load(y).catch(()=>null))]);if(n!==asked)return;
 const plot=hs.flatMap(h=>h?h.places.filter(q=>q.shape.length>2&&inside(p,q.shape)).map(q=>q.shape):[]).sort((a,b)=>area(a)-area(b))[0],rs=hs.map(h=>h&&at_(h,p,plot)),home=bs.find(b=>b[0]&&inside(p,b[1]));
 const unsure=x=>x.sure===false?' '+t('(hard to read)'):'',rows=YEARS.map(([y,name,i],k)=>{const r=rs[k],b=el('button',{onclick:()=>{show(i);if(y==='now'&&mode==='both')setMode('drawn')}});b.setAttribute('aria-current',DATA.eras[D[cur]].names===y);
  b.append(el('b',{textContent:t(name)}),el('span',{},...(!r?[t('Did not load')]:!r.st&&!r.near.length&&(k||!home)?[t('Nothing named here')]:[...r.near.map(q=>el('strong',{textContent:q.name+unsure(q)})),r.st?r.st.name+unsure(r.st):'',!k&&home?el('em',{textContent:t('Building from $1',home[0])}):''])));return b});
 $('spot-rows').replaceChildren(...rows);$('spot').hidden=false;$('panel').classList.add('busy');map.invalidateSize({pan:false});map.panTo(ll)}
const closeSpot=()=>{asked++;$('spot').hidden=true;$('panel').classList.remove('busy');clearLayer(ring);ring=null;map.invalidateSize({pan:false})};
map.on('click',e=>{if(box.contains(e.latlng))spot(e.latlng)});

// Find a name on any of the maps.
const plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let index=null;async function find(){$('finder').showModal();$('q').value='';results();$('q').focus();
 if(!index){const all=await Promise.all(YEARS.map(([y,name,i])=>load(y).then(h=>{const m=new Map();for(const p of h.places)if(p.kind!=='number')m.set(p.name+centre(p.shape),{n:p.name,t:name,i,y,at:centre(p.shape)});for(const s of h.streets)if(!m.has(s.name)){const g=mid(s.line);m.set(s.name,{n:s.name,t:name,i,y,st:1,at:[(g[0][0]+g[1][0])/2,(g[0][1]+g[1][1])/2]})}return[...m.values()].filter(x=>x.n)},()=>null)));
  const ok=all.filter(Boolean);if(ok.length===YEARS.length)index=ok.flat();results(ok.flat())}}
function results(set=index){const q=plain($('q').value.trim()),r=$('found');if(!set)return r.replaceChildren(el('p',{textContent:t('Loading the names…')}));
 const hit=set.filter(x=>q?plain(x.n).includes(q):!x.st&&x.y!=='now').slice(0,80);
 r.replaceChildren(...(hit.length?hit.map(x=>{const b=el('button',{onclick:()=>{$('finder').close();tab('map');if(mode==='original')setMode('both');show(x.i);const l=L.latLng(toLL(x.at));map.setView(l,18);spot(l)}});b.append(el('strong',{textContent:x.n}),el('span',{textContent:t(x.t)}));return b}):[el('p',{textContent:t('No map in the collection prints that name.')})]))}
$('q').oninput=()=>results();$('b-find').onclick=find;$('f-close').onclick=()=>$('finder').close();$('spot-close').onclick=closeSpot;
function setMode(m){mode=m;for(const k of['drawn','both','original'])$('m-'+k).setAttribute('aria-pressed',k===m);show(cur)}
for(const k of['drawn','both','original'])$('m-'+k).onclick=()=>setMode(k);

const here=y=>(photos||[]).filter(p=>p.decade===y);
const metres=(a,b)=>map.distance([a.lat,a.lon],[b.lat,b.lon]);
function thumb(p,set){const b=el('button',{className:'ph',onclick:()=>view(set,set.indexOf(p))},el('img',{src:p.thumb,alt:'',loading:'lazy'}));b.setAttribute('aria-label',`${title(p)}, ${date(p)}`);return b}

function drawPins(hit){pins.clearLayers();const groups=[];
 for(const p of here(D[cur]))if(!p.off){const g=groups.find(g=>metres(g[0],p)<14);g?g.push(p):groups.push([p])}
 for(const g of groups){const near=!g.some(p=>p.exact),c=['pin',near&&'near',hit&&g.includes(hit)&&'hit'].filter(Boolean).join(' ');
  L.marker([g[0].lat,g[0].lon],{icon:L.divIcon({className:'',html:`<div class="${c}"><b>${g.length>1?g.length:''}</b></div>`,iconSize:[34,34],iconAnchor:[17,40]}),title:title(g[0])+(near?' '+t('(approximate place)'):''),alt:title(g[0])}).on('click',()=>view(g,0)).addTo(pins)}
 drawNotes()}

// Short histories of places, open to everyone (history/stories.json). Photos name the stories they belong to inside the encrypted list.
const inLang=(s,k)=>s[k+'_'+lang];
function story(s){$('s-when').textContent=lang==='es'?s.when:s.when_en;$('s-t').textContent=s[lang];$('s-text').textContent=inLang(s,'text');
 $('s-src').replaceChildren(t('Sources')+': ',...s.src.flatMap(([n,u],i)=>[i?' · ':'',el('a',{href:u,textContent:n,target:'_blank',rel:'noopener'})]));
 const h=(photos||[]).filter(p=>p.st?.includes(s.id));$('s-photos').replaceChildren(...h.map(p=>{const b=thumb(p,h),go=b.onclick;b.onclick=()=>{$('story').close();go()};b.append(el('span',{textContent:decade(p.decade)}));return b}));
 if(!$('story').open)$('story').showModal();$('story').scrollTop=0;$('s-photos').scrollLeft=0}
$('s-close').onclick=()=>$('story').close();$('story').onclick=e=>{if(e.target===$('story'))$('story').close()};
// Each note takes the nearest gap to its place that is clear of photo pins and other notes at this zoom.
function drawNotes(){notes.clearLayers();if(map.getZoom()<15.5)return;
 const at=ll=>map.project(ll),taken=pins.getLayers().map(m=>at(m.getLatLng()).add([0,-23]));
 for(const s of stories){const o=at(s.at);let best=[0,8],clear=-1;
  search:for(const r of[8,22,36,50])for(const a of[90,45,135,0,180,-45,-135,-90]){const d=[Math.cos(a*Math.PI/180)*r,Math.sin(a*Math.PI/180)*r],q=o.add(d),m=Math.min(99,...taken.map(x=>x.distanceTo(q)));
   if(m>clear){clear=m;best=d}if(m>=32)break search}
  taken.push(o.add(best));const name=t('History')+': '+s[lang];
  L.marker(s.at,{icon:L.divIcon({className:'',html:'<div class="note"><b>i</b></div>',iconSize:[40,40],iconAnchor:[20-best[0],20-best[1]]}),title:name,alt:name,zIndexOffset:500}).on('click',()=>story(s)).addTo(notes)}}
map.on('zoomend',drawNotes);
fetch('history/stories.json').then(r=>r.ok?r.json():Promise.reject(Error(r.status))).then(l=>{stories=l;drawNotes()}).catch(()=>say(t('The histories did not load. Check your connection.')));

function show(i,hit){cur=i;const y=D[i],e=DATA.eras[y],name=mode==='drawn'&&e.names==='now'?'now':e.map;
 $('slider').value=i;$('slider').setAttribute('aria-valuetext',decade(y));$('year').value=decade(y);$('base').textContent=t(mode==='drawn'?e.drawn:mode==='both'&&e.both||e.text);
 if(name!==baseName){const old=base;base=sheet(name,'base').addTo(map);baseName=name;base.refresh();if(old)setTimeout(()=>map.removeLayer(old),350)}
 drawPast();for(const r of $('spot-rows').children)r.setAttribute('aria-current',false);drawPins(hit);const s=$('strip');s.replaceChildren();
 if(!photos)s.append(el('button',{className:'unlock',textContent:t('Open the photos'),onclick:gate}));
 else{const h=here(y);h.length?s.append(...h.map(p=>thumb(p,h))):s.append(el('p',{textContent:t('No photos from this decade yet.')}));s.scrollLeft=0}}

function grid(){const c=$('chips'),g=$('grid');c.replaceChildren();g.replaceChildren();
 if(!photos){g.append(el('p',{className:'empty',textContent:t('The photo collection is private. Enter the password to see it.')}),el('button',{className:'unlock',textContent:t('Open the photos'),onclick:gate}));return}
 const ys=D.filter(y=>here(y).length);
 for(const y of[0,...ys]){const b=el('button',{textContent:y?decade(y):t('All $1',photos.length),onclick:()=>{filter=y;grid();$('photo-view').scrollTop=0}});b.setAttribute('aria-pressed',filter===y);c.append(b)}
 const all=ys.filter(y=>!filter||y===filter),set=all.flatMap(here);
 for(const y of all)g.append(el('h2',{textContent:decade(y)}),el('div',{className:'row'},...here(y).map(p=>{const b=thumb(p,set);b.append(el('b',{textContent:title(p)}),el('span',{textContent:date(p)}));return b})))}

async function view(set,i){list=set;at=i;const p=set[i],n=++ask;
 $('v-date').textContent=date(p);$('v-title').textContent=title(p);
 $('v-meta').textContent=[p.off?t('Just outside the map'):p.guess?t('The place is a guess'):p.exact?'':t('Approximate place'),p.credit?t('Photo: $1',p.credit):t('Photographer not stated')].filter(Boolean).join('. ');
 $('v-cap').textContent=p.cap||'';$('v-cap').hidden=!p.cap;
 $('v-src').href=p.page;$('v-src').textContent=t(p.site);$('v-map').hidden=!!p.off;$('v-prev').hidden=$('v-next').hidden=set.length<2;
 const same=photos.filter(q=>p.exact&&q.exact&&metres(p,q)<20).sort((a,b)=>a.decade-b.decade||a.id.localeCompare(b.id));
 $('v-same').replaceChildren(...stories.filter(s=>p.st?.includes(s.id)).map(s=>el('button',{className:'info',textContent:'ⓘ '+t('History'),onclick:()=>story(s)})),...(same.length>1?same.map(q=>{const b=el('button',{textContent:date(q),onclick:()=>view(same,same.indexOf(q))});b.setAttribute('aria-current',q===p);return b}):[]));
 const im=el('img',{src:p.thumb,alt:title(p),style:'width:100%;height:100%'});$('v-img').replaceChildren(im);if(!$('viewer').open)$('viewer').showModal();
 try{const u=await Lock.photo(p.id);if(n!==ask)return URL.revokeObjectURL(u);im.onload=()=>URL.revokeObjectURL(u);im.src=u}catch{if(n===ask)$('v-meta').textContent+='. '+t('The large photo did not load.')}}
const step=d=>view(list,(at+d+list.length)%list.length);
$('v-next').onclick=()=>step(1);$('v-prev').onclick=()=>step(-1);$('v-close').onclick=()=>$('viewer').close();
$('viewer').onkeydown=e=>{if(list.length>1&&e.key==='ArrowRight')step(1);if(list.length>1&&e.key==='ArrowLeft')step(-1)};
let sx=null;$('v-img').onpointerdown=e=>sx=e.clientX;$('v-img').onpointerup=e=>{if(sx!==null&&list.length>1&&Math.abs(e.clientX-sx)>50)step(e.clientX<sx?1:-1);sx=null};$('v-img').style.touchAction='pan-y';
$('v-map').onclick=()=>{const p=list[at];$('viewer').close();tab('map');show(D.indexOf(p.decade),p);map.setView([p.lat,p.lon],18)};

function tab(v){for(const k of['map','photos'])$('tab-'+k).setAttribute('aria-pressed',k===v);$('map-view').hidden=v!=='map';$('photo-view').hidden=v==='map';if(v==='map')map.invalidateSize();else grid()}
$('tab-map').onclick=()=>tab('map');$('tab-photos').onclick=()=>tab('photos');
$('slider').oninput=e=>show(+e.target.value);
$('opacity').oninput=e=>today.fade(e.target.value/100);
$('b-modern').onclick=()=>{modern=!modern;$('b-modern').setAttribute('aria-pressed',modern);$('fade').hidden=!modern;if(modern){today.addTo(map);today.refresh()}else map.removeLayer(today)};
let dot=null,watching=false,tm;const say=(s,ms=6000)=>{$('note').textContent=s;clearTimeout(tm);if(s)tm=setTimeout(()=>say(''),ms)};
const stop=()=>{map.stopLocate();dot?.remove();dot=null;watching=false;$('b-me').setAttribute('aria-pressed',false)};
$('b-me').onclick=()=>{if(watching)return stop();watching=true;$('b-me').setAttribute('aria-pressed',true);say(t('Finding you…'));map.locate({watch:true,enableHighAccuracy:true})};
map.on('locationfound',e=>{if(!watching)return;if(!box.contains(e.latlng)){stop();return say(t('You are outside the mapped area.'))}if(!dot){dot=L.marker(e.latlng,{icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[20,20]}),interactive:false}).addTo(map);map.setView(e.latlng,18);say('')}dot.setLatLng(e.latlng)});
map.on('locationerror',()=>{if(!dot){stop();say(t('Your location is not available. Check the browser’s permission.'))}});

function gate(){$('g-msg').textContent='';$('gate').showModal()}
function opened(p){photos=p;$('gate').close();[...$('ticks').children].forEach((t,i)=>t.classList.toggle('has',here(D[i]).length>0));show(cur);if(!$('photo-view').hidden)grid()}
$('g-skip').onclick=()=>$('gate').close();
$('g-form').onsubmit=async e=>{e.preventDefault();const b=$('g-go');if(!$('pw').value)return $('g-msg').textContent=t('Type the password, or skip.');b.disabled=true;b.textContent=t('Opening…');$('g-msg').textContent='';
 try{const p=await Lock.unlock($('pw').value,$('keep').checked);$('pw').value='';opened(p)}catch(x){$('g-msg').textContent=t(x.message==='wrong'?'That password doesn’t match.':'The photos could not be loaded. Check your connection.')}b.disabled=false;b.textContent=t('Open photos')};

$('ticks').replaceChildren(...D.map((y,i)=>el('i',{textContent:i%2?'':y})));
let shownCredit='';function speak(l){lang=l;try{localStorage.lang=l}catch{}applyFixed();credit.removeAttribution(shownCredit).addAttribution(shownCredit=t('Maps: IGN, CC BY 4.0. Buildings: Catastro'));$('g-msg').textContent='';closeSpot();show(cur);if(!$('photo-view').hidden)grid()}
$('b-lang').onclick=()=>speak(lang==='es'?'en':'es');for(const b of document.querySelectorAll('#g-lang button'))b.onclick=()=>speak(b.dataset.lang);
cur=2;speak(lang);
Lock.resume().then(p=>p?opened(p):gate());
}
