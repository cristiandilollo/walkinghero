const CACHE='walkhero-v50';
const CORE=['./','./index.html','./styles.css?v=50','./app.js?v=50','./graphics.js?v=50','./dungeon.js?v=50','./kaykit.js?v=50','./manifest.webmanifest','./assets/dungeon/wall.gltf.glb','./assets/dungeon/wallDecorationA.gltf.glb','./assets/dungeon/pillar.gltf.glb','./assets/dungeon/torchWall.gltf.glb','./assets/dungeon/banner.gltf.glb','./assets/dungeon/barrel.gltf.glb','./assets/dungeon/crate.gltf.glb','./assets/dungeon/floorDecoration_tilesLarge.gltf.glb','./assets/heroes/Mage.glb','./assets/heroes/Ranger.glb','./assets/heroes/Barbarian.glb','./assets/heroes/Rogue_Hooded.glb','./assets/heroes/Rig_Medium_General.glb','./assets/heroes/Rig_Medium_MovementBasic.glb'];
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
