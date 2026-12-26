const CACHE='walkhero-v31';
const CORE=['./','./index.html','./styles.css?v=31','./app.js?v=31','./manifest.webmanifest','./assets/heroes/archmage_pro.glb','./assets/heroes/fire_mage_pro.glb','./assets/heroes/gargoyle_pro.glb','./assets/heroes/spellbook_pro.glb','./assets/heroes/owl_pro.glb','./assets/heroes/merchant_pro.glb'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method==='GET'&&u.origin===location.origin){
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{
   if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}
   return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
 }
});
