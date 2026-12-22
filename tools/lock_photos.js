// Encrypts the photo collection for the public site.
// Usage: node lock_photos.js KEY.json PHOTO_DIR   (KEY.json is the decoded setup code; PHOTO_DIR has list.json and ID.webp)
// The password is never needed here: the photo key is wrapped with the owner's public key.
const fs=require('fs'),path=require('path'),S=crypto.subtle;
(async()=>{
 const [kf,dir]=process.argv.slice(2),out=path.join(__dirname,'..','photos'),k=JSON.parse(fs.readFileSync(kf));
 const raw=crypto.getRandomValues(new Uint8Array(32)),key=await S.importKey('raw',raw,'AES-GCM',false,['encrypt']);
 const pub=await S.importKey('spki',Buffer.from(k.pub,'base64'),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
 const enc=async(b,f)=>{const iv=crypto.getRandomValues(new Uint8Array(12));fs.writeFileSync(path.join(out,f),Buffer.concat([iv,Buffer.from(await S.encrypt({name:'AES-GCM',iv},key,b))]))};
 fs.mkdirSync(out,{recursive:true});for(const f of fs.readdirSync(out))if(f.endsWith('.bin'))fs.unlinkSync(path.join(out,f));
 const list=JSON.parse(fs.readFileSync(path.join(dir,'list.json')));
 for(const p of list)await enc(fs.readFileSync(path.join(dir,p.id+'.webp')),p.id+'.bin');
 await enc(Buffer.from(JSON.stringify(list)),'list.bin');
 fs.writeFileSync(path.join(out,'lock.json'),JSON.stringify({it:k.it,salt:k.salt,iv:k.iv,priv:k.priv,key:Buffer.from(await S.encrypt({name:'RSA-OAEP'},pub,raw)).toString('base64')}));
 console.log('locked',list.length);
})();
