{
const $=i=>document.getElementById(i),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const D=[...Array(13)].map((_,i)=>1900+i*10),B=DATA.bounds; // [south,west,north,east]
let photos=null,cur=0,modern=true,clear=false,list=[],at=0,filter=0,ask=0;
const box=L.latLngBounds([B[0],B[1]],[B[2],B[3]]);
const map=L.map('map',{zoomControl:false,minZoom:14,maxZoom:20,zoomSnap:.25,maxBounds:box.pad(.15),maxBoundsViscosity:.8,attributionControl:false}).setView([40.4445,-3.6732],16);
L.control.attribution({prefix:false,position:'bottomleft'}).addAttribution('Maps: IGN, CC BY 4.0').addTo(map);
map.createPane('base').style.zIndex=200;map.createPane('today').style.zIndex=300;map.createPane('names').style.zIndex=350;

// A base map is one small overview plus 20 sharp pieces, and only the pieces on screen are loaded.
const merc=a=>Math.log(Math.tan(Math.PI/4+a*Math.PI/360)),inv=y=>(2*Math.atan(Math.exp(y))-Math.PI/2)*180/Math.PI;
const yN=merc(B[2]),yS=merc(B[0]),cell=(r,c)=>L.latLngBounds([inv(yN-(r+1)*(yN-yS)/5),B[1]+c*(B[3]-B[1])/4],[inv(yN-r*(yN-yS)/5),B[1]+(c+1)*(B[3]-B[1])/4]);
function sheet(name,pane,opacity=1){
 const has={},g=L.layerGroup(),opt={pane,opacity};g.addLayer(L.imageOverlay(`maps/${name}/all.webp`,box,opt));
 g.refresh=()=>{const near=map.getZoom()>=16,v=map.getBounds();for(let r=0;r<5;r++)for(let c=0;c<4;c++){const k=r+'_'+c,b=cell(r,c),want=near&&v.intersects(b);
  if(want&&!has[k])g.addLayer(has[k]=L.imageOverlay(`maps/${name}/${k}.webp`,b,opt));else if(!want&&has[k]){g.removeLayer(has[k]);delete has[k]}}};
 g.fade=o=>{opt.opacity=o;g.eachLayer(l=>l.setOpacity(o))};return g}
const today=sheet('today','today',.35);let base=null,baseName='',names=null;const pins=L.layerGroup().addTo(map);
map.on('moveend',()=>{base?.refresh();if(modern)today.refresh()});

// Street names keep a readable size on screen; where two would collide, the later one waits for a closer zoom.
function drawNames(y){if(names)map.removeLayer(names);names=null;if(!clear||y>1980)return;
 const W=4608,H=5120,k=map.getZoomScale(18,map.getZoom()),size=(map.getZoom()<16?11:13)*k,put=[],s=document.createElementNS('http://www.w3.org/2000/svg','svg');
 s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.setAttribute('class','names');s.style.fontSize=size+'px';s.style.strokeWidth=size*.28+'px';
 const dots=n=>{const h=n.t.length*size*.28,a=(n.a||0)*Math.PI/180;return[-1,-.5,0,.5,1].map(f=>[n.x+f*h*Math.cos(a),n.y+f*h*Math.sin(a)])};
 for(const n of DATA.names)if(n.from<=y&&(!n.to||y<=n.to)){const d=dots(n);if(put.some(q=>d.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<size*1.5)))continue;put.push(...d);
  const t=document.createElementNS(s.namespaceURI,'text');t.textContent=n.t;if(n.poi)t.setAttribute('class','poi');t.setAttribute('transform',`translate(${n.x} ${n.y}) rotate(${n.a||0})`);s.append(t)}
 names=L.svgOverlay(s,box,{pane:'names'}).addTo(map)}
map.on('zoomend',()=>drawNames(D[cur]));

const here=y=>(photos||[]).filter(p=>p.decade===y);
const metres=(a,b)=>map.distance([a.lat,a.lon],[b.lat,b.lon]);
function thumb(p,set){const b=el('button',{className:'ph',onclick:()=>view(set,set.indexOf(p))},el('img',{src:p.thumb,alt:'',loading:'lazy'}));b.setAttribute('aria-label',`${p.title}, ${p.date}`);return b}

function drawPins(hit){pins.clearLayers();const groups=[];
 for(const p of here(D[cur])){const g=groups.find(g=>metres(g[0],p)<14);g?g.push(p):groups.push([p])}
 for(const g of groups){const near=!g.some(p=>p.exact),c=['pin',near&&'near',hit&&g.includes(hit)&&'hit'].filter(Boolean).join(' ');
  L.marker([g[0].lat,g[0].lon],{icon:L.divIcon({className:'',html:`<div class="${c}"><b>${g.length>1?g.length:''}</b></div>`,iconSize:[34,34],iconAnchor:[17,40]}),title:g[0].title+(near?' (approximate place)':''),alt:g[0].title}).on('click',()=>view(g,0)).addTo(pins)}}

function show(i,hit){cur=i;const y=D[i],e=DATA.eras[y],name=clear&&e.clear?e.clear:e.map;
 $('slider').value=i;$('slider').setAttribute('aria-valuetext',y+'s');$('year').value=y+'s';$('base').textContent=e.text+(clear&&e.clear?', redrawn':'');
 if(name!==baseName){const old=base;base=sheet(name,'base').addTo(map);baseName=name;base.refresh();if(old)setTimeout(()=>map.removeLayer(old),350)}
 drawNames(y);drawPins(hit);const s=$('strip');s.replaceChildren();
 if(!photos)s.append(el('button',{className:'unlock',textContent:'Open the photos',onclick:gate}));
 else{const h=here(y);h.length?s.append(...h.map(p=>thumb(p,h))):s.append(el('p',{textContent:`No photos from the ${y}s yet.`}));s.scrollLeft=0}}

function grid(){const c=$('chips'),g=$('grid');c.replaceChildren();g.replaceChildren();
 if(!photos){g.append(el('p',{className:'empty',textContent:'The photo collection is private. Enter the password to see it.'}),el('button',{className:'unlock',textContent:'Open the photos',onclick:gate}));return}
 const ys=D.filter(y=>here(y).length);
 for(const y of[0,...ys]){const b=el('button',{textContent:y?`${y}s`:`All ${photos.length}`,onclick:()=>{filter=y;grid();$('photo-view').scrollTop=0}});b.setAttribute('aria-pressed',filter===y);c.append(b)}
 const all=ys.filter(y=>!filter||y===filter),set=all.flatMap(here);
 for(const y of all)g.append(el('h2',{textContent:y+'s'}),el('div',{className:'row'},...here(y).map(p=>{const b=thumb(p,set);b.append(el('b',{textContent:p.title}),el('span',{textContent:p.date}));return b})))}

async function view(set,i){list=set;at=i;const p=set[i],n=++ask;
 $('v-date').textContent=p.date;$('v-title').textContent=p.title;
 $('v-meta').textContent=[p.exact?'':'Approximate place',p.credit?'Photo: '+p.credit:'Photographer not stated'].filter(Boolean).join('. ');
 $('v-src').href=p.page;$('v-src').textContent=p.site;$('v-prev').hidden=$('v-next').hidden=set.length<2;
 const same=photos.filter(q=>p.exact&&q.exact&&metres(p,q)<20).sort((a,b)=>a.decade-b.decade||a.id.localeCompare(b.id));
 $('v-same').replaceChildren(...(same.length>1?same.map(q=>{const b=el('button',{textContent:q.date,onclick:()=>view(same,same.indexOf(q))});b.setAttribute('aria-current',q===p);return b}):[]));
 const im=el('img',{src:p.thumb,alt:p.title,style:'width:100%;height:100%'});$('v-img').replaceChildren(im);if(!$('viewer').open)$('viewer').showModal();
 try{const u=await Lock.photo(p.id);if(n!==ask)return URL.revokeObjectURL(u);im.onload=()=>URL.revokeObjectURL(u);im.src=u}catch{if(n===ask)$('v-meta').textContent+='. The large photo did not load.'}}
const step=d=>view(list,(at+d+list.length)%list.length);
$('v-next').onclick=()=>step(1);$('v-prev').onclick=()=>step(-1);$('v-close').onclick=()=>$('viewer').close();
$('viewer').onkeydown=e=>{if(list.length>1&&e.key==='ArrowRight')step(1);if(list.length>1&&e.key==='ArrowLeft')step(-1)};
let sx=null;$('v-img').onpointerdown=e=>sx=e.clientX;$('v-img').onpointerup=e=>{if(sx!==null&&list.length>1&&Math.abs(e.clientX-sx)>50)step(e.clientX<sx?1:-1);sx=null};$('v-img').style.touchAction='pan-y';
$('v-map').onclick=()=>{const p=list[at];$('viewer').close();tab('map');show(D.indexOf(p.decade),p);map.setView([p.lat,p.lon],18)};

function tab(t){for(const k of['map','photos'])$('tab-'+k).setAttribute('aria-pressed',k===t);$('map-view').hidden=t!=='map';$('photo-view').hidden=t==='map';if(t==='map')map.invalidateSize();else grid()}
$('tab-map').onclick=()=>tab('map');$('tab-photos').onclick=()=>tab('photos');
$('slider').oninput=e=>show(+e.target.value);
$('opacity').oninput=e=>today.fade(e.target.value/100);
$('b-modern').onclick=()=>{modern=!modern;$('b-modern').setAttribute('aria-pressed',modern);$('fade').hidden=!modern;if(modern){today.addTo(map);today.refresh()}else map.removeLayer(today)};
$('b-clear').onclick=()=>{clear=!clear;$('b-clear').setAttribute('aria-pressed',clear);show(cur)};
let dot=null,watching=false,tm;const say=(t,ms=6000)=>{$('note').textContent=t;clearTimeout(tm);if(t)tm=setTimeout(()=>say(''),ms)};
const stop=()=>{map.stopLocate();dot?.remove();dot=null;watching=false;$('b-me').setAttribute('aria-pressed',false)};
$('b-me').onclick=()=>{if(watching)return stop();watching=true;$('b-me').setAttribute('aria-pressed',true);say('Finding you…');map.locate({watch:true,enableHighAccuracy:true})};
map.on('locationfound',e=>{if(!watching)return;if(!box.contains(e.latlng)){stop();return say('You are outside the mapped area.')}if(!dot){dot=L.marker(e.latlng,{icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[20,20]}),interactive:false}).addTo(map);map.setView(e.latlng,18);say('')}dot.setLatLng(e.latlng)});
map.on('locationerror',()=>{if(!dot){stop();say('Your location is not available. Check the browser’s permission.')}});

function gate(){$('g-msg').textContent='';$('gate').showModal()}
function opened(p){photos=p;$('gate').close();[...$('ticks').children].forEach((t,i)=>t.classList.toggle('has',here(D[i]).length>0));show(cur);if(!$('photo-view').hidden)grid()}
$('g-skip').onclick=()=>$('gate').close();
$('g-form').onsubmit=async e=>{e.preventDefault();const b=$('g-go');if(!$('pw').value)return $('g-msg').textContent='Type the password, or skip.';b.disabled=true;b.textContent='Opening…';$('g-msg').textContent='';
 try{const p=await Lock.unlock($('pw').value,$('keep').checked);$('pw').value='';opened(p)}catch(x){$('g-msg').textContent=x.message==='wrong'?'That password doesn’t match.':'The photos could not be loaded. Check your connection.'}b.disabled=false;b.textContent='Open photos'};

$('ticks').replaceChildren(...D.map((y,i)=>el('i',{textContent:i%2?'':y})));
today.addTo(map);show(0);today.refresh();
Lock.resume().then(p=>p?opened(p):gate());
}
