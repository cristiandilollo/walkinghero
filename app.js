import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root=document.querySelector('#scene');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bd9eb);scene.fog=new THREE.Fog(0x9bd9eb,17,48);
const camera=new THREE.PerspectiveCamera(48,root.clientWidth/root.clientHeight,.1,120);
camera.position.set(0,4.2,8.8);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(root.clientWidth,root.clientHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe8f8ff,0x52724c,2.1));
const sun=new THREE.DirectionalLight(0xfff2d6,2.3);sun.position.set(-7,12,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:14,bottom:-14,far:45});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;scene.add(sun,sun.target);
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;}
function speckle(base,dots,rx,ry){const t=canvasTex(256,256,g=>{g.fillStyle=base;g.fillRect(0,0,256,256);for(let i=0;i<1400;i++){g.fillStyle=dots[i%dots.length];g.beginPath();g.arc(Math.random()*256,Math.random()*256,.7+Math.random()*2,0,7);g.fill();}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;}
scene.background=canvasTex(4,256,g=>{const s=g.createLinearGradient(0,0,0,256);s.addColorStop(0,'#3f8fe0');s.addColorStop(.45,'#bfe6f5');s.addColorStop(1,'#e8f6ee');g.fillStyle=s;g.fillRect(0,0,4,256);});scene.fog.color.set(0xc4e6ee);
const mat=(color,roughness=.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const grass=mat(0x579765),pathMat=mat(0xc9ad7e),bark=mat(0x76503a),leafA=mat(0x287a51),leafB=mat(0x3c9560),rockMat=mat(0x77858a),gold=mat(0xffc83d,.35,.55);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(20000,20000),grass);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,-9500);ground.receiveShadow=true;scene.add(ground);
const path=new THREE.Mesh(new THREE.PlaneGeometry(4.1,20000),pathMat);path.rotation.x=-Math.PI/2;path.position.set(0,-.035,-9500);scene.add(path);
const edgeMat=mat(0xeee0bd);for(const x of [-2.12,2.12]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.08,.035,20000),edgeMat);edge.position.set(x,-.005,-9500);scene.add(edge);}
grass.color.set(0xffffff);grass.map=speckle('#5c9e62',['#4f8f57','#6cae6c','#7dba6a'],4000,4000);
pathMat.color.set(0xffffff);pathMat.map=speckle('#cdb184',['#b99b6e','#dcc59b','#a88d66'],1,4900);
const scenery=[];
function addTree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,1.35,8),bark);trunk.position.y=.67;trunk.castShadow=true;g.add(trunk);for(let j=0;j<3;j++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.75-j*.08,1),j%2?leafA:leafB);crown.position.set((j-1)*.18,1.55+j*.35,0);crown.castShadow=true;g.add(crown);}scene.add(g);scenery.push(g);}
for(let i=0;i<48;i++){const z=8-i*2.8;addTree((i%2?1:-1)*(3.2+Math.random()*4),z,.75+Math.random()*.55);}
for(let i=0;i<20;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.22+Math.random()*.2,0),rockMat);rock.position.set((Math.random()>.5?1:-1)*(2.4+Math.random()*2),.12,-i*5-2);rock.rotation.set(Math.random(),Math.random(),Math.random());rock.castShadow=true;scene.add(rock);scenery.push(rock);}

const petal=[0xffffff,0xff7aa8,0xffe066,0xb48cff].map(c=>mat(c,.6)),petalGeo=new THREE.IcosahedronGeometry(.07,0);
for(let i=0;i<50;i++){const g=new THREE.Group();for(let k=0;k<4;k++){const f=new THREE.Mesh(petalGeo,petal[i%4]);f.position.set(Math.random()*.6,.08,Math.random()*.6);g.add(f);}g.position.set((i%2?1:-1)*(2.3+Math.random()*3),0,8-i*2.9);scene.add(g);scenery.push(g);}
const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.85}),sky=new THREE.Group();scene.add(sky);
for(let i=0;i<8;i++){const g=new THREE.Group();for(let k=0;k<4;k++){const p=new THREE.Mesh(new THREE.SphereGeometry(1.1-k*.12,12,8),cloudMat);p.position.set(k*1.15,(k%2)*.35,0);p.scale.y=.6;g.add(p);}g.position.set(-28+i*8,8+(i%3)*2,-50-(i%2)*6);sky.add(g);}
const hillMat=mat(0x6f9f95);for(let i=0;i<9;i++){const h=new THREE.Mesh(new THREE.ConeGeometry(8,6+(i%3)*2,7),hillMat);h.position.set(-40+i*10,1,-48);sky.add(h);}
const logs=[];for(let i=0;i<9;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,2.3,14),bark);l.rotation.z=Math.PI/2;l.position.set((i%3-1)*.8,.18,-9-i*16);l.castShadow=l.receiveShadow=true;scene.add(l);logs.push(l);scenery.push(l);}
const sparks=[],sparkGeo=new THREE.OctahedronGeometry(.07),sparkMat=new THREE.MeshBasicMaterial({color:0xfff09a});
function burst(p){for(let i=0;i<10;i++){const m=new THREE.Mesh(sparkGeo,sparkMat);m.position.copy(p);scene.add(m);sparks.push({m,life:.5,v:new THREE.Vector3((Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3)});}}

// Personaje 3D: cabeza, pelo, cara, torso, mochila y extremidades articuladas.
const hero=new THREE.Group();scene.add(hero);
const skin=mat(0xf1bd91),shirt=mat(0x287bd2),pants=mat(0x26364c),shoe=mat(0xf4f1e8),hair=mat(0x493426),backpack=mat(0xe56b39),eye=mat(0x18212b);
function sphere(parent,material,pos,scale){const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),material);m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;parent.add(m);return m;}
function limb(parent,material,top,bottom,r1,r2){const pivot=new THREE.Group();pivot.position.set(...top);parent.add(pivot);const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r1,Math.max(.08,bottom[1]),6,10),material);mesh.position.y=-bottom[1]/2;mesh.castShadow=true;pivot.add(mesh);return pivot;}
sphere(hero,shirt,[0,1.05,0],[.37,.48,.25]);
sphere(hero,backpack,[0,1.18,-.27],[.25,.32,.16]);
sphere(hero,skin,[0,1.72,0],[.29,.31,.28]);
sphere(hero,hair,[0,1.91,-.015],[.3,.17,.29]);
sphere(hero,eye,[-.105,1.75,.25],[.035,.045,.02]);sphere(hero,eye,[.105,1.75,.25],[.035,.045,.02]);
sphere(hero,backpack,[0,2,0],[.31,.11,.31]);sphere(hero,backpack,[0,1.96,.26],[.2,.035,.17]);
const smile=new THREE.Mesh(new THREE.TorusGeometry(.085,.015,8,16,Math.PI),eye);smile.position.set(0,1.65,.268);smile.rotation.z=Math.PI;hero.add(smile);
const arms=[],legs=[];
for(const side of [-1,1]){
 const arm=new THREE.Group();arm.position.set(side*.42,1.37,0);hero.add(arm);sphere(arm,shirt,[0,-.22,0],[.12,.28,.13]);sphere(arm,skin,[0,-.48,0],[.105,.12,.11]);arms.push({obj:arm,phase:side<0?0:Math.PI});
 const leg=new THREE.Group();leg.position.set(side*.17,.72,0);hero.add(leg);sphere(leg,pants,[0,-.25,0],[.14,.3,.15]);sphere(leg,shoe,[0,-.52,.07],[.15,.09,.23]);legs.push({obj:leg,phase:side<0?Math.PI:0});
}
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.52,32),new THREE.MeshBasicMaterial({color:0x173c2c,transparent:true,opacity:.25}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;hero.add(shadow);

// Monedas sobre el sendero: al acercarse se recogen y otorgan XP.
let coinCount=Number(localStorage.whCoins||0),xp=Number(localStorage.whXp||0),totalMeters=Number(localStorage.whMeters||0),sessionMeters=0;
const coins=[];const coinGeo=new THREE.TorusGeometry(.22,.075,10,24);
for(let i=0;i<18;i++){const c=new THREE.Mesh(coinGeo,gold);c.userData.h=i%3===2?2.35:.95;c.position.set((Math.random()-.5)*2.25,c.userData.h,-5-i*5.2);c.rotation.x=Math.PI/2;c.castShadow=true;c.userData.isCoin=true;scene.add(c);coins.push(c);scenery.push(c);}
const $=id=>document.getElementById(id);function fmt(m){return m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m';}
function refresh(){$('distance').textContent=fmt(sessionMeters);$('totalDistance').textContent=fmt(totalMeters);$('xp').textContent=xp;$('totalXp').textContent=xp+' XP';$('coins').textContent=coinCount;$('totalCoins').textContent=coinCount;$('level').textContent=1+Math.floor(xp/100);}
refresh();let joy={x:0,y:0},gpsActive=false,watchId=null,lastPos=null,prev=performance.now(),phase=0;
let audioCtx=null,master=null,noise=null,muted=false,note=0;
function unlockAudio(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audioCtx){audioCtx=new AC();master=audioCtx.createGain();master.gain.value=muted?0:1;master.connect(audioCtx.destination);noise=audioCtx.createBuffer(1,audioCtx.sampleRate*.2,audioCtx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);setInterval(music,320);}if(audioCtx.state!=='running')audioCtx.resume().catch(()=>{});}
function tone(f,end,dur,vol,type='sine',delay=0){if(!audioCtx)return;const t=audioCtx.currentTime+delay,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02);}
function thud(freq,vol){if(!audioCtx)return;const src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=noise;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;src.connect(f);f.connect(g);g.connect(master);src.start();}
function music(){if(document.hidden||audioCtx.state!=='running')return;const m=[523,0,659,784,0,880,784,0,659,0,587,523,0,440,523,0],n=m[note%16];if(n)tone(n,n,.5,.035,'triangle');if(note%8===0)tone(note%16?110:131,note%16?110:131,1.6,.06);note++;}
function playCoinSound(){tone(988,988,.12,.12,'square');tone(1319,1319,.3,.12,'square',.08);}
addEventListener('pointerdown',unlockAudio);
$('muteButton').onclick=()=>{unlockAudio();muted=!muted;if(master)master.gain.value=muted?0:1;$('muteButton').textContent=muted?'🔇':'🔊';};
// Salto: botón en pantalla o barra espaciadora. Teclado: flechas o WASD.
let jumpY=0,vy=0,lastStep=0,lastBump=0;const keys={};
function jump(){unlockAudio();if(jumpY>0)return;vy=6.2;jumpY=.001;tone(260,620,.22,.14,'square');}
$('jumpButton').addEventListener('pointerdown',e=>{e.preventDefault();jump();});
$('jumpButton').addEventListener('click',e=>{if(e.detail===0)jump();});
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump();return;}keys[e.code]=true;if(e.code.startsWith('Arrow'))e.preventDefault();unlockAudio();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
function haversine(a,b,c,d){const R=6371000,r=x=>x*Math.PI/180,dx=r(c-a),dy=r(d-b),q=Math.sin(dx/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(dy/2)**2;return 2*R*Math.asin(Math.sqrt(q));}
function addDistance(d){sessionMeters+=d;totalMeters+=d;xp+=Math.max(1,Math.floor(d/10));localStorage.whMeters=totalMeters;localStorage.whXp=xp;refresh();}
function startGPS(){unlockAudio();if(!navigator.geolocation){$('status').textContent='GPS no disponible';return;}if(!isSecureContext){$('status').textContent='El GPS requiere HTTPS';return;}if(gpsActive)return;gpsActive=true;lastPos=null;sessionMeters=0;$('gpsButton').textContent='GPS activo';$('status').textContent='Buscando ubicación…';$('hint').textContent='Permití ubicación. El GPS mide distancia, no pasos.';watchId=navigator.geolocation.watchPosition(p=>{const c=p.coords;if(lastPos){const d=haversine(lastPos.lat,lastPos.lon,c.latitude,c.longitude);if(d>3&&d<65){addDistance(d);hero.position.z-=Math.min(d*.45,2.2);hero.rotation.y=Math.PI;$('status').textContent='GPS activo · ±'+Math.round(c.accuracy)+' m';}}lastPos={lat:c.latitude,lon:c.longitude};},e=>{$('status').textContent=e.code===1?'Permiso de ubicación denegado':'No se pudo obtener GPS';stopGPS();},{enableHighAccuracy:true,maximumAge:1500,timeout:15000});}
function stopGPS(){if(watchId!==null)navigator.geolocation.clearWatch(watchId);watchId=null;gpsActive=false;lastPos=null;$('gpsButton').textContent='Iniciar GPS';$('status').textContent='GPS detenido';}
$('gpsButton').onclick=startGPS;$('stopButton').onclick=stopGPS;
$('gpsMode').onclick=()=>{$('gpsMode').classList.add('active');$('gameMode').classList.remove('active');$('hint').textContent='Iniciá el GPS para medir tu recorrido real.';};
$('gameMode').onclick=()=>{$('gameMode').classList.add('active');$('gpsMode').classList.remove('active');stopGPS();$('hint').textContent='Usá el joystick para explorar y el botón SALTAR para pasar troncos.';};
const area=$('stickArea'),stick=$('stick');let pointer=null;
function moveStick(e){const r=area.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,max=34,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
area.addEventListener('pointerdown',e=>{unlockAudio();pointer=e.pointerId;area.setPointerCapture(pointer);moveStick(e);});area.addEventListener('pointermove',e=>{if(pointer===e.pointerId)moveStick(e);});function release(){pointer=null;joy.x=0;joy.y=0;stick.style.transform='translate(0,0)';}area.addEventListener('pointerup',release);area.addEventListener('pointercancel',release);

function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-prev)/1000,.05);prev=now;const k=(a,b)=>keys[a]||keys[b]?1:0;let ix=joy.x+k('ArrowRight','KeyD')-k('ArrowLeft','KeyA'),iy=joy.y+k('ArrowDown','KeyS')-k('ArrowUp','KeyW');const len=Math.hypot(ix,iy);if(len>1){ix/=len;iy/=len;}const manual=len>.12,moving=manual;
 if(jumpY>0){vy-=16*dt;jumpY+=vy*dt;if(jumpY<=0){jumpY=0;vy=0;thud(350,.5);}}
 if(manual){hero.position.x+=ix*dt*3.2;const nz=hero.position.z+iy*dt*3.2;const hit=jumpY<.4&&logs.some(l=>Math.abs(hero.position.x-l.position.x)<1.3&&Math.abs(nz-l.position.z)<.45&&Math.abs(nz-l.position.z)<Math.abs(hero.position.z-l.position.z));if(!hit)hero.position.z=nz;else if(now-lastBump>600){lastBump=now;thud(180,.7);$('status').textContent='¡Un tronco! Saltá para pasarlo';}hero.position.x=THREE.MathUtils.clamp(hero.position.x,-1.55,1.55);hero.rotation.y=Math.atan2(ix,iy);}
 phase+=dt*(moving?10:2);arms.forEach(o=>o.obj.rotation.x=moving?Math.sin(phase+o.phase)*.7:Math.sin(phase+o.phase)*.025);legs.forEach(o=>o.obj.rotation.x=moving?Math.sin(phase+o.phase)*.75:0);hero.position.y=jumpY>0?jumpY:moving?Math.abs(Math.sin(phase*2))*.045:0;shadow.position.y=.012-hero.position.y;
 if(jumpY>0){arms.forEach(o=>o.obj.rotation.x=-2.3);legs.forEach((o,i)=>o.obj.rotation.x=i?.5:-.7);}
 const step=Math.floor(phase/Math.PI);if(moving&&!jumpY&&step!==lastStep)thud(900,.18);lastStep=step;
 sun.position.set(-7,12,hero.position.z+7);sun.target.position.set(0,0,hero.position.z-4);sky.position.z=hero.position.z;
 for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.life-=dt;p.v.y-=7*dt;p.m.position.addScaledVector(p.v,dt);if(p.life<=0){scene.remove(p.m);sparks.splice(i,1);}}
 for(const c of coins){if(!c.userData.taken){c.rotation.y+=dt*1.8;c.position.y=c.userData.h+Math.sin(now*.002+c.position.z)*.09;if(Math.hypot(hero.position.x-c.position.x,hero.position.z-c.position.z)<.82&&Math.abs(hero.position.y+.95-c.position.y)<.85){burst(c.position);c.userData.taken=true;c.visible=false;coinCount++;xp+=15;localStorage.whCoins=coinCount;localStorage.whXp=xp;refresh();playCoinSound();$('status').textContent='¡Moneda recogida! +15 XP';}}}
 // Reutilizar decoración y monedas por delante del jugador para que el sendero no termine.
 for(const obj of scenery){if(obj.position.z>hero.position.z+18){obj.position.z-=145;if(obj.userData.isCoin){obj.userData.taken=false;obj.visible=true;obj.position.x=(Math.random()-.5)*2.25;}}}
 const target=new THREE.Vector3(hero.position.x*.25,hero.position.y+3.2,hero.position.z+7.3);camera.position.lerp(target,.075);camera.lookAt(hero.position.x*.15,1.05,hero.position.z-2.4);renderer.render(scene,camera);}
requestAnimationFrame(animate);
new ResizeObserver(()=>{camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight);}).observe(root);
