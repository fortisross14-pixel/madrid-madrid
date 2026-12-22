// Photos are AES-GCM encrypted. The key for them is wrapped with an RSA public key whose private half
// is itself encrypted with the owner's password, so nothing here or in the repository reveals it.
const Lock=(()=>{
 const S=globalThis.crypto?.subtle,un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),bytes=async u=>{const r=await fetch(u);if(!r.ok)throw Error('network');return new Uint8Array(await r.arrayBuffer())};
 let key=null;
 const db=()=>new Promise((y,n)=>{const r=indexedDB.open('prospe',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
 const store=async(mode,f)=>{try{const d=await db();return await new Promise((y,n)=>{const q=f(d.transaction('k',mode).objectStore('k'));q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)})}catch{return null}};
 const open=async u=>{const b=await bytes(u);return S.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))};
 const list=async()=>JSON.parse(new TextDecoder().decode(await open('photos/list.bin')));
 return{
  async resume(){key=await store('readonly',s=>s.get('key'));if(!key)return null;try{return await list()}catch(e){if(e.message!=='network'&&e.name!=='TypeError')await store('readwrite',s=>s.delete('key'));key=null;return null}},
  async unlock(pw,keep){
   if(!S)throw Error('insecure');
   const r=await fetch('photos/lock.json');if(!r.ok)throw Error('network');const L=await r.json();
   const base=await S.importKey('raw',new TextEncoder().encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']);
   const k=await S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un(L.salt),iterations:L.it},base,{name:'AES-GCM',length:256},false,['decrypt']);
   let der;try{der=await S.decrypt({name:'AES-GCM',iv:un(L.iv)},k,un(L.priv))}catch{throw Error('wrong')}
   const priv=await S.importKey('pkcs8',der,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);
   key=await S.importKey('raw',await S.decrypt({name:'RSA-OAEP'},priv,un(L.key)),'AES-GCM',false,['decrypt']);
   const out=await list();if(keep)await store('readwrite',s=>s.put(key,'key'));return out},
  async photo(id){return URL.createObjectURL(new Blob([await open(`photos/${id}.bin`)],{type:'image/webp'}))}
 }})();
