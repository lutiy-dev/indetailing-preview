const version='indetail-preview-v10';
const assets=['marble.webp','windows.webp','glass.webp','cabinet.webp','velvet.webp','film-light.webp','film-layers.webp','brands/ultravision.png','brands/never-scratch.png','brands/johnson.png','brands/oracal.webp','brands/nippon.svg','brands/3m.svg','brands/avery.png','brands/hexis.svg','brands/inozetek.svg','brands/kpmf.png','brands/llumar.png','brands/mactac.png','brands/suntek.svg','./','index.html','app.js','atelier.css','app.webmanifest','hero.jpg','interior.jpg','icon-192.png','icon-512.png'];
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)));
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('indetail-preview-')&&k!==version)await caches.delete(k);
 await clients.claim()
})());
self.onfetch=e=>{
 if(e.request.method!=='GET'||!assets.some(a=>new URL(a,self.registration.scope).href===e.request.url))return;
 e.respondWith(fetch(e.request).catch(()=>caches.open(version).then(c=>c.match(e.request))))
};



