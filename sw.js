const version='indetail-preview-v48';
const assets=['marble.webp','windows.webp','glass.webp','cabinet.webp','velvet.webp','film-thin.webp','brands/ultravision.png','brands/never-scratch.png','brands/johnson.png','brands/oracal.webp','brands/nippon.svg','brands/3m.svg','brands/avery.png','brands/hexis.svg','brands/inozetek.svg','brands/kpmf.png','brands/llumar.png','brands/mactac.png','brands/suntek.svg','./','index.html','website-intake-site.js?v=4','website-intake-transport.js?v=2','marketing-tags.js?v=1','site-company-profile.js?v=1','admin/config.js','website-intake-contract.js?v=1','app.js?v=21','atelier.css?v=30','gallery-runtime.js?v=1','public-gallery.js?v=1','app.webmanifest','hero.jpg','interior.jpg','hero-wide-poster-v1.webp','icon-192.png','icon-512.png','icon-stone-512.png','apple-touch-icon.png','stone-start.webp','favicon.ico','favicon-32.png','favicon-48.png'];
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)));
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('indetail-preview-')&&k!==version)await caches.delete(k);
 await clients.claim()
})());
self.onfetch=e=>{
 if(e.request.method!=='GET'||!assets.some(a=>new URL(a,self.registration.scope).href===e.request.url))return;
 e.respondWith(fetch(e.request,e.request.mode==='navigate'?{cache:'no-cache'}:{}).catch(()=>caches.open(version).then(c=>c.match(e.request))))
};




