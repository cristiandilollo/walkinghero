import {makeCampaign} from './world30.js?v=99';
import {loadForestPack} from './forest.js?v=97';
import {loadIceFoe} from './icefoe.js?v=95';
import {makeOutdoor,forestObstacles} from './outdoor.js?v=97';
import {loadDungeon,loadObstacles} from './dungeon.js?v=97';
let kit=null,ally=null,outdoors={},dungeonTick=null,cryptTick=null,cryptDistrict=null;
import {loadKayKit} from './kaykit.js?v=98';
import {createGraphics,gradeShader} from './graphics.js?v=96';
// WalkHero 3D v1.22 — diagnóstico y carga robusta del protagonista GLB.
// Carga resiliente de Three.js: si un CDN no responde, prueba proveedores alternativos.
async function loadThree(){
 const sources=[
  'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
  'https://unpkg.com/three@0.160.0/build/three.module.js',
  'https://esm.sh/three@0.160.0'
 ];
 let lastError;
 for(let i=0;i<sources.length;i++){
  const label=document.querySelector('#loadText');
  if(label)label.textContent=`Conectando al motor 3D (${i+1}/${sources.length})…`;
  try{
   const mod=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error('Tiempo de conexión agotado')),12000);
    import(sources[i]).then(value=>{clearTimeout(timeout);resolve(value);},error=>{clearTimeout(timeout);reject(error);});
   });
   return mod;
  }catch(error){lastError=error;console.warn('No respondió el CDN de Three.js:',sources[i],error);}
 }
 const message='No se pudo descargar Three.js desde los servidores disponibles. Comprobá Internet o probá otra red.';
 const label=document.querySelector('#loadText');if(label)label.textContent=message;
 throw new Error(message+(lastError?` Detalle: ${lastError.message}`:''));
}
const THREE=await loadThree();

const root=document.querySelector('#scene');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bd9eb);scene.fog=new THREE.Fog(0x9bd9eb,17,72);
const camera=new THREE.PerspectiveCamera(48,root.clientWidth/root.clientHeight,.1,120);
camera.position.set(0,4.2,8.8);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,window.innerWidth<700?2:1.85));renderer.setSize(root.clientWidth,root.clientHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=true;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;root.appendChild(renderer.domElement);

const hemi=new THREE.HemisphereLight(0xe8f8ff,0x52724c,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2d6,2.3);sun.position.set(-7,12,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=3;Object.assign(sun.shadow.camera,{left:-12,right:12,top:14,bottom:-14,far:65});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;scene.add(sun,sun.target);
const gfx=createGraphics(THREE,renderer,scene);gfx.setTheme(['#0b5ed7','#4fc3ff','#fff2c2']);
function canvasTex(w,h,draw){const c=document.createElement('canvas');const q=w===256?2:1;c.width=w*q;c.height=h*q;const x=c.getContext('2d');x.scale(q,q);draw(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;}

// Cielo 3D del bosque: nubes volumétricas y sol visibles según el clima.
function makeForestWeather(THREE,scene){
 const root=new THREE.Group();root.visible=false;scene.add(root);
 const cloudGeo=new THREE.SphereGeometry(1,18,12);
 const cloudMats={
  sun:[0xffffff,0xf7fbff,0xeaf3f8].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,fog:false})),
  rain:[0x68737b,0x77828a,0x56616a].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,fog:false})),
  snow:[0xc2d0dc,0xd2dce5,0xaebfce].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,fog:false}))
 };
 const clouds=[];
 for(let i=0;i<9;i++){
  const g=new THREE.Group(),baseX=((i%3)-1)*13+(Math.sin(i*8.1)*2.2),baseY=11.5+(i%3)*1.15,baseZ=-27-Math.floor(i/3)*17;
  const parts=[[-1.45,0,0,1.65],[-.25,.55,0,2.05],[1.2,.12,0,1.55],[.25,-.12,.45,1.35]];
  for(const [partIndex,[x,y,z,r]] of parts.entries()){const m=new THREE.Mesh(cloudGeo,cloudMats.sun[partIndex%cloudMats.sun.length]);m.position.set(x*r*.52,y*r*.5,z);m.scale.set(r,r*.62,r*.68);m.castShadow=false;m.receiveShadow=false;g.add(m);}
  g.position.set(baseX,baseY,baseZ);root.add(g);clouds.push({group:g,x:baseX,y:baseY,z:baseZ,phase:i*1.37});
 }
 const sunGroup=new THREE.Group();
 const sunCore=new THREE.Mesh(new THREE.SphereGeometry(1.65,24,18),new THREE.MeshBasicMaterial({color:0xffe9a8,fog:false}));
 const sunHalo=new THREE.Mesh(new THREE.SphereGeometry(2.35,24,18),new THREE.MeshBasicMaterial({color:0xffe5a0,transparent:true,opacity:.18,depthWrite:false,fog:false}));
 sunHalo.scale.set(1.25,1.25,.35);sunGroup.add(sunHalo,sunCore);sunGroup.position.set(-10,15,-43);root.add(sunGroup);
 let weather='';
 function setWeather(next){
  weather=next||'';
  root.visible=['sun','rain','snow'].includes(weather);
  sunGroup.visible=weather==='sun';
  const materials=cloudMats[weather]||cloudMats.sun;
  clouds.forEach(({group})=>group.traverse(o=>{if(o.isMesh){const index=group.children.indexOf(o);o.material=materials[Math.max(0,index)%materials.length];}}));
 }
 function tick(now,heroZ){
  if(!root.visible)return;
  root.position.z=heroZ;
  clouds.forEach(({group,x,y,z,phase})=>{
   group.position.x=x+Math.sin(now*.00012+phase)*.85;
   group.position.y=y+Math.sin(now*.00018+phase)*.12;
   group.position.z=z;
  });
  sunGroup.rotation.y=Math.sin(now*.0001)*.04;
 }
 return{setWeather,tick};
}
const forestWeather=makeForestWeather(THREE,scene);

function speckle(base,dots,rx,ry){const t=canvasTex(256,256,g=>{g.fillStyle=base;g.fillRect(0,0,256,256);for(let i=0;i<1400;i++){g.fillStyle=dots[i%dots.length];g.beginPath();g.arc(Math.random()*256,Math.random()*256,.7+Math.random()*2,0,7);g.fill();}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;}
scene.background=canvasTex(64,512,g=>{const s=g.createLinearGradient(0,0,0,512);s.addColorStop(0,'#0b5ed7');s.addColorStop(.45,'#4fc3ff');s.addColorStop(1,'#fff2c2');g.fillStyle=s;g.fillRect(0,0,64,512);});scene.fog.color.set(0xbfe4ff);
const ramp=new THREE.DataTexture(new Uint8Array([60,72,96,135,180,215,240,255]),8,1,THREE.RedFormat);ramp.minFilter=ramp.magFilter=THREE.LinearFilter;ramp.needsUpdate=true;
function rim(sh){if(!this.map)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*smoothstep(.55,.85,1.-saturate(dot(normal,normalize(vViewPosition))))*.7;\n#include <opaque_fragment>');}
const mat=color=>{const m=new THREE.MeshToonMaterial({color,gradientMap:ramp});m.onBeforeCompile=rim;return m;};
// Textura textil sutil: añade microdetalle sin convertir la estética toon en realismo.
const premiumClothTex=canvasTex(128,128,g=>{
 g.fillStyle='#f5f2ea';g.fillRect(0,0,128,128);
 for(let i=0;i<2100;i++){const x=Math.random()*128,y=Math.random()*128;g.fillStyle=i%2?'rgba(60,55,72,.055)':'rgba(255,255,255,.18)';g.fillRect(x,y,.65,1.5);}
 g.strokeStyle='rgba(100,88,106,.045)';g.lineWidth=.7;
 for(let y=0;y<128;y+=16){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();}
 for(let x=0;x<128;x+=16){g.beginPath();g.moveTo(x,0);g.lineTo(x,128);g.stroke();}
 for(let y=8;y<128;y+=32)for(let x=8;x<128;x+=32){g.strokeStyle='rgba(210,190,145,.10)';g.beginPath();g.moveTo(x,y-3);g.lineTo(x+3,y);g.lineTo(x,y+3);g.lineTo(x-3,y);g.closePath();g.stroke();}
});
premiumClothTex.wrapS=premiumClothTex.wrapT=THREE.RepeatWrapping;
const premiumMetal=(color,metalness=.68,roughness=.31)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const ink=new THREE.MeshBasicMaterial({color:0x14101c,side:THREE.BackSide});
function outline(root,t=.028){t*=.4;const list=[];root.traverse(o=>{if(o.isMesh&&!o.userData.noInk)list.push(o);});for(const m of list){m.geometry.computeBoundingBox();const v=m.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(m.scale).multiplyScalar(.5),o=new THREE.Mesh(m.geometry,ink);o.scale.set(1+t/Math.max(v.x,.02),1+t/Math.max(v.y,.02),1+t/Math.max(v.z,.02));o.userData.noInk=true;m.add(o);}}
// Conversión selectiva de materiales toon a PBR para el piloto realista del mundo 1.
const pbrMaterialCache=new WeakMap();
function convertGroupToPBR(group,removeOutlines=true){
 if(!group)return;const remove=[];
 group.traverse(o=>{
  if(!o.isMesh)return;
  if(removeOutlines&&o.material===ink){remove.push(o);return;}
  const old=o.material;
  if(!old||!old.isMeshToonMaterial)return;
  let next=pbrMaterialCache.get(old);
  if(!next){
   next=new THREE.MeshStandardMaterial({
    color:old.color?old.color.clone():0xffffff,
    map:old.map||null,bumpMap:old.bumpMap||null,bumpScale:old.bumpScale||0,
    normalMap:old.normalMap||null,roughnessMap:old.roughnessMap||null,
    metalnessMap:old.metalnessMap||null,aoMap:old.aoMap||null,
    emissive:old.emissive?old.emissive.clone():new THREE.Color(0x000000),
    emissiveMap:old.emissiveMap||null,emissiveIntensity:old.emissiveIntensity||0,
    roughness:old.userData?.pbrRoughness??.78,metalness:old.userData?.pbrMetalness??.06,
    transparent:old.transparent,opacity:old.opacity,side:old.side,
    alphaTest:old.alphaTest,depthWrite:old.depthWrite,vertexColors:old.vertexColors
   });
   pbrMaterialCache.set(old,next);
  }
  o.material=next;o.castShadow=true;o.receiveShadow=true;
 });
 for(const o of remove)if(o.parent)o.parent.remove(o);
}

const grass=mat(0x579765),pathMat=mat(0xc9ad7e),bark=mat(0x9a5a2e),barkShade=mat(0x68402b),leafA=mat(0x17903f),leafB=mat(0x35b84a),leafC=mat(0x5bca5a),leafLight=mat(0x8de36c),rockMat=mat(0x8d93b8),gold=mat(0xffd21f);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(20000,20000),grass);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,-9500);ground.receiveShadow=true;scene.add(ground);
const path=new THREE.Mesh(new THREE.PlaneGeometry(6,20000),pathMat);path.rotation.x=-Math.PI/2;path.position.set(0,-.035,-9500);scene.add(path);
const edgeMat=mat(0x5d5348),edgeMeshes=[];for(const x of [-3.07,3.07]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.08,.035,20000),edgeMat);edge.position.set(x,-.005,-9500);scene.add(edge);edgeMeshes.push(edge);}
function terrainTexture(kind){
 const t=canvasTex(512,512,g=>{
  if(kind==='grass'){
   const grad=g.createLinearGradient(0,0,512,512);grad.addColorStop(0,'#849b62');grad.addColorStop(.5,'#9fb176');grad.addColorStop(1,'#718e58');g.fillStyle=grad;g.fillRect(0,0,512,512);
   for(let i=0;i<8500;i++){const x=Math.random()*512,y=Math.random()*512,r=.35+Math.random()*1.7;g.fillStyle=['#526f45','#6f8951','#b5c18a','#d0c98a'][i%4];g.globalAlpha=.18+Math.random()*.35;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
   g.globalAlpha=.45;for(let i=0;i<620;i++){const x=Math.random()*512,y=Math.random()*512;g.strokeStyle=i%2?'#c3d18a':'#496d3c';g.lineWidth=.7+Math.random();g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*4,y-2-Math.random()*5);g.stroke();}
  }else if(kind==='path'){
   const grad=g.createLinearGradient(0,0,512,0);grad.addColorStop(0,'#b69a6d');grad.addColorStop(.5,'#d6bd8e');grad.addColorStop(1,'#ad8c61');g.fillStyle=grad;g.fillRect(0,0,512,512);
   for(let i=0;i<10500;i++){const x=Math.random()*512,y=Math.random()*512,r=.35+Math.random()*1.6;g.fillStyle=['#765b43','#8e7352','#ead5a5','#f0dfb8','#a58a65'][i%5];g.globalAlpha=.22+Math.random()*.35;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
   for(let i=0;i<190;i++){const x=Math.random()*512,y=Math.random()*512,rx=2+Math.random()*7,ry=1+Math.random()*3;g.globalAlpha=.32;g.fillStyle=i%2?'#80684e':'#efe0bd';g.beginPath();g.ellipse(x,y,rx,ry,Math.random()*.6,0,Math.PI*2);g.fill();}
   g.globalAlpha=.3;for(let i=0;i<45;i++){const x=Math.random()*512,y=Math.random()*512;g.strokeStyle='#765b43';g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+3+Math.random()*8,y-2-Math.random()*5);g.stroke();}
  }else{
   g.fillStyle='#929292';g.fillRect(0,0,512,512);for(let i=0;i<9000;i++){const v=95+Math.random()*100;g.fillStyle=`rgb(${v},${v},${v})`;g.globalAlpha=.25;g.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*2);}
  }
  g.globalAlpha=1;
 });
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);if(kind==='relief')t.colorSpace=THREE.NoColorSpace;return t;
}
grass.map=terrainTexture('grass');grass.map.repeat.set(4000,4000);grass.bumpMap=terrainTexture('relief');grass.bumpMap.repeat.set(4000,4000);grass.bumpScale=.035;grass.needsUpdate=true;
pathMat.map=terrainTexture('path');pathMat.map.repeat.set(1,4900);pathMat.bumpMap=terrainTexture('relief');pathMat.bumpMap.repeat.set(1,4900);pathMat.bumpScale=.055;pathMat.needsUpdate=true;
const scenery=[],forestTrees=[],forestRocks=[],forestFlowers=[],distantHills=[];
const forestMushrooms=[];
{
 const grove=new THREE.Group();
 const stemMat=mat(0xc9b99b),capMats=[mat(0x76506f),mat(0x557c70),mat(0x8a6654)];
 const spotMats=[mat(0xc8b8a5),mat(0x9bb8a0)];
 for(let i=0;i<9;i++){
  const g=new THREE.Group(),side=i%2?1:-1,z=7-Math.floor(i/2)*15-(i%3)*2;
  const x=side*(5.4+(i%4)*.62),scale=.72+(i%4)*.18;
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.2,.32,1.5,9),stemMat);stem.position.y=.75;stem.castShadow=true;g.add(stem);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI*.58),capMats[i%3]);cap.scale.set(1.05,.55,.95);cap.position.y=1.58;cap.castShadow=true;g.add(cap);
  for(let k=0;k<5;k++){
   const a=k*Math.PI*2/5,r=.56;
   const spot=new THREE.Mesh(new THREE.SphereGeometry(.075,7,5),spotMats[k%2]);
   spot.position.set(Math.cos(a)*r,1.82+Math.sin(a)*.12,Math.sin(a)*r);g.add(spot);
  }
  g.position.set(x,0,z);g.scale.setScalar(scale);g.visible=false;grove.add(g);
  forestMushrooms.push(g);
 }
 scene.add(grove);
 forestMushrooms.forEach(g=>scenery.push(g));
}

function addTree(x,z,s=1){
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.21,1.45,14,3),bark);trunk.position.y=.72;trunk.castShadow=true;g.add(trunk);
 for(let k=0;k<4;k++){const root=new THREE.Mesh(new THREE.CylinderGeometry(.025,.12,.52,8),barkShade);root.position.set(Math.cos(k*Math.PI/2)*.17,.18,Math.sin(k*Math.PI/2)*.17);root.rotation.z=Math.cos(k*Math.PI/2)*.65;root.rotation.x=Math.sin(k*Math.PI/2)*.65;g.add(root);}
 for(let k=0;k<3;k++){const groove=new THREE.Mesh(new THREE.CylinderGeometry(.012,.018,.88,6),barkShade);groove.position.set(Math.cos(k*2.1)*.12,.72,Math.sin(k*2.1)*.12);groove.rotation.z=(k-1)*.08;g.add(groove);}
 const pine=Math.random()<.75;
 for(let j=0;j<(pine?4:5);j++){const crown=new THREE.Mesh(pine?new THREE.ConeGeometry(.9-j*.18,1.3,7):new THREE.IcosahedronGeometry(j<3?.72-j*.08:.45,0),j%2?leafA:leafB);crown.position.set(pine?0:[-.2,0,.2,-.6,.6][j],pine?1.45+j*.53:[1.55,1.9,2.25,1.45,1.6][j],0);crown.castShadow=true;g.add(crown);}
 outline(g,.04);
 for(let k=0;k<0;k++){const cluster=new THREE.Mesh(new THREE.IcosahedronGeometry(.25+Math.random()*.1,1),k%2?leafC:leafLight);cluster.position.set((Math.random()-.5)*1.15,1.55+Math.random()*1.15,(Math.random()-.5)*.75);cluster.scale.set(1.1,.8,.95);cluster.castShadow=true;g.add(cluster);}
 g.userData.solidRadius=.62*s;scene.add(g);scenery.push(g);forestTrees.push(g);
}
for(let i=0;i<24;i++){const z=8-i*5.6;addTree((i%2?1:-1)*(5.8+Math.random()*2.8),z,.75+Math.random()*.55);}
for(let i=0;i<10;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.22+Math.random()*.2,1),rockMat);rock.position.set((Math.random()>.5?1:-1)*(5.7+Math.random()*1.8),.12,-i*10-2);rock.rotation.set(Math.random(),Math.random(),Math.random());rock.castShadow=true;rock.userData.solidRadius=.48;outline(rock);scene.add(rock);scenery.push(rock);forestRocks.push(rock);}

const petal=[0xffffff,0xff7aa8,0xffe066,0xb48cff].map(c=>mat(c,.6)),petalGeo=new THREE.IcosahedronGeometry(.07,0);
for(let i=0;i<25;i++){const g=new THREE.Group();for(let k=0;k<4;k++){const f=new THREE.Mesh(petalGeo,petal[i%4]);f.position.set(Math.random()*.6,.08,Math.random()*.6);g.add(f);}g.visible=false;g.position.set((i%2?1:-1)*(5.5+Math.random()*1.8),0,8-i*5.8);scene.add(g);scenery.push(g);forestFlowers.push(g);}
const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.16}),sky=new THREE.Group();scene.add(sky);
for(let i=0;i<8;i++){const g=new THREE.Group();for(let k=0;k<4;k++){const p=new THREE.Mesh(new THREE.SphereGeometry(1.1-k*.12,24,16),cloudMat);p.position.set(k*1.15,(k%2)*.35,0);p.scale.y=.22;g.add(p);}g.position.set(-28+i*8,8+(i%3)*2,-50-(i%2)*6);sky.add(g);}
const hillMat=mat(0xd9824a),topMat=mat(0x6fc23f);for(let i=0;i<9;i++){const tall=5+(i*7%5)*1.7,r=1.6+(i%3),h=new THREE.Mesh(new THREE.ConeGeometry(r*2.2,tall*1.9,5),hillMat),top=new THREE.Mesh(new THREE.CylinderGeometry(r*1.08,r,.7,7),topMat);h.position.set(-36+i*9,tall/2-.5,-46-(i%2)*4);top.position.y=tall/2;h.rotation.y=i*1.7;distantHills.push(h,top);for(const d of [-1,1]){const peak=new THREE.Mesh(new THREE.ConeGeometry(r*1.2,tall*1.2,4),hillMat);peak.position.set(d*r*1.3,-tall*.25,.5);peak.rotation.y=i+d;h.add(peak);}sky.add(h);}
// Ocho familias de obstáculos 3D. Se conservan posiciones y colisiones originales.
const logs=[],obstacleVariants=[];
const ACTIVE_OBSTACLE_INDICES=new Set([0,4,8]);
const OBSTACLE_RECYCLE_DISTANCE=193.3333333333;
const roofCapMat=mat(0x7a1f3d); // Material global para cubiertas y tejados.
const obstacleMats=[
 [mat(0x795033),mat(0x493326),mat(0x9a6a3d)],
 [mat(0x344d3b),mat(0x192b27),mat(0x78915a)],
 [mat(0x9ddff5),mat(0x4b91b9),mat(0xe6fbff)],
 [mat(0x493b42),mat(0x241f29),mat(0xff6a32)],
 [mat(0x287d68),mat(0x164c4c),mat(0x8bffcf)],
 [mat(0x493b77),mat(0x211d45),mat(0xc29aff)],
 [mat(0x9a6337),mat(0x583820),mat(0xd6a05c)],
 [mat(0xb66c83),mat(0x75475c),mat(0xffd7a0)]
];
const obstacleGlow=[0x9bdc83,0x9edb8c,0xb9f3ff,0xff7a3d,0x9bffe1,0xc7a4ff,0xffd17a,0xffc5d7].map(c=>new THREE.MeshBasicMaterial({color:c}));
const obstacleGeos={
 rock:new THREE.DodecahedronGeometry(.5,1),spike:new THREE.ConeGeometry(.34,1.35,6),
 crystal:new THREE.OctahedronGeometry(.42,0),orb:new THREE.SphereGeometry(.13,12,10)
};
for(let i=0;i<9;i++){
 const g=new THREE.Group(),variants=[];
 g.userData.isObstacleGroup=true;
 g.userData.obstacleActive=ACTIVE_OBSTACLE_INDICES.has(i);
 g.userData.recycleDistance=OBSTACLE_RECYCLE_DISTANCE;
 g.visible=false;
 for(let t=0;t<8;t++){
  const v=new THREE.Group(),m=obstacleMats[t],glow=obstacleGlow[t];
  const put=(geo,matr,x,y,z,rx=0,ry=0,rz=0,scale=null)=>{const o=new THREE.Mesh(geo,matr);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);if(scale)o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;v.add(o);return o;};
  if(t===0){ // tronco caído
   put(new THREE.CylinderGeometry(.24,.3,2.25,14,2),m[0],0,.25,0,0,0,Math.PI/2);
   for(const x of [-1.12,1.12])put(new THREE.CylinderGeometry(.245,.245,.045,16),m[1],x,.25,0,0,0,Math.PI/2);
   for(let k=0;k<7;k++)put(new THREE.CylinderGeometry(.012,.02,2,5),m[1],0,.25,0,0,0,Math.PI/2, [1,1,1]);
   put(new THREE.ConeGeometry(.12,.65,6),m[2],-.48,.52,.12,0,0,-.8);
  }else if(t===1){ // raíces del pantano
   for(let k=0;k<5;k++){const x=-.75+k*.37;put(new THREE.CylinderGeometry(.07,.17,1.35,7),m[k%3],x,.55,0,0,0,(k-2)*.2);put(new THREE.ConeGeometry(.09,.55,6),m[1],x*1.1,1.12,.02,0,0,(k-2)*.18);}
   put(new THREE.SphereGeometry(.3,10,8),m[0],0,.35,.12,0,0,0,[1.7,.8,1]);
  }else if(t===2){ // agujas de hielo
   for(let k=0;k<5;k++){const x=-.8+k*.4;put(obstacleGeos.spike,m[k%3],x,.62,(k%2)*.12,0,0,(k-2)*.08,[.65+((k%2)*.18),.72+(k%3)*.18,.7]);}
   put(obstacleGeos.crystal,glow,0,.42,.22,0,.3,0,[1.4,.7,.8]);
  }else if(t===3){ // roca volcánica y lava
   put(obstacleGeos.rock,m[0],0,.35,0,.2,.4,.1,[1.7,.9,1]);
   for(let k=0;k<4;k++){const x=-.58+k*.38;put(new THREE.BoxGeometry(.055,.5,.06),glow,x,.48,.38,0,0,(k-1.5)*.12);}
   put(new THREE.ConeGeometry(.22,.5,5),m[1],-.5,.7,-.12);
  }else if(t===4){ // cristales élficos
   for(let k=0;k<5;k++){const x=-.72+k*.36;put(obstacleGeos.crystal,k%2?m[2]:glow,x,.52+(k%3)*.13,0,.1,k*.35,(k-2)*.1,[.75,1.5+(k%2)*.4,.75]);}
   put(new THREE.TorusGeometry(.72,.035,7,24),m[1],0,.25,0,Math.PI/2,0,0);
  }else if(t===5){ // monolito arcano
   put(new THREE.BoxGeometry(.85,1.45,.42),m[0],0,.73,0,0,.08,.04);
   put(new THREE.ConeGeometry(.58,.38,4),m[1],0,1.62,0,0,Math.PI/4);
   put(new THREE.OctahedronGeometry(.22,1),glow,0,.9,.26,0,0,0,[1,1.35,.55]);
   for(let k=0;k<3;k++)put(new THREE.BoxGeometry(.055,.72,.035),glow,(k-1)*.19,.72,.23,0,0,(k-1)*-.12);
  }else if(t===6){ // barriles y cajas goblin
   put(new THREE.CylinderGeometry(.48,.48,1.05,10),m[0],0,.53,0,0,0,0,[1,.9,1]);
   for(const y of [.18,.82])put(new THREE.TorusGeometry(.47,.045,6,16),m[1],0,y,0,Math.PI/2);
   put(new THREE.BoxGeometry(.5,.5,.5),m[2],.62,.28,.08,.1,.2,.08);
   put(new THREE.BoxGeometry(.09,.72,.06),m[1],0,.53,.47);
  }else{ // columnas de caramelo y galleta
   put(new THREE.CylinderGeometry(.37,.42,1.1,10),m[0],-.36,.55,0,0,0,0);
   put(new THREE.CylinderGeometry(.3,.34,.92,9),m[2],.42,.46,.02,0,0,.08);
   for(let k=0;k<7;k++)put(obstacleGeos.orb,k%2?m[1]:glow,Math.cos(k*.9)*.35,.45+Math.sin(k*1.7)*.36,.34);
   put(new THREE.TorusGeometry(.42,.07,7,16),m[1],-.36,1.05,0,0,0,0);
  }
  variants.push(v);g.add(v);
 }
 g.position.set((i%3-1)*1.7,0,-9-i*16);
 scene.add(g);logs.push(g);obstacleVariants.push(variants);scenery.push(g);
}const foeColors=[[0x8a5a2b,0x6fbf3a],[0x6b8f3a,0x4a3020],[0x8fe4ff,0xffffff],[0xd62f1f,0xffa51f],[0x3e9c68,0xd9f5a0],[0x34204f,0xa76cff],[0x5b9b35,0x9be34a],[0xb96b35,0xffd48a],[0xe0322b,0x5a0f16],[0x9ccf5a,0x2a1544]];
const white2=mat(0xffffff),black=new THREE.MeshBasicMaterial({color:0x14101c});
function shaped(t){const g=new THREE.Group(),[c1,c2]=foeColors[t],a=mat(c1),b=mat(c2),skinF=mat([0xffd9b0,0x14101c,0x7fc241,0xb96b35][t-4]),red=mat(0xd92b3a);
 const put=(geo,m,x,y,z,rz=0,sc)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;if(sc)o.scale.set(...sc);o.castShadow=true;g.add(o);return o;};
 const S=r=>new THREE.SphereGeometry(r,20,14),C=(r,h)=>new THREE.ConeGeometry(r,h,14),Y=(p,q,h)=>new THREE.CylinderGeometry(p,q,h,12),eyes=(y,z,m,r=.04)=>{for(const x of [-.09,.09])put(S(r),m,x,y,z).userData.noInk=true;};
 if(t===4){for(const x of [-.12,.12]){put(Y(.07,.06,.7),a,x,.35,0);put(Y(.05,.05,.55),skinF,x*2.6,.93,0,x*2.5);}put(Y(.13,.26,.7),a,0,1,0);put(S(.21),skinF,0,1.55,0);put(S(.23),gold,0,1.6,-.07);put(S(.1),gold,0,1.3,-.2,0,[1.6,3,1]);
  for(const x of [-1,1])put(C(.07,.45),skinF,x*.34,1.63,0,-x*1.25);eyes(1.56,.2,new THREE.MeshBasicMaterial({color:0x35ffb0}),.033);for(const d of [-1,1]){put(new THREE.BoxGeometry(.12,.028,.04),black,d*.09,1.6,.21,d*.4);put(C(.11,.38),a,d*.24,1.3,0,-d*.9);}put(C(.25,.3),a,0,1.76,-.08,.1);put(new THREE.TorusGeometry(.5,.025,8,24,Math.PI),bark,.52,.9,.1,-Math.PI/2);}
 else if(t===5){put(C(.55,1.35),a,0,.75,0);put(S(.3),a,0,1.45,-.04);put(S(.22),black,0,1.43,.11);put(C(.22,.5),a,0,1.82,-.12,.25);eyes(1.46,.33,new THREE.MeshBasicMaterial({color:0xff4dff}),.05);
  for(const x of [-.38,.38])put(C(.14,.6),a,x,1.02,.06,x*2.6);put(Y(.03,.04,1.7),bark,.62,.9,.1);put(S(.14),new THREE.MeshBasicMaterial({color:0xff4dff}),.62,1.85,.1).userData.noInk=true;}
 else if(t===6){for(const x of [-.22,.22])put(S(.14),barkShade,x,.1,.1,0,[1,.7,1.6]);put(S(.34),a,0,.45,0,0,[1.15,1,1]);put(S(.3),skinF,0,.88,.05);for(const x of [-1,1])put(C(.2,.62),skinF,x*.55,.93,0,-x*1.45,[1,1,.35]);
  put(C(.08,.34),skinF,0,.84,.44).rotation.x=Math.PI/2;eyes(.97,.32,gold,.055);put(C(.27,.55),red,.05,1.3,0,-.3);put(S(.26),bark,-.34,.72,-.32);put(Y(.03,.03,.8),bark,.52,.55,.1,-.3);put(Y(.02,.07,.55),rockMat,.64,.93,.1,1.27);}
 else{put(S(.36),a,0,1.3,0,0,[1,1,.38]);put(S(.34),a,0,.72,0,0,[1,1.2,.38]);for(const x of [-1,1]){put(S(.17),a,x*.46,.9,0,x*.25,[1.9,.85,.7]);put(S(.18),a,x*.23,.26,0,x*.4,[.9,1.8,.7]);put(Y(.11,.11,.05),white2,x*.66,.95,.09,x,[1,.5,1]);put(Y(.12,.12,.05),white2,x*.3,.18,.14,x*.4,[1,.5,1]);}
  eyes(1.38,.15,new THREE.MeshBasicMaterial({color:0xff2a1a}),.045);put(new THREE.BoxGeometry(.04,.42,.03),black,.17,1.34,.16,.5);for(const d of [-1,1])put(C(.09,.3),barkShade,d*.3,1.65,0,-d*.6);put(C(.07,.75),white2,.82,1.2,.1,-.25);for(const d of [-1,1])put(new THREE.BoxGeometry(.16,.04,.03),barkShade,d*.1,1.47,.16,d*.45);put(new THREE.BoxGeometry(.24,.035,.03),black,0,1.22,.15,.1);for(const [i,y] of [.9,.7,.5].entries())put(S(.065),i===1?leafB:red,0,y,.15);}
 outline(g,.026);return g;}
function rig(t){const g=new THREE.Group(),anim=[];g.userData.anim=anim;
 const M=c=>mat(c),S=r=>new THREE.SphereGeometry(r,20,14),C=(r,h,n=12)=>new THREE.ConeGeometry(r,h,n),Y=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,12);
 const put=(geo,m,x,y,z,o={})=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);if(o.s)q.scale.set(...o.s);if(o.r)q.rotation.set(...o.r);if(o.n)q.userData.noInk=true;q.castShadow=true;(o.p||g).add(q);return q;};
 const piv=(x,y,z,ax,amp,spd,base=0,ph=0,p=g)=>{const q=new THREE.Group();q.position.set(x,y,z);q.rotation[ax]=base;p.add(q);anim.push({q,ax,amp,spd,base,ph});return q;};
 const glowRed=new THREE.MeshBasicMaterial({color:t===2?0x00c8ff:t===9?0x9dff30:0xff3b1f});
 const eyes=(x,y,z,p)=>{for(const d of [-1,1]){put(S(.035),glowRed,d*x,y,z,{p,n:1,s:[1.6,.5,.5],r:[0,0,d*.35]});put(new THREE.BoxGeometry(.13,.035,.05),black,d*x,y+.04,z,{p,n:1,r:[0,0,d*.45]});}};
if(t===0||t===6){const sk=M(t?0x8ba34a:0x5f8f55),coat=M(t?0x7a2f22:0x28433a),iron=M(0x777f92);
  for(const d of [-1,1]){const l=piv(d*.13,.6,0,'x',.65,8,0,d>0?3.14:0);put(Y(.075,.05,.55),coat,0,-.27,0,{p:l});put(S(.09),barkShade,0,-.55,.06,{p:l,s:[1,.7,1.7]});
   const a=piv(d*.3,1.02,0,'x',.65,8,-.25,d>0?0:3.14);put(Y(.065,.04,.5),sk,d*.04,-.24,0,{p:a});put(C(.05,.4,4),iron,d*.05,-.5,.22,{p:a,r:[1.57,0,0]});}
  put(Y(.26,.15,.5),coat,0,.84,0,{s:[1,1,.75]});put(Y(.17,.17,.07),gold,0,.62,0);for(const d of [-1,1]){put(S(.12),iron,d*.27,1.07,0,{s:[1,.7,1]});put(C(.04,.16,6),iron,d*.33,1.18,0,{r:[0,0,-d*.6]});}
  const h=piv(0,1.27,.05,'y',.3,2.2);put(S(.18),sk,0,0,0,{p:h,s:[.95,1.1,.95]});eyes(.075,.03,.17,h);put(C(.04,.17,6),sk,0,-.03,.21,{p:h,r:[1.7,0,0]});put(new THREE.BoxGeometry(.13,.02,.02),black,0,-.11,.16,{p:h,n:1,r:[0,0,.12]});for(const x of [-.05,.05])put(C(.016,.06,5),white2,x,-.1,.17,{p:h,n:1});
  for(const d of [-1,1])put(C(.06,.34,6),sk,d*.27,.05,-.02,{p:h,r:[0,0,-d*1.2],s:[1,1,.4]});put(C(.21,.3,8),coat,0,.21,-.04,{p:h,r:[-.3,0,0]});put(C(.09,.28,6),coat,0,.24,-.22,{p:h,r:[-1.4,0,0]});}
 else if(t===2){const i1=M(0x4f9fd0),i2=M(0xbfefff),core=M(0x274a7a),I=r=>new THREE.IcosahedronGeometry(r,0);
  for(const d of [-1,1]){const l=piv(d*.22,.5,0,'x',.4,4,0,d>0?3.14:0);put(Y(.13,.17,.45),core,0,-.23,0,{p:l});put(I(.18),i1,0,-.45,.05,{p:l});
   const a=piv(d*.52,1.08,0,'x',.55,3,-.2,d>0?0:3.14);put(I(.24),i1,0,0,0,{p:a});put(Y(.1,.13,.4),core,d*.06,-.26,0,{p:a});put(I(.23),i2,d*.09,-.55,.04,{p:a,s:[1,1.35,1]});for(const x of [-.09,.09])put(C(.05,.28,4),i2,d*.09+x,-.82,.1,{p:a,r:[3.14,0,0]});
   put(C(.11,.55,5),i2,d*.4,1.45,-.1,{r:[0,0,-d*.6]});}
  put(I(.44),i1,0,.93,0,{s:[1.15,1,.8]});put(I(.25),core,0,.55,0);put(I(.11),glowRed,0,.95,.36,{n:1});
  const h=piv(0,1.34,.14,'y',.35,1.5);put(I(.2),core,0,0,0,{p:h});eyes(.075,.02,.19,h);for(const x of [-.1,0,.1])put(C(.04,.25,4),i2,x,.21,-.02,{p:h});}
 else if(t===1){const sk=M(0x76a83a),sk2=M(0x9cc456),cloth=M(0x6b4226);
  for(const d of [-1,1]){const l=piv(d*.23,.42,0,'x',.45,5,0,d>0?3.14:0);put(Y(.14,.12,.36),sk,0,-.18,0,{p:l});put(S(.16),sk,0,-.36,.08,{p:l,s:[1,.6,1.4]});}
  const body=piv(0,.42,0,'z',.09,5);put(S(.48),sk,0,.3,0,{p:body,s:[1,1.05,.85]});put(S(.34),sk2,0,.22,.18,{p:body,s:[1,1,.75]});put(Y(.42,.47,.24),cloth,0,.02,0,{p:body,s:[1,1,.85]});
  const h=piv(0,.87,.1,'y',.45,1.7,0,0,body);put(S(.27),sk,0,0,0,{p:h});put(S(.22),sk,0,-.12,.07,{p:h,s:[1.2,.7,1]});for(const d of [-1,1]){put(C(.045,.17),white2,d*.13,-.08,.28,{p:h});put(C(.09,.26),sk,d*.3,.03,0,{p:h,r:[0,0,-d*1.4]});}
  eyes(.1,.04,.26,h);put(S(.07),sk2,0,-.02,.28,{p:h});
  const l=piv(-.48,.55,0,'x',.6,5,0,0,body);put(Y(.12,.09,.55),sk,-.05,-.25,0,{p:l});put(S(.14),sk,-.06,-.55,0,{p:l});
  const r=piv(.48,.55,0,'x',.9,4,-1.2,0,body);put(Y(.12,.09,.5),sk,.05,-.22,0,{p:r});put(S(.14),sk,.06,-.48,0,{p:r});put(Y(.06,.17,.85),barkShade,.06,-.48,.4,{p:r,r:[-1.57,0,0]});for(const d of [-1,1])put(C(.05,.14),white2,.06+d*.16,-.48,.66,{p:r,r:[0,0,-d*1.57]});}
 else if(t===3){const sk=M(0xd63a1f),belly=M(0xffd27a),wm=M(0xff8a1f);wm.side=THREE.DoubleSide;
  put(S(.36),sk,0,.55,-.1,{s:[1,.95,1.45]});put(S(.3),belly,0,.48,.05,{s:[.8,.8,1.3]});
  for(const x of [-.26,.26])for(const z of [-.4,.22]){put(Y(.1,.08,.4),sk,x,.24,z);put(S(.11),sk,x,.07,z+.08,{s:[1,.6,1.4]});}
  const neck=piv(0,.68,.3,'x',.16,2.5);for(let k=0;k<4;k++)put(S(.19-k*.015),sk,0,k*.17,k*.08,{p:neck});
  const h=piv(0,.72,.34,'y',.4,1.8,0,0,neck);put(S(.21),sk,0,0,0,{p:h});put(S(.13),sk,0,-.04,.24,{p:h,s:[1,.75,1.8]});const jaw=piv(0,-.12,.1,'x',.18,5,.18,0,h);put(S(.11),belly,0,-.02,.14,{p:jaw,s:[1,.45,1.7]});
  for(const d of [-1,1]){put(S(.022),black,d*.05,.01,.45,{p:h,n:1});put(C(.05,.34),belly,d*.11,.2,-.16,{p:h,r:[-.9,0,0]});}
  eyes(.11,.07,.19,h);const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(.5,.62);shape.lineTo(1.25,.5);shape.lineTo(.98,.18);shape.lineTo(.82,.3);shape.lineTo(.62,-.02);shape.lineTo(.42,.1);shape.lineTo(0,-.2);
  const wg=new THREE.ShapeGeometry(shape);for(const d of [-1,1]){const w=piv(d*.26,.8,-.1,'z',d*.55,6,d*.15);put(wg,wm,0,0,0,{p:w,n:1,s:[d,1,1]});put(Y(.035,.035,.82),sk,d*.26,.31,0,{p:w,r:[0,0,-d*.7]});}
  let tail=g,z=-.52;for(let k=0;k<5;k++){tail=piv(0,k?0:.52,z,'y',.28,4,0,-k*.8,tail);put(S(.17-k*.025),sk,0,0,-.08,{p:tail,s:[1,1,1.6]});z=-.2;}put(C(.12,.28,4),wm,0,0,-.24,{p:tail,r:[-1.57,0,0]});
  for(let k=0;k<4;k++)put(C(.06,.18,4),wm,0,.92-k*.03,.05-k*.17);}
 else{const witch=t===9,sk=M(witch?0x9ccf5a:0xe0322b),dk=M(witch?0x2a1544:0x5a0f16),m2=M(witch?0xff7a1a:0x1c0a0d);
  if(witch){put(C(.42,.85),dk,0,.78,0);put(Y(.035,.035,1.5),bark,0,.42,0,{r:[1.57,0,0]});put(C(.2,.55),gold,0,.42,-.9,{r:[1.57,0,0]});}
  else{for(const d of [-1,1]){const l=piv(d*.15,.45,0,'x',.5,7,0,d>0?3.14:0);put(Y(.09,.06,.42),sk,0,-.2,0,{p:l});put(C(.09,.14),m2,0,-.43,0,{p:l,r:[3.14,0,0]});}put(S(.26),sk,0,.7,0,{s:[1,1.25,.8]});
   let tail=g,z=-.2;for(let k=0;k<4;k++){tail=piv(0,k?.05:.55,z,'y',.4,5,0,-k,tail);put(S(.055),sk,0,0,-.09,{p:tail,s:[1,1,2.4]});z=-.18;}put(C(.11,.2,3),m2,0,0,-.24,{p:tail,r:[-1.57,0,0]});
   const wm=M(0x8a1420);for(const d of [-1,1]){const w=piv(d*.2,.95,-.2,'y',d*.6,7);put(C(.28,.7,3),wm,d*.38,.05,0,{p:w,r:[0,0,-d*1.25],s:[1,1,.15]});}}
  const h=piv(0,1.33,0,'z',.14,2.5);put(S(.25),sk,0,0,0,{p:h});for(const d of [-1,1]){}
  eyes(.09,.03,.235,h);put(new THREE.BoxGeometry(.13,.018,.018),black,.01,-.1,.23,{p:h,n:1,r:[0,0,.14]});
  if(witch){put(C(.055,.26),sk,0,-.03,.33,{p:h,r:[1.8,0,0]});put(S(.25),m2,0,-.08,-.1,{p:h,s:[1.2,1.3,.8]});put(Y(.45,.45,.04),dk,0,.18,0,{p:h});put(C(.25,.62),dk,0,.5,-.05,{p:h,r:[-.25,0,0]});put(Y(.21,.23,.08),m2,0,.24,0,{p:h});}
  else{for(const d of [-1,1]){put(C(.07,.32),m2,d*.17,.27,0,{p:h,r:[0,0,-d*.55]});put(C(.07,.2),sk,d*.27,.02,0,{p:h,r:[0,0,-d*1.5]});}put(C(.07,.2),dk,0,-.25,.12,{p:h,r:[3.14,0,0]});}
  for(const d of [-1,1]){const a=piv(d*.27,.95,0,'x',.35,witch?5:6,d>0?-1.1:-.2,d);put(Y(.065,.05,.4),witch?dk:sk,d*.05,-.18,0,{p:a});put(S(.07),sk,d*.05,-.4,0,{p:a});
   if(d>0){if(witch){put(Y(.018,.025,.5),bark,.05,-.5,0,{p:a});put(S(.07),new THREE.MeshBasicMaterial({color:0x8dff3a}),.05,-.76,0,{p:a,n:1});}else{put(Y(.025,.025,1.2),m2,.05,-.4,.1,{p:a,r:[1.2,0,0]});for(const x of [-.1,0,.1])put(C(.035,.24),gold,.05+x,-.18,.68,{p:a,r:[1.2,0,0]});}}}}
 outline(g,.024);return g;}
// Cada mundo se mueve a su manera; cada enemigo va desfasado.
function animateFoe(m,t,c){if(m.children[0]?.userData.react){m.position.y=0;m.rotation.set(0,0,0);return;}if(t===0){m.position.y=.05+Math.abs(Math.sin(c*3.2))*.09;m.rotation.y=Math.sin(c*.9)*.32;m.rotation.z=Math.sin(c*2.1)*.035;for(const w of m.userData.flappers||[])w.mesh.rotation.z=w.base+Math.sin(c*7.2+w.side)*.17*w.side;return;}if(t>=10){m.position.y=.12+Math.sin(c*2.1)*.16;m.rotation.y=Math.sin(c*.7)*.32;m.rotation.z=Math.sin(c*1.5)*.05;return;}for(const a of m.userData.anim||[])a.q.rotation[a.ax]=a.base+Math.sin(c*a.spd+a.ph)*a.amp;
 const w=Math.sin(c*3),f=Math.sin(c*1.3);
 m.position.y=[Math.abs(w)*.1,0,Math.max(0,w)*.08,.18+f*.14,0,.22+f*.15,0,Math.abs(Math.sin(c*5))*.07,.05+Math.abs(f)*.1,.35+Math.sin(c*2)*.18][t];
 m.rotation.z=[0,0,w*.12,0,f*.06,f*.1,0,Math.sin(c*5)*.2,0,w*.14][t];m.rotation.x=[0,.05,0,f*.08,w*.08,0,Math.abs(w)*.12,0,f*.15,f*.12][t];m.rotation.y=Math.sin(c*.9)*(t===4?.6:.25);}
function makeForestSprite(){
 const g=new THREE.Group(),skin=mat(0x91b96b),leaf=mat(0x2e8b57),leaf2=mat(0x78bd68),wood=mat(0x76513a),golden=mat(0xe5c56b),eye=new THREE.MeshBasicMaterial({color:0x202c24});
 const put=(geo,m,x,y,z,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;o.castShadow=true;g.add(o);return o;};
 put(new THREE.SphereGeometry(.31,20,16),leaf,0,.43,0).scale.set(1,.9,.72);put(new THREE.SphereGeometry(.23,20,16),skin,0,.91,.04);
 put(new THREE.ConeGeometry(.28,.48,7),leaf2,0,1.13,-.05,.12);for(const d of [-1,1]){put(new THREE.ConeGeometry(.08,.3,5),leaf,d*.24,.98,0,-d*.8);put(new THREE.SphereGeometry(.035,10,8),eye,d*.085,.94,.245);put(new THREE.CylinderGeometry(.055,.07,.3,8),wood,d*.16,.16,0);put(new THREE.SphereGeometry(.095,10,8),wood,d*.16,.025,.035);}
 put(new THREE.TorusGeometry(.28,.035,7,18),golden,0,.44,.02);put(new THREE.ConeGeometry(.06,.42,6),wood,.38,.65,.02,-.35);put(new THREE.OctahedronGeometry(.09),golden,.38,.9,.02);
 outline(g,.022);g.scale.setScalar(.78);return g;
}
function makeAcademyCreature(variant=0,guardian=false){
 const g=new THREE.Group(),flappers=[];
 const S=(r,w=32,h=24)=>new THREE.SphereGeometry(r,w,h);
 const C=(r,h,n=16)=>new THREE.ConeGeometry(r,h,n);
 const Y=(a,b,h,n=18)=>new THREE.CylinderGeometry(a,b,h,n,1);
 const put=(p,geo,m,x,y,z,rz=0,sc=null,detail=false)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;if(sc)o.scale.set(...sc);o.castShadow=true;o.receiveShadow=true;if(detail)o.userData.noInk=true;p.add(o);return o;};
 const rod=(p,a,b,r,m)=>{const d=new THREE.Vector3().subVectors(b,a),o=new THREE.Mesh(new THREE.CylinderGeometry(r*.72,r,d.length(),8),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());o.castShadow=true;o.userData.noInk=true;p.add(o);return o;};
 const glow=c=>new THREE.MeshBasicMaterial({color:c});
 const gold=mat(0xe6c477),goldLight=mat(0xffe7a0),dark=mat(0x263047),white=mat(0xfff3dc);
 if(guardian){
  const armor=mat(0x344a70),silver=mat(0x7898bd),armorLight=mat(0xb5cde2),face=mat(0xd9c9b2),energy=glow(0x85f7ff);
  put(g,Y(.66,.82,1.65,28),armor,0,1.2,0,0,[1,1,.82]);
  put(g,Y(.72,.72,.16,28),gold,0,.47,.02);
  put(g,S(.5),face,0,2.35,.04,0,[1,.95,.82]);
  put(g,C(.58,.86,9),armor,0,2.92,-.1);
  for(const d of [-1,1]){
   put(g,C(.14,.46,8),gold,d*.43,2.65,-.02,-d*.42);
   put(g,S(.13),energy,d*.19,2.38,.45,0,[1.15,.72,.5],true);
   put(g,S(.045),dark,d*.19,2.38,.49,0,[1,.8,.6],true);
   put(g,Y(.18,.22,.68,18),silver,d*.88,1.62,0,-d*.18);
   put(g,S(.22),armor,d*1.08,1.25,.04);
   put(g,Y(.16,.2,.58,16),dark,d*.31,.3,0);
   put(g,S(.16),gold,d*.31,.08,.05);
  }
  put(g,new THREE.TorusGeometry(.52,.075,10,40),gold,0,1.72,.39);
  put(g,new THREE.OctahedronGeometry(.27,1),energy,0,1.72,.48,0,[1,1,1],true);
  const wing=new THREE.Shape();wing.moveTo(0,0);wing.lineTo(.34,.24);wing.lineTo(.82,.96);wing.lineTo(.64,.59);wing.lineTo(1.05,.3);wing.lineTo(.56,.36);wing.lineTo(.25,-.12);wing.lineTo(0,0);
  const wg=new THREE.ShapeGeometry(wing);const wm=mat(0x536e9d);wm.side=THREE.DoubleSide;
  for(const d of [-1,1])put(g,wg,wm,d*.45,1.12,-.35,0,[d*1.05,1.05,1]);
  put(g,Y(.035,.055,1.8,10),gold,.9,1.18,0,-.13);put(g,new THREE.OctahedronGeometry(.28,1),energy,1.04,2.12,.04,0,[1,1,1],true);
  // Armadura de guardián con placas de pecho, grebas y filigrana luminosa.
  for(const d of [-1,1]){
   put(g,Y(.19,.21,.54,20),dark,d*.31,.32,.08);
   put(g,S(.22),silver,d*.31,.48,.13,0,[1.12,.8,.62]);
   put(g,C(.2,.34,8),gold,d*.31,.53,.24,Math.PI,[.88,1,.5],true);
   put(g,new THREE.TorusGeometry(.145,.025,8,28),gold,d*.31,1.57,.17,0,[1,.7,.5],true);
   put(g,S(.14),armor,d*.88,1.95,.08,0,[1.3,.85,1]);
   for(let k=0;k<3;k++)put(g,C(.075,.36,7),silver,d*(.84+k*.12),1.25+k*.12,-.34,-d*.28,[.7,1,.5],true);
   for(let k=0;k<3;k++)put(g,S(.055),gold,d*.31+k*.025,.25,.19,0,[.8,1.2,.5],true);
  }
  // Escudo pectoral central con emblema del portal y trazos grabados.
  put(g,new THREE.SphereGeometry(.37,28,20),armor,0,1.78,.47,0,[.92,1.08,.38]);
  put(g,new THREE.TorusGeometry(.29,.035,9,40),gold,0,1.78,.64,0,[1,1,.42],true);
  put(g,new THREE.OctahedronGeometry(.21,2),energy,0,1.78,.68,0,[.82,1.28,.42],true);
  for(let d of [-1,1]){
   const line=new THREE.CatmullRomCurve3([new THREE.Vector3(0,2.05,.67),new THREE.Vector3(d*.12,1.94,.69),new THREE.Vector3(d*.2,1.8,.68),new THREE.Vector3(d*.14,1.66,.67)]);
   const filigree=new THREE.Mesh(new THREE.TubeGeometry(line,18,.012,7,false),gold);filigree.userData.noInk=true;g.add(filigree);
  }
  // Grebas con bordes metálicos y emblemas en las rodillas.
  for(const d of [-1,1]){
   put(g,new THREE.SphereGeometry(.17,18,14),silver,d*.31,.48,.2,0,[1,.8,.5]);
   put(g,new THREE.TorusGeometry(.16,.025,8,24),gold,d*.31,.49,.28,0,[1,.72,.4],true);
   put(g,new THREE.SphereGeometry(.19,20,14),armor,d*.31,.08,.15,0,[1.28,.55,1.55]);
  }
  // Plumas metálicas escalonadas detrás de las alas y corona del casco.
  for(const d of [-1,1])for(let k=0;k<5;k++)put(g,C(.075,.48,8),k%2?silver:armorLight,d*(.5+k*.12),1.1+k*.16,-.48,-d*.3,[.75,1,.45],true);
  for(let k=0;k<5;k++)put(g,C(.06,.25,8),gold,(k-2)*.13,3.13+Math.abs(k-2)*.025,-.12,(k-2)*-.13,[.85,1,.55],true);
  outline(g,.016);return g;
 }
 if(variant===0){
  // GARGOLITA: pequeño guardián de piedra pulida, ojos expresivos y alas con nervaduras.
  const stone=mat(0x526c86),stoneLight=mat(0x91b4cf),pale=mat(0xd8e7e9),wing=mat(0x789bb8),wingLight=mat(0xb5d5e8),eye=glow(0x53e8ef),iris=mat(0x167a96),claw=mat(0xf1d08a),rune=glow(0x82f7ff);
  const wm=wing.clone();wm.side=THREE.DoubleSide;const w2=wingLight.clone();w2.side=THREE.DoubleSide;
  const shape=new THREE.Shape();shape.moveTo(0,0);shape.quadraticCurveTo(.16,.48,.54,.78);shape.quadraticCurveTo(.82,1.04,.98,.72);shape.quadraticCurveTo(1.08,.51,1.02,.3);shape.lineTo(.62,.39);shape.quadraticCurveTo(.42,.2,.3,-.12);shape.lineTo(0,0);
  const wingGeo=new THREE.ShapeGeometry(shape);
  for(const d of [-1,1]){
   const wingMesh=put(g,wingGeo,wm,d*.27,.76,-.34,0,[d*.92,.82,1]);flappers.push({mesh:wingMesh,side:d,base:wingMesh.rotation.z});
   // nervaduras y plumas superpuestas dan volumen sin recargar la silueta
   rod(g,new THREE.Vector3(d*.3,.83,-.29),new THREE.Vector3(d*.88,1.55,-.29),.018,gold);
   for(let k=0;k<3;k++)put(g,S(.105),w2,d*(.48+k*.15),.91+k*.14,-.27, d*.35,[.72,1.75,.25],true);
   put(g,S(.19),stoneLight,d*.48,1.28,-.01,0,[1.25,.75,.8]);
   put(g,Y(.105,.13,.39,16),stone,d*.25,.31,.02,-d*.1);
   put(g,S(.12),stoneLight,d*.25,.13,.11,0,[1.2,.7,1]);
   put(g,C(.07,.18,10),claw,d*.25,.045,.2,Math.PI, [1,1.2,1]);
   put(g,S(.19),stoneLight,d*.39,1.05,.05,0,[1.2,.9,.95]);
  }
  put(g,S(.4),stone,0,.72,0,0,[1.02,1.12,.83]);
  put(g,Y(.34,.39,.18,24),gold,0,.65,.27);
  put(g,S(.37),stoneLight,0,1.35,.08,0,[1,.98,.8]);
  put(g,S(.275),pale,0,1.32,.27,0,[1.08,.82,.38]);
  // ojos con iris, pupila y reflejo para evitar una cara plana
  for(const d of [-1,1]){
   put(g,S(.105),white,d*.112,1.39,.51,0,[1.12,1,.48],true);
   put(g,S(.071),eye,d*.112,1.39,.55,0,[1,1,.48],true);
   put(g,S(.037),iris,d*.112,1.39,.579,0,[1,1,.5],true);
   put(g,S(.018),white,d*.095,1.422,.598,0,[1,1,.5],true);
   put(g,C(.105,.26,12),stone,d*.225,1.68,-.02,-d*.46);
   put(g,S(.055),gold,d*.225,1.57,.08,0,[1,.7,1],true);
   put(g,Y(.115,.13,.42,16),stone,d*.27,.26,0,-d*.09);
   put(g,C(.09,.17,8),claw,d*.27,.035,.14,Math.PI);
  }
  put(g,C(.075,.15,8),gold,0,1.18,.53,Math.PI/2);
  put(g,new THREE.TorusGeometry(.095,.014,7,22,Math.PI),dark,0,1.12,.535,Math.PI);
  put(g,new THREE.TorusGeometry(.32,.034,8,32),gold,0,.75,.31);
  put(g,new THREE.OctahedronGeometry(.13,1),rune,0,.75,.37,0,[1,1.25,.55],true);
  // pequeñas placas de hombro y grebas de piedra tallada
  for(const d of [-1,1]){
   put(g,S(.2),stone,d*.42,1.04,-.01,0,[1.2,.8,.9]);
   put(g,S(.13),gold,d*.25,.3,.15,0,[1,.8,.5],true);
  }
  for(let k=0;k<3;k++)put(g,S(.045),goldLight,(k-1)*.12,.94,.345,0,[1,.6,.35],true);
  // pequeñas marcas rúnicas en los bordes de las alas
  for(const d of [-1,1])for(let k=0;k<2;k++)put(g,new THREE.OctahedronGeometry(.045,0),rune,d*(.57+k*.14),1.12+k*.19,-.23,0,[1,1.5,.5],true);
  // Cresta tallada, placas dorsales y plumas de vuelo escalonadas.
  for(let k=0;k<3;k++)put(g,C(.075-k*.012,.25-k*.025,10),stoneLight,(k-1)*.12,1.72+k*.015,-.12,Math.PI,[1,1,.65],true);
  put(g,S(.22),stone,0,.98,-.31,0,[1,.8,.45]);
  put(g,new THREE.TorusGeometry(.19,.018,7,28),gold,0,.99,-.51,0,[1,1,.45],true);
  for(const d of [-1,1])for(let k=0;k<4;k++){
   const feather=put(g,C(.065,.34,8),k%2?wingLight:wing,d*(.56+k*.105),.88+k*.13,-.34,-d*.42,[.72,1,.35],true);
   feather.rotation.x=-.16;
  }
  for(let k=0;k<3;k++)put(g,new THREE.OctahedronGeometry(.035,1),goldLight,(k-1)*.1,.78,.35,0,[1,1.3,.5],true);
  outline(g,.012);
 }else if(variant===1){
  // GRIMORIO: libro encantado con encuadernación repujada, páginas y alas de papel.
  const cover=mat(0x49345f),coverLight=mat(0x76558f),pages=mat(0xffedc9),pageShade=mat(0xb99b70),ink=mat(0x493a50),wing=mat(0xe8d8ad),eye=glow(0x8cf5d6),eyeDark=mat(0x216d69),ribbon=mat(0xb74459);
  const wm=wing.clone();wm.side=THREE.DoubleSide;
  const coverShape=new THREE.Shape();coverShape.moveTo(-.41,-.56);coverShape.quadraticCurveTo(-.47,-.56,-.47,-.48);coverShape.lineTo(-.47,.48);coverShape.quadraticCurveTo(-.47,.56,-.39,.56);coverShape.lineTo(.39,.56);coverShape.quadraticCurveTo(.47,.56,.47,.48);coverShape.lineTo(.47,-.48);coverShape.quadraticCurveTo(.47,-.56,.39,-.56);coverShape.closePath();const coverGeo=new THREE.ExtrudeGeometry(coverShape,{depth:.2,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.025,bevelThickness:.025,curveSegments:10});coverGeo.translate(0,0,-.1);put(g,coverGeo,cover,0,.9,-.02);
  put(g,new THREE.BoxGeometry(.77,.99,.14),pages,0,.9,.105);
  put(g,new THREE.BoxGeometry(.11,1.13,.22),gold,-.4,.9,.02);
  put(g,new THREE.BoxGeometry(.86,1.08,.045),gold,0,.9,.135);
  put(g,new THREE.BoxGeometry(.79,1.01,.055),coverLight,0,.9,.166);
  put(g,new THREE.BoxGeometry(.72,.93,.035),cover,0,.9,.2);
  // cantos metálicos y líneas de hojas visibles en los laterales
  for(const d of [-1,1])for(const y of [.43,1.36])put(g,new THREE.BoxGeometry(.13,.12,.045),gold,d*.37,y,.225,0,[1,1,.8],true);
  for(let k=0;k<5;k++)put(g,new THREE.BoxGeometry(.68,.012,.012),pageShade,0,.51+k*.055,.19,0,[1,1,1],true);
  // ojos grandes con expresión curiosa
  for(const d of [-1,1]){
   put(g,S(.115),pages,d*.16,1.03,.246,0,[1.08,1,.35],true);
   put(g,S(.078),eye,d*.16,1.03,.265,0,[1,1,.4],true);
   put(g,S(.041),eyeDark,d*.16,1.03,.288,0,[1,1,.4],true);
   put(g,S(.021),white,d*.14,1.064,.304,0,[1,1,.4],true);
   put(g,new THREE.BoxGeometry(.15,.025,.02),ink,d*.16,1.19,.255,-d*.18, null,true);
  }
  put(g,new THREE.TorusGeometry(.14,.025,8,30),gold,0,.72,.245);
  put(g,new THREE.OctahedronGeometry(.105,1),eye,0,.72,.275,0,[1,1.25,.6],true);
  // alas de pergamino con plumas escalonadas
  const wingShape=new THREE.Shape();wingShape.moveTo(0,0);wingShape.lineTo(.18,.2);wingShape.lineTo(.54,.68);wingShape.lineTo(.88,.86);wingShape.lineTo(.72,.48);wingShape.lineTo(.94,.12);wingShape.lineTo(.48,.28);wingShape.lineTo(.16,-.08);wingShape.lineTo(0,0);
  const wg=new THREE.ShapeGeometry(wingShape);
  for(const d of [-1,1]){
   const wingMesh=put(g,wg,wm,d*.43,.98,-.1,0,[d*.9,.82,1]);flappers.push({mesh:wingMesh,side:d,base:wingMesh.rotation.z});
   for(let k=0;k<3;k++)put(g,C(.075,.32,5),wing,d*(.55+k*.1),.96+k*.13,-.06,-d*.55,[.7,1,.22],true);
   put(g,S(.12),gold,d*.48,.94,-.05,0,[1,.8,.5],true);
  }
  // cinta marcadora y pequeños herrajes del lomo
  put(g,new THREE.BoxGeometry(.12,.36,.045),ribbon,.28,.38,.19,.12);
  put(g,C(.055,.2,8),gold,.28,.19,.2,Math.PI);
  put(g,new THREE.TorusGeometry(.42,.018,6,28),eye,0,.9,-.18,Math.PI/2, null,true);
  for(let k=0;k<3;k++)put(g,new THREE.OctahedronGeometry(.045),goldLight,Math.cos(k*2.1)*.49,1.48+Math.sin(k*2.1)*.13,.02,0,[1,1.4,.7],true);
  // Repusado de la tapa, nervaduras del lomo y páginas encantadas en capas.
  for(let k=0;k<4;k++)put(g,new THREE.CylinderGeometry(.012,.012,.82,8),gold,-.18+k*.12,.9,.235,0,[1,1,1],true);
  for(const d of [-1,1]){
   put(g,new THREE.TorusGeometry(.12,.012,6,24),gold,d*.3,.9,.235,0,[1,1,.32],true);
   put(g,new THREE.OctahedronGeometry(.045,1),eye,d*.31,.9,.258,0,[1,1.3,.4],true);
  }
  for(let k=0;k<3;k++)put(g,new THREE.BoxGeometry(.68,.018,.018),goldLight,0,.58+k*.085,.235,0,[1,1,1],true);
  outline(g,.011);
 }else{
  // LECHUZA: familiar nocturna de plumaje suave, máscara facial y ojos de cristal.
  const feather=mat(0x5c506f),featherLight=mat(0x9387a9),cream=mat(0xf2dfbf),cream2=mat(0xd9c4a2),amber=mat(0xffbd5b),iris=mat(0x8d4f28),pupil=mat(0x211b29),wing=mat(0x51435f),beak=mat(0xe69b48);
  put(g,S(.43),feather,0,.78,0,0,[1.05,1.16,.82]);
  put(g,S(.34),featherLight,0,1.34,.03,0,[1,.95,.78]);
  put(g,S(.285),cream,0,1.34,.23,0,[1.05,.9,.4]);
  // dos discos faciales, aros de plumas y ojos de gran tamaño
  for(const d of [-1,1]){
   put(g,new THREE.TorusGeometry(.145,.027,8,28),cream2,d*.135,1.37,.42,0,[1,.95,.75]);
   put(g,S(.108),amber,d*.135,1.37,.435,0,[1,1,.42]);
   put(g,S(.073),iris,d*.135,1.37,.468,0,[1,1,.42]);
   put(g,S(.039),pupil,d*.135,1.37,.493,0,[1,1,.42],true);
   put(g,S(.022),white,d*.112,1.405,.511,0,[1,1,.4],true);
   const wingMesh=put(g,S(.25),wing,d*.37,.79,-.04,-d*.22,[.63,1.3,.5]);flappers.push({mesh:wingMesh,side:d,base:wingMesh.rotation.z});
   // plumas superpuestas en las alas
   for(let k=0;k<3;k++)put(g,S(.105),featherLight,d*(.38+k*.075),.62+k*.16,.12,-d*.18,[.62,1.35,.42],true);
   put(g,C(.13,.28,10),feather,d*.22,1.68,-.03,-d*.28);
   put(g,C(.045,.16,8),amber,d*.17,.2,.1,Math.PI);
  }
  put(g,C(.105,.2,8),beak,0,1.17,.48,Math.PI);
  put(g,new THREE.TorusGeometry(.31,.034,8,30),gold,0,.55,.2,0,[1,.72,1]);
  put(g,S(.16),cream2,0,.9,.28,0,[1.05,1.15,.35],true);
  // plumas del pecho como pequeñas escamas ordenadas
  for(let row=0;row<2;row++)for(let col=-1;col<=1;col++)put(g,S(.075),row?cream:cream2,col*.13,.82-row*.13,.315,0,[.78,1.4,.34],true);
  // cola en abanico y cejas suaves
  for(let k=-1;k<=1;k++)put(g,C(.075,.34,8),featherLight,k*.13,.23,-.22, k*.22,[.8,1,.7]);
  for(const d of [-1,1])put(g,S(.09),cream2,d*.135,1.52,.38,-d*.22,[1.6,.42,.35],true);
  // Corona de plumas finas, pecho en capas y dedos de las patas.
  for(const d of [-1,1])for(let k=0;k<4;k++)put(g,C(.045,.22,8),k%2?featherLight:feather,d*(.28+k*.035),1.64-k*.12,-.05,-d*.22,[.75,1,.65],true);
  for(let row=0;row<3;row++)for(let col=-2;col<=2;col++){
   const plume=put(g,S(.057),row%2?cream:cream2,col*.095,.98-row*.12,.315,0,[.72,1.48,.32],true);
   plume.rotation.z=col*.08;
  }
  for(const d of [-1,1])for(let k=-1;k<=1;k++)put(g,C(.032,.15,7),amber,d*.22+k*.055,.09,.16,Math.PI,[.85,1,.8],true);
  outline(g,.011);
 }
 g.userData.flappers=flappers;
 return g;
}
function makeAcademyGuardian(){return makeAcademyCreature(0,true);}
function makeElfSentinel(){
 const g=new THREE.Group();
 const skin=mat(0xf2dcc6),skinShade=mat(0xc79782),armor=mat(0x2f765f),armorMid=mat(0x459978),armorLight=mat(0x8bd5b2),dark=mat(0x203e38),golden=mat(0xe7ca82),hair=mat(0x30243d),hairLight=mat(0x765879),white=mat(0xfff6e7);
 const eye=new THREE.MeshBasicMaterial({color:0x70f5d1}),iris=new THREE.MeshBasicMaterial({color:0x2bbd9f}),gem=new THREE.MeshBasicMaterial({color:0x9bfff0});
 const put=(geo,m,x,y,z,rot=[0,0,0],scale=[1,1,1],detail=false)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(...rot);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;if(detail)o.userData.noInk=true;g.add(o);return o;};
 const S=(r,w=28,h=20)=>new THREE.SphereGeometry(r,w,h),Y=(a,b,h,n=24)=>new THREE.CylinderGeometry(a,b,h,n),C=(r,h,n=16)=>new THREE.ConeGeometry(r,h,n),B=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
 // Piernas esbeltas, botas altas y grebas articuladas.
 for(const d of [-1,1]){
  put(Y(.085,.075,.64,20),dark,d*.135,.42,0);
  put(Y(.105,.11,.24,20),golden,d*.135,.24,.025);
  put(S(.12),armorMid,d*.135,.08,.1,[0,0,0],[1,.62,1.35]);
  put(C(.115,.22,9),armor,d*.135,.12,.03,[0,0,Math.PI],[1,.8,1]);
  put(B(.13,.055,.035),golden,d*.135,.48,.105,[0,0,0],[1,.65,1],true);
 }
 // Túnica de viaje con paneles superpuestos y bordes dorados.
 const robeProfile=[new THREE.Vector2(.19,.12),new THREE.Vector2(.25,.22),new THREE.Vector2(.31,.62),new THREE.Vector2(.28,1.02),new THREE.Vector2(.32,1.26)];
 put(new THREE.LatheGeometry(robeProfile,40),armor,0,.12,0);
 put(Y(.26,.24,.18,32),dark,0,1.13,0);
 put(Y(.275,.275,.045,36),golden,0,1.12,0);
 for(const d of [-1,1]){
  put(B(.105,.72,.028),armorLight,d*.13,.7,.25,[0,0,-d*.08],[1,1,1],true);
  put(B(.018,.75,.02),golden,d*.245,.7,.238,[0,0,-d*.06],[1,1,1],true);
 }
 // Pechera anatómica, hombreras de hoja y cristal de poder.
 put(S(.275),armorMid,0,1.28,.14,[0,0,0],[1.02,1.12,.58]);
 put(S(.205),armorLight,0,1.31,.215,[0,0,0],[1,.92,.42],true);
 put(new THREE.OctahedronGeometry(.12,2),gem,0,1.28,.38,[0,0,0],[.8,1.28,.58],true);
 put(new THREE.TorusGeometry(.155,.018,8,32),golden,0,1.28,.39,[Math.PI/2,0,0],[1,1,.42],true);
 for(const d of [-1,1]){
  put(C(.19,.35,8),armorLight,d*.37,1.36,.015,[0,0,-d*.52],[1,.8,.62]);
  put(C(.09,.21,8),golden,d*.43,1.48,.055,[0,0,-d*.55],[.9,1,.7],true);
  put(Y(.065,.075,.36,16),armor,d*.43,.98,0,[0,0,-d*.12]);
  put(Y(.085,.09,.09,16),golden,d*.43,.79,.015);
  put(S(.075),skin,d*.43,.68,.07,[0,0,0],[1,.82,.8]);
 }
 // Cuello y rostro estilizado, ojos detallados y orejas largas.
 put(Y(.075,.09,.16,20),skin,0,1.52,0);
 put(S(.19),skin,0,1.73,.015,[0,0,0],[.9,1.14,.82]);
 for(const d of [-1,1]){
  put(C(.055,.47,10),skin,d*.245,1.75,0,[0,0,-d*1.18],[.72,1,.55]);
  put(S(.045),skinShade,d*.075,1.75,.147,[0,0,0],[1,.85,.45],true);
  put(S(.047),white,d*.073,1.77,.165,[0,0,0],[1.05,1,.42],true);
  put(S(.029),iris,d*.073,1.77,.187,[0,0,0],[1,1,.42],true);
  put(S(.014),eye,d*.066,1.785,.204,[0,0,0],[1,1,.4],true);
  put(B(.09,.018,.018),hair,d*.074,1.824,.153,[0,0,d*.12],[1,1,1],true);
  put(S(.025),skinShade,d*.18,1.69,.112,[0,0,0],[1,.9,.5],true);
 }
 put(C(.026,.07,10),skinShade,0,1.68,.18,[Math.PI/2,0,0],[1,1,.7],true);
 put(B(.06,.012,.012),dark,0,1.625,.17,[0,0,0],[1,1,1],true);
 // Cabello largo y sedoso, flequillo, trenzas laterales y corona vegetal.
 put(S(.205),hair,0,1.87,-.04,[0,0,0],[1.08,.78,.9]);
 for(let k=0;k<9;k++){
  const d=(k-4)/4,x=d*.145;
  put(C(.065,.68,12),k%3===0?hairLight:hair,x,1.49,-.115-Math.abs(d)*.035,[0,0,-d*.16],[.82,1,.78]);
 }
 for(let d of [-1,1]){
  put(C(.045,.42,10),hairLight,d*.22,1.57,.045,[0,0,-d*.25],[.9,1,.8]);
  for(let k=0;k<3;k++)put(S(.025),golden,d*(.22+k*.015),1.78-k*.12,.11,[0,0,0],[1,1,1],true);
 }
 for(let k=0;k<5;k++){
  const a=-Math.PI*.85+k*Math.PI*.425;
  put(C(.055,.28,8),armorLight,Math.cos(a)*.18,1.98+Math.sin(a)*.055,-.025,[0,0,-a*.7],[.7,1,.48]);
 }
 put(new THREE.TorusGeometry(.205,.022,8,40),golden,0,1.9,-.018,[Math.PI/2,0,0],[1,1,1],true);
 put(new THREE.OctahedronGeometry(.055,1),gem,0,1.98,.18,[0,0,0],[.8,1.3,.6],true);
 // Capa verde con silueta amplia y broche rúnico.
 const cape=new THREE.Group();cape.position.set(0,1.38,-.13);g.add(cape);
 const capeMat=armor.clone();capeMat.side=THREE.DoubleSide;
 const capeShape=new THREE.Shape();capeShape.moveTo(-.18,0);capeShape.quadraticCurveTo(-.44,-.45,-.48,-1.0);capeShape.lineTo(-.22,-.92);capeShape.lineTo(0,-1.08);capeShape.lineTo(.22,-.92);capeShape.lineTo(.48,-1.0);capeShape.quadraticCurveTo(.44,-.45,.18,0);capeShape.closePath();
 const capeMesh=new THREE.Mesh(new THREE.ShapeGeometry(capeShape,18),capeMat);capeMesh.position.set(0,.04,-.06);capeMesh.castShadow=true;cape.add(capeMesh);
 for(const d of [-1,1])put(B(.025,.72,.018),golden,d*.23,.72,-.045,[0,0,-d*.1],[1,1,1],true);
 put(new THREE.OctahedronGeometry(.085,1),gem,0,1.06,-.2,[0,0,0],[.8,1.25,.55],true);
 // Brazos, brazales, guantes y pequeños dedos.
 for(const d of [-1,1]){
  const arm=new THREE.Group();arm.position.set(d*.36,1.34,0);g.add(arm);
  const upper=new THREE.Mesh(Y(.085,.075,.36,18),armor);upper.position.y=-.15;upper.rotation.z=-d*.18;upper.castShadow=true;arm.add(upper);
  put(S(.095),armorLight,d*.39,1.02,.025,[0,0,0],[1,.9,.9]);
  put(Y(.075,.07,.25,16),golden,d*.39,.88,.04);
  put(S(.07),skin,d*.39,.74,.08,[0,0,0],[1,.8,.9]);
  for(let f=-1;f<=1;f++)put(C(.018,.13,7),skin,d*.39+f*.035,.66,.1,[0,0,f*.12],[1,1,1],true);
 }
 // Arco élfico elegante a la espalda; se evita interferir con el control del personaje.
 const bow=new THREE.Group();bow.position.set(.55,.82,-.1);g.add(bow);
 const bowMesh=new THREE.Mesh(new THREE.TorusGeometry(.34,.025,8,40,Math.PI),golden);bowMesh.rotation.x=Math.PI/2;bowMesh.position.set(0,0,0);bow.add(bowMesh);
 const string=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.68,6),white);string.rotation.z=Math.PI/2;bow.add(string);
 const bowGrip=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.16,10),dark);bowGrip.position.z=.015;bow.add(bowGrip);
 outline(g,.013);return g;
}
function makeNewFoe(t){
 const i=t-10,pal=[
  [0x8a6542,0xe7c979,0x88e3c2],[0x463b67,0xc9b9e8,0x91f4e4],[0x85cce8,0x547ea8,0xf5f7ff],[0x773c76,0xe9b75d,0x83e6d6],[0xb87939,0x60432e,0xf2d18b],
  [0x536878,0xd5b66f,0x9be5ed],[0x267b83,0xe7b2a2,0xb4f1d4],[0x524b45,0xc28a54,0xf4d99b],[0x66728f,0xe5e8fa,0xb99cff],[0x493c7d,0xe8d17c,0x91ebff]
 ][i];
 const a=mat(pal[0]),b=mat(pal[1]),c=mat(pal[2]),skin=mat(0xe9c6a7),white=mat(0xfff4df),dark=mat(0x202338),eye=new THREE.MeshBasicMaterial({color:0x172034}),iris=new THREE.MeshBasicMaterial({color:0x37c5bf});
 const g=new THREE.Group();
 const put=(geo,m,x,y,z,rot=[0,0,0],scale=[1,1,1],detail=false)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(...rot);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;if(detail)o.userData.noInk=true;g.add(o);return o;};
 const S=(r,w=22,h=16)=>new THREE.SphereGeometry(r,w,h),C=(r,h,n=10)=>new THREE.ConeGeometry(r,h,n),Y=(a,b,h,n=14)=>new THREE.CylinderGeometry(a,b,h,n),B=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
 // Brazos y piernas comunes, pero con botas/guantes propios de cada mundo.
 for(const d of [-1,1]){
  put(Y(.075,.085,.38,14),a,d*.34,.88,0,[0,0,-d*.13]);
  put(S(.095,16,12),skin,d*.35,.67,.06,[0,0,0],[1,.9,.9]);
  put(Y(.1,.11,.3,14),b,d*.14,.22,.02);
  put(S(.12,16,12),dark,d*.14,.075,.07,[0,0,0],[1,.62,1.4]);
  put(B(.1,.045,.035),c,d*.34,.94,.08,[0,0,-d*.12],[1,1,1],true);
 }
 // Anatomía facial consistente: ojos con iris, reflejos y cejas, adaptada a cada silueta.
 const head=put(S(.245,28,20),skin,0,1.43,.055,[0,0,0],[1,.98,.82]);
 for(const d of [-1,1]){
  put(S(.056,18,14),white,d*.083,1.46,.236,[0,0,0],[1.05,1,.42],true);
  put(S(.033,16,12),iris,d*.083,1.46,.258,[0,0,0],[1,1,.42],true);
  put(S(.016,12,10),eye,d*.079,1.468,.276,[0,0,0],[1,1,.4],true);
  put(S(.012,10,8),white,d*.07,1.484,.286,[0,0,0],[1,1,.4],true);
  put(B(.105,.018,.018),dark,d*.083,1.525,.23,[0,0,-d*.12],[1,1,1],true);
 }
 put(S(.027,12,8),skin,0,1.39,.274,[0,0,0],[1,.8,.5],true);
 put(new THREE.TorusGeometry(.055,.009,6,16,Math.PI),dark,0,1.345,.267,[0,0,Math.PI],[1,1,1],true);
 const bodyGeos=[
  new THREE.CylinderGeometry(.25,.36,.82,12),new THREE.BoxGeometry(.58,.76,.36),new THREE.SphereGeometry(.38,24,18),new THREE.CylinderGeometry(.3,.22,.86,10),new THREE.DodecahedronGeometry(.4,1),
  new THREE.BoxGeometry(.48,.72,.4),new THREE.SphereGeometry(.4,24,18),new THREE.CylinderGeometry(.24,.4,.8,12),new THREE.OctahedronGeometry(.42,1),new THREE.CylinderGeometry(.22,.36,.9,10)
 ];
 const body=put(bodyGeos[i],a,0,.82,0);
 // Cinturón y medallón central de cada facción.
 const belt=put(new THREE.TorusGeometry(.29,.028,8,32),b,0,.72,.18,[Math.PI/2,0,0]);
 put(new THREE.OctahedronGeometry(.105,1),c,0,.82,.245,[0,0,0],[.8,1.2,.55],true);
 // Diez siluetas y accesorios únicos, con relieves, costuras y elementos tridimensionales.
 if(i===0){ // Guardián del reloj de cobre
  put(Y(.28,.3,.15,24),b,0,1.18,0);put(new THREE.TorusGeometry(.34,.045,10,32),c,0,1.17,.06,[Math.PI/2,0,0]);
  put(new THREE.CylinderGeometry(.19,.19,.12,12),gold,0,1.74,0);
  for(let k=0;k<8;k++){const an=k*Math.PI/4;put(C(.055,.17,6),b,Math.cos(an)*.24,1.74+Math.sin(an)*.24,0,[0,0,-an]);}
  put(new THREE.CircleGeometry(.12,24),eye,0,1.18,.17,[0,0,0],[1,1,1],true);
  put(S(.07),c,0,1.18,.195,[0,0,0],[1,1,.4],true);
 }else if(i===1){ // Bibliotecario de tinta
  put(new THREE.ConeGeometry(.42,.72,7),b,0,1.7,-.08,[Math.PI,0,0],[1,1,.75]);
  put(B(.58,.1,.07),c,0,1.92,-.08);put(B(.42,.36,.07),b,0,.86,.22,[0,0,0],[1,1,1]);
  for(let k=0;k<4;k++)put(B(.18,.012,.012),white,0,.73+k*.065,.263,[0,0,0],[1,1,1],true);
  for(const d of [-1,1])put(new THREE.OctahedronGeometry(.12),c,d*.5,1.02,-.12,[0,0,d*.2]);
 }else if(i===2){ // Espíritu de las islas flotantes
  put(S(.46,24,18),c,0,.88,-.14,[0,0,0],[1.55,.52,1.1]);
  const skyWingMat=c.clone();skyWingMat.side=THREE.DoubleSide;
  const skyWingShape=new THREE.Shape();skyWingShape.moveTo(0,0);skyWingShape.quadraticCurveTo(.35,.55,.86,.68);skyWingShape.lineTo(.58,.3);skyWingShape.lineTo(.95,.08);skyWingShape.lineTo(.35,-.08);skyWingShape.closePath();
  const skyWingGeo=new THREE.ShapeGeometry(skyWingShape,14);
  for(const d of [-1,1]){
   put(skyWingGeo,skyWingMat,d*.58,1.12,-.1,[0,0,-d*.12],[d,1,1]);
   for(let k=0;k<3;k++)put(C(.06,.32,7),b,d*(.48+k*.14),.95+k*.12,-.08,[0,0,-d*.45],[.7,1,.4]);
  }
  put(new THREE.OctahedronGeometry(.19,1),white,0,.88,.28,[0,0,0],[1,.8,.8],true);
 }else if(i===3){ // Bufón del carnaval lunar
  put(new THREE.ConeGeometry(.18,.53,6),b,-.17,1.83,0,[0,0,.35]);put(new THREE.ConeGeometry(.18,.53,6),c,.17,1.83,0,[0,0,-.35]);
  put(S(.07),gold,-.31,2.08,.02);put(S(.07),gold,.31,2.08,.02);
  put(new THREE.TorusGeometry(.27,.035,8,28),gold,0,.55,.12,[Math.PI/2,0,0]);
  put(B(.12,.42,.045),c,0,.86,.22,[0,0,0],[.35,1,1]);
  put(C(.065,.25,8),gold,0,1.21,.25,[Math.PI,0,0]);
 }else if(i===4){ // Escarabajo de las dunas de ámbar
  put(S(.43,24,18),b,0,.92,-.12,[0,0,0],[1.18,.85,1.25]);
  put(new THREE.SphereGeometry(.34,24,16,0,Math.PI*2,0,Math.PI/2),c,0,1.02,-.12,[0,0,0],[1.3,.8,1.25]);
  for(const d of [-1,1]){put(C(.08,.44,7),b,d*.24,1.63,.02,[0,0,-d*.65]);for(let k=0;k<2;k++)put(Y(.035,.045,.35,8),a,d*(.34+k*.12),.57-k*.12,0,[0,0,-d*.55]);}
  put(S(.12),gold,0,1.73,.05,[0,0,0],[1,.75,.8]);
 }else if(i===5){ // Autómata de engranajes
  put(B(.52,.18,.42),b,0,1.27,0);put(B(.27,.23,.24),c,0,1.73,.02);
  for(const d of [-1,1]){put(new THREE.TorusGeometry(.12,.035,8,20),gold,d*.18,1.73,.15,[Math.PI/2,0,0]);put(Y(.1,.12,.3,12),c,d*.4,1.25,0,[0,0,-d*.2]);}
  for(let k=0;k<6;k++){const an=k*Math.PI/3;put(S(.035),gold,Math.cos(an)*.22,1.27+Math.sin(an)*.09,.23,[0,0,0],[1,1,.4],true);}
  put(new THREE.BoxGeometry(.12,.04,.06),dark,0,1.74,.16);
 }else if(i===6){ // Explorador coralino
  put(S(.4,24,18),c,0,.88,-.1,[0,0,0],[1.12,1.02,1.15]);
  for(let k=0;k<5;k++){const x=(k-2)*.14;put(C(.07,.45+(k%2)*.18,7),b,x,1.55+(k%2)*.08,-.05,[0,0,(2-k)*.14],[.9,1,.7]);}
  for(const d of [-1,1]){put(C(.12,.42,6),c,d*.42,.96,-.02,[0,0,-d*.7],[.8,1,.5]);put(S(.13),b,d*.36,.55,.05,[0,0,0],[1,.6,1.2]);}
  put(new THREE.OctahedronGeometry(.14,1),white,0,.91,.29,[0,0,0],[1,.7,.6],true);
 }else if(i===7){ // Corsario del vendaval
  put(C(.35,.48,7),b,0,1.79,-.03,[0,0,0],[1.1,.8,.7]);put(B(.64,.08,.22),gold,0,1.63,-.02);
  put(C(.12,.28,7),c,.02,1.47,.22,[Math.PI/2,0,0],[1,1.4,.7]);
  for(const d of [-1,1]){put(C(.06,.42,7),b,d*.38,1.14,-.05,[0,0,-d*.5]);put(S(.08),gold,d*.42,.92,.02);}
  put(new THREE.TorusGeometry(.29,.025,6,28),c,0,.62,.12,[Math.PI/2,0,0]);
 }else if(i===8){ // Caballero del espejo
  put(new THREE.OctahedronGeometry(.48,1),c,0,.91,-.08,[0,0,0],[1,.95,.78]);
  put(new THREE.TorusGeometry(.28,.045,8,32),gold,0,1.73,0);
  for(let k=0;k<5;k++){const d=(k-2)*.17;put(new THREE.OctahedronGeometry(.11,0),white,d,1.95+Math.abs(d)*.2,-.05,[0,0,d],[.55,1.3,.4]);}
  put(B(.44,.62,.07),c,.48,.92,.22,[0,0,-.15],[1,1,.35]);put(new THREE.TorusGeometry(.18,.02,6,24),gold,.48,.92,.27,[Math.PI/2,0,0]);
 }else{ // Vigía astral de la lluvia estelar
  put(new THREE.ConeGeometry(.42,.72,8),b,0,1.68,0,[Math.PI,0,0]);
  put(new THREE.TorusGeometry(.38,.028,8,36),gold,0,1.7,0,[Math.PI/2,.2,0]);
  put(new THREE.OctahedronGeometry(.2,2),c,0,.98,.28,[0,0,0],[.8,1.3,.55]);
  for(let k=0;k<6;k++){const an=k*Math.PI/3;put(new THREE.OctahedronGeometry(.06,1),white,Math.cos(an)*.52,1.17+Math.sin(an)*.52,-.08,[0,0,an],[1,1,1],true);}
 }
 // Microdetalles de costura, sellos y articulaciones, aplicados sobre cada personaje.
 for(const d of [-1,1]){
  put(Y(.035,.035,.26,8),gold,d*.34,.91,.13,[0,0,-d*.15],[1,1,1],true);
  put(S(.045,12,8),c,d*.35,.66,.12,[0,0,0],[1,.8,.7],true);
 }
 const hem=put(new THREE.TorusGeometry(.26,.02,6,28),gold,0,.42,.02,[Math.PI/2,0,0]);
 outline(g,.014);return g;
}
function makeFlyingWizard(){
 const g=new THREE.Group(),robe=mat(0x211a3d),robeDeep=mat(0x130f29),robeLight=mat(0x493268),trim=mat(0xc4a0f0),face=mat(0x95849e),dark=mat(0x171426),golden=mat(0xd8ba75),silver=mat(0xaeb9d8),glowMat=new THREE.MeshBasicMaterial({color:0xa9eaff}),eye=new THREE.MeshBasicMaterial({color:0xe6c5ff}),red=new THREE.MeshBasicMaterial({color:0xff6c9f});
 const put=(geo,m,x,y,z,rot=[0,0,0],scale=[1,1,1],detail=false)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(...rot);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;if(detail)o.userData.noInk=true;g.add(o);return o;};
 const S=(r,w=24,h=18)=>new THREE.SphereGeometry(r,w,h),C=(r,h,n=12)=>new THREE.ConeGeometry(r,h,n),Y=(a,b,h,n=16)=>new THREE.CylinderGeometry(a,b,h,n),B=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
 // Manto flotante en capas, ribete metálico y paneles frontales.
 const robeGeo=new THREE.LatheGeometry([new THREE.Vector2(.12,.04),new THREE.Vector2(.24,.14),new THREE.Vector2(.39,.42),new THREE.Vector2(.34,.78),new THREE.Vector2(.28,1.16)],40);put(robeGeo,robe,0,.05,0);
 const inner=new THREE.LatheGeometry([new THREE.Vector2(.11,.08),new THREE.Vector2(.22,.18),new THREE.Vector2(.29,.45),new THREE.Vector2(.24,.92)],32);put(inner,robeDeep,0,.06,.015);
 put(new THREE.TorusGeometry(.34,.042,10,40),golden,0,.36,.02,[Math.PI/2,0,0]);
 for(const d of [-1,1]){
  put(B(.075,.78,.026),trim,d*.13,.57,.263,[0,0,-d*.06],[1,1,1],true);
  put(C(.07,.27,8),robeLight,d*.2,.28,.06,[0,0,-d*.3]);
 }
 // Collar de plumas y hombros con runas.
 for(let k=0;k<7;k++){const d=k-3;put(C(.085,.33,8),robeLight,d*.105,1.16,-.08,[0,0,d*.15],[.9,1,.7]);}
 for(const d of [-1,1]){
  put(S(.17,20,14),robeLight,d*.3,1.18,-.02,[0,0,0],[1.15,.75,.75]);
  put(new THREE.OctahedronGeometry(.075,1),golden,d*.34,1.22,.12,[0,0,d*.2],[1,.8,.55],true);
 }
 // Capucha envolvente, rostro oculto y máscara arcana.
 put(S(.25,28,20),dark,0,1.48,.04,[0,0,0],[1,.98,.78]);
 put(new THREE.LatheGeometry([new THREE.Vector2(.12,0),new THREE.Vector2(.28,.18),new THREE.Vector2(.32,.5),new THREE.Vector2(.24,.75)],32),robeLight,0,1.39,-.04,[0,0,0],[1,1,.9]);
 put(new THREE.SphereGeometry(.175,24,18),face,0,1.43,.22,[0,0,0],[1,.95,.3]);
 put(new THREE.TorusGeometry(.205,.025,8,32),golden,0,1.43,.28,[Math.PI/2,0,0],[1,1,.42],true);
 for(const d of [-1,1]){
  put(S(.066),eye,d*.083,1.46,.306,[0,0,0],[1,.55,.28],true);
  put(S(.022),glowMat,d*.083,1.46,.322,[0,0,0],[1,.65,.3],true);
  put(B(.105,.022,.018),dark,d*.083,1.535,.28,[0,0,-d*.14],[1,1,1],true);
  put(C(.055,.25,8),robe,d*.28,1.48,-.03,[0,0,-d*.65]);
 }
 put(C(.035,.12,8),golden,0,1.35,.34,[Math.PI/2,0,0],[1,1,.6],true);
 put(new THREE.TorusGeometry(.29,.035,8,36),golden,0,1.73,-.04,[Math.PI/2,0,0]);
 put(C(.28,.52,9),robeDeep,0,1.93,-.1,[0,0,0],[1,1,.8]);
 put(S(.06),red,0,1.98,.16,[0,0,0],[1,1,.4],true);
 // Brazos extendidos, mangas escalonadas y orbes de hechizo.
 for(const d of [-1,1]){
  const arm=new THREE.Group();arm.position.set(d*.34,1.05,0);arm.rotation.z=-d*.42;g.add(arm);
  const sleeve=new THREE.Mesh(Y(.1,.14,.58,18),robeLight);sleeve.position.set(d*.13,-.14,0);sleeve.rotation.z=-d*.45;sleeve.castShadow=true;arm.add(sleeve);
  const cuff=new THREE.Mesh(new THREE.TorusGeometry(.11,.025,8,24),golden);cuff.position.set(d*.2,-.38,.02);cuff.rotation.x=Math.PI/2;arm.add(cuff);
  put(S(.09),face,d*.58,.77,.06,[0,0,0],[1,.9,.9]);
  put(S(.135),glowMat,d*.72,.72,.16,[0,0,0],[1,1,.85]);
  for(let k=0;k<3;k++)put(C(.04,.2,8),trim,d*(.6+k*.08),.88+k*.1,-.05,[0,0,-d*.7],[.8,1,.8]);
  for(let k=0;k<3;k++)put(S(.025),golden,d*(.62+k*.055),.69+k*.035,.27,[0,0,0],[1,1,.5],true);
 }
 // Dos alas de sombra / faldones laterales con ribetes brillantes.
 const wingShape=new THREE.Shape();wingShape.moveTo(0,0);wingShape.quadraticCurveTo(.22,.48,.84,.67);wingShape.lineTo(.68,.34);wingShape.lineTo(1.08,.08);wingShape.lineTo(.48,-.12);wingShape.lineTo(.12,-.08);wingShape.closePath();
 const wingGeo=new THREE.ShapeGeometry(wingShape,14),wingMat=robeLight.clone();wingMat.side=THREE.DoubleSide;
 for(const d of [-1,1]){
  const w=put(wingGeo,wingMat,d*.35,.91,-.24,[0,0,-d*.13],[d*.94,.88,1]);
  const edge=put(new THREE.TorusGeometry(.42,.012,6,28,Math.PI),trim,d*.65,1.12,-.2,[0,0,-d*.6],[1,.8,1],true);
  for(let k=0;k<4;k++)put(C(.04,.24,7),robe,d*(.48+k*.12),.87+k*.11,-.18,[0,0,-d*.5],[.8,1,.7]);
 }
 // Bastón suspendido, cristal facetado y runas orbitales.
 put(Y(.024,.034,1.12,14),golden,.91,.85,-.08,[0,0,-.18]);
 put(new THREE.OctahedronGeometry(.17,2),glowMat,.82,1.48,-.08,[0,0,0],[.9,1.25,.7]);
 put(new THREE.TorusGeometry(.22,.018,8,32),trim,.82,1.48,-.08,[Math.PI/2,0,0]);
 for(let k=0;k<5;k++){
  const a=k*Math.PI*2/5;put(new THREE.OctahedronGeometry(.045,1),golden,.82+Math.cos(a)*.36,1.48+Math.sin(a)*.36,-.08,[0,0,a],[1,1.25,.6],true);
 }
 // Halo posterior para separar la silueta del fondo.
 const halo=put(new THREE.TorusGeometry(.55,.028,8,48),glowMat,0,1.58,-.34,[.25,0,0]);
 for(let k=0;k<6;k++){const a=k*Math.PI/3;put(new THREE.OctahedronGeometry(.055),golden,Math.cos(a)*.58,1.58+Math.sin(a)*.58,-.36,[0,0,a],[1,1.2,.8]);}
 outline(g,.012);return g;
}
function makeFinalBoss(){
 const g=new THREE.Group(),robe=mat(0x151329),robeMid=mat(0x292448),armor=mat(0x3b365e),armorLight=mat(0x77709e),golden=mat(0xd7b45f),face=mat(0x85718d),dark=mat(0x080a16),magic=new THREE.MeshBasicMaterial({color:0x9a75ff}),ice=new THREE.MeshBasicMaterial({color:0x8df0ff});
 const put=(geo,m,x,y,z,rz=0,sc=null)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;if(sc)o.scale.set(...sc);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
 // Vestiduras en capas: túnica interior, manto exterior y faldones angulares.
 const inner=new THREE.LatheGeometry([new THREE.Vector2(.26,.1),new THREE.Vector2(.44,.3),new THREE.Vector2(.55,1.5),new THREE.Vector2(.46,3.45),new THREE.Vector2(.58,3.8)],40);put(inner,robeMid,0,.12,0);
 const outer=new THREE.LatheGeometry([new THREE.Vector2(.48,.08),new THREE.Vector2(.76,.35),new THREE.Vector2(1.02,1.25),new THREE.Vector2(.86,2.55),new THREE.Vector2(.55,3.8)],48);put(outer,robe,0,.1,-.02);
 put(new THREE.TorusGeometry(.88,.09,12,56),golden,0,.48,.02,0,[1,.38,1]);
 put(new THREE.TorusGeometry(.62,.045,10,48),armorLight,0,2.95,.04,0,[1,.35,1]);
 // Pectoral de obsidiana con núcleo mágico y filigrana.
 put(new THREE.SphereGeometry(.72,32,24),armor,0,3.05,.02,0,[.9,1,.72]);
 put(new THREE.OctahedronGeometry(.42,2),magic,0,3.05,.52,0,[.8,1.3,.5]);
 put(new THREE.TorusGeometry(.52,.035,10,48),golden,0,3.05,.48,0,[1,1,.3]);
 for(let k=0;k<5;k++)put(new THREE.OctahedronGeometry(.11),ice,Math.cos(k*1.256)*.75,2.3+Math.sin(k*1.256)*.45,.28);
 // Hombros colosales con capas de placas y pinchos curvos.
 for(const d of [-1,1]){
  put(new THREE.SphereGeometry(.58,28,20),armor,d*1.02,3.35,0,0,[1.25,.78,.9]);
  put(new THREE.TorusGeometry(.43,.075,10,32),golden,d*1.02,3.38,.22,0,[1,.8,.65]);
  for(let k=0;k<3;k++)put(new THREE.ConeGeometry(.17,.65,8),armorLight,d*(.72+k*.29),3.83-k*.14,-.02,-d*(.55+k*.12));
  // Brazos largos y manos enguantadas.
  put(new THREE.CylinderGeometry(.25,.38,1.55,20),robeMid,d*1.25,2.28,.02,-d*.16);
  put(new THREE.CylinderGeometry(.2,.24,.7,18),armor,d*1.48,1.42,.05,-d*.12);
  put(new THREE.SphereGeometry(.25,20,16),face,d*1.52,1.0,.13);
  for(let f=-1;f<=1;f++)put(new THREE.ConeGeometry(.055,.4,8),dark,d*(1.52+f*.13),.7,.18,f*.12);
  put(new THREE.TorusGeometry(.27,.035,8,28),golden,d*1.47,1.55,.12,0,[1,.55,1]);
 }
 // Rostro espectral: máscara, cejas, ojos y barba en placas superpuestas.
 put(new THREE.SphereGeometry(.62,32,24),face,0,4.35,.02,0,[1,.98,.78]);
 put(new THREE.SphereGeometry(.48,28,20),dark,0,4.49,.28,0,[1,.82,.36]);
 for(const d of [-1,1]){put(new THREE.TorusGeometry(.19,.045,10,32),golden,d*.23,4.45,.43,0,[1,.7,.35]);put(new THREE.SphereGeometry(.095,18,14),magic,d*.23,4.45,.46,0,[1,.65,.3]);put(new THREE.SphereGeometry(.04,12,10),ice,d*.23,4.45,.49,0,[1,.6,.3]);put(new THREE.ConeGeometry(.09,.32,8),armorLight,d*.25,4.78,.04,-d*.45);}
 put(new THREE.ConeGeometry(.11,.25,10),golden,0,4.17,.48,Math.PI);
 for(let k=0;k<5;k++)put(new THREE.ConeGeometry(.13,.52,8),armorLight,(k-2)*.16,3.84-Math.abs(k-2)*.06,.23,Math.PI);
 // Corona fracturada y halo dimensional.
 put(new THREE.TorusGeometry(.72,.09,12,48),golden,0,4.95,-.04,0,[1,.55,1]);
 for(let k=0;k<7;k++){const a=-Math.PI*.82+k*Math.PI*.27;put(new THREE.ConeGeometry(.12,.82,7),golden,Math.cos(a)*.7,5.2+Math.sin(a)*.48,-.06,-a*.32);}
 put(new THREE.TorusGeometry(1.65,.055,10,64),magic,0,3.2,-.35,0,[1,1,.55]);
 const halo=put(new THREE.TorusGeometry(2.15,.045,9,64),golden,0,3.75,-.4);halo.rotation.x=.9;
 const halo2=put(new THREE.TorusGeometry(1.35,.028,8,48),ice,0,4.1,-.42);halo2.rotation.y=.65;halo2.rotation.x=1.15;
 for(let k=0;k<8;k++){const a=k*Math.PI/4;put(new THREE.OctahedronGeometry(.16,1),k%2?magic:ice,Math.cos(a)*1.72,3.65+Math.sin(a)*1.72,-.4);}
 // Báculo monumental rematado en un prisma arcano.
 put(new THREE.CylinderGeometry(.07,.12,4.9,18),golden,2.05,2.25,-.18,-.08);
 put(new THREE.CylinderGeometry(.14,.18,.32,16),armorLight,2.05,4.55,-.18,-.08);
 put(new THREE.OctahedronGeometry(.58,2),magic,2.05,5.02,-.18);
 put(new THREE.TorusGeometry(.72,.045,10,48),ice,2.05,5.02,-.18,Math.PI/2);
 for(let k=0;k<4;k++)put(new THREE.OctahedronGeometry(.13),golden,2.05+Math.cos(k*Math.PI/2)*.78,5.02+Math.sin(k*Math.PI/2)*.78,-.18);
 outline(g,.018);return g;
}
function makeFoe(t){if(t===0)return makeAcademyCreature(0);if(t===4)return makeElfSentinel();if(t===20)return makeFlyingWizard();if(t>=10)return makeNewFoe(t);if([1,2,3,6,8,9].includes(t)){const g=rig(t);g.scale.set(.95,t===3?1.08:1.12,.95);return g;}const g=shaped(t);g.scale.set(.88,1.14,.9);return g;}
// 12 enemigos por ciclo; espaciado calibrado para +30% por nivel de 360m.
const FOE_COUNT=12,FOE_RECYCLE_DISTANCE=145*1.2*FOE_COUNT/(9*1.3),FOE_SPACING=FOE_RECYCLE_DISTANCE/FOE_COUNT;
const foes=[];for(let i=0;i<FOE_COUNT;i++){const g=new THREE.Group();for(let t=0;t<21;t++)g.add(new THREE.Group());g.position.set(0,0,-15-i*FOE_SPACING);Object.assign(g.userData,{foe:true,hp:1,x:(i%3-1)*1.4,p:i*2,assaultEligible:i%2===0,recycleDistance:FOE_RECYCLE_DISTANCE});scene.add(g);foes.push(g);scenery.push(g);}
const potion=new THREE.Group();{const red=mat(0xff2d55),glass=mat(0xdffaff),cork=mat(0x9a5a2e);for(const [geo,m,y] of [[new THREE.SphereGeometry(.27,16,12),red,0],[new THREE.CylinderGeometry(.09,.09,.22),glass,.33],[new THREE.CylinderGeometry(.11,.11,.09),cork,.48]]){const o=new THREE.Mesh(geo,m);o.position.y=y;potion.add(o);}outline(potion,.035);}potion.visible=false;scene.add(potion);
const spells=[],spellGeo=new THREE.SphereGeometry(.17,24,16),spellMat=new THREE.MeshBasicMaterial({color:0x7ff9ff});
const hostileSpells=[],hostileGeo=new THREE.SphereGeometry(.19,16,12),hostileMat=new THREE.MeshBasicMaterial({color:0xff2bd6});
const boneProjectiles=[];
const boneMaterial=new THREE.MeshStandardMaterial({color:0xf0e6cf,roughness:.86});
const boneShaftGeometry=new THREE.CylinderGeometry(.045,.045,.42,8);
const boneEndGeometry=new THREE.SphereGeometry(.095,10,8);
let darkWizardHits=0,lastDarkWizardHit=0;
const bossNames=['Guardián de la Mazmorra','Caballero Maldito','Titán de Escarcha','Dragón Carmesí','Centinela del Bosque Élfico','Archimago Umbrío','Rey de los Duendes','Galletón Supremo','Señor de las Brasas','Madre de las Zarzas','Maestro del Reloj','Bibliotecario de Tinta','Mantarraya de las Nubes','Maestro de Ceremonias','Escorpión de Ámbar','Coloso Mecánico','Oráculo Coralino','Capitán del Vendaval','Doble del Espejo','Astrónomo Estelar','EL GRAN MAGO DEL VACÍO'];
bossNames[2]='Rey Enano de Escarcha';bossNames[3]='Gigante de Hielo';bossNames[4]='Rey Esqueleto';bossNames[5]='Capitán Esqueleto';
const boss=new THREE.Group();for(let t=0;t<21;t++){const b=new THREE.Group();boss.add(b);}
function build(t){if(boss.children[t].children.length)return;foes.forEach((f,i)=>f.children[t].add(t===0?makeAcademyCreature(i%3):makeFoe(t)));const b=boss.children[t];if(t===20){const model=makeFinalBoss();b.add(model);return;}const model=t===0?makeAcademyGuardian():makeFoe(t);if(t===0){b.add(model);return;}const crown=new THREE.Mesh(new THREE.CylinderGeometry(.24,.18,.18,6,1,true),new THREE.MeshBasicMaterial({color:0xffd21f,side:THREE.DoubleSide}));crown.position.set(0,[1.65,1.75,1.75,1.95,1.95,2.15,1.65,1.85,1.9,2.2][t]||2,0);b.add(model,crown);}boss.scale.setScalar(1.3);boss.visible=false;scene.add(boss);
const finalMinions=[];for(let i=0;i<3;i++){const m=makeFlyingWizard();m.visible=false;scene.add(m);finalMinions.push({m,phase:i*2.1,shotAt:0});}
const finalProjectiles=[];const finalRockGeo=new THREE.IcosahedronGeometry(.42,1),finalRockMat=mat(0x8b766c);let finalAttackAt=0;
let arenaZ=0,bossOn=false,bossDead=false,bossHp=0,bossT=0,bossIntroTimer=0,bossIntroElapsed=0,bossDying=false,bossDeathTimer=0,bossDeathPosition=new THREE.Vector3();
const flyGeo=new THREE.SphereGeometry(.035,6,5),flyMat=new THREE.MeshBasicMaterial({color:0xfff6a0}),flies=new THREE.Group();scene.add(flies);
for(let i=0;i<60;i++){const f=new THREE.Mesh(flyGeo,flyMat);f.position.set((Math.random()-.5)*11,.4+Math.random()*3,-Math.random()*22+3);f.userData.y=f.position.y;flies.add(f);}
// Capa atmosférica: motas de luz con profundidad y movimiento independiente.
const moteCount=190,motePositions=new Float32Array(moteCount*3),moteSpeeds=new Float32Array(moteCount);for(let i=0;i<moteCount;i++){motePositions[i*3]=(Math.random()-.5)*13;motePositions[i*3+1]=Math.random()*5.5+.2;motePositions[i*3+2]=Math.random()*-38+8;moteSpeeds[i]=.35+Math.random()*.75;}const moteGeo=new THREE.BufferGeometry();moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));const moteMat=new THREE.PointsMaterial({color:0xd8fff0,size:.038,transparent:true,opacity:.68,depthWrite:false,sizeAttenuation:true,blending:THREE.AdditiveBlending});const motes=new THREE.Points(moteGeo,moteMat);motes.frustumCulled=false;scene.add(motes);
const wood=mat(0xd9a066),stone=mat(0x8c93a8),moss=mat(0x5fb04a);
logs.forEach(g=>{const stump=new THREE.Group(),rocks=new THREE.Group();g.add(stump,rocks);
 const put=(p,geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o;};
 put(stump,new THREE.CylinderGeometry(.34,.45,.42,12),bark,0,.21,0);put(stump,new THREE.CylinderGeometry(.3,.3,.03,12),wood,0,.43,0);for(const x of [-.45,.45])put(stump,new THREE.ConeGeometry(.14,.4,6),bark,x,.1,0).rotation.z=-x*3;
 for(const [x,r] of [[-.45,.3],[.05,.42],[.55,.25]]){put(rocks,new THREE.DodecahedronGeometry(r),stone,x,r*.6,0);put(rocks,new THREE.SphereGeometry(r*.6,10,6),moss,x,r*1.3,0).scale.y=.35;}
 outline(stump,.035);outline(rocks,.035);});
const glowTex=canvasTex(64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.25,'rgba(255,255,255,.7)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);});
function glow(color,size,parent){const o=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));o.scale.setScalar(size);parent.add(o);return o;}
function removeProjectile(o){if(!o)return;o.traverse(child=>{if(child.isSprite&&child.material)child.material.dispose();});if(o.parent)o.parent.remove(o);}
const powerPotionTemplate=new THREE.Group();
{
 const bottle=mat(0xb9a0ff),liquid=mat(0x9b45ff),cork=mat(0x80502f),metal=mat(0xffd76a);bottle.transparent=true;bottle.opacity=.36;bottle.depthWrite=false;
 const body=new THREE.Mesh(new THREE.SphereGeometry(.29,32,24),bottle);body.scale.set(.82,1.05,.72);body.position.y=.03;powerPotionTemplate.add(body);
 const fill=new THREE.Mesh(new THREE.SphereGeometry(.235,28,20),liquid);fill.scale.set(.84,.78,.72);fill.position.y=-.055;powerPotionTemplate.add(fill);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.105,.13,.2,20),bottle);neck.position.y=.31;powerPotionTemplate.add(neck);
 const stopper=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.14,16),cork);stopper.position.y=.48;powerPotionTemplate.add(stopper);
 const band=new THREE.Mesh(new THREE.TorusGeometry(.235,.022,8,32),metal);band.rotation.x=Math.PI/2;band.position.y=.12;powerPotionTemplate.add(band);
 const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.105,1),metal);gem.position.set(0,.03,.225);gem.scale.set(.8,1.25,.5);powerPotionTemplate.add(gem);
 outline(powerPotionTemplate,.025);glow(0xb98aff,1.25,powerPotionTemplate);
}
const powerPotionDrops=[];
function dropPowerPotion(position){const p=powerPotionTemplate.clone(true);p.position.copy(position);p.position.y+=1.5;p.userData.drop=true;p.visible=true;scene.add(p);powerPotionDrops.push(p);}
const fx=[];function flash(pos,color,size,life,grow=0){const o=glow(color,size,scene);o.position.copy(pos);fx.push({o,life,max:life,grow});}
flies.children.forEach(f=>glow(0xfff2a0,.14,f));glow(0x6ff7ff,.9,potion);
const orb=new THREE.Mesh(new THREE.SphereGeometry(1.15,24,16),new THREE.MeshBasicMaterial({color:0xdfe6ff,fog:false}));orb.position.set(8,13,-55);sky.add(orb);glow(0x9fb8ff,5,orb).material.fog=false;
const tuftMat=mat(0x4fbf4a),tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(.07,.32,4),tuftMat,900),dummy=new THREE.Object3D();
for(let i=0;i<300;i++){const x=(i%2?1:-1)*(3.3+Math.random()*7),z=-Math.random()*30,h=.6+Math.random();for(let k=0;k<3;k++){dummy.position.set(x,.1*h,z-k*30+30);dummy.scale.set(1,h,1);dummy.rotation.z=(Math.random()-.5)*.5;dummy.updateMatrix();tufts.setMatrixAt(i*3+k,dummy.matrix);}}
tufts.frustumCulled=false;scene.add(tufts);

// Muros laterales temáticos: cada nivel tiene su propia arquitectura y paleta.
const sideWallSegments=[];
const wallPalettes=[
 [0x77736b,0xaaa18e,0x403d3a],[0x342b45,0x665078,0x211b30],[0x8bb7d2,0xdaf3ff,0x527b9a],
 [0x3e2523,0x8d3b27,0x1c1113],[0x356c59,0x91c9a0,0x21483d],[0x302644,0x7654a0,0x171322],
 [0x657044,0x9aa36a,0x3a452e],[0x9c5b4b,0xf1c9a0,0x704039],[0x421c1e,0x9b3020,0x1b0a0b],
 [0x4d3d35,0xa18b70,0x29221e],[0x426d83,0x9bc6d2,0x263e50],[0x4b3b62,0xa38ac4,0x251d35],
 [0x426b42,0xa1c57b,0x273d2b],[0x76634a,0xc6a46b,0x403323],[0x6e4c72,0xc29acb,0x392542],
 [0x496d78,0x9dcbd0,0x273f4a],[0x568e91,0xb4e2dc,0x2b5557],[0x735b3e,0xc39a62,0x3c2d22],
 [0x46546e,0x9aa7c7,0x252d43],[0x6c7180,0xc0c5ce,0x363b48],[0x30233f,0x9274d1,0x171125]
];
const wallMats=wallPalettes.map(p=>p.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9,metalness:.025})));
const wallGlow=new THREE.MeshStandardMaterial({color:0x9d83ff,emissive:0x5132a8,emissiveIntensity:.8,roughness:.3});
for(let i=0;i<12;i++){
 const segment=new THREE.Group();segment.position.z=8-i*14;
 const variants=[];
 for(let levelIndex=0;levelIndex<21;levelIndex++){
  const v=new THREE.Group(),m=wallMats[levelIndex],stone=levelIndex===2||levelIndex===10||levelIndex===15||levelIndex===18||levelIndex===19;
  for(const side of [-1,1]){
   const panel=new THREE.Mesh(new THREE.BoxGeometry(.42,4.6,13.8),m[0]);panel.position.set(side*3.48,2.25,0);panel.receiveShadow=true;v.add(panel);
   if(stone){
    for(let row=0;row<4;row++)for(let col=0;col<2;col++){const block=new THREE.Mesh(new THREE.BoxGeometry(.45,.82,6.5),m[(row+col)%2?1:0]);block.position.set(side*3.43,.55+row*1.05,(col-.5)*6.65+(row%2)*.35);block.castShadow=true;v.add(block);}
   }else{
    for(let k=0;k<5;k++){const rib=new THREE.Mesh(new THREE.BoxGeometry(.18,4.25,.22),m[1]);rib.position.set(side*3.22,.15,(k-2)*2.65);rib.castShadow=true;v.add(rib);}
   }
   const cap=new THREE.Mesh(new THREE.BoxGeometry(.62,.28,14.1),m[2]);cap.position.set(side*3.46,4.62,0);v.add(cap);
   if(levelIndex===1||levelIndex===5||levelIndex===20){
    for(let k=0;k<3;k++){const rune=new THREE.Mesh(new THREE.OctahedronGeometry(.16,0),wallGlow);rune.position.set(side*3.18,1.15+k*1.25,(k-1)*3.7);v.add(rune);}
   }
   if(levelIndex===3||levelIndex===8){for(let k=0;k<4;k++){const crack=new THREE.Mesh(new THREE.BoxGeometry(.035,1.1,.045),m[1]);crack.position.set(side*3.23,1.2,(k-1.5)*2.7);crack.rotation.z=(k%2?.28:-.22);v.add(crack);}}
  }
  variants.push(v);segment.add(v);
 }
 scene.add(segment);sideWallSegments.push(segment);scenery.push(segment);
}

const props=[],dead=mat(0x241530),water=new THREE.MeshBasicMaterial({color:0x5cff9a,transparent:true,opacity:.55}),ice=mat(0x9fe8ff),lava=new THREE.MeshBasicMaterial({color:0xff6a10}),basalt=mat(0x35181c),elfStone=mat(0x7bd6a2),wizardStone=mat(0x39245c),goblinWood=mat(0x8b5a2b),cookieMat=mat(0xb8753d),icing=mat(0xfff0d1);
for(let i=0;i<16;i++){const g=new THREE.Group(),v=Array.from({length:21},()=>{const q=new THREE.Group();g.add(q);return q;});
 const put=(p,geo,m,x,y,z,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;p.add(o);return o;};
 // Mundo 1 anterior: estructuras arcanas (se ocultan durante el piloto del Mazmorra de la Ciudadela).
 for(const d of [-1,1]){put(v[0],new THREE.CylinderGeometry(.2,.34,2.8,8),wizardStone,d*.72,1.4,0);put(v[0],new THREE.CylinderGeometry(.3,.22,.18,8),gold,d*.72,2.65,0);put(v[0],new THREE.ConeGeometry(.42,.72,6),elfStone,d*.72,3.38,0);put(v[0],new THREE.TorusGeometry(.42,.045,7,24),gold,d*.72,2.18,0);}
 put(v[0],new THREE.TorusGeometry(1.03,.09,10,40),elfStone,0,2.25,0);put(v[0],new THREE.OctahedronGeometry(.38,1),new THREE.MeshBasicMaterial({color:0x9cf5ff}),0,2.25,.12);for(let k=0;k<5;k++)put(v[0],new THREE.OctahedronGeometry(.14),new THREE.MeshBasicMaterial({color:k%2?0xffd77c:0x8feaff}),Math.cos(k*1.256)*1.2,1.45+Math.sin(k*1.256)*.75,.2);
 put(v[1],new THREE.CylinderGeometry(.06,.24,2.8,7),dead,0,1.4,0);for(const d of [-1,1])put(v[1],new THREE.CylinderGeometry(.03,.09,1.3,6),dead,d*.45,1.9+d*.3,0,-d*.9);put(v[1],new THREE.CircleGeometry(.9,28),water,0,.02,0).rotation.x=-Math.PI/2;
 for(const [x,h,r] of [[0,2.3,0],[-.45,1.4,.35],[.45,1.1,-.4]])put(v[2],new THREE.ConeGeometry(.28,h,6),ice,x,h/2,0,r);
 put(v[3],new THREE.ConeGeometry(.9,2.2,7),basalt,0,1.1,0);put(v[3],new THREE.ConeGeometry(.3,.55,7),lava,0,2,0);put(v[3],new THREE.CircleGeometry(1.3,28),lava,0,.015,0).rotation.x=-Math.PI/2;
 // Mundo 5: monolitos élficos y cristales luminosos.
 put(v[4],new THREE.CylinderGeometry(.12,.28,2.5,8),elfStone,0,1.25,0);put(v[4],new THREE.TorusGeometry(.55,.07,8,24),gold,0,2.15,0);for(let k=0;k<3;k++)put(v[4],new THREE.OctahedronGeometry(.22),ice,Math.cos(k*2.1)*.5,1.2+Math.sin(k*2.1)*.5,0).scale.y=2.2;
 // Mundo 6: obeliscos oscuros con runas violetas.
 put(v[5],new THREE.BoxGeometry(.7,2.6,.7),wizardStone,0,1.3,0);put(v[5],new THREE.ConeGeometry(.52,.7,4),dead,0,2.85,0);for(let k=0;k<3;k++)put(v[5],new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:0xc18aff}),0,.8+k*.55,.42);
 // Mundo 7: hongos y pequeñas casas de duendes.
 put(v[6],new THREE.BoxGeometry(1.2,.95,.9),goblinWood,0,.48,0);put(v[6],new THREE.ConeGeometry(.9,.8,7),roofCapMat,0,1.3,0);put(v[6],new THREE.BoxGeometry(.25,.5,.08),dead,0,.3,.48);for(let x of [-.42,.42])put(v[6],new THREE.SphereGeometry(.12,10,8),gold,x,.65,.48);
 // Mundo 8: columnas de galletita, glaseado y caramelos.
 put(v[7],new THREE.CylinderGeometry(.36,.42,1.65,10),cookieMat,0,.82,0);put(v[7],new THREE.ConeGeometry(.62,.7,8),icing,0,1.95,0);for(let k=0;k<4;k++)put(v[7],new THREE.SphereGeometry(.1,10,8),new THREE.MeshBasicMaterial({color:k%2?0xff477e:0x4bc7a5}),Math.cos(k*1.57)*.38,1.1,Math.sin(k*1.57)*.38);
 put(v[8],new THREE.CylinderGeometry(.3,.45,1.8,7),basalt,0,.9,0);put(v[8],new THREE.ConeGeometry(.3,.8,8),lava,0,2.1,0);
 put(v[9],new THREE.CylinderGeometry(.08,.2,2.4,7),dead,0,1.2,0);put(v[9],new THREE.TorusGeometry(.5,.07,6,16,4),dead,.3,2.3,0);put(v[9],new THREE.SphereGeometry(.45,16,12),wizardStone,-.5,.35,.3);put(v[9],new THREE.CircleGeometry(.36,20),water,-.5,.8,.3).rotation.x=-Math.PI/2;
 // Mundos 11–20: decorados originales, cada uno con silueta propia.
 put(v[10],new THREE.CylinderGeometry(.12,.22,2.8,10),gold,0,1.4,0);for(let k=0;k<4;k++)put(v[10],new THREE.TorusGeometry(.55+k*.13,.035,6,28),gold,0,.7+k*.48,0).rotation.x=k*.35;
 put(v[11],new THREE.BoxGeometry(1.2,2.4,.55),wizardStone,0,1.2,0);for(let k=0;k<4;k++)put(v[11],new THREE.BoxGeometry(.7,.06,.08),ice,0,.5+k*.48,.32);
 put(v[12],new THREE.ConeGeometry(1.1,.5,7),leafB,0,.25,0);put(v[12],new THREE.CylinderGeometry(.08,.12,2.1,8),bark,0,1.1,0);put(v[12],new THREE.SphereGeometry(.55,16,10),ice,0,2.2,0);
 put(v[13],new THREE.CylinderGeometry(.1,.18,2.1,8),wizardStone,0,1.05,0);put(v[13],new THREE.ConeGeometry(.9,.55,8),roofCapMat,0,2.25,0);for(let k=0;k<5;k++)put(v[13],new THREE.SphereGeometry(.16,10,8),gold,Math.cos(k*1.25)*.85,.8,Math.sin(k*1.25)*.5);
 put(v[14],new THREE.ConeGeometry(1.2,2.4,6),cookieMat,0,1.2,0);for(let k=0;k<5;k++)put(v[14],new THREE.OctahedronGeometry(.16),gold,Math.cos(k*1.25)*.65,1.1+Math.sin(k*1.25)*.5,.15);
 put(v[15],new THREE.CylinderGeometry(.18,.35,2.4,12),barkShade,0,1.2,0);for(let k=0;k<3;k++)put(v[15],new THREE.TorusGeometry(.55+k*.18,.07,8,24),gold,0,.65+k*.65,0);
 put(v[16],new THREE.CylinderGeometry(.12,.4,1.6,10),ice,0,.8,0);for(let k=0;k<4;k++)put(v[16],new THREE.SphereGeometry(.28,12,8),water,Math.cos(k*1.57)*.65,1.2,Math.sin(k*1.57)*.65);
 put(v[17],new THREE.CylinderGeometry(.12,.24,2.4,8),bark,0,1.2,0);put(v[17],new THREE.BoxGeometry(1.4,.12,.55),goblinWood,0,1.8,0);for(let d of [-1,1])put(v[17],new THREE.ConeGeometry(.55,.7,5),bark,d*.85,1.5,0,-d*.4);
 put(v[18],new THREE.BoxGeometry(1.4,2.5,.12),ice,0,1.25,0);put(v[18],new THREE.BoxGeometry(.1,2.7,.18),gold,-.72,1.35,0);put(v[18],new THREE.BoxGeometry(.1,2.7,.18),gold,.72,1.35,0);
 put(v[19],new THREE.CylinderGeometry(.2,.55,2.8,7),wizardStone,0,1.4,0);for(let k=0;k<5;k++)put(v[19],new THREE.OctahedronGeometry(.22),ice,Math.cos(k*1.25)*.8,1.6+Math.sin(k*1.25)*.7,0);
 const voidGlow=new THREE.MeshBasicMaterial({color:0x9a76ff});put(v[20],new THREE.CylinderGeometry(.12,.48,3.2,8),dead,0,1.6,0);put(v[20],new THREE.TorusGeometry(1.0,.055,8,32),voidGlow,0,2.8,0);for(let k=0;k<6;k++)put(v[20],new THREE.OctahedronGeometry(.18),voidGlow,Math.cos(k*1.05)*1.1,1.6+Math.sin(k*1.05)*.9,0);
 g.position.set((i%2?1:-1)*(4.3+i%3*.5),0,-i*9);scene.add(g);props.push(g);scenery.push(g);}

// ─────────────────────────────────────────────────────────────────────────────
// PILOTO VISUAL NIVEL 1: ciudad medieval de mercado con materiales PBR.
// Se activa sólo en el primer mundo; los otros veinte conservan sus escenarios.
// ─────────────────────────────────────────────────────────────────────────────
function makeMarketTileMaps(){
 const colorCanvas=document.createElement('canvas');colorCanvas.width=colorCanvas.height=512;
 const cx=colorCanvas.getContext('2d');cx.fillStyle='#343a3e';cx.fillRect(0,0,512,512);
 const bumpCanvas=document.createElement('canvas');bumpCanvas.width=bumpCanvas.height=512;
 const bx=bumpCanvas.getContext('2d');bx.fillStyle='#555';bx.fillRect(0,0,512,512);
 const cols=9,rows=9,tw=512/cols,th=512/rows;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const ox=(y%2)*tw*.5,px=x*tw-ox,py=y*th,j=4;
  const pts=[[px+j,py+j],[px+tw-j,py+Math.random()*3+j],[px+tw-Math.random()*4-j,py+th-j],[px+j,py+th-Math.random()*4-j]];
  const shades=['#596064','#62696b','#707678','#4d555a','#777c7d'];
  cx.beginPath();pts.forEach((p,i)=>i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]));cx.closePath();
  cx.fillStyle=shades[(x*3+y*5)%shades.length];cx.fill();cx.strokeStyle='#252a2e';cx.lineWidth=4;cx.stroke();
  cx.beginPath();cx.moveTo(px+j+3,py+j+4);cx.lineTo(px+tw-j-5,py+j+4);cx.strokeStyle='rgba(220,224,219,.18)';cx.lineWidth=2;cx.stroke();
  bx.beginPath();pts.forEach((p,i)=>i?bx.lineTo(p[0],p[1]):bx.moveTo(p[0],p[1]));bx.closePath();const bv=95+((x*17+y*23)%70);bx.fillStyle=`rgb(${bv},${bv},${bv})`;bx.fill();bx.strokeStyle='#333';bx.lineWidth=5;bx.stroke();
 }
 for(let i=0;i<2600;i++){const x=Math.random()*512,y=Math.random()*512,v=95+Math.random()*90;cx.fillStyle=`rgba(${v},${v},${v},.12)`;cx.fillRect(x,y,1.5,1.5);}
 const color=new THREE.CanvasTexture(colorCanvas),bump=new THREE.CanvasTexture(bumpCanvas);
 color.colorSpace=THREE.SRGBColorSpace;color.wrapS=color.wrapT=bump.wrapS=bump.wrapT=THREE.RepeatWrapping;
 color.anisotropy=bump.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
 return {color,bump};
}
function makePlasterTexture(){return canvasTex(256,256,g=>{
 const grd=g.createLinearGradient(0,0,256,256);grd.addColorStop(0,'#d4c6a8');grd.addColorStop(.5,'#c2b394');grd.addColorStop(1,'#a99779');g.fillStyle=grd;g.fillRect(0,0,256,256);
 for(let i=0;i<3600;i++){const x=Math.random()*256,y=Math.random()*256,r=.5+Math.random()*2.4;g.fillStyle=i%2?'rgba(70,58,43,.045)':'rgba(255,246,221,.09)';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
 for(let i=0;i<24;i++){const x=Math.random()*256,y=Math.random()*256;g.strokeStyle='rgba(83,66,49,.10)';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.random()*18-9,y+Math.random()*8);g.stroke();}
});}
function makeWoodTexture(){return canvasTex(256,256,g=>{
 const grd=g.createLinearGradient(0,0,256,0);grd.addColorStop(0,'#4b3022');grd.addColorStop(.5,'#825638');grd.addColorStop(1,'#563a28');g.fillStyle=grd;g.fillRect(0,0,256,256);
 for(let y=8;y<256;y+=24){g.fillStyle='rgba(28,17,12,.34)';g.fillRect(0,y,256,3);g.fillStyle='rgba(223,174,111,.17)';g.fillRect(0,y+4,256,1);}
 for(let i=0;i<440;i++){const y=Math.random()*256,x=Math.random()*256;g.strokeStyle=i%2?'rgba(27,16,10,.20)':'rgba(236,190,130,.13)';g.lineWidth=.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+8+Math.random()*48,y+(Math.random()-.5)*2);g.stroke();}
});}
function makeAwningTexture(){return canvasTex(256,128,g=>{
 g.fillStyle='#eee1c8';g.fillRect(0,0,256,128);for(let x=0;x<256;x+=32){g.fillStyle=(x/32)%2?'#9e3e31':'#e7d2a8';g.fillRect(x,0,32,128);}
 const shade=g.createLinearGradient(0,0,0,128);shade.addColorStop(0,'rgba(255,255,255,.18)');shade.addColorStop(1,'rgba(35,20,12,.22)');g.fillStyle=shade;g.fillRect(0,0,256,128);
});}
const marketMap=makeMarketTileMaps(),marketPlasterTex=makePlasterTexture(),marketWoodTex=makeWoodTexture(),marketAwningTex=makeAwningTexture();
const marketCobble=new THREE.MeshStandardMaterial({color:0xffffff,map:marketMap.color,bumpMap:marketMap.bump,bumpScale:.09,roughness:.93,metalness:.015});
marketMap.color.repeat.set(3.5,3000);marketMap.bump.repeat.copy(marketMap.color.repeat);
const marketSideColor=marketMap.color.clone(),marketSideBump=marketMap.bump.clone();marketSideColor.repeat.set(2400,2400);marketSideBump.repeat.set(2400,2400);marketSideColor.needsUpdate=true;marketSideBump.needsUpdate=true;const marketSideMat=new THREE.MeshStandardMaterial({color:0xffffff,map:marketSideColor,bumpMap:marketSideBump,bumpScale:.055,roughness:.97});
marketMap.color.needsUpdate=true;marketMap.bump.needsUpdate=true;
const plasterMat=new THREE.MeshStandardMaterial({color:0xffffff,map:marketPlasterTex,roughness:.94});
marketPlasterTex.wrapS=marketPlasterTex.wrapT=THREE.RepeatWrapping;marketPlasterTex.repeat.set(3,1.5);
const plasterLight=new THREE.MeshStandardMaterial({color:0xd8c9a9,map:marketPlasterTex,roughness:.9});
const timberMat=new THREE.MeshStandardMaterial({color:0xffffff,map:marketWoodTex,roughness:.82});
marketWoodTex.wrapS=marketWoodTex.wrapT=THREE.RepeatWrapping;marketWoodTex.repeat.set(2,2);
const darkWoodMat=new THREE.MeshStandardMaterial({color:0x493021,roughness:.88});
const roofMat=new THREE.MeshStandardMaterial({color:0x4a4140,roughness:.91});
const stoneTrimMat=new THREE.MeshStandardMaterial({color:0x77756e,roughness:.92});
const windowMat=new THREE.MeshStandardMaterial({color:0x263a49,roughness:.28,metalness:.18});
const glassMat=new THREE.MeshStandardMaterial({color:0x8da5ad,roughness:.18,metalness:.24});
const ironMat=new THREE.MeshStandardMaterial({color:0x34393d,metalness:.72,roughness:.32});
const awningMat=new THREE.MeshStandardMaterial({color:0xffffff,map:marketAwningTex,roughness:.86,side:THREE.DoubleSide});
const brassMat=new THREE.MeshStandardMaterial({color:0xc3934d,metalness:.78,roughness:.28});
const lampGlowMat=new THREE.MeshStandardMaterial({color:0x9b774a,emissive:0xffb85a,emissiveIntensity:.62,roughness:.36});
const produceMats=[0xb84a35,0x8a9e42,0xd59a39,0x6f8e9a].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.48}));
const marketDistrict=new THREE.Group();marketDistrict.visible=false;scene.add(marketDistrict);
const marketNPCs=[];const marketLights=[];
const _dummy=new THREE.Object3D();
function addMarketBox(parent,geo,material,x,y,z,rotationY=0,cast=true){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.rotation.y=rotationY;m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;}
function addMarketInstances(parent,geo,material,items,cast=false){if(!items.length)return null;const im=new THREE.InstancedMesh(geo,material,items.length);items.forEach((it,i)=>{_dummy.position.set(it.x,it.y,it.z);_dummy.rotation.set(it.rx||0,it.ry||0,it.rz||0);_dummy.scale.set(it.sx??1,it.sy??1,it.sz??1);_dummy.updateMatrix();im.setMatrixAt(i,_dummy.matrix);});im.instanceMatrix.needsUpdate=true;im.castShadow=cast;im.receiveShadow=true;parent.add(im);return im;}
function buildMarketFacade(side,index,zCenter){
 const h=[8.2,9.4,7.6,10.2,8.7][index%5],width=72,wall=index%3===1?plasterLight:plasterMat;
 const g=new THREE.Group();g.position.set(side*8.55,0,zCenter);g.rotation.y=side<0?Math.PI/2:-Math.PI/2;marketDistrict.add(g);
 addMarketBox(g,new THREE.BoxGeometry(width,h,5.8),wall,0,h/2,0,0,true);
 addMarketBox(g,new THREE.BoxGeometry(width+.5,.75,6.05),stoneTrimMat,0,.38,0,0,true);
 addMarketBox(g,new THREE.BoxGeometry(width+.5,.22,6.05),timberMat,0,h-.28,0,0,true);
 addMarketBox(g,new THREE.BoxGeometry(width+1,.32,6.8),roofMat,0,h+.12,0,0,true);
 // Estructura de madera entramada, agrupada en instancias para ahorrar draw calls.
 const posts=[];for(let x=-34;x<=34;x+=8.5)posts.push({x,y:h*.50,z:2.96,sx:.19,sy:h*.52,sz:.18});
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),timberMat,posts,true);
 const upperGlass=[],upperFrames=[],lowerGlass=[],lowerFrames=[],shutters=[];
 for(let x=-30;x<=30;x+=10){
  const wy=Math.min(h-2.2,5.3+(index%2)*.3);
  upperGlass.push({x,y:wy,z:2.99,sx:1.35,sy:1.6,sz:.08});
  upperFrames.push({x:x-0.78,y:wy,z:3.02,sx:.12,sy:1.82,sz:.12},{x:x+.78,y:wy,z:3.02,sx:.12,sy:1.82,sz:.12},{x,y:wy-.91,z:3.02,sx:1.68,sy:.12,sz:.12},{x,y:wy+.91,z:3.02,sx:1.68,sy:.12,sz:.12});
  shutters.push({x:x-1.03,y:wy,z:3.0,sx:.34,sy:1.78,sz:.16},{x:x+1.03,y:wy,z:3.0,sx:.34,sy:1.78,sz:.16});
  // Baranda corrida y balaustres delante de los vanos del piso superior.
 }
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),windowMat,upperGlass,false);
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),stoneTrimMat,upperFrames,false);
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),timberMat,shutters,false);
 const balconyRails=[];for(let x=-30;x<=30;x+=10){balconyRails.push({x,y:4.18,z:3.35,sx:2.5,sy:.12,sz:.15},{x,y:3.78,z:3.35,sx:2.5,sy:.1,sz:.14});for(let k=-2;k<=2;k++)balconyRails.push({x:x+k*.45,y:3.98,z:3.35,sx:.055,sy:.34,sz:.1});}
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),ironMat,balconyRails,false);
 // Vidrieras, puertas y toldos de los comercios de la planta baja.
 const doorCenters=[-18,0,18].map(x=>({x,y:1.65,z:3.02}));
 addMarketInstances(g,new THREE.BoxGeometry(3.1,2.15,.16),darkWoodMat,doorCenters,false);
 addMarketInstances(g,new THREE.BoxGeometry(2.72,1.76,.08),glassMat,doorCenters.map(p=>({...p,z:3.12,y:1.66})),false);
 addMarketInstances(g,new THREE.BoxGeometry(3.25,.14,.22),timberMat,doorCenters.map(p=>({...p,y:.52,z:3.05})),false);
 const doorEdges=[];for(const x of [-18,0,18])doorEdges.push({x:x-1.62,y:1.65,z:3.12,sx:1,sy:1,sz:1},{x:x+1.62,y:1.65,z:3.12,sx:1,sy:1,sz:1});
 addMarketInstances(g,new THREE.BoxGeometry(.12,2.2,.16),brassMat,doorEdges,false);
 addMarketBox(g,new THREE.BoxGeometry(4.4,.18,1.75),awningMat,index%2?-1.5:1.5,3.22,3.78,-.08,false);
 addMarketBox(g,new THREE.BoxGeometry(4.4,.28,.14),awningMat,index%2?-1.5:1.5,3.08,4.62,0,false);
 const stripeItems=[];for(let k=0;k<7;k++)stripeItems.push({x:(index%2?-1.5:1.5)-2.05+k*.68,y:3.08,z:4.71});
 addMarketInstances(g,new THREE.BoxGeometry(.03,.27,.16),brassMat,stripeItems,false);
 // Cartel comercial con marco dorado y letras geométricas (sin fuentes externas).
 const signX=index%2?-1.5:1.5;
 addMarketBox(g,new THREE.BoxGeometry(2.1,.82,.12),darkWoodMat,signX,4.0,3.12,0,false);
 addMarketBox(g,new THREE.BoxGeometry(1.9,.62,.035),stoneTrimMat,signX,4.0,3.2,0,false);
 addMarketBox(g,new THREE.BoxGeometry(1.45,.08,.05),brassMat,signX,4.08,3.23,0,false);
 // Faroles metálicos repetidos con emisores cálidos, sin sombras dinámicas por móvil.
 const lamps=[],lampBodies=[];for(const x of [-22,-7,8,22]){
  lamps.push({x,y:3.0,z:3.26,sx:.09,sy:1.1,sz:.09},{x,y:3.55,z:3.26,sx:.5,sy:.12,sz:.22});
  lampBodies.push({x,y:3.1,z:3.35});
 }
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),ironMat,lamps,false);
 addMarketInstances(g,new THREE.BoxGeometry(.52,.62,.38),lampGlowMat,lampBodies,false);
 // Marcos laterales de piedra y pequeñas molduras de fachada.
 const trims=[];for(let x=-35;x<=35;x+=8.75)trims.push({x,y:.95,z:3.03,sx:.16,sy:1.9,sz:.22},{x,y:h-.62,z:3.03,sx:.16,sy:1.05,sz:.22});
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),stoneTrimMat,trims,false);
 // Balcón de hierro, barandales y ménsulas sobre el comercio.
 addMarketBox(g,new THREE.BoxGeometry(5.2,.18,.9),timberMat,signX,4.55,3.42,0,true);
 addMarketBox(g,new THREE.BoxGeometry(5.2,.1,.12),ironMat,signX,4.96,3.8,0,false);
 const balconyBars=[];for(let k=0;k<13;k++)balconyBars.push({x:signX-2.45+k*.408,y:4.77,z:3.8});
 addMarketInstances(g,new THREE.BoxGeometry(.045,.38,.08),ironMat,balconyBars,false);
 // Elementos de cubierta: aleros y tejas con relieve visual.
 const eaves=[];for(let x=-34;x<=34;x+=5.7)eaves.push({x,y:h+.31,z:3.2,sx:1,sy:1,sz:1});
 addMarketInstances(g,new THREE.BoxGeometry(3.35,.07,.12),brassMat,eaves,false);
 // Zócalo de sillería, juntas profundas y pilastras: rompe la pared plana sin recargarla.
 const joints=[];for(let x=-35;x<=35;x+=1.7)joints.push({x,y:.82,z:3.015,sx:.025,sy:.78,sz:.035});
 for(let y=1.55;y<Math.min(h-1,3.3);y+=.78)for(let x=-34.2;x<=34.2;x+=3.4)joints.push({x:x+((Math.round(y*10)%2)?1.7:0),y,z:3.012,sx:1.65,sy:.022,sz:.032});
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),darkWoodMat,joints,false);
 const quoins=[];for(const x of [-35,35])for(let y=.65;y<h-.5;y+=1.35)quoins.push({x,y,z:3.08,sx:.48,sy:1.08,sz:.22});
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),stoneTrimMat,quoins,true);
 const plinth=[];for(let x=-35;x<=35;x+=3.5)plinth.push({x,y:.16,z:3.12,sx:3.35,sy:.28,sz:.25});
 addMarketInstances(g,new THREE.BoxGeometry(1,1,1),stoneTrimMat,plinth,true);
}
for(let i=0;i<5;i++)for(const side of [-1,1])buildMarketFacade(side,i,-i*60);
// Aceras, bordillos, puestos, barriles y faroles a ras de calle.
for(const side of [-1,1]){
 addMarketBox(marketDistrict,new THREE.BoxGeometry(.72,.22,322),stoneTrimMat,side*5.72,.05,-138,0,false);
 addMarketBox(marketDistrict,new THREE.BoxGeometry(.18,.28,322),darkWoodMat,side*6.18,.08,-138,0,false);
 for(let i=0;i<2;i++){
  const z=-18-i*130,x=side*5.1,stall=new THREE.Group();stall.position.set(x,0,z);stall.rotation.y=side<0?Math.PI/2:-Math.PI/2;marketDistrict.add(stall);
  addMarketBox(stall,new THREE.BoxGeometry(2.2,.88,1.25),timberMat,0,.62,0,0,true);
  addMarketBox(stall,new THREE.BoxGeometry(2.4,.14,1.4),darkWoodMat,0,1.1,0,0,false);
  addMarketBox(stall,new THREE.BoxGeometry(2.65,.14,1.55),awningMat,0,2.05,0,-.04,false);
  addMarketInstances(stall,new THREE.CylinderGeometry(.045,.055,2,10),timberMat,[-1,1].map(d=>({x:d*1.05,y:1.45,z:-.05})),false);
  for(let mi=0;mi<produceMats.length;mi++){
   const fruit=[];for(let k=0;k<10;k++)if(k%produceMats.length===mi)fruit.push({x:-.9+(k%5)*.43,y:1.27,z:-.42+Math.floor(k/5)*.45,sx:1,sy:.78,sz:1});
   addMarketInstances(stall,new THREE.SphereGeometry(.13,14,10),produceMats[mi],fruit,false);
  }
  const barrelPos=[-.85,.85].map(x=>({x,y:.35,z:.95}));
  addMarketInstances(stall,new THREE.CylinderGeometry(.22,.25,.62,16),darkWoodMat,barrelPos,false);
  addMarketInstances(stall,new THREE.TorusGeometry(.22,.025,7,24),ironMat,barrelPos.map(p=>({...p,y:.35,rx:Math.PI/2})),false);
 }
}
// Ciudadanos de mercado: siluetas humanas de escala natural para dar vida a la calle.
function makeMarketCitizen(seed){
 const g=new THREE.Group(),coatColors=[0x536d78,0x8b4938,0x5f6a45,0x66506f,0x9a7549],coatC=coatColors[seed%coatColors.length];
 const cloth=new THREE.MeshStandardMaterial({color:coatC,roughness:.88}),skinPBR=new THREE.MeshStandardMaterial({color:seed%2?0xb98162:0xd4a17d,roughness:.9}),leatherPBR=new THREE.MeshStandardMaterial({color:0x3f3028,roughness:.83}),hairPBR=new THREE.MeshStandardMaterial({color:seed%2?0x34271f:0x766044,roughness:.92});
 const add=(geo,matr,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,matr);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
 add(new THREE.CylinderGeometry(.16,.27,.95,18,2),cloth,0,1.08,0,1,.95,.72);
 add(new THREE.SphereGeometry(.205,24,18),skinPBR,0,1.78,.02,1,.99,.9);
 add(new THREE.SphereGeometry(.21,20,14),hairPBR,0,1.91,-.015,1,.45,.95);
 add(new THREE.CylinderGeometry(.075,.085,.13,12),skinPBR,0,1.62,.12);
 for(const d of [-1,1]){
  add(new THREE.CylinderGeometry(.09,.075,.5,14),cloth,d*.3,1.18,0,1,1,1);
  add(new THREE.SphereGeometry(.075,14,10),skinPBR,d*.3,.88,.05);
  add(new THREE.CylinderGeometry(.09,.075,.48,14),leatherPBR,d*.115,.35,0,1,1,1);
  add(new THREE.BoxGeometry(.2,.15,.34),leatherPBR,d*.115,.1,.08,1,1,1);
 }
 add(new THREE.TorusGeometry(.19,.025,7,24),brassMat,0,.72,.03,1,.32,.55);
 if(seed%3===0){add(new THREE.CylinderGeometry(.23,.25,.075,20),darkWoodMat,0,2.0,0);add(new THREE.CylinderGeometry(.14,.16,.38,16),darkWoodMat,0,2.2,0);}
 g.userData.sway=seed*.7;return g;
}
for(let i=0;i<6;i++){
 const side=i%2?1:-1,npc=makeMarketCitizen(i);npc.position.set(side*5.32,0,-11-Math.floor(i/2)*86);npc.rotation.y=side<0?Math.PI/2:-Math.PI/2;marketDistrict.add(npc);marketNPCs.push(npc);
}
// Gran arco de entrada al distrito, visible en la profundidad de la avenida.
const gate=new THREE.Group();gate.position.set(0,0,-302);marketDistrict.add(gate);
addMarketBox(gate,new THREE.BoxGeometry(1.25,6.2,1.5),stoneTrimMat,-5.35,3.1,0,0,true);
addMarketBox(gate,new THREE.BoxGeometry(1.25,6.2,1.5),stoneTrimMat,5.35,3.1,0,0,true);
addMarketBox(gate,new THREE.BoxGeometry(12.2,1.0,1.7),stoneTrimMat,0,6.15,0,0,true);
addMarketBox(gate,new THREE.BoxGeometry(10.8,.18,1.85),brassMat,0,6.7,0,0,false);
for(let x=-4.8;x<=4.8;x+=1.2)addMarketBox(gate,new THREE.BoxGeometry(.12,.75,.12),ironMat,x,7.05,0,0,false);
const archGlow=new THREE.Mesh(new THREE.TorusGeometry(4.7,.12,12,64,Math.PI),new THREE.MeshStandardMaterial({color:0x74c9d6,emissive:0x286d82,emissiveIntensity:1.1,metalness:.3,roughness:.3}));archGlow.position.set(0,4.8,-.1);gate.add(archGlow);
// Las luces puntuales están limitadas a cuatro para mantener el coste de GPU bajo.
for(const p of [[-4.7,3.4,-24],[4.7,3.4,-75],[-4.7,3.4,-155],[4.7,3.4,-235]]){const l=new THREE.PointLight(0xffc17c,.65,10,2);l.position.set(...p);marketDistrict.add(l);marketLights.push(l);}
function setMarketEnvironment(active){
 marketDistrict.visible=active;
 forestTrees.forEach(o=>o.visible=!active);forestRocks.forEach(o=>o.visible=!active);forestFlowers.forEach(o=>o.visible=false);
 distantHills.forEach(o=>o.visible=!active);tufts.visible=!active;orb.visible=!active;
 props.forEach((g,i)=>{if(i===0&&active)g.visible=false;});
}
function tuneMarketPBR(){
 // Eliminar outlines de tinta y convertir criaturas/jefe iniciales a materiales físicos.
 heroes.forEach(h=>convertGroupToPBR(h.g,true));
 foes.forEach(f=>convertGroupToPBR(f.children[0],true));
 convertGroupToPBR(boss.children[0],true);
 logs.forEach(g=>convertGroupToPBR(g,true));
}

const portal=new THREE.Group(),portalMat=new THREE.MeshBasicMaterial({color:0x8ff6ff,transparent:true,opacity:.65,side:THREE.DoubleSide});
{const st=mat(0x6a6f8c),arch=new THREE.Mesh(new THREE.TorusGeometry(3.3,.35,18,64,Math.PI),st),disc=new THREE.Mesh(new THREE.CircleGeometry(3,64,0,Math.PI),portalMat);portal.add(arch,disc);for(const x of [-3.3,3.3]){const c=new THREE.Mesh(new THREE.BoxGeometry(.8,1,.8),st);c.position.set(x,.5,0);portal.add(c);}const runeMat=new THREE.MeshBasicMaterial({color:0x9ffcff,transparent:true,opacity:.0,wireframe:true});const runeRing=new THREE.Mesh(new THREE.TorusGeometry(2.55,.035,8,64),runeMat);runeRing.position.y=1.65;portal.add(runeRing);const runeRing2=new THREE.Mesh(new THREE.TorusGeometry(2.05,.025,8,64),new THREE.MeshBasicMaterial({color:0xd7a6ff,transparent:true,opacity:.0}));runeRing2.position.y=1.65;runeRing2.rotation.x=Math.PI/2;portal.add(runeRing2);const energyNodes=[];for(let k=0;k<8;k++){const a=k*Math.PI/4,node=new THREE.Mesh(new THREE.OctahedronGeometry(.13,1),new THREE.MeshBasicMaterial({color:k%2?0xc6a0ff:0xa4ffff,transparent:true,opacity:.0}));node.position.set(Math.cos(a)*2.42,1.65+Math.sin(a)*2.42,0);node.scale.set(.8,1.4,.8);portal.add(node);energyNodes.push(node);glow(k%2?0xc6a0ff:0xa4ffff,.55,node);}portal.userData.runes=[runeRing,runeRing2];portal.userData.energyNodes=energyNodes;}portal.visible=false;scene.add(portal);
let paused=true,composer=null;
const PERKS=[{id:'escudo',cost:1,name:'Escudo',desc:'El próximo golpe no te quita vida'},{id:'iman',cost:3,name:'Imán de monedas',desc:'Las monedas vienen solas'},{id:'triple',cost:5,name:'Disparo triple',desc:'Tres hechizos por vez'}];
let perk=localStorage.whPerk||'',levelStart=Number(localStorage.whLevelStart??localStorage.whCoins??0),shake=0;
function setPerk(id){perk=localStorage.whPerk=id;}
function startLevelCoins(){levelStart=coinCount;localStorage.whLevelStart=coinCount;}
const perkIcons={
 escudo:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 40 10v12c0 10-6.5 17.5-16 22C14.5 39.5 8 32 8 22V10L24 4Z" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round"/><path d="m24 11 9 3.4v7.2c0 6.2-3.5 11.4-9 14.6-5.5-3.2-9-8.4-9-14.6v-7.2L24 11Z" fill="currentColor" opacity=".22"/><path d="m24 15 2.1 6.1 6.1 2.1-6.1 2.1-2.1 6.1-2.1-6.1-6.1-2.1 6.1-2.1L24 15Z" fill="currentColor"/></svg>`,
 iman:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 8v15a12 12 0 0 0 24 0V8h-9v15a3 3 0 0 1-6 0V8h-9Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M12 8h9v8h-9zM27 8h9v8h-9z" fill="currentColor"/><path d="m7 7-2-3M41 7l2-3M24 39v5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
 triple:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="m24 4 4.7 13.3L42 22l-13.3 4.7L24 40l-4.7-13.3L6 22l13.3-4.7L24 4Z" fill="currentColor"/><path d="m39 31 2.2 6.1 5.8 2.1-5.8 2.1L39 47l-2.2-5.7-5.8-2.1 5.8-2.1L39 31Z" fill="currentColor" opacity=".68"/></svg>`
};
function flyCoins(source,target,count){
 if(!source||!target||!count||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const from=source.getBoundingClientRect(),to=target.getBoundingClientRect();
 const sx=from.left+from.width*.22,sy=from.top+from.height*.5;
 const dx=to.left+to.width*.5-sx,dy=to.top+to.height*.5-sy;
 const amount=Math.min(9,Math.max(3,count));
 for(let i=0;i<amount;i++){
  const coin=document.createElement('span');
  coin.className='coin-flight';coin.textContent='🪙';coin.setAttribute('aria-hidden','true');
  coin.style.left=sx+'px';coin.style.top=sy+'px';
  coin.style.setProperty('--coin-dx',(dx+(Math.random()-.5)*22)+'px');
  coin.style.setProperty('--coin-dy',(dy+(Math.random()-.5)*18)+'px');
  coin.style.animationDelay=(i*55)+'ms';
  document.body.append(coin);
  coin.addEventListener('animationend',()=>coin.remove(),{once:true});
  setTimeout(()=>coin.remove(),1300+i*55);
 }
}
function levelCard(done){
 paused=true;release();for(const k in keys)keys[k]=false;$('banner').hidden=true;setPerk('');
 const earned=Math.max(0,coinCount-levelStart),root=$('shopItems'),wallet=$('shopBalance');
 $('cardDone').textContent=done===10?'¡Saliste del calabozo!':'¡Nivel '+done+' superado!';
 $('cardNext').textContent='Elegí una mejora para el próximo nivel.';
 document.querySelector('.shop-title').textContent='MEJORAS DEL PRÓXIMO NIVEL';
 wallet.innerHTML=`<span class="shop-wallet-coin" aria-hidden="true">🪙</span><span class="shop-wallet-copy"><small class="shop-wallet-label">SALDO GANADO EN ESTE NIVEL</small><strong class="shop-wallet-count">${earned}<span>MONEDAS</span></strong><small class="shop-wallet-note">Al canjear, se descuentan todas las monedas de este nivel.</small></span>`;
 root.innerHTML='';root.classList.remove('has-selection');
 for(const p of PERKS){
  const row=document.createElement('article');row.className='shop-item shop-item-'+p.id;
  row.innerHTML=`<span class="shop-icon shop-icon-${p.id}">${perkIcons[p.id]}</span><span class="shop-info"><strong>${p.name}</strong><small>${p.desc}</small></span><span class="shop-minimum"><small>MÍNIMO</small><strong>${p.cost}</strong><small>🪙</small></span>`;
  const btn=document.createElement('button');btn.className='shop-buy';
  btn.innerHTML=earned>=p.cost?`<span>CANJEAR</span><strong>${earned}</strong><span>🪙</span>`:`<span>TE FALTAN ${p.cost-earned}</span><span>🪙</span>`;
  btn.disabled=earned<p.cost;btn.setAttribute('aria-label',earned>=p.cost?`Canjear las ${earned} monedas por ${p.name}`:`Te faltan ${p.cost-earned} monedas para ${p.name}`);
  btn.onclick=()=>{
   if(perk)return;
   flyCoins(wallet,row.querySelector('.shop-icon'),earned);
   setPerk(p.id);coinCount-=earned;localStorage.whCoins=coinCount;startLevelCoins();refresh();
   wallet.querySelector('.shop-wallet-count').innerHTML='0<span>MONEDAS</span>';
   wallet.querySelector('.shop-wallet-label').textContent='CANJE COMPLETADO';
   wallet.querySelector('.shop-wallet-note').textContent='Saldo utilizado. La mejora ya está lista para el próximo nivel.';
   row.classList.add('is-selected');root.classList.add('has-selection');
   for(const x of root.querySelectorAll('button')){x.disabled=true;if(x!==btn)x.innerHTML='<span>CANJE CERRADO</span>';}
   btn.innerHTML='<span>MEJORA ADQUIRIDA</span><strong>✓</strong>';
   tone(520,920,.22,.18,'triangle');
  };
  row.append(btn);root.append(row);
 }
 $('shopPanel').hidden=false;$('cardButton').textContent='Continuar al nivel '+level;$('card').hidden=false;
}
const sparks=[],sparkGeo=new THREE.OctahedronGeometry(.07),sparkMat=new THREE.MeshBasicMaterial({color:0xfff09a});
function burst(p){for(let i=0;i<10;i++){const m=new THREE.Mesh(sparkGeo,sparkMat);m.position.copy(p);scene.add(m);sparks.push({m,life:.5,v:new THREE.Vector3((Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3)});}}

// Aparición subterránea: polvo y terrones exclusivos de la emboscada del nivel 14.
const soilParticles=[];
const soilParticleGeometry=new THREE.DodecahedronGeometry(.085,0);
const soilParticleMaterial=new THREE.MeshStandardMaterial({color:0x806447,roughness:1,flatShading:true});
function ambushEmergenceEffect(foe){
 const x=foe.position.x,z=foe.position.z;
 const cloudColors=[0x8a7358,0xa28a6b,0x6e5a45];
 for(let i=0;i<3;i++){
  const cloud=new THREE.Sprite(new THREE.SpriteMaterial({
   map:glowTex,color:cloudColors[i],transparent:true,depthWrite:false
  }));
  cloud.position.set(x+(i-1)*.2,.28+i*.08,z+(i-1)*.12);
  cloud.scale.set(.72+i*.18,.42+i*.11,1);
  scene.add(cloud);
  fx.push({o:cloud,life:.72+i*.06,max:1,grow:.72});
 }
 for(let i=0;i<11;i++){
  const m=new THREE.Mesh(soilParticleGeometry,soilParticleMaterial);
  const size=.58+Math.random()*.95;
  m.position.set(x+(Math.random()-.5)*.48,.12+Math.random()*.12,z+(Math.random()-.5)*.42);
  m.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);
  m.scale.setScalar(size);
  m.castShadow=true;scene.add(m);
  soilParticles.push({
   m,life:.55+Math.random()*.34,max:.9,size,
   velocity:new THREE.Vector3((Math.random()-.5)*3.6,.9+Math.random()*2.1,(Math.random()-.5)*3.2),
   spin:new THREE.Vector3((Math.random()-.5)*9,(Math.random()-.5)*9,(Math.random()-.5)*9)
  });
 }
 thud(360,.34);
 tone(118,72,.22,.055,'sine');
}


// Dos protagonistas: 0 = hechicero joven, 1 = mago veterano.
const hero=new THREE.Group();hero.rotation.y=Math.PI;scene.add(hero);
// Modelos protagonistas: fantasía anime pulida, con silueta y detalles legibles desde todos los ángulos.
const locks=[];
function makeHero(kind){
 const g=new THREE.Group(),arms=[],legs=[],cape=new THREE.Group(),m=kind===1;
 const skin=mat(0xe8b995),skinShade=mat(0xc98e72),coat=mat(m?0x6b1f31:0x234b83),coatLight=mat(m?0x9b3448:0x3978b7),dark=mat(m?0x242536:0x182338),trim=premiumMetal(m?0xe2bd70:0x66e8f0,.58,.34),golden=premiumMetal(0xe4c477,.76,.27),silver=premiumMetal(0xb9c9d7,.72,.3),hair=mat(m?0xe1e6ee:0x35202a),hairLight=mat(m?0xf7f3e7:0x765044),leather=mat(0x493126),white=mat(0xfff5df),iris=mat(m?0x8c6336:0x25a7c1);
 coat.map=premiumClothTex.clone();coat.map.repeat.set(1.7,2.3);coat.needsUpdate=true;coatLight.map=premiumClothTex.clone();coatLight.map.repeat.set(1.4,1.8);coatLight.needsUpdate=true;
 const lit=new THREE.MeshBasicMaterial({color:m?0xff8b53:0x74f5ff}),ink=mat(0x1b1d2b);
 const add=(p,geo,mm,x,y,z,o={})=>{const q=new THREE.Mesh(geo,mm);q.position.set(x,y,z);if(o.s)q.scale.set(...o.s);if(o.r)q.rotation.set(...o.r);if(o.n)q.userData.noInk=true;q.castShadow=true;q.receiveShadow=true;p.add(q);return q;};
 const S=r=>new THREE.SphereGeometry(r,32,24),Y=(a,b,h,n=24)=>new THREE.CylinderGeometry(a,b,h,n),C=(r,h,n=20)=>new THREE.ConeGeometry(r,h,n),B=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
 const ring=(p,r,t,mm,x,y,z)=>add(p,new THREE.TorusGeometry(r,t,10,40),mm,x,y,z,{r:[Math.PI/2,0,0],n:true});
 const tube=(p,pts,r,mm,seg=22)=>{const path=new THREE.CatmullRomCurve3(pts.map(v=>new THREE.Vector3(v[0],v[1],v[2])));return add(p,new THREE.TubeGeometry(path,seg,r,7,false),mm,0,0,0,{n:true});};
 // Botas, piernas articuladas y grebas.
 for(const side of [-1,1]){
  const boot=add(g,S(.12),leather,side*.115,.11,.07,{s:[1,.68,1.55]});
  add(g,Y(.095,.11,.22,20),dark,side*.115,.27,0);
  add(g,Y(.072,.085,.18,20),trim,side*.115,.39,0,{n:true});
  const leg=new THREE.Group();leg.position.set(side*.115,.78,0);g.add(leg);
  add(leg,Y(.09,.075,.34,20),dark,0,-.15,0);
  add(leg,Y(.095,.075,.14,20),leather,0,-.29,.015);
  add(leg,S(.09),leather,0,-.37,.05,{s:[1,.7,1.45]});
  add(leg,B(.11,.08,.035),trim,0,-.24,.09,{n:true});
  legs.push({obj:leg,low:leg,phase:side<0?Math.PI:0});
 }
 // Túnica de base y manto exterior con caída acampanada de geometría suave.
 const innerProfile=[new THREE.Vector2(.18,.16),new THREE.Vector2(.23,.28),new THREE.Vector2(.24,.68),new THREE.Vector2(.22,1.12),new THREE.Vector2(.26,1.3)];
 add(g,new THREE.LatheGeometry(innerProfile,32),dark,0,.14,0);
 const robeProfile=[new THREE.Vector2(.19,.14),new THREE.Vector2(.27,.22),new THREE.Vector2(.39,.42),new THREE.Vector2(.35,.66),new THREE.Vector2(.29,1.05),new THREE.Vector2(.34,1.27)];
 add(g,new THREE.LatheGeometry(robeProfile,40),coat,0,.14,0);
 // Paneles frontales, costuras verticales y ribete inferior.
 for(const side of [-1,1]){
  add(g,B(.105,.82,.025),coatLight,side*.18,.76,.285,{r:[0,0,-side*.07],n:true});
  add(g,B(.018,.88,.018),trim,side*.245,.77,.275,{r:[0,0,-side*.06],n:true});
  add(g,S(.17),coatLight,side*.28,1.34,0,{s:[1,.62,.86]});
  add(g,S(.145),golden,side*.3,1.36,.04,{s:[1.05,.72,.82],n:true});
 }
 ring(g,.36,.025,golden,0,.36,0);
 ring(g,.29,.018,trim,0,.49,0);
 // Cinturón, hebilla labrada y gema central.
 add(g,Y(.31,.31,.09,40),leather,0,1.02,0);
 ring(g,.315,.025,golden,0,1.02,0);
 add(g,B(.16,.16,.045),golden,0,1.02,.29);
 add(g,new THREE.OctahedronGeometry(.075,1),lit,0,1.02,.33,{s:[.85,1.15,.5],n:true});
 // Torso y cuello.
 add(g,Y(.23,.19,.34,32),coat,0,1.18,0);
 add(g,Y(.11,.12,.14,24),skin,0,1.43,0);
 add(g,new THREE.TorusGeometry(.22,.035,8,32),trim,0,1.37,0,{r:[Math.PI/2,0,0],n:true});
 // Cabeza anatómica estilizada: mejillas, ojos con iris, pupila, brillos y cejas.
 add(g,S(.19),skin,0,1.63,.015,{s:[.96,1.12,.9]});
 for(const side of [-1,1]){
  add(g,S(.045),skinShade,side*.18,1.61,0,{s:[.8,1.1,.7]});
  add(g,S(.052),white,side*.071,1.65,.166,{s:[1.1,1,.4],n:true});
  add(g,S(.032),iris,side*.071,1.65,.188,{s:[1,1,.5],n:true});
  add(g,S(.016),dark,side*.071,1.65,.205,{n:true});
  add(g,S(.012),white,side*.059,1.668,.214,{n:true});
  add(g,B(.09,.018,.022),hair,side*.071,1.714,.16,{r:[0,0,side*.12],n:true});
 }
 add(g,C(.035,.085,10),skinShade,0,1.59,.19,{r:[Math.PI/2,0,0],n:true});
 add(g,B(.065,.012,.012),ink,0,1.535,.173,{n:true});
 // Rasgos faciales de acabado: párpados, cejas, puente nasal, orejas y sonrisa curva.
 for(const side of [-1,1]){
  add(g,S(.052),skin,side*.19,1.63,.005,{s:[.72,1.15,.7],n:true});
  add(g,S(.025),skinShade,side*.195,1.63,.035,{s:[.7,1,.45],n:true});
  tube(g,[[side*.12,1.68,.177],[side*.09,1.705,.18],[side*.045,1.704,.18]],.008,skinShade,12);
  tube(g,[[side*.115,1.72,.166],[side*.075,1.735,.171],[side*.035,1.72,.17]],.012,hair,12);
  add(g,S(.018),skinShade,side*.12,1.56,.17,{s:[1,.55,.6],n:true});
 }
 add(g,S(.026),skinShade,0,1.61,.214,{s:[.75,1.2,.55],n:true});
 tube(g,[[-.045,1.535,.184],[-.022,1.525,.19],[0,1.522,.192],[.022,1.525,.19],[.045,1.535,.184]],.006,skinShade,18);
 // Textura y mechones posteriores, la zona que más ve la cámara durante el recorrido.
 for(let side of [-1,1])for(let k=0;k<3;k++){
  tube(g,[[side*(.16+k*.012),1.78,-.11],[side*(.2+k*.015),1.62,-.15],[side*(.18+k*.018),1.42,-.17],[side*(.12+k*.022),1.29,-.15]],.012,k%2?hairLight:hair,18);
 }
 // Cabello posterior en mechones separados, para que la silueta se lea desde cámara trasera.
 add(g,S(.205),hair,0,1.72,-.035,{s:[1.05,.78,.94]});
 for(let i=0;i<11;i++){
  const side=(i-5)/5,pivot=new THREE.Group();pivot.position.set(side*.12,1.72,-.07-Math.abs(side)*.015);pivot.userData.x=side;g.add(pivot);
  add(pivot,C(.075,.34,10),i%2?hair:hairLight,0,-.13,-.025,{r:[.12,0,-side*.22],s:[1,.98,.78],n:true});
  locks.push(pivot);
 }
 // Diseño distintivo de cada protagonista.
 if(m){
  // Mago veterano: sombrero de ala ancha, copa alta, banda dorada y barba plateada.
  add(g,S(.13),hairLight,0,1.48,.12,{s:[1.15,.7,.8]});
  add(g,C(.13,.27,16),hairLight,0,1.37,.19,{r:[Math.PI,0,0],s:[1,.7,.55]});
  add(g,new THREE.TorusGeometry(.38,.045,10,48),dark,0,1.83,-.02,{r:[Math.PI/2,0,0]});
  add(g,new THREE.TorusGeometry(.31,.025,8,40),golden,0,1.86,-.015,{r:[Math.PI/2,0,0],n:true});
  add(g,C(.21,.57,32),dark,0,2.08,-.06,{r:[0,0,-.08]});
  add(g,C(.095,.28,20),dark,0,2.46,-.08,{r:[0,0,-.1]});
  add(g,S(.075),lit,0,2.18,.035,{n:true});
  add(g,S(.13),hair,0,1.47,.19,{s:[1.2,1.35,.65]});
  for(const side of [-1,1])add(g,C(.055,.28,12),hair,side*.075,1.4,.2,{r:[.1,0,side*.15]});
  add(g,S(.13),hairLight,0,1.49,.19,{s:[1.1,.95,.65]});
  // Barba en capas, bigote y broche frontal, con mechones individualizados.
  add(g,C(.12,.38,20),hairLight,0,1.34,.19,{r:[Math.PI,0,0],s:[1,.8,.72]});
  for(let side of [-1,1]){
   add(g,C(.055,.19,16),hairLight,side*.075,1.43,.205,{r:[Math.PI,0,side*.18]});
   for(let k=0;k<3;k++)tube(g,[[side*(.055+k*.018),1.45,.235],[side*(.065+k*.02),1.34,.25],[side*(.04+k*.018),1.2-k*.045,.235]],.009,k%2?white:hairLight,14);
  }
  add(g,new THREE.OctahedronGeometry(.075,1),golden,0,1.22,.285,{n:true});
  // Ribete del sombrero y pequeñas runas incrustadas en la banda.
  add(g,new THREE.TorusGeometry(.205,.018,8,40),golden,0,2.16,-.06,{r:[Math.PI/2,0,0],n:true});
  for(let k=0;k<7;k++){const a=k*Math.PI*2/7;add(g,new THREE.OctahedronGeometry(.025,1),trim,Math.cos(a)*.31,1.86,.015+Math.sin(a)*.1,{n:true,s:[1,1.25,.6]});}
  add(g,new THREE.ConeGeometry(.035,.2,10),golden,.04,2.64,-.08,{r:[0,0,-.16],n:true});
 }else{
  // Hechicero joven: cabello castaño definido, capucha corta y diadema arcana.
  add(g,S(.2),hair,0,1.75,-.005,{s:[1.08,.72,.95]});
  for(const [x,y,z,rz,sc] of [[-.13,1.79,.09,.75,[1,.9,.7]],[0,1.84,.12,.08,[.9,1.3,.75]],[.13,1.79,.09,-.75,[1,.9,.7]],[-.17,1.69,-.02,1.1,[.85,1.2,.8]],[.17,1.69,-.02,-1.1,[.85,1.2,.8]]])add(g,C(.075,.25,12),hair,x,y,z,{r:[0,0,rz],s:sc});
  add(g,new THREE.TorusGeometry(.19,.025,8,36),trim,0,1.78,-.01,{r:[Math.PI/2,0,0],n:true});
  add(g,new THREE.OctahedronGeometry(.09,1),lit,0,1.79,.12,{n:true,s:[.8,1.3,.6]});
  // Hebillas pequeñas en el flequillo y mechones laterales separados.
  for(const side of [-1,1]){
   tube(g,[[side*.17,1.83,.015],[side*.21,1.72,.045],[side*.19,1.58,.08]],.018,hairLight,16);
   add(g,new THREE.OctahedronGeometry(.035,1),golden,side*.19,1.72,.1,{n:true,s:[.8,1.2,.6]});
  }
 }
 // Acabado de sastrería: hombreras, costuras, bordado y bolsillos de viaje.
 for(const side of [-1,1]){
  add(g,new THREE.SphereGeometry(.19,22,16),coatLight,side*.31,1.34,-.015,{s:[1.35,.66,.82]});
  add(g,new THREE.TorusGeometry(.15,.018,7,28),golden,side*.31,1.35,.045,{r:[Math.PI/2,0,0],n:true});
  add(g,new THREE.OctahedronGeometry(.065,1),trim,side*.31,1.35,.19,{n:true,s:[.8,1.25,.45]});
  tube(g,[[side*.26,.9,.288],[side*.22,.68,.30],[side*.2,.42,.29]],.009,golden,16);
 }
 // Bordes bordados del faldón y panel central con runa de identidad.
 for(const side of [-1,1]){
  tube(g,[[side*.25,.22,.22],[side*.31,.42,.22],[side*.28,.7,.22],[side*.23,.9,.22]],.009,trim,20);
  for(let k=0;k<4;k++)add(g,new THREE.OctahedronGeometry(.018,0),golden,side*(.22+k*.018),.29+k*.17,.245,{n:true,s:[.8,1.2,.5]});
 }
 add(g,new THREE.TorusGeometry(.13,.018,8,28),golden,0,.82,.305,{r:[Math.PI/2,0,0],n:true});
 add(g,new THREE.OctahedronGeometry(.105,2),lit,0,.82,.33,{n:true,s:[.72,1.35,.48]});
 // Bolsillo lateral de cuero con hebilla y remaches.
 add(g,new THREE.SphereGeometry(.115,18,14),leather,-.34,.82,.06,{s:[1.05,1.1,.7]});
 add(g,new THREE.BoxGeometry(.16,.055,.025),golden,-.34,.89,.145,{n:true});
 for(let k=0;k<3;k++)add(g,new THREE.SphereGeometry(.018,8,6),silver,-.39+k*.05,.83,.14,{n:true});
 // Capa posterior de dos faldones, ribete, emblema bordado y broches.
 cape.position.set(0,1.35,-.12);g.add(cape);const capeMat=mat(m?0x391727:0x182b50);capeMat.side=THREE.DoubleSide;capeMat.map=premiumClothTex.clone();capeMat.map.repeat.set(1.8,2.4);capeMat.needsUpdate=true;
 add(cape,new THREE.CylinderGeometry(.2,.52,m?1.22:1.12,40,2,true,Math.PI/2,Math.PI),capeMat,0,m?-.56:-.51,-.02,{n:true});
 add(cape,new THREE.TorusGeometry(.47,.026,8,48),golden,0,m?-.99:-.94,-.015,{r:[Math.PI/2,0,0],n:true});
 add(cape,new THREE.OctahedronGeometry(.16,1),trim,0,-.35,-.305,{n:true,s:[.7,1.45,.35]});
 for(const side of [-1,1]){add(cape,new THREE.TorusGeometry(.09,.018,7,24),golden,side*.28,-.08,-.18,{n:true});add(cape,new THREE.OctahedronGeometry(.045),lit,side*.28,-.08,-.2,{n:true});}
 // Bordado posterior visible durante el recorrido: costuras curvas, estrellas y ribete doble.
 for(const side of [-1,1]){
  tube(cape,[[side*.12,-.12,-.20],[side*.22,-.42,-.23],[side*.31,-.75,-.18],[side*.36,-.96,-.13]],.012,golden,24);
  tube(cape,[[side*.2,-.2,-.205],[side*.3,-.49,-.23],[side*.39,-.78,-.17]],.006,trim,18);
  for(let k=0;k<3;k++)add(cape,new THREE.OctahedronGeometry(.035,1),golden,side*(.18+k*.075),-.38-k*.17,-.245,{n:true,s:[.7,1.4,.45]});
 }
 add(cape,new THREE.TorusGeometry(.095,.014,7,24),golden,0,-.55,-.25,{n:true});
 add(cape,new THREE.OctahedronGeometry(.055,1),lit,0,-.55,-.275,{n:true,s:[.7,1.4,.5]});
 // Brazos articulados, guantes, brazales y bastón/vara distintiva.
 for(const side of [-1,1]){
  const arm=new THREE.Group();arm.position.set(side*.3,1.3,0);g.add(arm);
  add(arm,Y(.11,.085,.33,20),coat,0,-.14,0);
  add(arm,S(.105),golden,side*.015,-.31,.015,{s:[1,.8,1]});
  const low=new THREE.Group();low.position.y=-.3;arm.add(low);
  add(low,Y(.075,.09,.28,20),m?coat:dark,0,-.13,0);
  add(low,Y(.09,.09,.075,20),trim,0,-.24,.01,{n:true});
  add(low,S(.07),skin,0,-.32,.025);
  // Dedos articulados simplificados con nudillos y guantes de acabado suave.
  for(let f=-1;f<=1;f++){
   add(low,Y(.018,.021,.075,10),skin, f*.035,-.375,.065,{r:[-.18,0,f*.08],n:true});
   add(low,S(.022),skin,f*.035,-.416,.067,{s:[1,.82,1],n:true});
  }
  add(low,S(.026),skin,side*.075,-.34,.07,{r:[0,0,-side*.45],n:true});
  if(side<0){
   add(low,Y(.025,.035,m?.95:.72,16),leather,0,-.05,.12,{r:[0,0,-.08]});
   add(low,Y(.065,.085,.08,16),golden,0,.38,.12,{n:true});
   add(low,new THREE.OctahedronGeometry(m?.17:.12,1),lit,0,.51,.13,{n:true,s:[.9,1.25,.7]});
   add(low,new THREE.TorusGeometry(.11,.018,7,24),trim,0,.51,.13,{n:true});
   for(const d of [-1,1])add(low,C(.035,.2,8),golden,d*.07,.51,.12,{n:true});
  }else{
   add(low,Y(.022,.03,.38,12),golden,0,-.25,.14,{r:[1.57,0,0],n:true});
   add(low,S(.075),trim,0,-.25,.36,{n:true});
  }
  arms.push({obj:arm,low,phase:side<0?0:Math.PI});
 }
 // Insignia visible on the back and shoulders when the camera follows the player.
 add(g,new THREE.TorusGeometry(.18,.022,8,32),golden,0,1.05,-.31,{n:true});
 add(g,new THREE.OctahedronGeometry(.09,1),lit,0,1.05,-.33,{n:true});
 for(let k=0;k<5;k++)add(g,new THREE.OctahedronGeometry(.025,1),golden,(k-2)*.07,1.05,-.34,{n:true,s:[.8,1.2,.5]});
 g.userData.visualTier='premium-stylized';
 outline(g,.012);hero.add(g);return {g,arms,legs,cape};
}
const heroes=[makeHero(0),makeHero(1)];heroes.forEach(h=>{h.g.scale.setScalar(.75);convertGroupToPBR(h.g,true);});let arms,legs,cape;
// Protagonista 1: modelo GLB con materiales mejorados y clips Idle/Walk/Run.
let archmageVisual=null,archmageMixer=null,archmageActions={},archmageActionName='';
let archmageLoaded=false,archmageLoadError=null;

// Añade raíces expuestas y musgo a los obstáculos existentes sin cambiar sus posiciones ni colisiones.
function addForestObstacleDetails(){
 const bark=new THREE.MeshStandardMaterial({color:0x60412c,roughness:1,flatShading:true});
 const barkLight=new THREE.MeshStandardMaterial({color:0x8a6240,roughness:1,flatShading:true});
 const moss=new THREE.MeshStandardMaterial({color:0x477d3d,roughness:1,flatShading:true});
 const up=new THREE.Vector3(0,1,0);
 function branch(parent,a,b,r,material){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.72,r,delta.length(),7),material);
  mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,delta.normalize());mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
 }
 logs.forEach((log,i)=>{
  const kit=log.userData.forest;if(!kit)return;
  if(i%3===1){
   // Raíces gruesas que salen de la roca y se abren sobre el sendero.
   branch(kit,[-.12,.25,.08],[-.72,.13,.2],.14,bark);
   branch(kit,[-.08,.24,.08],[.72,.12,.12],.13,bark);
   branch(kit,[-.12,.22,.08],[-.48,.1,-.48],.11,barkLight);
   branch(kit,[.08,.22,.08],[.48,.1,-.48],.105,barkLight);
   for(const x of [-.5,.35]){const patch=new THREE.Mesh(new THREE.IcosahedronGeometry(.19,1),moss);patch.position.set(x,.23,.08);patch.scale.set(1.5,.38,1);patch.castShadow=true;kit.add(patch);}
  }else if(i%3===2){
   // Musgo y pequeñas raíces entre el grupo de rocas original.
   for(const x of [-.48,.18,.58]){
    const patch=new THREE.Mesh(new THREE.IcosahedronGeometry(.17,1),moss);patch.position.set(x,.16,.12);patch.scale.set(1.5,.42,1.15);patch.castShadow=true;kit.add(patch);
   }
   branch(kit,[-.62,.1,.2],[-.22,.08,.34],.075,bark);
   branch(kit,[.28,.1,.22],[.68,.08,.36],.07,bark);
  }
 });
}
async function useKayKit(){
 try{
  kit=await loadKayKit(THREE);
  
  const snowy=makeOutdoor(THREE,scene,true),meadow=makeOutdoor(THREE,scene,false);outdoors={3:snowy,4:snowy};for(let l=6;l<=15;l++)outdoors[l]=[9,10,13].includes(l)?snowy:meadow;forestObstacles(THREE,logs);try{await loadForestPack(THREE,[snowy,meadow],logs);}catch(error){console.warn('Sin pack de bosque',error);}addForestObstacleDetails();
  [['skeleton','skeleton','dwarf'],['skeleton','dwarf','skeleton'],['skeleton','dwarf','bandit'],['skeleton','skeleton','bandit']].forEach((kinds,n)=>{const t=n+2;build(t);
   foes.forEach((f,i)=>{const kind=kinds[i%kinds.length];f.children[t].clear();f.children[t].add(kind==='skeleton'?kit.enemy(i+n):kit.foe(kind,kind==='dwarf'?1.5:1.35));});
   const big=n===0?kit.foe('dwarf',1.9):n===1?kit.boss():kit.enemy(1);
   if(n===1)big.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.set(0x8fd0ff);}});
   if(n>=2)big.scale.setScalar(1.35);big.userData.move='';boss.children[t].clear();boss.children[t].add(big);});
  try{const makeIce=await loadIceFoe(THREE);for(const t of [2,3])foes.forEach((f,i)=>{if(i%3===0){f.children[t].clear();f.children[t].add(makeIce());}});}catch(error){console.warn('Sin demonio de hielo',error);}
  try{const makeThrower=await loadIceFoe(THREE,'monsters/Puglin','Puglin_hielo',1.15,'icethrow');for(const t of [2,3])foes.forEach((f,i)=>{if(i%3===1){f.children[t].clear();f.children[t].add(makeThrower());}});}catch(error){console.warn('Sin lanzador de hielo',error);}
  archmageVisual=kit.mage.group;archmageMixer=kit.mage.mixer;archmageActions=kit.mage.actions;archmageActionName='idle';
  fireMageVisual=kit.ranger.group;fireMageMixer=kit.ranger.mixer;fireMageActions=kit.ranger.actions;fireMageActionName='idle';
  hero.add(archmageVisual,fireMageVisual);archmageLoaded=fireMageLoaded=true;
  foes.forEach((foe,i)=>{const slot=foe.children[0];slot.clear();slot.add(kit.enemy(i));foe.userData.enemyKind='skeleton';foe.userData.customGLB=true;});
  build(0);boss.children[0].clear();boss.children[0].add(kit.boss());
  build(1);foes.forEach((foe,i)=>{const slot=foe.children[1];slot.clear();slot.add(kit.enemy(i+1));});boss.children[1].clear();boss.children[1].add(kit.boss2());
 }catch(error){console.warn('No se pudieron cargar los personajes KayKit.',error);$('status').textContent='Personajes no cargados: '+error.message;}
}
async function loadArchmageModel(){
 const status=document.querySelector('#loadText');
 try{
  if(status)status.textContent='Cargando modelo GLB del hechicero…';
  // URL explícita del addon: evita depender de la resolución abreviada three/addons.
  const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader=new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const modelUrl=new URL('./assets/heroes/archmage_pro.glb',document.baseURI).href;
  const gltf=await new Promise((resolve,reject)=>loader.load(modelUrl,resolve,(event)=>{
   if(status&&event.total>0)status.textContent=`Descargando hechicero 3D… ${Math.round(event.loaded/event.total*100)}%`;
  },reject));
  if(!gltf.scene)throw new Error('El archivo GLB no contiene una escena principal.');
  archmageVisual=new THREE.Group();
  const model=gltf.scene;
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(Array.isArray(o.material))o.material.forEach(m=>{if(m.map)m.map.colorSpace=THREE.SRGBColorSpace;});else if(o.material?.map)o.material.map.colorSpace=THREE.SRGBColorSpace;}});
  // Centrado leve para compensar el báculo lateral del modelo original.
  model.position.x=.18;
  archmageVisual.add(model);archmageVisual.scale.setScalar(.75);archmageVisual.position.set(-1.12,0,0);
  hero.add(archmageVisual);
  archmageMixer=new THREE.AnimationMixer(model);
  for(const clip of gltf.animations){const action=archmageMixer.clipAction(clip);archmageActions[clip.name.toLowerCase()]=action;}
  const firstAction=archmageActions.idle||Object.values(archmageActions)[0];
  if(firstAction){firstAction.play();archmageActionName=firstAction===archmageActions.idle?'idle':Object.keys(archmageActions)[0];}
  archmageLoaded=true;heroes[0].g.visible=false;
  console.info('Archmage GLB cargado',modelUrl,gltf.animations.map(c=>c.name));
 }catch(err){
  archmageLoadError=err;archmageLoaded=false;
  const detail=err?.message||String(err)||'Error desconocido';
  console.error('Error cargando Archmage GLB:',err);
  if(status)status.textContent='No se pudo cargar Archmage GLB: '+detail;
 }
}
function setArchmageMotion(name){
 if(!archmageMixer||!archmageActions[name]||archmageActionName===name)return;
 const next=archmageActions[name],prev=archmageActions[archmageActionName];
 next.reset().play();if(prev)next.crossFadeFrom(prev,.22,true);archmageActionName=name;
}

// Segundo protagonista GLB: Fire Mage conserva Idle, Walk y Run del archivo original.
let fireMageVisual=null,fireMageMixer=null,fireMageActions={},fireMageActionName='',fireMageLoaded=false;
async function loadFireMageModel(){
 const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
 const loader=new GLTFLoader();loader.setCrossOrigin('anonymous');
 const url=new URL('./assets/heroes/fire_mage_pro.glb',document.baseURI).href;
 const gltf=await new Promise((resolve,reject)=>loader.load(url,resolve,undefined,reject));
 if(!gltf.scene)throw new Error('Fire Mage GLB sin escena.');
 const model=gltf.scene;model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material?.map)o.material.map.colorSpace=THREE.SRGBColorSpace;}});
 const rawBox=new THREE.Box3().setFromObject(model),rawSize=rawBox.getSize(new THREE.Vector3());
 if(rawSize.y>0)model.scale.setScalar(1.78/rawSize.y);
 model.updateMatrixWorld(true);
 const fittedBox=new THREE.Box3().setFromObject(model),fittedCenter=fittedBox.getCenter(new THREE.Vector3());
 model.position.x-=fittedCenter.x;model.position.y-=fittedBox.min.y;model.position.z-=fittedCenter.z;
 model.updateMatrixWorld(true);
 fireMageVisual=new THREE.Group();fireMageVisual.add(model);fireMageVisual.position.set(1.12,-.22,0);hero.add(fireMageVisual);
 fireMageMixer=new THREE.AnimationMixer(model);
 for(const clip of gltf.animations){fireMageActions[clip.name.toLowerCase()]=fireMageMixer.clipAction(clip);}
 const idle=fireMageActions.idle||Object.values(fireMageActions)[0];if(idle){idle.play();fireMageActionName=idle===fireMageActions.idle?'idle':Object.keys(fireMageActions)[0];}
 fireMageLoaded=true;heroes[1].g.visible=false;
 console.info('Fire Mage GLB cargado',url,gltf.animations.map(c=>c.name));
}
function setFireMageMotion(name){
 if(!fireMageMixer||!fireMageActions[name]||fireMageActionName===name)return;
 const next=fireMageActions[name],prev=fireMageActions[fireMageActionName];next.reset().play();if(prev)next.crossFadeFrom(prev,.22,true);fireMageActionName=name;
}

// Modelos ambientales del mercado. Se cargan en segundo plano y no bloquean el inicio.
const marketModels={gargoyle:null,spellbook:null,owl:null,merchant:null};
const marketModelMotion=[];
async function loadMarketModel(key,file,x,y,z,targetHeight,kind){
 try{
  const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader=new GLTFLoader();loader.setCrossOrigin('anonymous');
  const url=new URL('./assets/heroes/'+file,document.baseURI).href;
  const gltf=await new Promise((resolve,reject)=>loader.load(url,resolve,undefined,reject));
  const model=gltf.scene;if(!model)throw new Error('GLB sin escena: '+file);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material?.map)o.material.map.colorSpace=THREE.SRGBColorSpace;}});
  const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
  const scale=size.y>0?targetHeight/size.y:1;model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  const fitted=new THREE.Box3().setFromObject(model),center=fitted.getCenter(new THREE.Vector3());
  model.position.x-=center.x;model.position.y-=fitted.min.y;model.position.z-=center.z;
  model.updateMatrixWorld(true);
  const holder=new THREE.Group();holder.add(model);holder.position.set(x,y,z);holder.rotation.y=Math.PI;holder.visible=level===1;scene.add(holder);
  marketModels[key]=holder;marketModelMotion.push({holder,kind,baseY:y,phase:Math.random()*Math.PI*2});
 }catch(error){console.warn('No se pudo cargar modelo ambiental '+file,error);}
}
// Los cuatro GLB pasan a ser enemigos reales del nivel 1.
const marketEnemyFiles=['gargoyle_pro.glb','owl_pro.glb'];
let merchantShopVisual=null;
async function loadMarketEnemies(){
 try{
  const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader=new GLTFLoader();loader.setCrossOrigin('anonymous');
  const templates=await Promise.all(marketEnemyFiles.map(file=>new Promise((resolve,reject)=>loader.load(new URL('./assets/heroes/'+file,document.baseURI).href,g=>resolve(g.scene),undefined,reject))));
  const heights=[1.32,1.05];
  templates.forEach((template,index)=>{
   template.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material?.map)o.material.map.colorSpace=THREE.SRGBColorSpace;}});
   const box=new THREE.Box3().setFromObject(template),size=box.getSize(new THREE.Vector3()),scale=size.y>0?heights[index]/size.y:1;
   template.scale.setScalar(scale);template.updateMatrixWorld(true);
   const fitted=new THREE.Box3().setFromObject(template),center=fitted.getCenter(new THREE.Vector3());
   template.position.set(-center.x,-fitted.min.y,-center.z);template.updateMatrixWorld(true);
  });
  function makeArcaneWisp(){
   const g=new THREE.Group();
   const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.34,2),new THREE.MeshStandardMaterial({color:0x8b65d8,emissive:0x5227a8,emissiveIntensity:1.8,roughness:.28,metalness:.18}));
   core.scale.set(.82,1.12,.72);g.add(core);
   const eyeMat=new THREE.MeshBasicMaterial({color:0xc9faff});
   for(const x of [-.13,.13]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),eyeMat);eye.position.set(x,.08,.27);g.add(eye);}
   for(let k=0;k<3;k++){const tail=new THREE.Mesh(new THREE.ConeGeometry(.11,.42,12),new THREE.MeshStandardMaterial({color:0x6544bd,emissive:0x29115f,emissiveIntensity:.8,roughness:.5}));tail.position.set((k-1)*.16,-.38,-.02);tail.rotation.z=(k-1)*-.25;g.add(tail);}
   const halo=new THREE.Mesh(new THREE.TorusGeometry(.42,.025,8,32),new THREE.MeshBasicMaterial({color:0x9e83ff,transparent:true,opacity:.75}));halo.position.y=.04;halo.rotation.x=Math.PI/2;g.add(halo);
   g.scale.setScalar(.72);return g;
  }
  foes.forEach((foe,i)=>{
   const index=i%3,slot=foe.children[0];slot.clear();
   let visual;
   if(index===0){visual=templates[0].clone(true);foe.userData.enemyKind='gargoyle';visual.rotation.z=-.035;}
   else if(index===1){visual=templates[1].clone(true);foe.userData.enemyKind='owl';visual.rotation.x=.035;}
   else{visual=makeArcaneWisp();foe.userData.enemyKind='wisp';}
   slot.add(visual);foe.userData.customGLB=true;
  });
  const merchantGltf=await new Promise((resolve,reject)=>loader.load(new URL('./assets/heroes/merchant_pro.glb',document.baseURI).href,resolve,undefined,reject));
  merchantShopVisual=merchantGltf.scene;
  merchantShopVisual.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material?.map)o.material.map.colorSpace=THREE.SRGBColorSpace;}});
  const merchantBox=new THREE.Box3().setFromObject(merchantShopVisual),merchantSize=merchantBox.getSize(new THREE.Vector3()),merchantScale=merchantSize.y>0?1.72/merchantSize.y:1;
  merchantShopVisual.scale.setScalar(merchantScale);merchantShopVisual.updateMatrixWorld(true);
  const merchantFit=new THREE.Box3().setFromObject(merchantShopVisual),merchantCenter=merchantFit.getCenter(new THREE.Vector3());
  merchantShopVisual.position.set(-merchantCenter.x,-merchantFit.min.y,-merchantCenter.z);
  const merchantHolder=new THREE.Group();merchantHolder.add(merchantShopVisual);merchantHolder.position.set(2.2,0,-5.6);merchantHolder.rotation.y=Math.PI;merchantHolder.visible=false;scene.add(merchantHolder);merchantShopVisual=merchantHolder;
  console.info('Enemigos GLB del mercado cargados:',marketEnemyFiles);
 }catch(error){console.warn('No se pudieron cargar los enemigos GLB; se mantienen los enemigos originales.',error);}
}
function updateMarketModels(now,dt){
 if(level===1||(level>=3&&level<=5))dungeonTick?.(now,hero.position.z);if(level===2)cryptTick?.(now,hero.position.z);
 for(const item of marketModelMotion){
  const {holder,kind,baseY,phase}=item;
  if(kind==='spellbook'){holder.position.y=baseY+Math.sin(now*.002+phase)*.16;holder.rotation.y+=dt*.55;holder.rotation.z=Math.sin(now*.0015+phase)*.08;}
  else if(kind==='owl'){holder.position.y=baseY+Math.sin(now*.003+phase)*.12;holder.rotation.z=Math.sin(now*.004+phase)*.07;}
  else if(kind==='gargoyle'){holder.position.y=baseY+Math.sin(now*.0022+phase)*.09;holder.rotation.z=Math.sin(now*.0018+phase)*.035;}
  else holder.rotation.y=Math.PI+Math.sin(now*.0008+phase)*.045;
 }
}
function pickHero(i,preview=false){
 localStorage.whHero=i;
 heroes.forEach((h,k)=>{h.g.visible=(preview||k===i)&&!(k===0&&archmageLoaded)&&!(k===1&&fireMageLoaded);h.g.position.x=preview?(k===0?-.7:.7):0;});
 if(archmageVisual){archmageVisual.visible=preview||i===0;archmageVisual.position.x=preview?-.7:0;}
 if(fireMageVisual){fireMageVisual.visible=preview||i===1;fireMageVisual.position.x=preview?.7:0;}
 ({arms,legs,cape}=heroes[i]);
 const attackButton=document.getElementById('spellButton');
 if(attackButton){
  const mage=i===0;
  const label=attackButton.querySelector('.control-label');
  if(label)label.textContent=mage?'HECHIZO':'ESPADA';
  attackButton.setAttribute('aria-label',mage?'Lanzar magia':'Lanzar espada');
  const spellIcon=attackButton.querySelector('.icon-spell');
  const swordIcon=attackButton.querySelector('.icon-sword');
  if(spellIcon)spellIcon.style.display=mage?'block':'none';
  if(swordIcon)swordIcon.style.display=mage?'none':'block';
 }
}
pickHero(Number(localStorage.whHero)===1?1:0,true);
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.52,32),new THREE.MeshBasicMaterial({color:0x173c2c,transparent:true,opacity:.3}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;hero.add(shadow);

// Monedas sobre el sendero: al acercarse se recogen y otorgan XP.
let coinCount=Math.max(0,Number(localStorage.whCoins)||0),xp=Math.max(0,Number(localStorage.whXp)||0),totalMeters=Math.max(0,Number(localStorage.whMeters)||0),sessionMeters=0;
let campaignStartedAt=Number(localStorage.whCampaignStartedAt||0);let campaignCoinsStart=Number(localStorage.whCampaignCoinsStart??coinCount);function startCampaignClock(){if(!campaignStartedAt){campaignStartedAt=Date.now();localStorage.whCampaignStartedAt=campaignStartedAt;campaignCoinsStart=coinCount;localStorage.whCampaignCoinsStart=campaignCoinsStart;}}
function timeLabel(ms){const sec=Math.max(0,Math.floor(ms/1000)),h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return [h,m,s].map(v=>String(v).padStart(2,'0')).join(':');}
const savedSpellLevel=Number(localStorage.whSpellLevel||0);let spellPowerLevel=Number.isFinite(savedSpellLevel)?Math.max(0,Math.floor(savedSpellLevel)):0;
// Compatibilidad: conserva el poder ya ganado en versiones anteriores; las próximas pociones suman +25% cada una.
let spellDamage=Number(localStorage.whSpellDamage);if(!Number.isFinite(spellDamage)||spellDamage<=0)spellDamage=Math.pow(1.5,spellPowerLevel);localStorage.whSpellDamage=spellDamage;
const spellPalette=[0x7ff9ff,0xb58aff,0xff65c8,0xffbd4a,0x83ff83,0xff6b62,0x72a9ff,0xf4f0ff];
function spellColor(){return spellPalette[spellPowerLevel%spellPalette.length];}
function updateSpellAppearance(){spellMat.color.setHex(spellColor());spellMat.needsUpdate=true;}
const shopCatalog=[
 {id:'hat_blue',type:'hat',name:'Sombrero azul',price:100,color:0x4b8cff,desc:'Un sombrero arcano azul.'},
 {id:'hat_violet',type:'hat',name:'Sombrero violeta',price:100,color:0x9b63e8,desc:'Un sombrero arcano violeta.'},
 {id:'wand_purple',type:'wand',name:'Vara astral',price:150,color:0xb58aff,desc:'Hechizos de energía violeta.'},
 {id:'wand_gold',type:'wand',name:'Vara solar',price:150,color:0xffbd4a,desc:'Hechizos de energía dorada.'}
];
let shopOwned=[];try{shopOwned=JSON.parse(localStorage.whShopOwned||'[]');if(!Array.isArray(shopOwned))shopOwned=[];}catch{shopOwned=[];}
let equippedHat=localStorage.whEquippedHat||'',equippedWand=localStorage.whEquippedWand||'';
let shopHat=null;
function makeShopHat(){
 if(shopHat)return shopHat;
 shopHat=new THREE.Group();
 const brim=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.045,32),new THREE.MeshStandardMaterial({color:0x4b8cff,roughness:.72}));
 const crown=new THREE.Mesh(new THREE.ConeGeometry(.17,.38,32),new THREE.MeshStandardMaterial({color:0x4b8cff,roughness:.72}));
 brim.position.y=0;crown.position.y=.2;shopHat.add(brim,crown);shopHat.position.set(0,1.83,0);shopHat.visible=false;hero.add(shopHat);return shopHat;
}
function applyShopCosmetics(){
 const hat=makeShopHat(),item=shopCatalog.find(x=>x.id===equippedHat&&x.type==='hat');
 hat.visible=!!item;
 if(item)hat.children.forEach(mesh=>{mesh.material.color.setHex(item.color);mesh.material.needsUpdate=true;});
 const wand=shopCatalog.find(x=>x.id===equippedWand&&x.type==='wand');
 if(wand){spellMat.color.setHex(wand.color);spellMat.needsUpdate=true;}else updateSpellAppearance();
}
function renderShop(){
 const root=$('shopItems');if(!root)return;root.innerHTML='';
 $('shopBalance').textContent=coinCount+' monedas';
 for(const item of shopCatalog){
  const owned=shopOwned.includes(item.id),equipped=item.type==='hat'?equippedHat===item.id:equippedWand===item.id;
  const row=document.createElement('div');row.className='shop-item';
  const swatch=document.createElement('span');swatch.className='shop-swatch';swatch.style.background='#'+item.color.toString(16).padStart(6,'0');
  const info=document.createElement('span');info.className='shop-info';info.innerHTML='<strong>'+item.name+'</strong><small>'+item.desc+'</small>';
  const button=document.createElement('button');button.className='shop-buy';button.textContent=equipped?'EQUIPADO':owned?'EQUIPAR':item.price+' 🪙';button.disabled=equipped||(!owned&&coinCount<item.price);
  button.addEventListener('click',()=>buyShopItem(item.id));
  row.append(swatch,info,button);root.append(row);
 }
}
function buyShopItem(id){
 const item=shopCatalog.find(x=>x.id===id);if(!item)return;
 if(!shopOwned.includes(id)){if(coinCount<item.price){banner('No tenés monedas suficientes');return;}coinCount-=item.price;shopOwned.push(id);localStorage.whCoins=coinCount;localStorage.whShopOwned=JSON.stringify(shopOwned);}
 if(item.type==='hat'){equippedHat=id;localStorage.whEquippedHat=id;}else{equippedWand=id;localStorage.whEquippedWand=id;}
 applyShopCosmetics();refresh();renderShop();tone(520,920,.22,.18,'triangle');
}

const coins=[];const coinGeo=new THREE.TorusGeometry(.18,.04,10,32);
for(let i=0;i<18;i++){const c=new THREE.Mesh(coinGeo,gold);c.userData.h=i%3===2?2.6:.95;c.position.set((Math.random()-.5)*4.4,c.userData.h,-5-i*5.2);c.rotation.x=Math.PI/2;c.castShadow=true;c.userData.isCoin=true;scene.add(c);coins.push(c);scenery.push(c);}
const $=id=>document.getElementById(id);function fmt(m){return m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m';}
const TEST_BACKUP_KEY='whTestSnapshot',TEST_MODE_KEY='whTestMode';
function restoreTestProgress(){
 try{
  const raw=localStorage.getItem(TEST_BACKUP_KEY);
  if(raw){
   const snapshot=JSON.parse(raw),values=snapshot?.values;
   if(values&&typeof values==='object'){
    const currentKeys=[];
    for(let i=0;i<localStorage.length;i++){
     const key=localStorage.key(i);
     if(key?.startsWith('wh')&&key!==TEST_BACKUP_KEY&&key!==TEST_MODE_KEY)currentKeys.push(key);
    }
    currentKeys.forEach(key=>localStorage.removeItem(key));
    Object.entries(values).forEach(([key,value])=>{
     if(key.startsWith('wh')&&key!==TEST_BACKUP_KEY&&key!==TEST_MODE_KEY&&value!==null)localStorage.setItem(key,String(value));
    });
   }
  }
 }catch(error){console.warn('No se pudo restaurar el progreso guardado antes de las pruebas.',error);}
 localStorage.removeItem(TEST_BACKUP_KEY);
 localStorage.removeItem(TEST_MODE_KEY);
}
function saveTestProgress(){
 const values={};
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);
  if(key?.startsWith('wh')&&key!==TEST_BACKUP_KEY&&key!==TEST_MODE_KEY)values[key]=localStorage.getItem(key);
 }
 localStorage.setItem(TEST_BACKUP_KEY,JSON.stringify({version:1,values,savedAt:Date.now()}));
 localStorage.setItem(TEST_MODE_KEY,'1');
}
const launchParams=new URLSearchParams(location.search);
let testModeActive=localStorage.getItem(TEST_MODE_KEY)==='1'&&launchParams.get('pruebas')==='1';
if(localStorage.getItem(TEST_MODE_KEY)==='1'&&!testModeActive)restoreTestProgress();
const LEVEL_M=360,LEVEL_LENGTH_VERSION='360m-v1';
if(!localStorage.whRun3)localStorage.whRun3=Math.floor(Number(localStorage.whRun||0)/500)*300;
if(localStorage.whLevelLengthVersion!==LEVEL_LENGTH_VERSION){
 localStorage.whRun3=String(Math.max(0,Number(localStorage.whRun3)||0)*1.2);
 localStorage.whLevelLengthVersion=LEVEL_LENGTH_VERSION;
}
let run=Number(localStorage.whRun3),farZ=0,enemyAssaultTriggeredLevel=0;
const themes=[
 {name:'Mazmorra de la Ciudadela',sky:['#477eaa','#b8cbd1','#f1d6a7'],fog:0xb7c4c6,ground:0x8c887d,path:0x76716a,a:0x5b594f,b:0x9b8465,hill:0x69747a,fly:0xffd58a,light:2.5,obs:[0,5,4,1],pitch:1.08,speed:2.8},
 {name:'Cripta Olvidada',sky:['#08041c','#3a1668','#a0489c'],fog:0x4a2a70,ground:0x35564a,path:0x7a6390,a:0x3d2163,b:0x6b35a0,hill:0x24124a,fly:0x7dff6a,light:1.4,obs:[1,2,3],pitch:.75,speed:3.1},
 {name:'Cumbres heladas',sky:['#3565b8','#a9d8ff','#ffffff'],fog:0xd6ecff,ground:0xeaf6ff,path:0xa9c4de,a:0xffffff,b:0x8fd0e8,hill:0xbcd9f5,fly:0xffffff,light:2.2,obs:[0,4,2],pitch:1.25,speed:3.4},
 {name:'Valle del dragón',sky:['#2a0610','#c2341f','#ffc04d'],fog:0xa04530,ground:0x4a2b2b,path:0xc47a45,a:0x8c1f18,b:0xe8641c,hill:0x3a1018,fly:0xff8a1f,light:1.8,obs:[2,4,3,0],pitch:.6,speed:3.7},
 {name:'Reino de los Elfos',sky:['#123c43','#51b58c','#e2ffd0'],fog:0x8acbb0,ground:0x3c8b65,path:0xc9b982,a:0x176b52,b:0x78d69a,hill:0x286c61,fly:0xb9ffe1,light:2.25,obs:[4,0,4,1],pitch:1.18,speed:3.2},
 {name:'Torre de los Hechiceros Oscuros',sky:['#100b27','#39215e','#a34ac4'],fog:0x4b3470,ground:0x39304d,path:0x76628f,a:0x32234e,b:0x7651a8,hill:0x211735,fly:0xc99aff,light:1.35,obs:[5,1,5,3],pitch:.72,speed:3.5},
 {name:'Aldea de los Duendes',sky:['#31451d','#91ad48','#f0d68a'],fog:0xa5b77a,ground:0x668044,path:0xc4a36a,a:0x456d2b,b:0x9ebc4b,hill:0x536c32,fly:0xffe77d,light:2.0,obs:[6,0,6,1],pitch:1.08,speed:3.4},
 {name:'Reino de los Muñecos de Galletita',sky:['#7c3b50','#e89a83','#ffe1a8'],fog:0xf0b8a2,ground:0xb97858,path:0xf0d3a1,a:0x9b5538,b:0xe5a66b,hill:0x9c5a55,fly:0xfff2c9,light:2.15,obs:[7,3,7,0],pitch:1.3,speed:3.6},
 {name:'Infierno de los Diablos',sky:['#140204','#7a0f12','#ff5a1f'],fog:0x6b1a14,ground:0x2e1416,path:0x8a3b2e,a:0x3a0a0a,b:0xb32414,hill:0x1c0506,fly:0xff5a1f,light:1.7,obs:[2,4,2,0],pitch:.55,speed:3.7},
 {name:'Bosque de las Brujas',sky:['#04110d','#173d2e','#6a8f3a'],fog:0x2f4a36,ground:0x26402c,path:0x6d6650,a:0x14241a,b:0x3d5c24,hill:0x0d1f16,fly:0x8dff3a,light:1.5,obs:[1,2,3],pitch:.68,speed:3.4},
 {name:'Jardines del Reloj de Cobre',sky:['#182c42','#6c9b9b','#e4c68a'],fog:0x8fa8a1,ground:0x5b7770,path:0xc5a16a,a:0x416b68,b:0x9eaa77,hill:0x3b5660,fly:0xffd879,light:1.9,obs:[0,5,4,1],pitch:.92,speed:3.5},
 {name:'Biblioteca Sumergida',sky:['#061d35','#146c83','#8ac8c1'],fog:0x367e88,ground:0x286b6b,path:0x8bb5a7,a:0x174c5b,b:0x5db7a9,hill:0x123b53,fly:0x9affed,light:1.5,obs:[1,6,2,4],pitch:.8,speed:3.6},
 {name:'Islas Flotantes',sky:['#3b4f9c','#8fc7ee','#f7e6bb'],fog:0xa4cbe0,ground:0x6fae83,path:0xd5bd8e,a:0x4b9b70,b:0x9bd7a3,hill:0x5e82a8,fly:0xfff3b0,light:2.3,obs:[2,0,5,3],pitch:1.3,speed:3.7},
 {name:'Carnaval de la Luna',sky:['#160e35','#55306f','#e28db7'],fog:0x79518a,ground:0x4c3764,path:0xb783a0,a:0x492a75,b:0xb84d91,hill:0x2d204d,fly:0xffd8f4,light:1.6,obs:[3,7,1,5],pitch:.7,speed:3.8},
 {name:'Dunas de Cristal Ámbar',sky:['#6b351e','#d18a45','#ffe3a1'],fog:0xe2ad70,ground:0xc28a4e,path:0xf0d39b,a:0x9a6236,b:0xe2b36d,hill:0x8e552e,fly:0xfff0b5,light:2.35,obs:[4,2,7,0],pitch:1.05,speed:3.9},
 {name:'Ciudad de los Engranajes',sky:['#18202b','#526777','#d4b27b'],fog:0x71818b,ground:0x58636b,path:0x9e927d,a:0x394d5c,b:0x879c9e,hill:0x34414d,fly:0xffd16b,light:1.65,obs:[5,0,5,6],pitch:.88,speed:4.0},
 {name:'Reino Coralino',sky:['#06334a','#168b9b','#b1e5d6'],fog:0x4e9da0,ground:0x398b82,path:0xb6c5a2,a:0x167a77,b:0x73cbb4,hill:0x17606d,fly:0xa8fff2,light:1.85,obs:[6,2,4,1],pitch:1.2,speed:4.1},
 {name:'Archipiélago del Vendaval',sky:['#18345a','#5388bd','#d5d8d0'],fog:0x789cb4,ground:0x577b69,path:0xc6a77a,a:0x315b57,b:0x86a77b,hill:0x365978,fly:0xf5e3a4,light:2.1,obs:[7,5,2,0],pitch:.95,speed:4.2},
 {name:'Laberinto de los Espejos',sky:['#181b38','#555c8b','#c3bce0'],fog:0x777b9e,ground:0x555b78,path:0xb8b4ce,a:0x393e66,b:0x9995bd,hill:0x343657,fly:0xdedcff,light:1.7,obs:[1,5,7,3],pitch:.78,speed:4.3},
 {name:'Ciudadela de la Lluvia Estelar',sky:['#090d2c','#263d79','#9877bd'],fog:0x3e4c83,ground:0x343d6d,path:0x8b7fae,a:0x202b5a,b:0x686fb0,hill:0x20254f,fly:0xb9caff,light:1.55,obs:[5,6,3,7],pitch:1.4,speed:4.4},
 {name:'El Umbral del Vacío',sky:['#03040d','#10152c','#39245f'],fog:0x17162f,ground:0x171a2b,path:0x48415f,a:0x1b2341,b:0x55447c,hill:0x090d20,fly:0xc49aff,light:1.25,obs:[5,7,6,3],pitch:.55,speed:3.2}];
const jumpTo=Number(launchParams.get('nivel'));
if(jumpTo>=1&&jumpTo<=30)run=(jumpTo-1)*LEVEL_M;
if(testModeActive&&jumpTo>=1&&jumpTo<=30){
 launchParams.delete('nivel');
 const remainingQuery=launchParams.toString();
 history.replaceState(null,'',location.pathname+(remainingQuery?'?'+remainingQuery:'')+location.hash);
}
let level=Math.min(30,1+Math.floor(run/LEVEL_M)),theme,bannerTimer;
let diff=1,pace=1,shotColor=0xff2bd6;function shooter(){return level===99;}function enemyType(){return Math.min(20,level-1);}function enemyHP(t){return level===1?2:3;}function enemyHPold(t){return t===0?2:t<15?3:t<10?[1,2,2,2,1,2,2,2,2,2][t]:t===20?3:2+Math.floor((t-10)/4);}function bossBaseScale(){return level===99?3.5:1.3;}

// Superficies PBR por mundo: cada nivel tiene suelo y sendero con patrón y relieve propios.
function makeWorldSurface(theme,index,isPath){
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
 const forestDirt=isPath&&index>=15&&index<=19;
 const dirtPalette=[0x896744,0x80684a,0x806a50,0x79634a,0x765f49];
 const base=new THREE.Color(forestDirt?dirtPalette[index-15]:(isPath?theme.path:theme.ground));
 const hex='#'+base.getHexString();x.fillStyle=hex;x.fillRect(0,0,512,512);
 if(isPath){
  if(index>=15&&index<=19){ // tierra en los senderos de la etapa final del bosque
   const dark='#'+base.clone().multiplyScalar(.62).getHexString();
   const light='#'+base.clone().lerp(new THREE.Color(0xe7d1a8),.2).getHexString();
   const grad=x.createLinearGradient(0,0,512,0);
   grad.addColorStop(0,dark);grad.addColorStop(.16,hex);grad.addColorStop(.5,light);
   grad.addColorStop(.84,hex);grad.addColorStop(1,dark);
   x.fillStyle=grad;x.fillRect(0,0,512,512);
   for(let k=0;k<15000;k++){
    const xx=Math.random()*512,yy=Math.random()*512,r=.35+Math.random()*2.1;
    x.globalAlpha=.12+Math.random()*.23;
    x.fillStyle=k%3===0?dark:k%3===1?light:'#5f4936';
    x.beginPath();x.ellipse(xx,yy,r,r*(.45+Math.random()*.55),Math.random()*.6,0,Math.PI*2);x.fill();
   }
   x.globalAlpha=.28;
   for(let k=0;k<120;k++){
    const xx=Math.random()*512,yy=Math.random()*512;
    x.fillStyle=k%2?'#56432f':'#d0b187';
    x.beginPath();x.ellipse(xx,yy,2+Math.random()*7,1+Math.random()*3,Math.random()*.8,0,Math.PI*2);x.fill();
   }
   if(index>=17){
    for(let side=0;side<2;side++)for(let k=0;k<115;k++){
     const xx=side===0?Math.random()*78:434+Math.random()*78,yy=Math.random()*512;
     const rx=7+Math.random()*23,ry=3+Math.random()*12;
     x.globalAlpha=.24+Math.random()*.42;x.fillStyle=k%3===0?'#ffffff':k%3===1?'#d9e9f6':'#b9d2e7';
     x.beginPath();x.ellipse(xx,yy,rx,ry,(Math.random()-.5)*.35,0,Math.PI*2);x.fill();
    }
    for(let k=0;k<420;k++){
     x.globalAlpha=.12+Math.random()*.24;x.fillStyle='#f3f8ff';
     x.beginPath();x.arc(Math.random()*512,Math.random()*512,.5+Math.random()*1.7,0,Math.PI*2);x.fill();
    }
   }
   x.globalAlpha=1;
  }else{
  const dark='#'+base.clone().multiplyScalar(.68).getHexString(),light='#'+base.clone().lerp(new THREE.Color(0xffffff),.24).getHexString();
  if([2,5,10,15,18,19].includes(index)){ // losas y bloques de piedra
   for(let y=0;y<512;y+=48)for(let xx=0;xx<512;xx+=86){const ox=(Math.floor(y/48)%2)*43;x.fillStyle=(xx+y)%3?hex:light;x.fillRect(xx-ox+3,y+3,80,42);x.strokeStyle=dark;x.lineWidth=3;x.strokeRect(xx-ox+3,y+3,80,42);}
  }else if([3,8,20].includes(index)){ // basalto y grietas incandescentes
   for(let k=0;k<150;k++){const xx=Math.random()*512,yy=Math.random()*512;x.strokeStyle=k%3?'rgba(10,5,8,.38)':'rgba(255,110,35,.72)';x.lineWidth=k%3?2:3;x.beginPath();x.moveTo(xx,yy);x.lineTo(xx+(Math.random()-.5)*35,yy+8+Math.random()*42);x.lineTo(xx+(Math.random()-.5)*55,yy+40+Math.random()*50);x.stroke();}
  }else if([7,13,14].includes(index)){ // sendero cálido, arena o confeti
   for(let k=0;k<900;k++){x.fillStyle=k%3?'rgba(255,238,190,.18)':'rgba(90,40,35,.16)';x.beginPath();x.arc(Math.random()*512,Math.random()*512,1+Math.random()*4,0,Math.PI*2);x.fill();}
  }else{ // adoquines orgánicos, raíces o placas
   for(let y=0;y<512;y+=64)for(let xx=0;xx<512;xx+=64){x.strokeStyle='rgba(20,25,28,.2)';x.lineWidth=2;x.strokeRect(xx+4,y+4,56,56);if(index===1||index===9||index===11){x.strokeStyle='rgba(10,35,28,.32)';x.beginPath();x.moveTo(xx+8,y+54);x.quadraticCurveTo(xx+28,y+10,xx+52,y+7);x.stroke();}}
  }
  }
 }else{
  for(let k=0;k<10500;k++){const v=Math.random(),xx=Math.random()*512,yy=Math.random()*512;x.fillStyle=v>.5?'rgba(255,255,255,.075)':'rgba(10,15,20,.09)';x.fillRect(xx,yy,.7+Math.random()*2,.7+Math.random()*2);}
  if([1,9,16].includes(index)){for(let k=0;k<240;k++){x.strokeStyle='rgba(8,30,20,.24)';x.lineWidth=1+Math.random()*2;x.beginPath();const xx=Math.random()*512,yy=Math.random()*512;x.moveTo(xx,yy);x.quadraticCurveTo(xx+20,yy+15,xx+(Math.random()-.5)*65,yy+35);x.stroke();}}
  if([2,3,8,14,18,19,20].includes(index)){for(let k=0;k<180;k++){x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.arc(Math.random()*512,Math.random()*512,1+Math.random()*5,0,Math.PI*2);x.fill();}}
 }
 const color=new THREE.CanvasTexture(c);color.colorSpace=THREE.SRGBColorSpace;color.wrapS=color.wrapT=THREE.RepeatWrapping;color.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
 const bumpCanvas=document.createElement('canvas');bumpCanvas.width=bumpCanvas.height=512;const b=bumpCanvas.getContext('2d');b.drawImage(c,0,0);const bump=new THREE.CanvasTexture(bumpCanvas);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.anisotropy=color.anisotropy;
 const m=new THREE.MeshStandardMaterial({color:0xffffff,map:color,bumpMap:bump,bumpScale:isPath?.075:.045,roughness:isPath?.91:.98,metalness:[5,10,15,18,20].includes(index)?.08:.015});
 color.repeat.set(isPath?1:2800,isPath?4200:2800);bump.repeat.copy(color.repeat);return m;
}
const worldSurfaces=themes.map((t,i)=>({ground:makeWorldSurface(t,i,false),path:makeWorldSurface(t,i,true)}));
// Decoración lateral secundaria: rocas, cristales, tótems, árboles y estructuras propias de cada mundo.
const worldDress=[];
const dressColors=themes.map(t=>[
 new THREE.MeshStandardMaterial({color:t.a,roughness:.88}),
 new THREE.MeshStandardMaterial({color:t.b,roughness:.78}),
 new THREE.MeshStandardMaterial({color:t.path,roughness:.72}),
 new THREE.MeshStandardMaterial({color:t.fly,emissive:t.fly,emissiveIntensity:.18,roughness:.32})
]);
const dressGeos=[new THREE.DodecahedronGeometry(.55,1),new THREE.ConeGeometry(.42,1.35,7),new THREE.CylinderGeometry(.16,.3,1.5,8),new THREE.OctahedronGeometry(.35,1)];
for(let i=0;i<8;i++)for(const side of [-1,1]){
 const rootGroup=new THREE.Group(),variants=[];
 for(let n=0;n<21;n++){
  const v=new THREE.Group(),m=dressColors[n];
  for(let k=0;k<5;k++){
   const type=(n+k+i)%4,mesh=new THREE.Mesh(dressGeos[type],m[(k+type)%4]);
   mesh.position.set((k-2)*.23,.3+(k%3)*.2,(k%2-.5)*.48);
   mesh.scale.set(type===2?1.25:1, type===1?1.15:1, type===3?.72:1);
   mesh.rotation.z=(k-2)*.13;mesh.castShadow=false;mesh.receiveShadow=true;v.add(mesh);
  }
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.48,.62,.16,8),m[2]);base.position.y=.08;base.castShadow=false;v.add(base);
  variants.push(v);rootGroup.add(v);
 }
 rootGroup.position.set(side*(4.15+(i%2)*.28),0,8-i*19);rootGroup.userData.worldDress=true;
 scene.add(rootGroup);worldDress.push({root:rootGroup,variants});scenery.push(rootGroup);
}

/* Distritos arquitectónicos completos para los mundos 2–21.
   Conservan el ancho de la avenida del Mercado y cambian la silueta por temática. */
const themedDistricts=[];
const districtGeo={
 wall:new THREE.BoxGeometry(72,8.8,5.8),base:new THREE.BoxGeometry(73,.72,6.05),
 cornice:new THREE.BoxGeometry(73,.28,6.5),beam:new THREE.BoxGeometry(1,1,1),
 window:new THREE.BoxGeometry(1.5,2,.12),door:new THREE.BoxGeometry(2.2,3,.18),
 arch:new THREE.TorusGeometry(1.15,.16,8,20,Math.PI),
 column:new THREE.CylinderGeometry(.22,.3,1,10),
 cone:new THREE.ConeGeometry(1,2,7),crystal:new THREE.OctahedronGeometry(1,0),
 sphere:new THREE.SphereGeometry(1,12,8),gear:new THREE.TorusGeometry(.72,.12,6,20)
};
function buildThemedDistrict(worldIndex){
 const t=themes[worldIndex],root=new THREE.Group(),pal=[
  new THREE.MeshStandardMaterial({color:t.ground,roughness:.94}),
  new THREE.MeshStandardMaterial({color:t.a,roughness:.84}),
  new THREE.MeshStandardMaterial({color:t.b,roughness:.78}),
  new THREE.MeshStandardMaterial({color:t.path,roughness:.82}),
  new THREE.MeshStandardMaterial({color:t.fly,emissive:t.fly,emissiveIntensity:.2,roughness:.34}),
  new THREE.MeshStandardMaterial({color:0x171923,roughness:.92})
 ];
 const add=(parent,geo,mat,x,y,z,sx=1,sy=1,sz=1,rz=0)=>{
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=rz;m.castShadow=false;m.receiveShadow=true;parent.add(m);return m;
 };
 for(let seg=0;seg<5;seg++)for(const side of [-1,1]){
  const h=8.4+(worldIndex%4)*.45,g=new THREE.Group();
  g.position.set(side*8.55,0,-seg*60);g.rotation.y=side<0?Math.PI/2:-Math.PI/2;root.add(g);
  add(g,districtGeo.wall,pal[0],0,h/2,0);
  add(g,districtGeo.base,pal[3],0,.36,.12);
  add(g,districtGeo.cornice,pal[2],0,h+.08,.1);
  // Paños, pilastras, vanos y marcos: la misma densidad arquitectónica del Mercado.
  for(let x=-34;x<=34;x+=8.5){
   add(g,districtGeo.beam,pal[2],x,h/2,2.98,.22,h*.53,.24);
   add(g,districtGeo.beam,pal[3],x,1.12,3.08,1.1,.12,.2);
   add(g,districtGeo.beam,pal[2],x,h-.55,3.04,1.35,.16,.2);
  }
  for(let x=-28;x<=28;x+=9.3){
   const wy=5.35;
   add(g,districtGeo.window,pal[5],x,wy,3.02,1,1,1);
   add(g,districtGeo.beam,pal[2],x-.86,wy,3.12,.12,2.25,.16);
   add(g,districtGeo.beam,pal[2],x+.86,wy,3.12,.12,2.25,.16);
   add(g,districtGeo.beam,pal[2],x,wy-1.08,3.12,1.85,.12,.16);
   add(g,districtGeo.beam,pal[2],x,wy+1.08,3.12,1.85,.12,.16);
   add(g,districtGeo.beam,pal[4],x,wy,3.2,.08,1.65,.08);
  }
  for(const x of [-18,0,18]){
   add(g,districtGeo.door,pal[5],x,1.62,3.04,1,1,1);
   add(g,districtGeo.beam,pal[1],x-1.18,1.62,3.18,.12,3.2,.18);
   add(g,districtGeo.beam,pal[1],x+1.18,1.62,3.18,.12,3.2,.18);
   add(g,districtGeo.beam,pal[2],x,3.22,3.18,2.5,.14,.2);
  }
  // Silueta propia por mundo: arcos, torres, raíces, cristales, engranajes y corales.
  const type=worldIndex;
  for(let x=-31;x<=31;x+=15.5){
   const z=3.45,offset=(Math.floor((x+31)/15.5)%2)*.35;
   if([0,4,9,12,16,19].includes(type)){
    add(g,districtGeo.cone,pal[1],x,h+1.0+offset,z,.85,1.25,.85);
    add(g,districtGeo.sphere,pal[4],x,h+1.75+offset,z,.2,.2,.2);
   }else if([2,8,14,18,20].includes(type)){
    add(g,districtGeo.crystal,pal[4],x,h+1.0+offset,z,.75,1.65,.75);
    add(g,districtGeo.crystal,pal[1],x+1.1,h+.45,z,.38,.9,.38);
   }else if([10,15].includes(type)){
    const gear=add(g,districtGeo.gear,pal[4],x,h*.66,z,.9,.9,.28);
    gear.rotation.y=Math.PI/2;
    add(g,districtGeo.column,pal[2],x,h+1.1,z,.16,2.2,.16);
   }else if([1,3,5,6,11,17].includes(type)){
    add(g,districtGeo.column,pal[1],x,h*.65,z,.8,1.55,.8);
    add(g,districtGeo.cone,pal[2],x,h+1.1,z,.65,.9,.65);
   }else{
    add(g,districtGeo.arch,pal[4],x,h*.67,z,.95,1.05,.28);
    add(g,districtGeo.sphere,pal[1],x,h+1.15,z,.48,.6,.42);
   }
  }
  // Contrafuertes y zócalos repetidos que dan escala y profundidad a la avenida.
  for(let x=-35;x<=35;x+=3.5){
   add(g,districtGeo.beam,pal[2],x,.16,3.16,3.35,.28,.25);
   if(Math.round(x)%2===0)add(g,districtGeo.beam,pal[1],x,2.0,3.2,.08,2.5,.12);
  }
 }
 // Arco monumental al fondo de cada mundo, centrado sobre el mismo eje de la calle.
 const gate=new THREE.Group();gate.position.set(0,0,-302);root.add(gate);
 for(const x of [-5.2,5.2])add(gate,districtGeo.column,pal[2],x,3.1,0,1,6.2,1);
 add(gate,districtGeo.beam,pal[2],0,6.2,0,11,.8,1.1);
 add(gate,districtGeo.arch,pal[4],0,5.7,-.08,4.8,4.8,.35);
 scene.add(root);root.visible=false;themedDistricts.push(root);
}
for(let wi=1;wi<21;wi++)buildThemedDistrict(wi);

const snowFloor=new THREE.Mesh(new THREE.PlaneGeometry(12.6,160),new THREE.MeshStandardMaterial({color:0xeef5ff,roughness:.95,transparent:true,opacity:.9}));
snowFloor.rotation.x=-Math.PI/2;snowFloor.position.y=.035;snowFloor.receiveShadow=true;snowFloor.visible=false;scene.add(snowFloor);
function applyTheme(){enemyAssaultTriggeredLevel=0;FOREST.forEach((v,i)=>{themes[i+5].name=v[4];bossNames[i+5]=v[5];});clearBalls();['Calabozo Nevado','Fosa de Hielo','Patio del Sol','Bosque Libre'].forEach((n,i)=>themes[i+2].name=n);for(const c of boss.children)c.children[0]?.userData.react?.('revive');diff=Math.min(5,1+.2*Math.floor((level-1)/5));pace=Math.sqrt(diff);if(!shooter())darkWizardHits=0;for(const q of hostileSpells)removeProjectile(q.m);hostileSpells.length=0;for(const q of spells)removeProjectile(q.m);spells.length=0;for(const q of boneProjectiles)scene.remove(q.m);boneProjectiles.length=0;heroAttack=null;foes.forEach(f=>{f.userData.pendingBoneThrow=null;});for(const q of finalProjectiles)scene.remove(q.m);finalProjectiles.length=0;for(const e of fx){if(e.o.parent)e.o.parent.remove(e.o);e.o.material?.dispose();}fx.length=0;bossIntroTimer=0;bossDying=false;bossDeathTimer=0;theme=themes[Math.min(level-1,20)];
 const previousBackground=scene.background;
 scene.background=canvasTex(64,512,g=>{const q=g.createLinearGradient(0,0,0,512);theme.sky.forEach((c,i)=>q.addColorStop(i*.4,c));q.addColorStop(1,theme.sky[2]);g.fillStyle=q;g.fillRect(0,0,64,512);g.fillStyle='rgba(6,8,24,.22)';g.fillRect(0,0,64,512);});
 if(previousBackground?.isTexture)previousBackground.dispose();
 scene.fog.color.set(theme.fog);scene.fog.near=28;scene.fog.far=118;grass.color.set(0xffffff);pathMat.color.set(0xffffff);ground.material=level===1?marketSideMat:worldSurfaces[level-1].ground;path.material=level===1?marketCobble:worldSurfaces[level-1].path;worldDress.forEach(({variants},i)=>variants.forEach((v,k)=>v.visible=level!==1&&k===level-1));themedDistricts.forEach((d,i)=>d.visible=level===i+2);setMarketEnvironment(level===1);leafA.color.set(theme.a);leafB.color.set(theme.b);leafC.color.set(theme.b).lerp(new THREE.Color(theme.a),.45);leafLight.color.set(theme.b).lerp(new THREE.Color(0xffffff),.35);
 props.forEach((g,i)=>{g.visible=!(level===1&&i===0);g.children.forEach((c,k)=>c.visible=k===Math.min(level-1,20));});sideWallSegments.forEach(g=>g.visible=false);path.scale.x=level===99?2.2:2.0;edgeMeshes.forEach((e,i)=>{e.position.x=(i?1:-1)*(level===99?6.68:6.35);e.visible=level!==1;});portal.visible=false;tuftMat.color.set(theme.b);hillMat.color.set(theme.hill);flyMat.color.set(theme.fly);hemi.intensity=level===1?1.32:theme.light*.78;sun.intensity=level===1?3.05:2.55;gfx.setTheme(theme.sky,theme.fly);hemi.intensity*=.7;moteMat.color.setHex(theme.fly);moteMat.opacity=level===1?.18:.52+.16*Math.sin(level*.8);
 logs.forEach((g,i)=>{
  const t=theme.obs[i%theme.obs.length],active=g.userData.obstacleActive===true;
  g.userData.w=[1.3,.7,.95,.6,.95,1.1,1.2,1.0][t];
  g.userData.d=[.42,.5,.48,.52,.48,.38,.52,.5][t];
  g.userData.jumpClearance=[1.05,1.28,1.34,1.0,1.42,1.68,1.12,1.25][t];
  g.visible=active&&!bossOn;
  obstacleVariants[i].forEach((v,k)=>v.visible=active&&k===t);
 });
 const t=enemyType();build(t);if(level===1)tuneMarketPBR();shotColor=t===9?0x6dff2e:t===20?0xa77cff:0xff2bd6;hostileMat.color.setHex(shotColor);foes.forEach(f=>{f.children.forEach((c,k)=>c.visible=k===t);f.userData.hp=enemyHP(t);f.userData.shotAt=0;f.userData.nextBoneAt=performance.now()+900+(f.userData.p/2)*380;f.visible=true;f.userData.dead=false;});potion.visible=false;bossOn=bossDead=boss.visible=false;boss.rotation.set(0,0,0);boss.scale.setScalar(bossBaseScale());boss.children.forEach((c,k)=>c.visible=k===t);finalMinions.forEach(o=>o.m.visible=false);finalAttackAt=0;portal.visible=false;hearts();
 marketModelMotion.forEach(({holder})=>{holder.visible=level===1;});
 sky.visible=!(level===1&&dungeonTick);path.visible=!(level===1&&dungeonTick);
 if(level===1&&dungeonTick){props.forEach(g=>g.visible=false);ground.material=new THREE.MeshStandardMaterial({color:0x2a2530,roughness:1});gfx.setTheme(['#0c0a18','#231d36','#3d2c3a'],0xff9a3c);scene.fog.color.set(0x191420);scene.fog.near=22;scene.fog.far=72;hemi.intensity=1.15;sun.intensity=1.9;moteMat.opacity=.3;}
 logs.forEach((g,i)=>{if(g.userData.kit){
  obstacleVariants[i].forEach(v=>v.visible=false);
  g.userData.w=g.userData.kitW;g.userData.d=g.userData.kitD;g.userData.jumpClearance=g.userData.kitClearance;
  g.userData.kit.visible=g.userData.obstacleActive===true&&!(level>=6&&level<=30&&g.userData.forest);
 }});
 if(cryptDistrict)cryptDistrict.visible=level===2;
 if(level===2&&cryptTick){[...worldDress.flatMap(w=>w.variants),...themedDistricts,...forestTrees,...forestRocks,...forestFlowers,...distantHills,...props,tufts,orb,sky,path,...edgeMeshes].forEach(o=>o.visible=false);ground.material=new THREE.MeshStandardMaterial({color:0x1c2a26,roughness:1});gfx.setTheme(['#06120f','#12302a','#1f4a3a'],0x4dff8a);scene.fog.color.set(0x0f201c);scene.fog.near=18;scene.fog.far=64;hemi.intensity=1.1;sun.intensity=1.5;moteMat.color.setHex(0x7dffb0);moteMat.opacity=.55;}
 else{tufts.visible=level!==1;sky.visible=!(level===1&&dungeonTick);path.visible=!(level===1&&dungeonTick);}
 for(const o of new Set(Object.values(outdoors)))o.show(false);
 if(level>=3&&level<=30){const snow=[3,4,9,10,13].includes(level),inside=level<6&&!!dungeonTick;
  [...worldDress.flatMap(w=>w.variants),...themedDistricts,...forestTrees,...forestRocks,...forestFlowers,...distantHills,...props,tufts,orb,sky,path,...edgeMeshes,...forestMushrooms].forEach(o=>o.visible=false);
  marketDistrict.visible=inside;outdoors[level]?.show(true,!inside);snowFloor.visible=snow&&inside;
  ground.material=new THREE.MeshStandardMaterial({color:snow?0xdfe9f5:inside?0x2a2530:0x3f8f3a,roughness:1});
  gfx.setTheme(snow?['#3f5f8c','#8fadcc','#d5e3f2']:['#2f86dd','#8fd0ff','#eaf8ff'],snow?0xcfe4ff:0xffe6a0);
  scene.fog.color.set(snow?0xbccde2:0xcdebff);scene.fog.near=24;scene.fog.far=80;hemi.intensity=snow?.9:1.1;sun.intensity=snow?1.4:2.2;moteMat.opacity=0;}
 else snowFloor.visible=false;
 if(level>=6&&level<=30)dressForest();
 logs.forEach((g,i)=>{
  const k=g.userData.forest;if(!k)return;
  k.visible=g.userData.obstacleActive===true&&level>=6&&level<=30;
  if(k.visible){
   obstacleVariants[i].forEach(v=>v.visible=false);
   if(g.userData.kit)g.userData.kit.visible=false;
   g.userData.w=g.userData.forestW;g.userData.d=g.userData.forestD;g.userData.jumpClearance=g.userData.forestClearance;
  }else if(g.userData.kit)g.userData.kit.visible=g.userData.obstacleActive===true;
 });
 campaignLook();
 banner('Nivel '+level+' · '+theme.name);}
function banner(text){const el=$('banner');el.textContent=text;el.hidden=false;clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>el.hidden=true,3500);}
function triggerEnemyAssault(){
 if(level>30||enemyAssaultTriggeredLevel===level)return;
 enemyAssaultTriggeredLevel=level;
 const t=enemyType();let pursuers=0;
 foes.forEach(f=>{
  if(!f.userData.assaultEligible)return;
  const actor=f.children[t]?.children[0];if(!actor)return;
  actor.userData.move='pursue';f.userData.pursuing=true;pursuers++;
 });
 if(pursuers){
  banner('¡Los enemigos decidieron atacarte!');
  $('status').textContent='¡La mitad de los enemigos viene hacia vos!';
  [392,494,659].forEach((n,i)=>tone(n,n*1.35,.32,.15,'triangle',i*.12));
 }
}
function progress(m){run+=m;totalMeters+=m;sessionMeters+=m;localStorage.whMeters=totalMeters;if(!bossDead)run=Math.min(run,level===99?20*LEVEL_M:level*LEVEL_M-1);localStorage.whRun3=run;const l=Math.min(30,1+Math.floor(run/LEVEL_M));if(l!==level){level=l;applyTheme();levelCard(l-1);[523,659,784,1047].forEach((f,i)=>tone(f,f,.35,.2,'square',i*.13));}if(level<=30&&enemyAssaultTriggeredLevel!==level&&run%LEVEL_M>=LEVEL_M*.5)triggerEnemyAssault();refresh();}
function refresh(){$('toNext').textContent=level===99?'¡JEFE FINAL!':run>=level*LEVEL_M-1?'¡JEFE!':Math.floor(run%LEVEL_M)+' / '+LEVEL_M+' m';$('distance').textContent=fmt(sessionMeters);$('totalDistance').textContent=fmt(totalMeters);$('xp').textContent=xp;$('totalXp').textContent=xp+' XP';$('coins').textContent=coinCount;$('totalCoins').textContent=coinCount;$('level').textContent=level;if($('spellPower'))$('spellPower').textContent='x'+spellDamage.toFixed(2);}
let joy={x:0,y:0},gpsActive=false,watchId=null,lastPos=null,prev=performance.now(),phase=0,moveVelocityX=0,moveVelocityZ=0;
let audioCtx=null,master=null,noise=null,muted=false;
function unlockAudio(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audioCtx){audioCtx=new AC();master=audioCtx.createGain();master.gain.value=muted?0:1;const comp=audioCtx.createDynamicsCompressor(),vol=audioCtx.createGain();vol.gain.value=2.2;master.connect(vol);vol.connect(comp);comp.connect(audioCtx.destination);noise=audioCtx.createBuffer(1,audioCtx.sampleRate*.2,audioCtx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);setInterval(music,320);}if(audioCtx.state!=='running'){audioCtx.resume().catch(()=>{});const b=audioCtx.createBufferSource();b.buffer=audioCtx.createBuffer(1,1,22050);b.connect(audioCtx.destination);b.start();}}
try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
for(const ev of ['touchend','pointerup','click','keydown'])addEventListener(ev,unlockAudio,true);
function tone(f,end,dur,vol,type='sine',delay=0){if(!audioCtx)return;const t=audioCtx.currentTime+delay,o=audioCtx.createOscillator(),g=audioCtx.createGain(),pan=audioCtx.createStereoPanner?audioCtx.createStereoPanner():null;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);if(pan){pan.pan.setValueAtTime(THREE.MathUtils.clamp(hero.position.x/3.2,-.72,.72),t);g.connect(pan);pan.connect(master);}else g.connect(master);o.start(t);o.stop(t+dur+.02);}
function thud(freq,vol){if(!audioCtx)return;const src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=noise;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;src.connect(f);f.connect(g);g.connect(master);src.start();}
// Música original de exploración fantástica. OGG es la versión preparada para loop;
// MP3 queda como respaldo para navegadores sin soporte Ogg Vorbis.
const BACKGROUND_MUSIC_SOURCES=[
 {url:'https://soundimage.org/wp-content/uploads/2025/10/The-Lost-Island-of-Jewels.ogg',type:'audio/ogg; codecs="vorbis"'},
 {url:'https://soundimage.org/wp-content/uploads/2020/12/The-Lost-Island-of-Jewels.mp3',type:'audio/mpeg'}
];
let backgroundMusic=null;
function music(){
 if(!backgroundMusic&&(paused||document.hidden||muted))return;
 if(!backgroundMusic){
  backgroundMusic=new Audio();
  backgroundMusic.loop=true;
  backgroundMusic.preload='auto';
  backgroundMusic.volume=.12;
  backgroundMusic.muted=muted;
  const preferred=BACKGROUND_MUSIC_SOURCES.find(source=>backgroundMusic.canPlayType(source.type)!=='');
  const selected=preferred||BACKGROUND_MUSIC_SOURCES[1];
  backgroundMusic.src=selected.url;
  if(selected===BACKGROUND_MUSIC_SOURCES[0]){
   backgroundMusic.addEventListener('error',()=>{
    if(backgroundMusic.dataset.mp3Fallback==='used')return;
    backgroundMusic.dataset.mp3Fallback='used';
    backgroundMusic.src=BACKGROUND_MUSIC_SOURCES[1].url;
    backgroundMusic.load();
    if(!paused&&!document.hidden&&!muted)backgroundMusic.play().catch(()=>{});
   });
  }
 }
 backgroundMusic.muted=muted;
 if(paused||document.hidden||muted){
  if(!backgroundMusic.paused)backgroundMusic.pause();
  return;
 }
 if(backgroundMusic.paused)backgroundMusic.play().catch(()=>{});
}
function playCoinSound(){tone(988,988,.12,.12,'square');tone(1319,1319,.3,.12,'square',.08);}
addEventListener('pointerdown',unlockAudio);
$('muteButton').onclick=()=>{unlockAudio();tone(660,990,.25,.2,'square');muted=!muted;if(master)master.gain.value=muted?0:1;if(backgroundMusic)backgroundMusic.muted=muted;$('muteButton').textContent=muted?'🔇':'🔊';music();};
// Salto: botón en pantalla o barra espaciadora. Teclado: flechas o WASD.
let jumpY=0,vy=0,lastStep=0,lastObstacleImpact=-999,gpsMode=false;const keys={};
function jump(){unlockAudio();if(paused||jumpY>0)return;vy=7.8;jumpY=.001;tone(260,620,.22,.14,'square');}
$('jumpButton').addEventListener('pointerdown',e=>{e.preventDefault();jump();});
$('jumpButton').addEventListener('click',e=>{if(e.detail===0)jump();});
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump();return;}keys[e.code]=true;if(e.code.startsWith('Arrow'))e.preventDefault();unlockAudio();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
const area=$('stickArea'),stick=$('stick');let pointer=null;
function moveStick(e){const r=area.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,max=34,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
area.addEventListener('pointerdown',e=>{unlockAudio();pointer=e.pointerId;area.setPointerCapture(pointer);moveStick(e);});area.addEventListener('pointermove',e=>{if(pointer===e.pointerId)moveStick(e);});function release(){pointer=null;joy.x=0;joy.y=0;stick.style.transform='translate(0,0)';}area.addEventListener('pointerup',release);area.addEventListener('pointercancel',release);

let lives=Number(localStorage.whLives||5),safeUntil=0,lastSpell=0;
function hearts(){
 const shield=`<svg viewBox="0 0 28 32" role="presentation" focusable="false">
  <path class="shield-outline" d="M14 1.8 25 5.4v8.1c0 7.2-4.1 12.5-11 16.2C7.1 26 3 20.7 3 13.5V5.4L14 1.8Z"/>
  <path class="shield-inset" d="M14 4.4 22.2 7v6.4c0 5.7-3.1 10.1-8.2 13.2-5.1-3.1-8.2-7.5-8.2-13.2V7L14 4.4Z"/>
  <path class="shield-crystal" d="m14 7.4 5.1 6.2L14 23l-5.1-9.4L14 7.4Z"/>
  <path class="shield-glint" d="m14 7.4 0 15.6 5.1-9.4L14 7.4Z"/>
  <path class="shield-star" d="m14 9.8 1.1 3.1 3.1 1.1-3.1 1.1-1.1 3.1-1.1-3.1-3.1-1.1 3.1-1.1 1.1-3.1Z"/>
 </svg>`;
 $('lives').innerHTML=Array.from({length:5},(_,i)=>`<span class="life-shield ${i<lives?'is-active':'is-empty'}" aria-hidden="true">${shield}</span>`).join('');
 $('lives').setAttribute('aria-label',`${lives} de 5 escudos de vida`);
 localStorage.whLives=lives;
}
function kill(f){shake=.12;f.userData.dead=true;f.visible=false;const sk=level<=30&&f.children[enemyType()]?.children[0]?.userData.react;if(sk){sk('die');f.userData.dyingUntil=performance.now()+1400;}burst(f.position.clone().setY(.8));xp+=25;localStorage.whXp=xp;refresh();tone(520,260,.18,.08,'sine');}
const balls=[],ballGeo=new THREE.IcosahedronGeometry(.3,2),ballMat=new THREE.MeshStandardMaterial({color:0x2f9bff,emissive:0x0b62e0,emissiveIntensity:.9,roughness:.35});
// Orbe de fuego infernal: núcleo caliente, llama alargada, lenguas y anillos arcanos.
const fireGlowMat=new THREE.MeshBasicMaterial({color:0xff4b0c,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false});
const fireOuterMat=new THREE.MeshStandardMaterial({color:0xd9340c,emissive:0x7d1200,emissiveIntensity:1.7,roughness:.48});
const fireMidMat=new THREE.MeshStandardMaterial({color:0xff6a12,emissive:0xf04400,emissiveIntensity:2.1,roughness:.34});
const fireBrightMat=new THREE.MeshStandardMaterial({color:0xffc04c,emissive:0xff7200,emissiveIntensity:2.7,roughness:.24});
const fireCoreMat=new THREE.MeshStandardMaterial({color:0xffedaa,emissive:0xff9a26,emissiveIntensity:2.9,roughness:.2});
const fireTailGeo=new THREE.ConeGeometry(.18,.62,16,3);
const fireLickGeo=new THREE.ConeGeometry(.075,.3,12,2);
const fireCoreGeo=new THREE.SphereGeometry(.19,24,20);
const fireInnerGeo=new THREE.SphereGeometry(.115,20,16);
const fireGlowGeo=new THREE.SphereGeometry(.31,20,16);
const fireRingGeo=new THREE.TorusGeometry(.235,.014,8,36);
const fireEmberGeo=new THREE.OctahedronGeometry(.027,0);
const fireEmberMat=new THREE.MeshBasicMaterial({color:0xffd16b});
function makeFireProjectile(){
 const m=new THREE.Group();
 const glow=new THREE.Mesh(fireGlowGeo,fireGlowMat);glow.scale.set(1.12,.96,1.08);m.add(glow);
 const tail=new THREE.Mesh(fireTailGeo,fireOuterMat);tail.rotation.x=-Math.PI/2;tail.position.set(0,0,-.17);m.add(tail);
 const innerTail=new THREE.Mesh(fireTailGeo,fireMidMat);innerTail.rotation.x=-Math.PI/2;innerTail.position.set(0,0,-.105);innerTail.scale.set(.62,.72,.72);m.add(innerTail);
 const flameGroup=new THREE.Group();m.add(flameGroup);
 const licks=[];
 for(let i=0;i<7;i++){
  const angle=i*Math.PI*2/7,r=.13+(i%2)*.025;
  const flame=new THREE.Mesh(fireLickGeo,i%3===0?fireBrightMat:fireMidMat);
  flame.position.set(Math.cos(angle)*r,Math.sin(angle)*r,-.075-(i%3)*.045);
  flame.rotation.set(-Math.PI/2,0,angle);
  flame.scale.set(.72+(i%3)*.16,.8+(i%2)*.3,.78);
  flameGroup.add(flame);licks.push(flame);
 }
 const ringA=new THREE.Mesh(fireRingGeo,fireBrightMat);ringA.rotation.set(.28,.18,.12);m.add(ringA);
 const ringB=new THREE.Mesh(fireRingGeo,fireOuterMat);ringB.rotation.set(-.55,.72,.38);ringB.scale.set(.82,.82,.82);m.add(ringB);
 const core=new THREE.Mesh(fireCoreGeo,fireMidMat);core.scale.set(1,.9,1);m.add(core);
 const innerCore=new THREE.Mesh(fireInnerGeo,fireCoreMat);innerCore.position.set(0,.012,.055);m.add(innerCore);
 const embers=[];
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*2/5,ember=new THREE.Mesh(fireEmberGeo,fireEmberMat);
  ember.position.set(Math.cos(angle)*.27,Math.sin(angle)*.22,-.11+(i%2)*.08);
  ember.scale.setScalar(.65+(i%3)*.2);m.add(ember);embers.push(ember);
 }
 m.userData.fireVisual={glow,flameGroup,licks,ringA,ringB,core,innerCore,embers};
 return m;
}
function animateFireProjectile(projectile,dt){
 const v=projectile.m.userData.fireVisual;if(!v)return;
 projectile.elapsed=(projectile.elapsed||0)+dt;
 const t=projectile.elapsed,pulse=1+Math.sin(t*17)*.055;
 v.flameGroup.rotation.z+=dt*3.8;
 v.flameGroup.rotation.y+=dt*1.25;
 v.ringA.rotation.z+=dt*4.6;v.ringA.rotation.x+=dt*1.1;
 v.ringB.rotation.y-=dt*3.4;v.ringB.rotation.z+=dt*1.7;
 v.core.scale.set(pulse,.92+pulse*.08,pulse);
 v.innerCore.scale.setScalar(.96+Math.sin(t*21)*.07);
 v.glow.scale.set(1.1+Math.sin(t*13)*.06,.96+Math.sin(t*16)*.05,1.08);
 v.licks.forEach((flame,i)=>{flame.rotation.z+=dt*(i%2?2.5:-2.1);flame.scale.y=.78+Math.sin(t*15+i*1.7)*.16;});
 v.embers.forEach((ember,i)=>{ember.rotation.x+=dt*(2+i*.3);ember.rotation.y-=dt*(1.8+i*.25);});
}
function clearBalls(){for(const b of balls)scene.remove(b.m);balls.length=0;}
function makeBoneProjectile(){
 const bone=new THREE.Group();
 const shaft=new THREE.Mesh(boneShaftGeometry,boneMaterial);shaft.rotation.z=Math.PI/2;shaft.castShadow=true;bone.add(shaft);
 for(const x of [-.24,.24])for(const side of [-1,1]){
  const end=new THREE.Mesh(boneEndGeometry,boneMaterial);end.position.set(x,side*.035,0);end.scale.set(.78,1,.9);end.castShadow=true;bone.add(end);
 }
 return bone;
}
function launchBoneProjectile(f){
 const m=makeBoneProjectile();
 m.position.set(f.position.x,1.18,f.position.z+.42);
 const dx=hero.position.x-m.position.x,dz=hero.position.z-m.position.z;
 const distance=Math.max(1,Math.hypot(dx,dz));
 const flight=Math.max(.7,Math.min(1.45,distance/8.5));
 const gravity=8.2,targetY=hero.position.y+.68;
 const velocity=new THREE.Vector3(dx/flight,(targetY-m.position.y+.5*gravity*flight*flight)/flight,dz/flight);
 scene.add(m);boneProjectiles.push({m,velocity,life:flight+.65});
 tone(390,230,.13,.06,'triangle');
}
function skeletonBoneAttacks(now,dt){
 const pendingCount=foes.filter(f=>f.userData.pendingBoneThrow).length;
 if(level<=30&&!bossOn&&boneProjectiles.length+pendingCount<5){
  for(const f of foes){
   if(!f.visible||f.userData.dead||f.userData.pendingBoneThrow)continue;
   const rogue=f.children[enemyType()]?.children[0];
   if(!rogue?.userData.canThrowBones)continue;
   const gap=hero.position.z-f.position.z;
   if(gap<4.5||gap>17||now<(f.userData.nextBoneAt||0))continue;
   const cue=rogue.userData.throw?.();
   if(!cue)continue;
   f.userData.nextBoneAt=now+3900+f.userData.p*90;
   f.userData.pendingBoneThrow={at:now+cue.releaseAt*1000};
   if(boneProjectiles.length+foes.filter(x=>x.userData.pendingBoneThrow).length>=5)break;
  }
 }
 for(const f of foes){
  const cue=f.userData.pendingBoneThrow;
  if(!cue||now<cue.at)continue;
  f.userData.pendingBoneThrow=null;
  if(!f.visible||f.userData.dead||bossOn)continue;
  launchBoneProjectile(f);
 }
 for(let i=boneProjectiles.length-1;i>=0;i--){
  const p=boneProjectiles[i];p.life-=dt;p.velocity.y-=8.2*dt;p.m.position.addScaledVector(p.velocity,dt);
  p.m.rotation.x+=dt*7;p.m.rotation.z+=dt*5;
  if(p.life<=0){scene.remove(p.m);boneProjectiles.splice(i,1);continue;}
  if(Math.hypot(hero.position.x-p.m.position.x,hero.position.z-p.m.position.z)<.58&&Math.abs(hero.position.y+.68-p.m.position.y)<.62&&now>safeUntil){
   burst(p.m.position);scene.remove(p.m);boneProjectiles.splice(i,1);hurt(now);$('status').textContent='¡Te alcanzó un huesito!';
  }
 }
}
function yetis(now,dt){
 for(const f of foes){const y=f.children[enemyType()]?.children[0];if(!['icethrow','throw'].includes(y?.userData.move)||!f.visible)continue;y.userData.update?.();
  const gap=hero.position.z-f.position.z;if(f.userData.dead||bossOn||gap<4||gap>17||now<(f.userData.nextBall||0))continue;
  f.userData.nextBall=now+2800;y.userData.throw?.();const fiery=y.userData.move==='throw';const m=fiery?makeFireProjectile():new THREE.Mesh(ballGeo,ballMat);m.position.set(f.position.x,.32,f.position.z+.6);m.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(m);
  balls.push({m,life:4,vx:(hero.position.x-f.position.x)/(gap/6)});tone(240,120,.18,.07,'sine');}
 for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.life-=dt;b.m.position.z+=6*dt;b.m.position.x+=b.vx*dt;b.m.rotation.x+=dt*9;animateFireProjectile(b,dt);
  if(Math.abs(b.m.position.z-hero.position.z)<.45&&Math.abs(b.m.position.x-hero.position.x)<.6&&hero.position.y<.45&&now>safeUntil){hurt(now);b.life=0;}
  if(b.life<=0){scene.remove(b.m);balls.splice(i,1);}}
}
function exitGate(){
 const g=document.createElement('div');
 g.className='gate';
 g.setAttribute('role','status');
 g.innerHTML=`
  <div class="gate-stoneframe" aria-hidden="true">
   <span class="gate-jamb gate-jamb-left"></span>
   <span class="gate-jamb gate-jamb-right"></span>
   <span class="gate-lintel"></span>
   <span class="gate-threshold"></span>
   <span class="gate-keystone">
    <svg viewBox="0 0 80 80" fill="none">
     <path d="M40 5 69 16v21c0 17-11 29-29 38C22 66 11 54 11 37V16L40 5Z" fill="#26334a" stroke="#e4c17b" stroke-width="3"/>
     <path d="m40 17 6.2 14.1L61 37l-14.8 5.9L40 58l-6.2-15.1L19 37l14.8-5.9L40 17Z" fill="#f1d18a" stroke="#fff0c3" stroke-width="1.4"/>
     <circle cx="40" cy="37" r="4.5" fill="#fff5d9"/>
    </svg>
   </span>
  </div>
  <i class="gate-leaf gate-leaf-left" aria-hidden="true">
   <span class="gate-rail gate-rail-outer"></span><span class="gate-rail gate-rail-inner"></span>
   <span class="gate-iron gate-iron-top"></span><span class="gate-iron gate-iron-middle"></span><span class="gate-iron gate-iron-bottom"></span>
   <span class="gate-emblem"><svg viewBox="0 0 100 120" fill="none"><path d="M50 5 91 21v31c0 28-17 48-41 63C26 100 9 80 9 52V21L50 5Z" fill="#27354a" stroke="#d9b66c" stroke-width="5"/><path d="m50 25 8 19 20 8-20 8-8 20-8-20-20-8 20-8 8-19Z" fill="#f5d99c" stroke="#fff1cc" stroke-width="2"/><circle cx="50" cy="52" r="5" fill="#fff9e9"/></svg></span>
   <span class="gate-hinge gate-hinge-a"></span><span class="gate-hinge gate-hinge-b"></span><span class="gate-hinge gate-hinge-c"></span>
  </i>
  <i class="gate-leaf gate-leaf-right" aria-hidden="true">
   <span class="gate-rail gate-rail-outer"></span><span class="gate-rail gate-rail-inner"></span>
   <span class="gate-iron gate-iron-top"></span><span class="gate-iron gate-iron-middle"></span><span class="gate-iron gate-iron-bottom"></span>
   <span class="gate-emblem"><svg viewBox="0 0 100 120" fill="none"><path d="M50 5 91 21v31c0 28-17 48-41 63C26 100 9 80 9 52V21L50 5Z" fill="#27354a" stroke="#d9b66c" stroke-width="5"/><path d="m50 25 8 19 20 8-20 8-8 20-8-20-20-8 20-8 8-19Z" fill="#f5d99c" stroke="#fff1cc" stroke-width="2"/><circle cx="50" cy="52" r="5" fill="#fff9e9"/></svg></span>
   <span class="gate-hinge gate-hinge-a"></span><span class="gate-hinge gate-hinge-b"></span><span class="gate-hinge gate-hinge-c"></span>
  </i>
  <strong class="gate-message">¡Saliste del calabozo!<small>Te espera el bosque</small></strong>
 `;
 document.body.append(g);
 paused=true;thud(180,.8);[523,659,784,1047].forEach((n,i)=>tone(n,n,.5,.09,'triangle',.9+i*.18));
 setTimeout(()=>{g.remove();paused=false;music();safeUntil=performance.now()+2000;},3800);
}
function townArrival(){
 const g=document.createElement('div');
 g.className='gate town-arrival';
 g.setAttribute('role','dialog');
 g.setAttribute('aria-modal','true');
 g.setAttribute('aria-label','Llegada al pueblo');
 g.innerHTML=`
  <div class="gate-stoneframe" aria-hidden="true">
   <span class="gate-jamb gate-jamb-left"></span>
   <span class="gate-jamb gate-jamb-right"></span>
   <span class="gate-lintel"></span>
   <span class="gate-threshold"></span>
   <span class="gate-keystone">
    <svg viewBox="0 0 80 80" fill="none">
     <path d="M40 5 69 16v21c0 17-11 29-29 38C22 66 11 54 11 37V16L40 5Z" fill="#26334a" stroke="#e4c17b" stroke-width="3"/>
     <path d="m40 17 6.2 14.1L61 37l-14.8 5.9L40 58l-6.2-15.1L19 37l14.8-5.9L40 17Z" fill="#f1d18a" stroke="#fff0c3" stroke-width="1.4"/>
     <circle cx="40" cy="37" r="4.5" fill="#fff5d9"/>
    </svg>
   </span>
  </div>
  <i class="gate-leaf gate-leaf-left" aria-hidden="true">
   <span class="gate-rail gate-rail-outer"></span><span class="gate-rail gate-rail-inner"></span>
   <span class="gate-iron gate-iron-top"></span><span class="gate-iron gate-iron-middle"></span><span class="gate-iron gate-iron-bottom"></span>
   <span class="gate-emblem"><svg viewBox="0 0 100 120" fill="none"><path d="M50 5 91 21v31c0 28-17 48-41 63C26 100 9 80 9 52V21L50 5Z" fill="#27354a" stroke="#d9b66c" stroke-width="5"/><path d="m50 25 8 19 20 8-20 8-8 20-8-20-20-8 20-8 8-19Z" fill="#f5d99c" stroke="#fff1cc" stroke-width="2"/><circle cx="50" cy="52" r="5" fill="#fff9e9"/></svg></span>
   <span class="gate-hinge gate-hinge-a"></span><span class="gate-hinge gate-hinge-b"></span><span class="gate-hinge gate-hinge-c"></span>
  </i>
  <i class="gate-leaf gate-leaf-right" aria-hidden="true">
   <span class="gate-rail gate-rail-outer"></span><span class="gate-rail gate-rail-inner"></span>
   <span class="gate-iron gate-iron-top"></span><span class="gate-iron gate-iron-middle"></span><span class="gate-iron gate-iron-bottom"></span>
   <span class="gate-emblem"><svg viewBox="0 0 100 120" fill="none"><path d="M50 5 91 21v31c0 28-17 48-41 63C26 100 9 80 9 52V21L50 5Z" fill="#27354a" stroke="#d9b66c" stroke-width="5"/><path d="m50 25 8 19 20 8-20 8-8 20-8-20-20-8 20-8 8-19Z" fill="#f5d99c" stroke="#fff1cc" stroke-width="2"/><circle cx="50" cy="52" r="5" fill="#fff9e9"/></svg></span>
   <span class="gate-hinge gate-hinge-a"></span><span class="gate-hinge gate-hinge-b"></span><span class="gate-hinge gate-hinge-c"></span>
  </i>
  <strong class="gate-message">¡Llegaste al pueblo!<small>Las puertas se abren para vos</small></strong>
  <button class="town-arrival-enter" type="button" disabled>ENTRAR AL PUEBLO <span aria-hidden="true">→</span></button>
 `;
 document.body.append(g);
 paused=true;thud(180,.8);[523,659,784,1047].forEach((n,i)=>tone(n,n,.5,.09,'triangle',.9+i*.18));
 const enter=g.querySelector('.town-arrival-enter');
 let readyTimer=setTimeout(()=>{enter.disabled=false;enter.classList.add('is-ready');enter.focus();},3000);
 enter.addEventListener('click',()=>{
  if(enter.disabled)return;
  enter.disabled=true;g.classList.add('town-arrival-exit');
  [523,659,784,1047].forEach((n,i)=>tone(n,n*1.12,.36,.075,'triangle',i*.1));
  setTimeout(()=>{
   clearTimeout(readyTimer);g.remove();paused=false;music();
   safeUntil=performance.now()+2000;banner('Nivel '+level+' · '+theme.name);
  },480);
 });
}
const FOREST=[
 ['Puglin',1,1.15,'hop','Bosque de los Saltos','Puglin Brincador'],['Imp',1,1.3,'charge','Sendero Rojo','Imp Embestidor'],
 ['Puglin',2,1.2,'patrol','Claro Azul','Puglin Centinela'],['Imp',2,1.3,'ambush','Raíces Heladas','Imp Emboscador'],
 ['Puglin',3,1.2,'roll','Ladera Nevada','Puglin Torbellino'],['Imp',3,1.3,'throw','Bosque de Brasas','Imp Lanzafuego'],
 ['Puglin',1,1.5,'march','Arboleda Gigante','Gran Puglin'],['Imp',2,1,'zigzag','Ventisca Veloz','Imp Escurridizo'],
 ['Puglin',2,1.2,'blink','Niebla Fantasma','Puglin Fantasma'],['Imp',3,1.4,'leap','Corazón del Bosque','Rey Imp']];
let makeForest=[];
async function loadForest(){makeForest=await Promise.all(FOREST.map(([m,skin,h,move])=>loadIceFoe(THREE,'monsters/'+m,m+'_'+skin,h,move)));}
function dressForest(){const n=level-6,t=level-1;if(!makeForest[n]||!kit)return;
 for(let u=5;u<15;u++){for(const f of foes)f.children[u]?.clear();boss.children[u]?.clear();}
 foes.forEach((f,i)=>{f.userData.sway=0;f.children[t].add(i%3===2?(n?makeForest[n-1]():kit.enemy(i)):makeForest[n]());f.children[t].visible=true;});
 const big=makeForest[n]();big.scale.setScalar(1.75/FOREST[n][2]);big.userData.move='';boss.children[t].add(big);}
let campaign=null;
const createCampaignSkeleton=(name,height,move,variant=0)=>{
 const skeleton=kit.enemy(variant);
 skeleton.scale.setScalar(height/1.35);
 skeleton.userData.move=move;
 return skeleton;
};
let forestOgreFactory=null,forestOgreLoadStarted=false,forestOgreLoadFailed=false;
const FOREST_OGRE_SLOTS=[2,6,10];
const forestOgreInstances=new Map();
function restoreForestOgreFlags(foe){
 if(!foe.userData.forestOgreActive)return;
 foe.userData.customGLB=foe.userData.forestOgrePreviousCustomGLB;
 foe.userData.enemyKind=foe.userData.forestOgrePreviousEnemyKind;
 foe.userData.forestOgreActive=false;
 delete foe.userData.forestOgrePreviousCustomGLB;
 delete foe.userData.forestOgrePreviousEnemyKind;
}
function attachForestOgre(foe,slot,index){
 if(!forestOgreFactory)return false;
 let actor=forestOgreInstances.get(index);
 if(!actor){
  actor=forestOgreFactory(index);
  if(!actor?.userData?.isForestOgre)throw new Error('La instancia del ogro no es válida.');
  forestOgreInstances.set(index,actor);
 }
 foe.userData.forestOgrePreviousCustomGLB=foe.userData.customGLB;
 foe.userData.forestOgrePreviousEnemyKind=foe.userData.enemyKind;
 foe.userData.forestOgreActive=true;
 foe.userData.customGLB=true;
 foe.userData.enemyKind='ogre';
 actor.userData.move=(foe.userData.pursuing||(run%LEVEL_M>=LEVEL_M*.5&&foe.userData.assaultEligible))?'pursue':'patrol';
 slot.clear();
 slot.add(actor);
 slot.visible=true;
 return true;
}
function installForestOgres(){
 if(!forestOgreFactory||!campaign||level<11||level>20)return;
 const t=enemyType();
 for(const index of FOREST_OGRE_SLOTS){
  const foe=foes[index],slot=foe?.children[t];
  if(!foe||!slot||foe.userData.dead||foe.userData.forestOgreActive)continue;
  attachForestOgre(foe,slot,index);
 }
}
function scheduleForestOgres(){
 if(level>20||forestOgreFactory||forestOgreLoadStarted||forestOgreLoadFailed)return;
 forestOgreLoadStarted=true;
 const begin=()=>setTimeout(async()=>{
  try{
   const module=await import('./forest-ogres.js?v=2');
   forestOgreFactory=await module.loadForestOgres(THREE);
   if(typeof forestOgreFactory!=='function')throw new Error('No se pudo crear el generador de ogros.');
   forestOgreLoadStarted=false;
   installForestOgres();
   console.info('Ogros del bosque precargados para los niveles 11–20.');
  }catch(error){
   forestOgreLoadStarted=false;
   forestOgreLoadFailed=true;
   console.warn('Los ogros opcionales no pudieron cargarse; se conservan los enemigos originales.',error);
  }
 },900);
 if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(begin,{timeout:7000});
 else setTimeout(begin,3500);
}
function campaignLook(){if(!campaign||!kit)return;const c=campaign.level(level),t=enemyType(),forest=level>10&&level<=20,village=level>20,townEnvironment=village;
 foes.forEach((f,i)=>{
  restoreForestOgreFlags(f);
  f.userData.sway=0;f.userData.hp=enemyHP(t);f.children[t].clear();
  if(forest&&FOREST_OGRE_SLOTS.includes(i)&&forestOgreFactory){
   if(attachForestOgre(f,f.children[t],i))return;
  }
  const enemyName=i%3===1?c.main:c.prev;
  const actor=level<=10?kit.enemy(i+level):campaign.actor(enemyName,campaign.H[enemyName],c.move,i+level);
  if(actor.userData.move==='march')actor.userData.move='patrol';
  f.children[t].add(actor);f.children[t].visible=true;
 });
 const big=level<=10?kit.demon():campaign.actor(c.main,level===30?2.3:1.85,'',level+1000);boss.children[t].clear();boss.children[t].add(big);boss.children[t].visible=true;
 [...worldDress.flatMap(w=>w.variants),...themedDistricts,...forestTrees,...forestRocks,...forestFlowers,...distantHills,...props,tufts,orb,sky,path,...edgeMeshes,...forestMushrooms].forEach(o=>o.visible=false);
 const snow=c.weather==='snow',fire=!forest&&c.weather==='ember',rain=c.weather==='rain';
 flies.visible=!(forest&&level>=16&&level<=20);
 // El nivel 17–18 apaga las motas ambientales y las restaura al salir de ese tramo.
 motes.visible=!(forest&&(level===17||level===18));
 marketDistrict.visible=level<=10;if(cryptDistrict)cryptDistrict.visible=false;
 for(const o of new Set(Object.values(outdoors)))o.show(false);
 const woods=Object.values(outdoors).find(o=>o.snow===snow);
 if(forest&&woods){
  woods.group.visible=true;
  // Los niveles 17 y 18 usan el camino principal de campaña. El sendero corto
  // de makeOutdoor se superpone y genera un corte horizontal con otra textura.
  if(level===17||level===18){
   const duplicateTrail=woods.group.children.find(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&Math.abs((o.geometry.parameters?.width||0)-9.6)<.01);
   if(duplicateTrail)duplicateTrail.visible=false;
  }
 }
 if(forest){forestTrees.forEach(o=>o.visible=true);forestRocks.forEach(o=>o.visible=true);forestFlowers.forEach(o=>o.visible=true);forestMushrooms.forEach(o=>o.visible=true);path.visible=true;sky.visible=false;}
 campaign.town.visible=townEnvironment;snowFloor.material.color.set(0xa7bad6);snowFloor.material.opacity=1;renderer.toneMappingExposure=forest?(rain?.68:snow?.72:1.02):snow?.74:.98;noGlow=forest||snow||rain;if(window.__gradePass)window.__gradePass.uniforms.forestMode.value=forest?(rain?.35:snow?.2:0):0;campaign.setWeather(c.weather,forest&&snow);snowFloor.visible=snow&&level<=10;
 ground.material=new THREE.MeshStandardMaterial({color:snow?0x9fb2ce:fire?0x3a1f1a:forest?0x3f8f3a:village?0x6a9a4a:0x2a2530,roughness:1});
 const skyColors=forest?(snow?['#526c86','#91a9bf','#cbd9e5']:rain?['#465967','#71828d','#b0bdc4']:['#087fe8','#42b2f5','#c7edff']):fire?['#1a0605','#5a1a0c','#c2501c']:snow?['#14233f','#2c456e','#5d7699']:rain?['#3a4658','#697789','#9aa6b4']:level<=10?['#0c0a18','#231d36','#3d2c3a']:['#2f86dd','#8fd0ff','#eaf8ff'];
 if(forest){
  const previous=scene.background;
  scene.background=canvasTex(64,512,g=>{const grad=g.createLinearGradient(0,0,0,512);skyColors.forEach((color,i)=>grad.addColorStop(i*.5,color));g.fillStyle=grad;g.fillRect(0,0,64,512);});
  if(previous?.isTexture)previous.dispose();
 }
 forestWeather.setWeather(forest?c.weather:'');
 gfx.setTheme(skyColors,forest?(snow?0xcfe4ff:rain?0x788995:0x9bdcff):fire?0xff6a2a:snow?0xcfe4ff:0xffe6a0);scene.fog.color.set(forest?(snow?0x9baea8:rain?0x536c68:0x9bcff0):skyColors[2]);scene.fog.near=forest?(rain?18:snow?20:25):22;scene.fog.far=forest?(rain?78:snow?82:105):level<=4?70:82;
 hemi.intensity=forest?(rain?.42:snow?.52:.82):snow?.7:1.1;sun.intensity=forest?(rain?.28:snow?.42:.92):rain?1.1:snow?1:2;moteMat.opacity=0;
 theme={...theme,name:c.name};bossNames[level-1]=c.boss;}
let noGlow=false,nextSword=0;
const swordParts=[[new THREE.BoxGeometry(.13,.07,.85),0xdfe8f5,.2],[new THREE.BoxGeometry(.45,.09,.1),0xffb020,-.25],[new THREE.BoxGeometry(.09,.09,.3),0x6b3a1e,-.45]].map(([g,c,z])=>[g,new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.35}),z]);
function demonAttack(now){if(level>10||!bossOn||bossDying||bossIntroTimer>0||now<nextSword)return;const gap=hero.position.z-boss.position.z;if(gap<3||gap>22)return;
 nextSword=now+2000-level*60;boss.children[enemyType()]?.children[0]?.userData.throw?.();
 const m=new THREE.Group();for(const [g,mt,z] of swordParts){const p=new THREE.Mesh(g,mt);p.position.z=z;m.add(p);}
 m.position.set(boss.position.x,.34,boss.position.z+.8);scene.add(m);balls.push({m,life:5,vx:(hero.position.x-boss.position.x)/(gap/6)});tone(500,180,.16,.08,'triangle');}
function isArcher(){return Number(localStorage.whHero)===1;}
const arrowParts=[
 [new THREE.CylinderGeometry(.07,.07,.75,8),0xa8672f,0],[new THREE.ConeGeometry(.2,.34,4),0xcfd8e3,.52],
 [new THREE.CylinderGeometry(.095,.095,.09,8),0xffc531,.33],[new THREE.BoxGeometry(.34,.05,.26),0x3fa34d,-.36],[new THREE.BoxGeometry(.05,.34,.26),0x3fa34d,-.36]
].map(([g,color,z],i)=>{if(i<3)g.rotateX(Math.PI/2);return [g,new THREE.MeshStandardMaterial({color,roughness:.6,flatShading:true}),z];});
function makeArrow(dir){const a=new THREE.Group();for(const [g,m,z] of arrowParts){const p=new THREE.Mesh(g,m);p.position.z=z;p.castShadow=true;a.add(p);}a.rotation.y=dir>0?0:Math.PI;return a;}
const swordBladeMat=new THREE.MeshStandardMaterial({color:0xd9e8f5,metalness:.82,roughness:.24});
const swordEdgeMat=new THREE.MeshStandardMaterial({color:0xf8fbff,metalness:.88,roughness:.18});
const swordGoldMat=new THREE.MeshStandardMaterial({color:0xd4a84f,metalness:.72,roughness:.28});
const swordGripMat=new THREE.MeshStandardMaterial({color:0x493126,roughness:.72});
const swordGemMat=new THREE.MeshStandardMaterial({color:0x7ff9ff,emissive:0x1688a5,emissiveIntensity:.8,metalness:.25,roughness:.25});
const swordBladeGeo=new THREE.BoxGeometry(.15,.055,.76);
const swordRidgeGeo=new THREE.BoxGeometry(.025,.018,.65);
const swordTipGeo=new THREE.ConeGeometry(.105,.28,4);
const swordGuardGeo=new THREE.BoxGeometry(.46,.085,.11);
const swordHandleGeo=new THREE.CylinderGeometry(.055,.065,.34,7);
const swordPommelGeo=new THREE.OctahedronGeometry(.095,0);
function makeSwordProjectile(dir){
 const sword=new THREE.Group();
 const blade=new THREE.Mesh(swordBladeGeo,swordBladeMat);blade.position.z=.39;blade.castShadow=true;sword.add(blade);
 const ridge=new THREE.Mesh(swordRidgeGeo,swordEdgeMat);ridge.position.set(0,.036,.39);sword.add(ridge);
 const tip=new THREE.Mesh(swordTipGeo,swordBladeMat);tip.rotation.x=Math.PI/2;tip.position.z=.91;tip.castShadow=true;sword.add(tip);
 const guard=new THREE.Mesh(swordGuardGeo,swordGoldMat);guard.position.z=-.03;guard.castShadow=true;sword.add(guard);
 const grip=new THREE.Mesh(swordHandleGeo,swordGripMat);grip.rotation.x=Math.PI/2;grip.position.z=-.25;grip.castShadow=true;sword.add(grip);
 const pommel=new THREE.Mesh(swordPommelGeo,swordGemMat);pommel.position.z=-.46;pommel.scale.set(.8,.8,.9);sword.add(pommel);
 sword.rotation.y=dir>0?0:Math.PI;
 return sword;
}
function shotSound(){tone(520,760,.12,.11,'triangle');tone(1040,920,.18,.055,'sine',.035);tone(260,120,.12,.035,'sine');}
let heroAttack=null;
function beginHeroAttack(dir){
 const heroIndex=Number(localStorage.whHero)===1?1:0;
 const mixer=heroIndex===0?archmageMixer:fireMageMixer;
 const actions=heroIndex===0?archmageActions:fireMageActions;
 const currentName=heroIndex===0?archmageActionName:fireMageActionName;
 const attack=actions.attack;
 if(heroAttack)return false;
 // Ambos protagonistas ejecutan el gesto de ataque 1,7 veces más rápido.
 const speedMultiplier=1.7;
 if(!mixer||!attack){
  const duration=.76/speedMultiplier;
  heroAttack={heroIndex,dir,elapsed:0,duration,releaseAt:.39/speedMultiplier,launched:false,fallback:true,speedMultiplier};
  return true;
 }
 const previous=actions[currentName]||actions.idle;
 const clipDuration=attack.getClip()?.duration||1.2;
 attack.reset();attack.timeScale=speedMultiplier;attack.setLoop(THREE.LoopOnce,1);attack.clampWhenFinished=true;attack.play();
 if(previous&&previous!==attack)attack.crossFadeFrom(previous,.13,false);
 if(heroIndex===0)archmageActionName='attack';else fireMageActionName='attack';
 const duration=clipDuration/speedMultiplier;
 heroAttack={heroIndex,dir,elapsed:0,duration,releaseAt:clipDuration*.63/speedMultiplier,launched:false,fallback:false,speedMultiplier};
 return true;
}
function launchHeroSword(dir){
 const m=makeSwordProjectile(dir);
 const size=1+Math.min(spellPowerLevel*.07,.55);
 m.scale.setScalar(size);
 m.position.set(hero.position.x,hero.position.y+1.12,hero.position.z+dir*.78);
 scene.add(m);spells.push({m,dir,life:1.25,speed:18,isSword:true,trailAt:0});
 if(perk==='triple')for(const offset of [-.55,.55]){
  const extra=m.clone(true);extra.position.x+=offset;scene.add(extra);
  spells.push({m:extra,dir,life:1.25,speed:18,isSword:true,trailAt:0});
 }
 flash(m.position.clone(),spellColor(),1.25,.18,8);
 shotSound();
 $('status').textContent='¡Espada lanzada!';
}
function makeArcaneProjectile(){
 const color=spellMat.color.getHex();
 const orb=new THREE.Group();
 const core=new THREE.Mesh(spellGeo,spellMat.clone());
 core.name='arcane-core';core.castShadow=false;orb.add(core);
 const shell=new THREE.Mesh(new THREE.SphereGeometry(.255,20,16),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity:.2,wireframe:true,depthWrite:false}));
 shell.name='arcane-shell';orb.add(shell);
 const ringMat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95});
 const ringA=new THREE.Mesh(new THREE.TorusGeometry(.31,.018,8,36),ringMat);
 ringA.rotation.x=Math.PI/2;ringA.name='arcane-ring-a';orb.add(ringA);
 const ringB=new THREE.Mesh(new THREE.TorusGeometry(.25,.014,8,32),ringMat.clone());
 ringB.rotation.set(.7,.45,.35);ringB.name='arcane-ring-b';orb.add(ringB);
 const whiteCore=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),
  new THREE.MeshBasicMaterial({color:0xffffff}));
 whiteCore.name='arcane-heart';orb.add(whiteCore);
 const shardCount=6+Math.min(6,spellPowerLevel);
 for(let i=0;i<shardCount;i++){
  const angle=i*Math.PI*2/shardCount;
  const shard=new THREE.Mesh(new THREE.OctahedronGeometry(.045,0),
   new THREE.MeshBasicMaterial({color:i%2?color:0xffffff}));
  shard.position.set(Math.cos(angle)*.36,Math.sin(angle)*.36,0);
  shard.name='arcane-shard';orb.add(shard);
 }
 orb.userData.arcane=true;
 return orb;
}
function playArcaneSound(){
 const color=spellMat.color.getHex();
 tone(620,980,.15,.09,'sine');tone(980,1450,.2,.055,'triangle',.035);
 tone(420,250,.17,.035,'sine',.02);
}
function launchHeroMagic(dir){
 const size=1+Math.min(spellPowerLevel*.07,.55);
 const launchOne=offset=>{
  const m=makeArcaneProjectile();
  m.scale.setScalar(size);
  m.position.set(hero.position.x+offset,hero.position.y+.92,hero.position.z+dir*.72);
  scene.add(m);glow(spellMat.color.getHex(),1.55,m);glow(0xffffff,.55,m);
  flash(m.position.clone(),spellMat.color.getHex(),2.2,.2,10);
  spells.push({m,dir,life:1.1,speed:14,isMagic:true,baseScale:size,trailAt:0});
 };
 launchOne(0);
 if(perk==='triple'){launchOne(-.48);launchOne(.48);}
 playArcaneSound();
 $('status').textContent='¡Hechizo lanzado!';
}
function cast(){
 unlockAudio();
 const now=performance.now(),dir=Math.cos(hero.rotation.y)>0?1:-1;
 if(paused||gpsMode||now-lastSpell<450||heroAttack)return;
 if(!beginHeroAttack(dir))return;
 lastSpell=now;
}
function magic(){[1047,1319,1568,2093,2637,3136].forEach((f,i)=>{tone(f,f*1.01,.45,.07,'sine',i*.04);tone(f*1.006,f*1.02,.3,.03,'triangle',i*.04+.02);});tone(400,1800,.35,.05,'triangle');}
$('spellButton').addEventListener('pointerdown',e=>{e.preventDefault();cast();});
addEventListener('keydown',e=>{if(e.code==='KeyF'&&!e.repeat)cast();});
function haptic(pattern=18){try{if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function')navigator.vibrate(pattern);}catch{}}
function hurt(now){haptic([28,35,45]);shake=.3;if(perk==='escudo'){setPerk('');safeUntil=now+1800;banner('¡El escudo te salvó!');return;}safeUntil=now+1800;lives--;thud(250,1);tone(300,80,.4,.25,'square');
 if(lives<=0){lives=5;startLevelCoins();run=(level-1)*LEVEL_M;localStorage.whRun3=run;localStorage.whPotion=0;applyTheme();refresh();banner('¡Sin vidas! Reintentá el nivel '+level);safeUntil=now+3000;}hearts();}
function hitBoss(damage=1){if(bossDying||bossIntroTimer>0)return;bossHp-=damage;burst(boss.position.clone().setY(1.6));shake=.22;boss.children[enemyType()]?.children[0]?.userData.react?.(level<=30&&bossHp<=0?'die':'hit');tone(220,70,.25,.25,'square');
 if(bossHp>0){$('status').textContent=bossNames[Math.min(level-1,20)]+': faltan '+Math.ceil(bossHp)+' golpes';return;}
 bossHp=0;bossDying=true;bossDeathTimer=0;bossDeathPosition.copy(boss.position);boss.scale.setScalar(bossBaseScale());boss.visible=true;
 for(let k=0;k<9;k++)burst(boss.position.clone().add(new THREE.Vector3((Math.random()-.5)*1.5,.35+Math.random()*1.7,(Math.random()-.5)*1.5)));
 flash(boss.position.clone().setY(1.5),0xffffff,4,.55,10);tone(440,110,.45,.24,'sawtooth');tone(880,110,.8,.16,'triangle',.18);$('status').textContent='¡El jefe ha sido derrotado!';banner('¡VICTORIA!');}

function completeGame(){if($('finalCard').hidden===false)return;paused=true;finalMinions.forEach(o=>o.m.visible=false);for(const q of finalProjectiles)scene.remove(q.m);finalProjectiles.length=0;for(const q of hostileSpells)removeProjectile(q.m);hostileSpells.length=0;const elapsed=Date.now()-(campaignStartedAt||Date.now()),earned=Math.max(0,coinCount-campaignCoinsStart),record={date:new Date().toISOString(),elapsedMs:elapsed,coinsEarned:earned,totalCoins:coinCount};let records=[];try{records=JSON.parse(localStorage.whFinalRecords||'[]');if(!Array.isArray(records))records=[];}catch{}records.push(record);localStorage.whFinalRecords=JSON.stringify(records.slice(-20));$('finalTime').textContent=timeLabel(elapsed);$('finalCoins').textContent=earned;$('finalAllCoins').textContent=coinCount;$('finalRecord').textContent='Registro guardado · '+new Date().toLocaleDateString('es-AR');$('finalCard').hidden=false;banner('¡FIN DE LA AVENTURA!');tone(523,1047,.7,.22,'triangle');tone(659,1318,.8,.2,'triangle',.16);tone(784,1568,1,.18,'triangle',.32);haptic([80,50,120]);}
function finishBossDeath(){bossDying=false;bossOn=false;bossDead=true;boss.visible=false;boss.scale.setScalar(bossBaseScale());boss.rotation.set(0,0,0);portal.visible=false;finalMinions.forEach(o=>o.m.visible=false);if(level===30){completeGame();return;}dropPowerPotion(hero.position.clone().add(new THREE.Vector3(0,0,-3.2)));xp+=100;localStorage.whXp=xp;progress(1);}
function fight(now,dt){
 if(!bossOn){if(bossDead||run<(level===99?20*LEVEL_M:level*LEVEL_M-1))return;bossOn=true;arenaZ=hero.position.z;portal.position.set(0,0,arenaZ-11);portal.visible=true;portal.scale.setScalar(.35);bossT=Math.PI/2;bossHp=level===99?Math.round(72*diff):Math.round((3+Math.min(level-1,3))*diff*(level===6?1.7:1));boss.visible=false;if(level===99){boss.position.set(0,.8,arenaZ-9);finalMinions.forEach((o,i)=>{o.m.visible=true;o.m.position.set((i-1)*3.1,4.3+(i%2)*1.3,arenaZ-8-i*.9);o.shotAt=performance.now()+1300+i*550;});}bossIntroTimer=2.8;bossIntroElapsed=0;bossDying=false;banner('Una presencia oscura se aproxima…');[110,146,196,262].forEach((f,i)=>tone(f,f*1.015,.65,.17,'sine',i*.24));flash(portal.position.clone().setY(1.5),0x9ffcff,3,.6,5);}
 if(bossDying){bossDeathTimer+=dt;const t=Math.min(1,bossDeathTimer/1.45),ease=t*t*(3-2*t);if(level>2){boss.scale.setScalar(Math.max(.015,bossBaseScale()*(1-ease)));boss.rotation.y+=dt*(5+t*8);boss.position.y+=dt*(.55+t*.6);}portal.scale.setScalar(1+.12*Math.sin(now*.025));portalMat.opacity=.65*(1-t);if(Math.random()<.22)flash(boss.position.clone().add(new THREE.Vector3((Math.random()-.5)*1.6,Math.random()*2,(Math.random()-.5)*1.4)),spellColor(),1.2,.35,4);if(bossDeathTimer>=1.45){for(let k=0;k<14;k++)burst(bossDeathPosition.clone().add(new THREE.Vector3((Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2)));flash(bossDeathPosition.clone().setY(1.4),0xffe7a6,5,.8,12);tone(784,1568,.65,.2,'triangle');finishBossDeath();}return;}
 if(bossIntroTimer>0){bossIntroTimer=Math.max(0,bossIntroTimer-dt);bossIntroElapsed+=dt;const t=1-bossIntroTimer/2.8,pulse=.35+.65*Math.pow(Math.sin(t*Math.PI*2.2),2);portal.scale.setScalar(.45+t*.55+.06*Math.sin(now*.012));portal.rotation.y+=dt*(.45+t*1.4);portalMat.opacity=.12+.58*pulse;for(const [i,r] of (portal.userData.runes||[]).entries()){r.rotation.z+=dt*(i? -1.8:1.2);r.material.opacity=.25+.7*pulse;}for(const [i,n] of (portal.userData.energyNodes||[]).entries()){n.rotation.x+=dt*(1.4+i*.08);n.rotation.y+=dt*(1.8-i*.06);n.material.opacity=.45+.5*pulse;n.scale.setScalar(.72+.35*pulse+Math.sin(now*.006+i)*.08);}if(Math.random()<.16)flash(portal.position.clone().add(new THREE.Vector3((Math.random()-.5)*4,Math.random()*3,0)),iColor(t),1.3,.4,4);if(bossIntroTimer<=0){boss.visible=true;boss.scale.setScalar(.05);banner('¡'+bossNames[Math.min(level-1,20)]+'! · '+bossHp+' golpes');[196,156,131].forEach((f,i)=>tone(f,f*.9,.5,.22,'sawtooth',i*.17));flash(portal.position.clone().setY(1.7),0xffffff,5,.7,12);}return;}
 bossT+=dt*1.2*pace;
 if(level===99){boss.position.set(Math.sin(bossT*.38)*1.45,.8+Math.sin(bossT*1.3)*.12,arenaZ-9);const model=boss.children[20].children[0];if(model){model.rotation.y=Math.sin(bossT*.55)*.18;model.rotation.z=Math.sin(bossT*1.1)*.025;}boss.scale.lerp(new THREE.Vector3(3.5,3.5,3.5),1-Math.exp(-dt*5));
  if(now>finalAttackAt){finalAttackAt=now+2100;const m=new THREE.Mesh(finalRockGeo,finalRockMat);m.position.copy(boss.position).add(new THREE.Vector3((Math.random()-.5)*3,1.1,1.1));m.castShadow=true;scene.add(m);const d=new THREE.Vector3(hero.position.x-m.position.x,hero.position.y+.7-m.position.y,hero.position.z-m.position.z).normalize();finalProjectiles.push({m,v:d.multiplyScalar(8.2),life:4,spin:Math.random()*5});tone(180,65,.32,.16,'sawtooth');}
  finalMinions.forEach((o,i)=>{const m=o.m;m.position.x=(i-1)*3.15+Math.sin(now*.0014+o.phase)*.65;m.position.y=4.4+Math.sin(now*.002+o.phase)*.42;m.position.z=arenaZ-8-i*.8+Math.cos(now*.001+o.phase)*.35;m.rotation.z=Math.sin(now*.0018+o.phase)*.12;if(now>o.shotAt){o.shotAt=now+3000+i*380;const q=new THREE.Mesh(hostileGeo,hostileMat);q.scale.setScalar(1.35);q.position.copy(m.position);scene.add(q);glow(shotColor,1.8,q);const d=new THREE.Vector3(hero.position.x-q.position.x,hero.position.y+.7-q.position.y,hero.position.z-q.position.z).normalize();hostileSpells.push({m:q,v:d.multiplyScalar(6.1),life:4});tone(640,180,.28,.12,'square');}});
 }else{boss.position.set(level%3===0?Math.asin(Math.sin(bossT*1.1))*1.2:level%3===1?Math.sin(bossT*.7)*1.7:Math.sin(bossT*.5)*1.4+Math.sin(bossT*2.3)*.6,Math.abs(Math.sin(now*.005))*.12,arenaZ-5-4.6*Math.sin(bossT));animateFoe(boss.children[enemyType()].children[0],enemyType(),now*.001);boss.scale.lerp(new THREE.Vector3(1.3,1.3,1.3),1-Math.exp(-dt*8));}
 if(level!==99&&Math.abs(hero.position.z-boss.position.z)<.9&&Math.abs(hero.position.x-boss.position.x)<1.1&&hero.position.y<1.25){
  if(vy<0&&hero.position.y>.45){vy=7;safeUntil=now+700;hitBoss();}else if(now>safeUntil)hurt(now);}}
function iColor(t){return t>.65?0xffd98a:0x9ffcff;}
function combat(now,dt){fight(now,dt);logs.forEach(l=>l.visible=!bossOn&&l.userData.obstacleActive===true);
 // En el nivel de hechiceros oscuros, los enemigos lanzan proyectiles dirigidos al héroe.
 if(shooter()&&!bossOn&&level!==99){for(const f of foes){const u=f.userData,d0=hero.position.z-f.position.z;if(!f.visible||d0<4||d0>20)continue;
  if(!u.shotAt)u.shotAt=now+900;
  if(now>u.shotAt-700&&!u.warned){u.warned=true;flash(f.position.clone().setY(1.85),shotColor,1.8,.7,1.5);tone(180,500,.6,.1,'sawtooth');}
  if(now>u.shotAt&&hostileSpells.length<2){u.shotAt=now+4200/pace;u.warned=false;const m=new THREE.Mesh(hostileGeo,hostileMat);m.scale.setScalar(1.5);m.position.set(f.position.x,.95,f.position.z);scene.add(m);glow(shotColor,2.2,m);glow(0xffffff,.7,m);const d=new THREE.Vector3(hero.position.x-m.position.x,0,hero.position.z-m.position.z).normalize();hostileSpells.push({m,v:d.multiplyScalar(5.5*pace),life:4});tone(700,150,.3,.18,'square');}}}
 for(const q of hostileSpells)flash(q.m.position,shotColor,.6,.25,-1);
 for(let i=hostileSpells.length-1;i>=0;i--){const q=hostileSpells[i];q.life-=dt;q.m.position.addScaledVector(q.v,dt);if(q.life<=0){removeProjectile(q.m);hostileSpells.splice(i,1);continue;}if(Math.hypot(hero.position.x-q.m.position.x,hero.position.z-q.m.position.z)<.68&&Math.abs(hero.position.y+.65-q.m.position.y)<1.05&&now>lastDarkWizardHit+350){lastDarkWizardHit=now;darkWizardHits++;burst(q.m.position);flash(q.m.position,0xc28aff,1.5,.28,10);removeProjectile(q.m);hostileSpells.splice(i,1);if(darkWizardHits>=3){darkWizardHits=0;hurt(now);$('status').textContent='¡3 impactos oscuros! Perdiste 1 vida';}else{$('status').textContent='Hechizo oscuro recibido · '+darkWizardHits+'/3';tone(180,95,.2,.15,'square');}continue;}}
 if(level===99&&bossOn){for(let i=finalProjectiles.length-1;i>=0;i--){const q=finalProjectiles[i];q.life-=dt;q.m.position.addScaledVector(q.v,dt);q.m.rotation.x+=dt*3;q.m.rotation.y+=dt*2;if(q.life<=0||Math.abs(q.m.position.z-hero.position.z)>18){scene.remove(q.m);finalProjectiles.splice(i,1);continue;}if(Math.hypot(hero.position.x-q.m.position.x,hero.position.z-q.m.position.z)<.9&&Math.abs(hero.position.y+.7-q.m.position.y)<1.1&&now>safeUntil){scene.remove(q.m);finalProjectiles.splice(i,1);hurt(now);$('status').textContent='¡Impacto del mago gigante!';}}}
 for(let i=spells.length-1;i>=0;i--){const q=spells[i];q.life-=dt;q.m.position.z+=q.dir*(q.speed||14)*dt;q.m.position.x+=(q.vx||0)*dt;
  if(q.isSword){q.m.rotation.z+=dt*1.15;if(now>(q.trailAt||0)){q.trailAt=now+65;flash(q.m.position.clone(),spellColor(),.38,.12,-1);}}
  else if(q.isMagic){
   q.m.rotation.y+=dt*3.1;q.m.rotation.x+=dt*1.8;
   const pulse=1+Math.sin(now*.018+i)*.07;q.m.scale.setScalar(q.baseScale*pulse);
   if(now>(q.trailAt||0)){q.trailAt=now+55;flash(q.m.position.clone(),spellMat.color.getHex(),.34,.1,-1);}
  }else if(!q.m.isGroup)for(let k=0;k<2;k++){const p=q.m.position.clone();p.x+=(Math.random()-.5)*.3;p.y+=(Math.random()-.5)*.3;p.z-=q.dir*k*.2;flash(p,k?0xffffff:spellColor(),.5,.22,-1);}
  const f=foes.find(f=>f.visible&&!f.userData.dead&&Math.abs(f.position.z-q.m.position.z)<.6&&Math.abs(f.position.x-q.m.position.x)<.75&&(level===99||q.m.position.y<2.1));
  if(f){burst(q.m.position);flash(q.m.position,spellColor(),1.2,.3,12);f.userData.hp-=spellDamage;if(f.userData.hp<=0)kill(f);else f.children[enemyType()]?.children[0]?.userData.react?.('hit'),$('status').textContent=(q.isMagic?'Impacto mágico · ':'Impacto de espada · ')+Math.ceil(f.userData.hp)+' impactos restantes';q.life=0;}
  else if(bossOn&&!bossDying&&bossIntroTimer<=0&&Math.abs(boss.position.z-q.m.position.z)<(level===99?1.8:.9)&&Math.abs(boss.position.x-q.m.position.x)<(level===99?4.6:1.2)){q.life=0;flash(q.m.position,spellColor(),1.8,.35,14);hitBoss(spellDamage);}
  if(q.life<=0){removeProjectile(q.m);spells.splice(i,1);}}
 for(const f of foes){
  f.visible=level!==99&&(!f.userData.dead||performance.now()<f.userData.dyingUntil)&&!bossOn&&!(shooter()&&f.userData.p%6);
  const currentActor=f.children[enemyType()]?.children[0];
  if(f.visible)currentActor?.userData.updateAnimation?.(dt);
  if(!f.visible||f.userData.dead)continue;
  currentActor?.userData.react?.('revive');
  {const v=currentActor,move=v?.userData.move;if(v){v.userData.setLocomotion?.(move==='pursue'?'run':'walk');if(v.userData.attack&&!v.userData.canThrowBones&&!f.userData.dead){const d=hero.position.z-f.position.z;if(d>0&&d<4.5)v.userData.attack();}if(move==='hop')v.position.y=Math.abs(Math.sin(now*.004+f.position.z))*.55;if(move==='patrol'){const x=Math.sin(now*.0016+f.position.z)*1.1;f.position.x+=x-(f.userData.sway||0);f.userData.sway=x;}const gap=hero.position.z-f.position.z;
if(move==='ambush'&&level===14){
 if(gap>=9)v.userData.ambushEmergencePlayed=false;
 else if(v.position.y<-.65&&!v.userData.ambushEmergencePlayed){
  v.userData.ambushEmergencePlayed=true;
  ambushEmergenceEffect(f);
 }
}
if(move==='zigzag'){const x=Math.sin(now*.0042+f.id)*1.7;f.position.x+=x-(f.userData.sway||0);f.userData.sway=x;}if(move==='leap')v.position.y=Math.max(0,Math.sin(now*.0032+f.id))*1.7;if(move==='blink')v.visible=Math.sin(now*.004+f.id)>-.35;if(move==='ambush')v.position.y+=((gap<9?0:-1.8)-v.position.y)*Math.min(1,dt*6);if(move==='pursue'){
 const distanceToPlayer=hero.position.z-f.position.z;
 if(distanceToPlayer>1.15&&distanceToPlayer<36)f.position.z+=dt*1.35;
 f.userData.x+=(hero.position.x-f.userData.x)*Math.min(1,dt*1.6);
}if(move==='roll'&&gap>0&&gap<13){f.position.z+=dt*2.6;v.rotation.y+=dt*11;}if(move==='charge'&&f.position.z<hero.position.z&&hero.position.z-f.position.z<14)f.position.z+=dt*1.6;}}const u=f.userData,dz=hero.position.z-f.position.z;
  u.clock=(u.clock||u.p)+dt*pace;const c=u.clock,kind=(u.p/2+level)%4;
  const off=kind===0?Math.sin(c*1.2)*1.1:kind===1?Math.asin(Math.sin(c*2))*1.05:kind===2?Math.sin(c*.8)*.7:Math.cos(c*1.8)*.9;
  if(!u.customGLB)animateFoe(f.children[enemyType()].children[0],enemyType(),c+u.p);else{const enemyModel=f.children[enemyType()].children[0].children[0];if(enemyModel){if(u.enemyKind==='gargoyle')enemyModel.rotation.z=Math.sin(c*3)*.09;else if(u.enemyKind==='wisp'){enemyModel.rotation.y+=dt*.9;enemyModel.position.y=.12+Math.sin(c*3.4)*.1;}else if(u.enemyKind==='owl')enemyModel.rotation.z=Math.sin(c*2.4)*.1;else if(u.enemyKind!=='ogre')enemyModel.rotation.y=Math.sin(c*1.3)*.12;}}f.position.x=THREE.MathUtils.clamp(u.enemyKind==='ogre'?u.x:u.x+off,-2.5,2.5);f.position.y=u.enemyKind==='ogre'?0:(kind===2&&level%10!==4?Math.max(0,Math.sin(c*3))*.65:Math.abs(Math.sin(c*6))*.08);if(kind===3&&u.enemyKind!=='ogre')f.position.z+=Math.sin(c*1.8)*1.7*dt*pace;f.rotation.y=dz>0?0:Math.PI;
  if(Math.abs(dz)<.6&&Math.abs(hero.position.x-f.position.x)<.75&&hero.position.y<1.15){
   if(vy<0&&hero.position.y>.35){kill(f);vy=6;}else if(now>safeUntil)hurt(now);}}
 skeletonBoneAttacks(now,dt);
 hero.visible=now>safeUntil||Math.floor(now/100)%2===0;
 if(level%2===0&&!potion.visible&&Number(localStorage.whPotion||0)!==level&&run%LEVEL_M>=LEVEL_M*.5&&!gpsMode){potion.visible=true;potion.position.set((Math.random()-.5)*4,.55,hero.position.z-25);}
 if(potion.visible){potion.rotation.y+=dt*2;if(potion.position.z>hero.position.z+8){potion.visible=false;localStorage.whPotion=level;}
  if(lives<5&&Math.hypot(hero.position.x-potion.position.x,hero.position.z-potion.position.z)<.8&&hero.position.y<1.2){lives++;hearts();localStorage.whPotion=level;potion.visible=false;burst(potion.position);tone(400,1200,.6,.2,'triangle');$('status').textContent='¡Poción! +1 vida';}}}
$('cardButton').onclick=()=>{startLevelCoins();$('card').hidden=true;$('shopPanel').hidden=true;if(merchantShopVisual)merchantShopVisual.visible=false;if(level===21){townArrival();return;}if(level===11)setTimeout(exitGate,0);paused=false;music();safeUntil=performance.now()+2000;banner(theme.name);};
function syncTestModeUI(){
 const selector=$('testLevelSelect');
 if(selector&&!selector.options.length){
  selector.innerHTML=Array.from({length:30},(_,i)=>`<option value="${i+1}">Nivel ${i+1}</option>`).join('');
 }
 if(selector)selector.value=String(level);
 const active=$('testModeStatus'),badge=$('testModeBadge'),back=$('returnNormalProgress'),start=$('startTestLevel');
 if(active)active.textContent=testModeActive?'MODO PRUEBAS ACTIVO · PROGRESO AISLADO':'Elegí un nivel para probar. Tu partida normal queda guardada.';
 if(badge)badge.hidden=!testModeActive;
 if(back)back.hidden=!testModeActive;
 if(start)start.textContent=testModeActive?'CARGAR NIVEL ELEGIDO':'INICIAR PRUEBA';
}
syncTestModeUI();
function openMenu(){if(paused)return;paused=true;release();for(const k in keys)keys[k]=false;$('menu').hidden=false;$('resetGame').textContent='Reiniciar juego';syncTestModeUI();}
$('menuButton').onclick=openMenu;$('resume').onclick=()=>{$('menu').hidden=true;paused=false;music();safeUntil=performance.now()+1500;};
$('resetLevel').onclick=()=>{localStorage.whRun3=(level-1)*LEVEL_M;localStorage.whLives=5;location.reload();};
$('startTestLevel').onclick=()=>{
 const target=Number($('testLevelSelect').value);
 if(!Number.isInteger(target)||target<1||target>30){$('testModeStatus').textContent='Elegí un nivel válido entre 1 y 30.';return;}
 try{
  if(!testModeActive){saveTestProgress();testModeActive=true;}
  const params=new URLSearchParams(location.search);
  params.set('nivel',String(target));params.set('pruebas','1');
  location.href=location.pathname+'?'+params.toString()+location.hash;
 }catch(error){
  console.error('No se pudo guardar el progreso antes de las pruebas.',error);
  $('testModeStatus').textContent='No se pudo guardar tu progreso. No se inició la prueba.';
 }
};
$('returnNormalProgress').onclick=()=>{
 if(!testModeActive)return;
 restoreTestProgress();
 const params=new URLSearchParams(location.search);
 params.delete('nivel');params.delete('pruebas');
 const query=params.toString();
 location.href=location.pathname+(query?'?'+query:'')+location.hash;
};
$('resetGame').onclick=()=>{const b=$('resetGame');if(b.textContent==='Reiniciar juego'){b.textContent='¿Borrar todo? Tocá de nuevo';return;}for(const k of ['whRun','whRun3','whLives','whPotion','whXp','whCoins','whMeters','whSpellLevel','whSpellDamage','whCampaignStartedAt','whCampaignCoinsStart'])delete localStorage[k];location.reload();};
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP')$('menu').hidden?openMenu():$('resume').onclick();});
addEventListener('visibilitychange',()=>{if(document.hidden)openMenu();});
function markHero(){const i=Number(localStorage.whHero||0);for(const k of [0,1]){const b=$('hero'+k);b.className='pick'+(k===i?' on':'');b.setAttribute('aria-pressed',String(k===i));const state=b.querySelector('.pick-state');if(state)state.textContent=k===i?'SELECCIONADO':'SELECCIONAR';}$('swapHero').textContent='Personaje: '+(i?'Mago':'Hechicero');}
for(const k of [0,1])$('hero'+k).onclick=()=>{pickHero(k,true);markHero();draw();};
$('swapHero').onclick=()=>{pickHero(Number(localStorage.whHero||0)?0:1);markHero();draw();};markHero();
$('finalReplay').onclick=()=>{localStorage.whRun3=0;localStorage.whLives=5;localStorage.whPotion=0;localStorage.whCampaignStartedAt=Date.now();localStorage.whCampaignCoinsStart=coinCount;location.reload();};
updateSpellAppearance();applyTheme();refresh();
function obstacleAt(x,z){
 for(const obstacle of logs){
  if(!obstacle.visible||obstacle.userData.obstacleActive!==true)continue;
  if(jumpY>=(obstacle.userData.jumpClearance||1.28))continue;
  const halfWidth=(obstacle.userData.w||.9)+.42;
  const halfDepth=(obstacle.userData.d||.5)+.42;
  if(Math.abs(x-obstacle.position.x)<halfWidth&&Math.abs(z-obstacle.position.z)<halfDepth)return obstacle;
 }
 if(level>=11&&level<=20){
  for(const obstacle of [...forestTrees,...forestRocks]){
   if(!obstacle.visible)continue;
   const radius=obstacle.userData.solidRadius||.48;
   if(Math.hypot(x-obstacle.position.x,z-obstacle.position.z)<radius+.42)return obstacle;
  }
 }
 return null;
}
function obstacleBlocksAxis(nextX,nextZ,axis){
 const hit=obstacleAt(nextX,nextZ);if(!hit)return null;
 const oldGap=axis==='x'?Math.abs(hero.position.x-hit.position.x):Math.abs(hero.position.z-hit.position.z);
 const nextGap=axis==='x'?Math.abs(nextX-hit.position.x):Math.abs(nextZ-hit.position.z);
 return nextGap>oldGap+.001?null:hit;
}
function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-prev)/1000,.05);prev=now;if(bossDying)dt*=.72;else if(bossIntroTimer>0)dt*=.9; if(paused){heroAttack=null;if(archmageActions.attack)archmageActions.attack.timeScale=1;if(fireMageActions.attack)fireMageActions.attack.timeScale=1;moveVelocityX=0;moveVelocityZ=0;if(archmageMixer){setArchmageMotion('idle');archmageMixer.update(dt);}if(fireMageMixer){setFireMageMotion('idle');fireMageMixer.update(dt);}if(!$('start').hidden){heroes.forEach((h,i)=>{h.g.rotation.z=Math.sin(now*.00115+i*1.7)*.012;h.cape.rotation.x=.035+Math.sin(now*.0013+i)*.018;});hero.rotation.y=Math.sin(now*.0009)*.7;camera.position.set(0,1.8,hero.position.z+5.3);camera.fov=camera.aspect<.7?62:51;camera.updateProjectionMatrix();camera.lookAt(0,.75,hero.position.z);portal.visible=true;portal.position.set(0,.12,hero.position.z-3.4);portal.scale.setScalar(.72+.025*Math.sin(now*.0012));portal.rotation.y=Math.sin(now*.00045)*.1;for(const [i,r] of (portal.userData.runes||[]).entries()){r.material.opacity=.38+.16*Math.sin(now*.001+i);r.rotation.z+=dt*(i?-.18:.13);}for(const [i,n] of (portal.userData.energyNodes||[]).entries()){n.material.opacity=.55+.25*Math.sin(now*.002+i);n.rotation.y+=dt*(.5+i*.025);}}draw();return;}const k=(a,b)=>keys[a]||keys[b]?1:0;
 let ix=joy.x+k('ArrowRight','KeyD')-k('ArrowLeft','KeyA'),iy=joy.y+k('ArrowDown','KeyS')-k('ArrowUp','KeyW');
 const len=Math.hypot(ix,iy);if(len>1){ix/=len;iy/=len;}
 const hasInput=len>.12;if(!hasInput){ix=0;iy=0;}
 if(jumpY>0){vy-=16*dt;jumpY+=vy*dt;if(jumpY<=0){jumpY=0;vy=0;thud(350,.5);}}
// El protagonista permanece quieto sin controles. Los obstáculos bloquean el avance hasta saltarlos o esquivarlos.
 const sideSpeed=level===99?4.1:level<=30?3.65:3.2;
 const forwardSpeed=bossOn?3.2:theme.speed+1.8;
 const backwardSpeed=3.2;
 const targetVX=hasInput&&!gpsMode?ix*sideSpeed:0;
 const targetVZ=hasInput&&!gpsMode?iy*(iy<0?forwardSpeed:backwardSpeed):0;
 moveVelocityX=THREE.MathUtils.damp(moveVelocityX,targetVX,16,dt);
 moveVelocityZ=THREE.MathUtils.damp(moveVelocityZ,targetVZ,16,dt);
 let moving=Math.hypot(moveVelocityX,moveVelocityZ)>.18;
 let obstacleContact=null;
 if(!gpsMode){
  const lateralLimit=level===99?5.75:level<=30?4.35:2.6;
  const nextX=THREE.MathUtils.clamp(hero.position.x+moveVelocityX*dt,-lateralLimit,lateralLimit);
  const blockedX=obstacleBlocksAxis(nextX,hero.position.z,'x');
  if(blockedX){moveVelocityX=0;obstacleContact=blockedX;}else hero.position.x=nextX;
  const nextZ=bossOn
   ?THREE.MathUtils.clamp(hero.position.z+moveVelocityZ*dt,level===99?arenaZ-6:arenaZ-1.5,level===99?arenaZ+3:arenaZ+2)
   :hero.position.z+moveVelocityZ*dt;
  const blockedZ=obstacleBlocksAxis(hero.position.x,nextZ,'z');
  if(blockedZ){moveVelocityZ=0;obstacleContact||=blockedZ;}else hero.position.z=nextZ;
  moving=Math.hypot(moveVelocityX,moveVelocityZ)>.18;
  if(moving){
   const targetRotation=Math.atan2(moveVelocityX,moveVelocityZ);
   const rotationDelta=THREE.MathUtils.euclideanModulo(targetRotation-hero.rotation.y+Math.PI,Math.PI*2)-Math.PI;
   hero.rotation.y+=rotationDelta*(1-Math.exp(-dt*12));
  }
  if(obstacleContact&&now-lastObstacleImpact>650){
   lastObstacleImpact=now;thud(180,.75);$('status').textContent='¡Obstáculo! Saltá o esquivalo';
  }
  if(hero.position.z<farZ)progress(farZ-hero.position.z);
 }
 const motion=jumpY>0?'jump':moving?'run':'idle';
 const selectedHero=Number(localStorage.whHero)===1?1:0;
 if(heroAttack){
  heroAttack.elapsed+=dt;
  if(!heroAttack.launched&&heroAttack.elapsed>=heroAttack.releaseAt){
   if(heroAttack.heroIndex===0)launchHeroMagic(heroAttack.dir);
   else launchHeroSword(heroAttack.dir);
   heroAttack.launched=true;
  }
  if(heroAttack.elapsed>=heroAttack.duration){
   const finishedHero=heroAttack.heroIndex;heroAttack=null;
   if(finishedHero===0){
    if(archmageActions.attack)archmageActions.attack.timeScale=1;
    setArchmageMotion(selectedHero===0?motion:'idle');
   }else{
    if(fireMageActions.attack)fireMageActions.attack.timeScale=1;
    setFireMageMotion(selectedHero===1?motion:'idle');
   }
  }
 }
 if(archmageMixer){if(heroAttack?.heroIndex!==0)setArchmageMotion(selectedHero===0?motion:'idle');archmageMixer.update(dt);}
 if(fireMageMixer){if(heroAttack?.heroIndex!==1)setFireMageMotion(selectedHero===1?motion:'idle');fireMageMixer.update(dt);}
 farZ=Math.min(farZ,hero.position.z);
 flies.position.z=hero.position.z;flies.children.forEach((f,i)=>f.position.y=f.userData.y+Math.sin(now*.002+i)*.25);
 const mp=moteGeo.attributes.position.array;for(let i=0;i<moteCount;i++){const j=i*3;mp[j+1]+=(Math.sin(now*.0008+i)*.12)*dt;mp[j+2]+=moteSpeeds[i]*dt;if(mp[j+2]>hero.position.z+9){mp[j]=(Math.random()-.5)*13;mp[j+1]=Math.random()*5.5+.2;mp[j+2]=hero.position.z-34-Math.random()*8;}}moteGeo.attributes.position.needsUpdate=true;motes.position.z=hero.position.z;
 phase+=dt*(moving?10+Math.max(0,-iy)*3:2);
 arms.forEach(o=>{o.obj.rotation.x=moving?Math.sin(phase+o.phase)*.75:Math.sin(phase+o.phase)*.03;o.low.rotation.x=moving?-1.3:-.15;});
 if(heroAttack?.fallback){
  const t=THREE.MathUtils.clamp(heroAttack.elapsed/heroAttack.duration,0,1);
  const swing=t<.52?THREE.MathUtils.smoothstep(t,0,.52):1-THREE.MathUtils.smoothstep(t,.52,1);
  const weaponArm=arms[1];
  if(weaponArm){
   weaponArm.obj.rotation.x=-1.15*swing;
   weaponArm.obj.rotation.z=-.9*swing;
   weaponArm.low.rotation.x=-.55*swing;
  }
 }
 legs.forEach(o=>{o.obj.rotation.x=moving?Math.sin(phase+o.phase)*.8:0;o.low.rotation.x=moving?Math.max(0,Math.cos(phase+o.phase))*1.3:0;});
 locks.forEach((l,i)=>{l.rotation.x=(moving?.3:.04)+Math.sin(phase*(moving?1:.6)+i)*.1;l.rotation.z=l.userData.x*.35;});
 cape.rotation.x=(moving?.35:.08)+Math.sin(phase*.9)*.09;
 const activeHero=heroes[Number(localStorage.whHero)===1?1:0];if(activeHero?.g)activeHero.g.rotation.z=Math.sin(phase*.5)*.018;

 hero.position.y=jumpY>0?jumpY:moving?Math.abs(Math.sin(phase))*.08:0;shadow.position.y=(.012-hero.position.y);
 if(jumpY>0){arms.forEach(o=>o.obj.rotation.x=-2.3);legs.forEach((o,i)=>o.obj.rotation.x=i?.5:-.7);}
 const step=Math.floor(phase/Math.PI);lastStep=step;
 sun.position.set(-7,12,hero.position.z+7);sun.target.position.set(0,0,hero.position.z-4);sky.position.z=hero.position.z;
 for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.life-=dt;p.v.y-=7*dt;p.m.position.addScaledVector(p.v,dt);if(p.life<=0){scene.remove(p.m);sparks.splice(i,1);}}
 for(let i=soilParticles.length-1;i>=0;i--){
  const p=soilParticles[i];p.life-=dt;p.velocity.y-=5.8*dt;
  p.m.position.addScaledVector(p.velocity,dt);
  p.m.rotation.x+=p.spin.x*dt;p.m.rotation.y+=p.spin.y*dt;p.m.rotation.z+=p.spin.z*dt;
  p.m.scale.setScalar(p.size*Math.max(0,p.life/p.max));
  if(p.life<=0){scene.remove(p.m);soilParticles.splice(i,1);}
 }
 for(const c of coins){if(!c.userData.taken){c.rotation.y+=dt*1.8;const pull=perk==='iman'&&Math.hypot(hero.position.x-c.position.x,hero.position.z-c.position.z)<4;if(pull){const k=1-Math.exp(-dt*9);c.position.x+=(hero.position.x-c.position.x)*k;c.position.z+=(hero.position.z-c.position.z)*k;}c.position.y=c.userData.h+Math.sin(now*.002+c.position.z)*.09;if(Math.hypot(hero.position.x-c.position.x,hero.position.z-c.position.z)<.82&&(pull||Math.abs(hero.position.y+.6-c.position.y)<.85)){burst(c.position);c.userData.taken=true;c.visible=false;coinCount++;xp+=15;localStorage.whCoins=coinCount;localStorage.whXp=xp;refresh();playCoinSound();$('status').textContent='¡Moneda recogida! +15 XP';}}}
 for(let i=powerPotionDrops.length-1;i>=0;i--){const p=powerPotionDrops[i];p.rotation.y+=dt*1.8;if(p.userData.drop){p.position.y=Math.max(.43,p.position.y-dt*3.4);if(p.position.y<=.43)p.userData.drop=false;}else p.position.y=.43+Math.sin(now*.003+i)*.11;
  if(Math.hypot(hero.position.x-p.position.x,hero.position.z-p.position.z)<1.05&&hero.position.y<1.35){burst(p.position.clone().setY(1));scene.remove(p);powerPotionDrops.splice(i,1);spellPowerLevel++;spellDamage*=1.25;haptic([12,24,18]);localStorage.whSpellLevel=spellPowerLevel;localStorage.whSpellDamage=spellDamage;updateSpellAppearance();refresh();playCoinSound();tone(659,1318,.42,.18,'triangle',.08);$('status').textContent='¡Poción de poder! Hechizos x'+spellDamage.toFixed(2);banner('¡PODER AUMENTADO! x'+spellDamage.toFixed(2));}}
 combat(now,dt);
 if(window.__glow)window.__glow.enabled=!noGlow;
 campaign?.tick(dt,hero.position.z);forestWeather.tick(now,hero.position.z);if(level<=10)dungeonTick?.(now,hero.position.z);
 yetis(now,dt);demonAttack(now);
 snowFloor.position.z=hero.position.z-60;
 outdoors[level]?.tick(now,dt,hero.position.z);
 if(now-lastSpell<300){arms[0].obj.rotation.x=-1;arms[0].low.rotation.x=.3;}
 for(let i=fx.length-1;i>=0;i--){const e=fx[i];e.life-=dt;e.o.material.opacity=Math.max(0,e.life/e.max);e.o.scale.addScalar(e.grow*dt);if(e.life<=0){scene.remove(e.o);e.o.material.dispose();fx.splice(i,1);}}
 tufts.position.z=Math.floor(hero.position.z/30)*30;
 // Reutilizar decoración y monedas por delante del jugador para que el sendero no termine.
 for(const obj of scenery){if(obj.position.z>hero.position.z+18){
  obj.position.z-=obj.userData.isObstacleGroup||obj.userData.foe?obj.userData.recycleDistance:145;
  if(obj.userData.foe){obj.userData.dead=false;obj.userData.hp=enemyHP(enemyType());obj.userData.shotAt=0;obj.userData.nextBoneAt=performance.now()+900+(obj.userData.p/2)*380;}
  if(obj.userData.isCoin){obj.userData.taken=false;obj.visible=true;obj.position.x=(Math.random()-.5)*4.4;}
 }}
 updateMarketModels(now,dt);const introBlend=bossIntroTimer>0?1-bossIntroTimer/2.8:0,deathBlend=bossDying?Math.min(1,bossDeathTimer/1.45):0,cinema=Math.max(introBlend,deathBlend);const finalView=level===99&&bossOn;const target=finalView?new THREE.Vector3(hero.position.x*.28,6.5,hero.position.z+14.5):new THREE.Vector3(hero.position.x*.65+ix*.22,(level<=30?3.35:3.1)+jumpY*.35+cinema*.22,hero.position.z+(level<=30?7.0:6.4)-cinema*.85);camera.position.lerp(target,1-Math.exp(-dt*(bossOn?6:10)));camera.lookAt(finalView?new THREE.Vector3(hero.position.x*.2,3.5,hero.position.z-5.5):new THREE.Vector3(hero.position.x*.5+ix*.12,(level<=30?1.22:1.05)+jumpY*.08,hero.position.z-(level===1?2.8:2.4)-cinema*.35));const targetFov=finalView?(camera.aspect<.7?78:68):(camera.aspect<.7?(level===1?60:58):(level===1?50:48))-cinema*3+(Math.abs(ix)+Math.abs(iy))*.45;camera.fov=THREE.MathUtils.damp(camera.fov,targetFov,5,dt);camera.updateProjectionMatrix();portalMat.opacity=.5+Math.sin(now*.004)*.2;if(shake>0){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake-=dt*.9;}draw();}
function draw(){if(composer)composer.render();else renderer.render(scene,camera);}
function startStage(){marketDistrict.visible=true;marketDistrict.position.z=0;for(const o of new Set(Object.values(outdoors)))o.show(false);forestTrees.forEach(o=>o.visible=false);distantHills.forEach(o=>o.visible=false);sky.visible=false;ground.material=new THREE.MeshStandardMaterial({color:0x2a2530,roughness:1});gfx.setTheme(['#0c0a18','#231d36','#3d2c3a'],0xff9a3c);scene.fog.color.set(0x191420);hemi.intensity=1.2;sun.intensity=1.8;renderer.toneMappingExposure=.98;campaign?.setWeather('');if(campaign)campaign.town.visible=false;}
function startLook(){
 if(cryptDistrict)cryptDistrict.visible=false;marketDistrict.visible=false;path.visible=false;sky.visible=true;forestTrees.forEach(o=>o.visible=true);distantHills.forEach(o=>o.visible=true);
 for(const o of [...foes,...coins,...logs,...props])o.visible=false;
 ground.material=new THREE.MeshStandardMaterial({color:0x6fbe4a,roughness:1});gfx.setTheme(['#2f86dd','#8fd0ff','#eaf8ff'],0xffe6a0);
 scene.fog.color.set(0xcdebff);scene.fog.near=26;scene.fog.far=110;hemi.intensity=.8;sun.intensity=1.6;renderer.toneMappingExposure=.82;forestTrees.forEach(o=>o.visible=false);moteMat.opacity=0;
}
scene.remove(portal);
requestAnimationFrame(animate);
(async()=>{
 const loadText=$('loadText');if(loadText)loadText.textContent='Cargando protagonista 3D…';
 await loadMarketEnemies();
 await useKayKit();
 try{campaign=await makeCampaign(THREE,scene,createCampaignSkeleton);applyTheme();}catch(error){console.warn('Sin campaña de 30 niveles',error);$('status').textContent='No cargaron los personajes nuevos: '+error.message;}
 try{await loadForest();applyTheme();}catch(error){console.warn('Sin monstruos del bosque',error);}
 try{await loadObstacles(THREE,logs);applyTheme();}catch(error){console.warn('Sin obstáculos nuevos',error);}
 try{cryptDistrict=new THREE.Group();cryptDistrict.visible=false;scene.add(cryptDistrict);cryptTick=await loadDungeon(THREE,cryptDistrict,glow,true);dungeonTick=await loadDungeon(THREE,marketDistrict,glow);applyTheme();}catch(error){console.warn('No se pudo cargar la mazmorra.',error);$('status').textContent='Escenario no cargado: '+error.message;}
 pickHero(Number(localStorage.whHero)===1?1:0,true);startLook();startStage();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const b=$('playButton');b.disabled=false;b.innerHTML='COMENZAR AVENTURA';$('loadText').textContent=archmageLoaded?'¡Todo listo!':'Listo · personaje alternativo';b.onclick=()=>{if(level===11)setTimeout(exitGate,0);renderer.toneMappingExposure=.98;
applyTheme();coins.forEach(c=>c.visible=!c.userData.taken);unlockAudio();startCampaignClock();pickHero(Number(localStorage.whHero)===1?1:0,false);moveVelocityX=0;moveVelocityZ=0;hero.rotation.y=Math.PI;portal.visible=false;$('start').hidden=true;document.body.classList.remove('start-mode');paused=false;music();if(level<=20)scheduleForestOgres();safeUntil=performance.now()+2000;banner('Nivel '+level+' · '+theme.name);};}));
})();
new ResizeObserver(()=>{camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight);composer?.setSize(root.clientWidth,root.clientHeight);}).observe(root);

// Resplandor (bloom). Si el navegador no lo admite, el juego se ve sin él.
(async()=>{try{const base='https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/';
const [{EffectComposer},{RenderPass},{UnrealBloomPass},{OutputPass},{ShaderPass}]=await Promise.all(['EffectComposer','RenderPass','UnrealBloomPass','OutputPass','ShaderPass'].map(n=>import(base+n+'.js')));
const w=root.clientWidth,h=root.clientHeight,pr=renderer.getPixelRatio();
const c=new EffectComposer(renderer,new THREE.WebGLRenderTarget(Math.floor(w*pr),Math.floor(h*pr),{samples:4,type:THREE.HalfFloatType}));
c.addPass(new RenderPass(scene,camera));const glowPass=new UnrealBloomPass(new THREE.Vector2(Math.floor(w*.65),Math.floor(h*.65)),.38,.45,.86);window.__glow=glowPass;c.addPass(glowPass);c.addPass(new OutputPass());const gradePass=new ShaderPass(gradeShader);window.__gradePass=gradePass;c.addPass(gradePass);c.setSize(w,h);composer=c;}catch(e){console.warn('Sin bloom',e);}})();
