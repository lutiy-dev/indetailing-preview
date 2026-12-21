const version='indetail-preview-v5';
const assets=['./','index.html','app.js','atelier.css','app.webmanifest','hero.jpg','interior.jpg','icon-192.png','icon-512.png'];
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)));
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('indetail-preview-')&&k!==version)await caches.delete(k);
 await clients.claim()
})());
self.onfetch=e=>{
 if(e.request.method!=='GET'||!assets.some(a=>new URL(a,self.registration.scope).href===e.request.url))return;
 e.respondWith(fetch(e.request).catch(()=>caches.open(version).then(c=>c.match(e.request))))
};



