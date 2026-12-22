// Spanish and English. The page is written in English; ES holds the Spanish for each phrase ($1 is filled in).
// Photo titles and dates carry their own Spanish inside the encrypted list.
const ES={
'La Prospe through time':'La Prospe a través del tiempo','Map':'Mapa','Photos':'Fotos','View':'Vista','Today’s map on top':'Mapa de hoy encima','Today':'Hoy','Find a name on the old maps':'Buscar un nombre en los mapas antiguos','Find':'Buscar','Show where I am':'Mostrar dónde estoy','Me':'Yo',
'This spot on each map':'Este punto en cada mapa','Close':'Cerrar','Old map style':'Estilo del mapa antiguo','Drawn':'Dibujado','Both':'Ambos','Original':'Original','Today’s map':'Mapa de hoy','Strength of today’s map':'Intensidad del mapa de hoy','Decade':'Década',
'Old maps of Prosperidad and Ciudad Jardín, from 1900 to today. The photo collection is private.':'Mapas antiguos de Prosperidad y Ciudad Jardín, de 1900 a hoy. La colección de fotos es privada.','Photo password':'Contraseña de las fotos','Keep photos open on this device':'Mantener las fotos abiertas en este dispositivo','Open photos':'Abrir las fotos','Skip, just the maps':'Saltar, solo los mapas','Opening…':'Abriendo…',
'Find a name':'Buscar un nombre','Street or building, old or new':'Calle o edificio, antiguo o actual','Show on map':'Ver en el mapa','History':'Historia','Sources':'Fuentes','The histories did not load. Check your connection.':'Las historias no se han cargado. Comprueba la conexión.','Source':'Fuente','Previous photo':'Foto anterior','Next photo':'Foto siguiente',
'Maps: IGN, CC BY 4.0. Buildings: Catastro':'Mapas: IGN, CC BY 4.0. Edificios: Catastro',
'The drawn map did not load. Check your connection.':'El mapa dibujado no se ha cargado. Comprueba la conexión.','The buildings did not load. Check your connection.':'Los edificios no se han cargado. Comprueba la conexión.',
'(hard to read)':'(difícil de leer)','Did not load':'No se ha cargado','Nothing named here':'Aquí no hay ningún nombre','Building from $1':'Edificio de $1','Loading the names…':'Cargando los nombres…','No map in the collection prints that name.':'Ningún mapa de la colección recoge ese nombre.',
'(approximate place)':'(lugar aproximado)','Open the photos':'Abrir las fotos','No photos from this decade yet.':'Todavía no hay fotos de esta década.','The photo collection is private. Enter the password to see it.':'La colección de fotos es privada. Escribe la contraseña para verla.','All $1':'Todas ($1)',
'Just outside the map':'Justo fuera del mapa','The place is a guess':'El lugar es una suposición','Approximate place':'Lugar aproximado','Photo: $1':'Foto: $1','Photographer not stated':'Autor no indicado','The large photo did not load.':'La foto grande no se ha cargado.',
'Finding you…':'Buscando tu posición…','You are outside the mapped area.':'Estás fuera de la zona del mapa.','Your location is not available. Check the browser’s permission.':'Tu ubicación no está disponible. Revisa el permiso del navegador.',
'Type the password, or skip.':'Escribe la contraseña o salta este paso.','That password doesn’t match.':'Esa contraseña no coincide.','The photos could not be loaded. Check your connection.':'No se han podido cargar las fotos. Comprueba la conexión.',
'Facundo Cañada’s plan, 1900':'Plano de Facundo Cañada, 1900','Drawn from the 1900 plan':'Dibujado a partir del plano de 1900','Núñez Granés’ plan, 1910':'Plano de Núñez Granés, 1910','Drawn from the 1910 plan':'Dibujado a partir del plano de 1910',
'City plan, 1929':'Plano de la ciudad, 1929','Drawn from the 1929 plan':'Dibujado a partir del plano de 1929','City plan, 1929 (closest)':'Plano de la ciudad, 1929 (el más cercano)','Drawn from the 1929 plan (closest)':'Dibujado a partir del plano de 1929 (el más cercano)',
'Plot-by-plot plan, 1940–60':'Plano parcelario, 1940–60','Drawn from the 1940–60 plan':'Dibujado a partir del plano de 1940–60',
'History (thesis)':'Historia (tesina)','Ediciones La Librería (book extract)':'Ediciones La Librería (extracto del libro)'};
let lang='es';try{lang=localStorage.lang||(/^en/i.test(navigator.language)?'en':'es')}catch{}
const t=(s,...a)=>{let r=lang==='es'?ES[s]??phrase(s):s;a.forEach((x,i)=>r=r.replace('$'+(i+1),()=>x));return r};
// Captions of the aerial photos and of the cadastre drawings follow a fixed pattern.
const phrase=s=>s.replace(/^Aerial photo, (.*)$/,'Foto aérea, $1').replace('(closest)','(la más cercana)').replace('with today’s names','con los nombres de hoy').replace(/with (\S+) names/,'con los nombres de $1').replace(/^Buildings still standing; orange: built in the (\d+)s$/,(m,y)=>`Edificios que siguen en pie; en naranja, los construidos en los ${decade(+y).toLowerCase()}`);
const decade=y=>lang!=='es'?y+'s':'Años '+(y>=1930&&y<2000?y%100:y);
const title=p=>lang==='es'&&p.es||p.title,date=p=>lang==='es'&&p.fecha||p.date;
// Fixed text of the page: remember the English once, then rewrite it in the chosen language.
const fixed=[];for(const e of document.body.querySelectorAll('*')){if(e.closest('script,#g-lang,#b-lang'))continue;
 for(const n of e.childNodes)if(n.nodeType===3&&n.data.trim()in ES){const s=n.data.trim();fixed.push(e.childNodes.length===1?()=>e.textContent=t(s):()=>n.data=' '+t(s))}
 for(const a of['aria-label','placeholder']){const s=e.getAttribute(a);if(s&&s in ES)fixed.push(()=>e.setAttribute(a,t(s)))}}
const applyFixed=()=>{document.documentElement.lang=lang;document.title=t('La Prospe through time');fixed.forEach(f=>f());for(const b of document.querySelectorAll('#g-lang button'))b.setAttribute('aria-pressed',b.dataset.lang===lang);
 const b=document.getElementById('b-lang');b.textContent=lang==='es'?'EN':'ES';b.lang=lang==='es'?'en':'es';b.setAttribute('aria-label',lang==='es'?'Switch to English':'Cambiar a español')};
