const CACHE='walkhero-v61';
const CORE=['./','./assets/monsters/Imp.glb','./assets/monsters/Puglin.glb','./assets/monsters/Imp_1.jpg','./assets/monsters/Imp_2.jpg','./assets/monsters/Imp_3.jpg','./assets/monsters/Puglin_1.jpg','./assets/monsters/Puglin_2.jpg','./assets/monsters/Puglin_3.jpg','./icefoe.js?v=61','./assets/heroes/DemonioHielo.glb','./yeti.js?v=61','./assets/heroes/Rogue_Hooded.glb','./outdoor.js?v=61','./assets/heroes/Rogue.glb','./assets/dungeon/wall_broken.gltf.glb','./assets/dungeon/pillar_broken.gltf.glb','./assets/dungeon/barrelDark.gltf.glb','./assets/dungeon/crateDark.gltf.glb','./assets/heroes/Knight.glb','./assets/dungeon/tileSpikes.gltf.glb','./assets/heroes/Skeleton_Minion.glb','./assets/heroes/Skeleton_Warrior.glb','./assets/heroes/Skeleton_Rogue.glb','./index.html','./styles.css?v=61','./app.js?v=61','./graphics.js?v=61','./dungeon.js?v=61','./kaykit.js?v=61','./manifest.webmanifest','./assets/dungeon/wall.gltf.glb','./assets/dungeon/wallDecorationA.gltf.glb','./assets/dungeon/pillar.gltf.glb','./assets/dungeon/torchWall.gltf.glb','./assets/dungeon/banner.gltf.glb','./assets/dungeon/barrel.gltf.glb','./assets/dungeon/crate.gltf.glb','./assets/dungeon/floorDecoration_tilesLarge.gltf.glb','./assets/heroes/Mage.glb','./assets/heroes/Ranger.glb','./assets/heroes/Barbarian.glb','./assets/heroes/Rig_Medium_General.glb','./assets/heroes/Rig_Medium_MovementBasic.glb'];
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
