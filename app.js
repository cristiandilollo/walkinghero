import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9bd7c9, 12, 35);
const camera = new THREE.PerspectiveCamera(42, root.clientWidth/root.clientHeight, .1, 100);
camera.position.set(0,4.5,9);
const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(root.clientWidth,root.clientHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff,0x42634c,2));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-4,8,5);sun.castShadow=true;scene.add(sun);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:0x43845a,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.05;ground.receiveShadow=true;scene.add(ground);
const path=new THREE.Mesh(new THREE.PlaneGeometry(3,100),new THREE.MeshStandardMaterial({color:0xc6ae83,roughness:1}));
path.rotation.x=-Math.PI/2;path.position.set(0,.005,-15);scene.add(path);
for(let i=0;i<18;i++){const x=(i%2?1:-1)*(2.5+Math.random()*4),z=-i*2.4;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,1.2,7),new THREE.MeshStandardMaterial({color:0x765039}));trunk.position.set(x,.6,z);trunk.castShadow=true;scene.add(trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.8+Math.random()*.45,1),new THREE.MeshStandardMaterial({color:i%2?0x287c52:0x398b5b}));crown.position.set(x,1.65,z);crown.castShadow=true;scene.add(crown);}
const hero=new THREE.Group();scene.add(hero);
const skin=new THREE.MeshStandardMaterial({color:0xf0bd91,roughness:.8}),shirt=new THREE.MeshStandardMaterial({color:0x287bd2,roughness:.7}),pants=new THREE.MeshStandardMaterial({color:0x26364c}),shoe=new THREE.MeshStandardMaterial({color:0xf4f4ed}),hair=new THREE.MeshStandardMaterial({color:0x493426});
function ball(parent,mat,pos,scale){const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,16),mat);m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;parent.add(m);return m;}
ball(hero,shirt,[0,1.05,0],[.38,.48,.23]);
ball(hero,skin,[0,1.72,0],[.29,.31,.28]);
ball(hero,hair,[0,1.91,-.015],[.3,.17,.29]);
const eyeMat=new THREE.MeshStandardMaterial({color:0x17202b});
ball(hero,eyeMat,[-.105,1.75,.25],[.035,.045,.02]);ball(hero,eyeMat,[.105,1.75,.25],[.035,.045,.02]);
const limbs=[];
for(const side of [-1,1]){
 const arm=new THREE.Group();arm.position.set(side*.42,1.37,0);hero.add(arm);
 ball(arm,shirt,[0,-.22,0],[.12,.28,.13]);ball(arm,skin,[0,-.48,0],[.105,.12,.11]);limbs.push({part:arm,phase:side===-1?0:Math.PI});
 const leg=new THREE.Group();leg.position.set(side*.17,.72,0);hero.add(leg);
 ball(leg,pants,[0,-.25,0],[.14,.3,.15]);ball(leg,shoe,[0,-.52,.07],[.15,.09,.23]);limbs.push({part:leg,phase:side===-1?Math.PI:0});
}
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.5,32),new THREE.MeshBasicMaterial({color:0x173c2c,transparent:true,opacity:.28}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.015;hero.add(shadow);
let joy={x:0,y:0},gpsActive=false,watchId=null,lastPos=null,sessionMeters=0,totalMeters=Number(localStorage.whMeters||0),xp=Number(localStorage.whXp||0),sessions=Number(localStorage.whSessions||0),walkTime=0;
const $=id=>document.getElementById(id);
function fmt(m){return m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m'}
function refresh(){ $('distance').textContent=fmt(sessionMeters);$('totalDistance').textContent=fmt(totalMeters);$('xp').textContent=xp;$('totalXp').textContent=xp+' XP';$('sessions').textContent=sessions;$('level').textContent=1+Math.floor(xp/100);}
refresh();
function award(m){if(m>0){totalMeters+=m;xp+=Math.max(1,Math.floor(m/10));localStorage.whMeters=totalMeters;localStorage.whXp=xp;refresh();}}
function startGPS(){
 if(!('geolocation' in navigator)){ $('status').textContent='GPS no disponible en este navegador';return;}
 if(!window.isSecureContext){$('status').textContent='El GPS requiere una web HTTPS';return;}
 if(gpsActive)return;
 gpsActive=true;lastPos=null;sessionMeters=0;walkTime=0;sessions++;localStorage.whSessions=sessions;refresh();
 $('gpsButton').textContent='GPS activo';$('status').textContent='Buscando ubicación…';$('hint').textContent='Permití el acceso a la ubicación. El GPS mide recorrido, no pasos.';
 watchId=navigator.geolocation.watchPosition(pos=>{
   const p=pos.coords;
   if(lastPos){const d=haversine(lastPos.lat,lastPos.lon,p.latitude,p.longitude);if(d>2 && d<80){sessionMeters+=d;award(d);walkTime+=1;}}
   lastPos={lat:p.latitude,lon:p.longitude};
   $('status').textContent='GPS activo · precisión ±'+Math.round(p.accuracy)+' m';
   $('distance').textContent=fmt(sessionMeters);
 },err=>{$('status').textContent=err.code===1?'Permiso de ubicación denegado':'No se pudo obtener GPS';stopGPS(false);},{enableHighAccuracy:true,maximumAge:2000,timeout:15000});
}
function haversine(a,b,c,d){const R=6371000,toRad=x=>x*Math.PI/180;const x=toRad(c-a),y=toRad(d-b);const q=Math.sin(x/2)**2+Math.cos(toRad(a))*Math.cos(toRad(c))*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(q));}
function stopGPS(save=true){if(watchId!==null)navigator.geolocation.clearWatch(watchId);watchId=null;gpsActive=false;lastPos=null;$('gpsButton').textContent='Iniciar GPS';$('status').textContent='GPS detenido';if(save){$('hint').textContent='Sesión finalizada. Tu recorrido quedó guardado en WalkHero.';} }
$('gpsButton').onclick=startGPS;$('stopButton').onclick=()=>stopGPS();
$('gpsMode').onclick=()=>{ $('gpsMode').classList.add('active');$('gameMode').classList.remove('active');$('hint').textContent='Iniciá el GPS para medir el recorrido real.';};
$('gameMode').onclick=()=>{ $('gameMode').classList.add('active');$('gpsMode').classList.remove('active');$('hint').textContent='Arrastrá el control circular para mover al personaje.';stopGPS();};
const area=$('stickArea'),stick=$('stick');let pointer=null;
function moveStick(e){const r=area.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=34,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
area.addEventListener('pointerdown',e=>{pointer=e.pointerId;area.setPointerCapture(pointer);moveStick(e);});
area.addEventListener('pointermove',e=>{if(pointer===e.pointerId)moveStick(e);});
function release(){pointer=null;joy.x=0;joy.y=0;stick.style.transform='translate(0,0)';}
area.addEventListener('pointerup',release);area.addEventListener('pointercancel',release);
let prev=performance.now(),walkPhase=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-prev)/1000,.05);prev=now;const moving=Math.abs(joy.x)+Math.abs(joy.y)>.12 || gpsActive && sessionMeters>0;
if(Math.abs(joy.x)+Math.abs(joy.y)>.12){hero.position.x+=joy.x*dt*2.4;hero.position.z+=joy.y*dt*2.4;hero.position.x=THREE.MathUtils.clamp(hero.position.x,-2.4,2.4);hero.position.z=THREE.MathUtils.clamp(hero.position.z,-5,4);hero.rotation.y=Math.atan2(joy.x,Math.max(.1,-joy.y));}
walkPhase+=dt*(moving?10:2);limbs.forEach(o=>o.part.rotation.x=moving?Math.sin(walkPhase+o.phase)*.65:0);hero.position.y=moving?Math.abs(Math.sin(walkPhase*2))*.045:0;camera.position.x=THREE.MathUtils.lerp(camera.position.x,hero.position.x*.25,.04);camera.lookAt(hero.position.x*.15,1,-1.8);renderer.render(scene,camera);}
requestAnimationFrame(animate);
new ResizeObserver(()=>{camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight);}).observe(root);
