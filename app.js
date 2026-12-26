import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root=document.querySelector('#scene');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bd9eb);scene.fog=new THREE.Fog(0x9bd9eb,17,48);
const camera=new THREE.PerspectiveCamera(48,root.clientWidth/root.clientHeight,.1,120);
camera.position.set(0,4.2,8.8);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2.5));renderer.setSize(root.clientWidth,root.clientHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);

const hemi=new THREE.HemisphereLight(0xe8f8ff,0x52724c,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2d6,2.3);sun.position.set(-7,12,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:14,bottom:-14,far:45});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;scene.add(sun,sun.target);
function canvasTex(w,h,draw){const c=document.createElement('canvas');const q=w===256?2:1;c.width=w*q;c.height=h*q;const x=c.getContext('2d');x.scale(q,q);draw(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;}
function speckle(base,dots,rx,ry){const t=canvasTex(256,256,g=>{g.fillStyle=base;g.fillRect(0,0,256,256);for(let i=0;i<1400;i++){g.fillStyle=dots[i%dots.length];g.beginPath();g.arc(Math.random()*256,Math.random()*256,.7+Math.random()*2,0,7);g.fill();}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;}
scene.background=canvasTex(4,256,g=>{const s=g.createLinearGradient(0,0,0,256);s.addColorStop(0,'#0b5ed7');s.addColorStop(.45,'#4fc3ff');s.addColorStop(1,'#fff2c2');g.fillStyle=s;g.fillRect(0,0,4,256);});scene.fog.color.set(0xbfe4ff);
const ramp=new THREE.DataTexture(new Uint8Array([95,150,215,255]),4,1,THREE.RedFormat);ramp.needsUpdate=true;
function rim(sh){if(!this.map)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*smoothstep(.55,.85,1.-saturate(dot(normal,normalize(vViewPosition))))*.7;\n#include <opaque_fragment>');}
const mat=color=>{const m=new THREE.MeshToonMaterial({color,gradientMap:ramp});m.onBeforeCompile=rim;return m;};
const ink=new THREE.MeshBasicMaterial({color:0x14101c,side:THREE.BackSide});
function outline(root,t=.028){const list=[];root.traverse(o=>{if(o.isMesh&&!o.userData.noInk)list.push(o);});for(const m of list){m.geometry.computeBoundingBox();const v=m.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(m.scale).multiplyScalar(.5),o=new THREE.Mesh(m.geometry,ink);o.scale.set(1+t/Math.max(v.x,.02),1+t/Math.max(v.y,.02),1+t/Math.max(v.z,.02));o.userData.noInk=true;m.add(o);}}
const grass=mat(0x579765),pathMat=mat(0xc9ad7e),bark=mat(0x9a5a2e),leafA=mat(0x17903f),leafB=mat(0x35b84a),rockMat=mat(0x8d93b8),gold=mat(0xffd21f);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(20000,20000),grass);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,-9500);ground.receiveShadow=true;scene.add(ground);
const path=new THREE.Mesh(new THREE.PlaneGeometry(6,20000),pathMat);path.rotation.x=-Math.PI/2;path.position.set(0,-.035,-9500);scene.add(path);
const edgeMat=mat(0xeee0bd);for(const x of [-3.07,3.07]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.08,.035,20000),edgeMat);edge.position.set(x,-.005,-9500);scene.add(edge);}
grass.map=speckle('#e4e4e4',['#c4c4c4','#f4f4f4','#ffffff'],4000,4000);
pathMat.map=speckle('#e4e4e4',['#c4c4c4','#f4f4f4','#aaaaaa'],1,4900);
const scenery=[];
function addTree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,1.35,8),bark);trunk.position.y=.67;trunk.castShadow=true;g.add(trunk);const pine=Math.random()<.4;for(let j=0;j<(pine?3:5);j++){const crown=new THREE.Mesh(pine?new THREE.ConeGeometry(.95-j*.2,1.1,9):new THREE.IcosahedronGeometry(j<3?.75-j*.08:.45,1),j%2?leafA:leafB);crown.position.set(pine?0:[-.2,0,.2,-.6,.6][j],pine?1.45+j*.55:[1.55,1.9,2.25,1.45,1.6][j],0);crown.castShadow=true;g.add(crown);}outline(g,.045);scene.add(g);scenery.push(g);}
for(let i=0;i<48;i++){const z=8-i*2.8;addTree((i%2?1:-1)*(4.2+Math.random()*4),z,.75+Math.random()*.55);}
for(let i=0;i<20;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.22+Math.random()*.2,0),rockMat);rock.position.set((Math.random()>.5?1:-1)*(3.4+Math.random()*2),.12,-i*5-2);rock.rotation.set(Math.random(),Math.random(),Math.random());rock.castShadow=true;outline(rock);scene.add(rock);scenery.push(rock);}

const petal=[0xffffff,0xff7aa8,0xffe066,0xb48cff].map(c=>mat(c,.6)),petalGeo=new THREE.IcosahedronGeometry(.07,0);
for(let i=0;i<50;i++){const g=new THREE.Group();for(let k=0;k<4;k++){const f=new THREE.Mesh(petalGeo,petal[i%4]);f.position.set(Math.random()*.6,.08,Math.random()*.6);g.add(f);}g.position.set((i%2?1:-1)*(3.3+Math.random()*3),0,8-i*2.9);scene.add(g);scenery.push(g);}
const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.85}),sky=new THREE.Group();scene.add(sky);
for(let i=0;i<8;i++){const g=new THREE.Group();for(let k=0;k<4;k++){const p=new THREE.Mesh(new THREE.SphereGeometry(1.1-k*.12,12,8),cloudMat);p.position.set(k*1.15,(k%2)*.35,0);p.scale.y=.6;g.add(p);}g.position.set(-28+i*8,8+(i%3)*2,-50-(i%2)*6);sky.add(g);}
const hillMat=mat(0xd9824a),topMat=mat(0x6fc23f);for(let i=0;i<9;i++){const tall=5+(i*7%5)*1.7,r=1.6+(i%3),h=new THREE.Mesh(new THREE.ConeGeometry(r*2.4,tall*1.6,7),hillMat),top=new THREE.Mesh(new THREE.CylinderGeometry(r*1.08,r,.7,7),topMat);h.position.set(-36+i*9,tall/2-.5,-46-(i%2)*4);top.position.y=tall/2;outline(h,.12);sky.add(h);}
const cap=mat(0xd6336c),stem=mat(0xf3e6c8),thorn=mat(0x4b2a5e),dot=new THREE.MeshBasicMaterial({color:0xbffcff});
const logs=[];for(let i=0;i<9;i++){const g=new THREE.Group(),log=new THREE.Group(),mush=new THREE.Group(),briar=new THREE.Group();g.add(log,mush,briar);
 const put=(p,geo,m,x,y,z,rz=0,rx=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.castShadow=true;p.add(o);return o;};
 put(log,new THREE.CylinderGeometry(.22,.22,2.3,14),bark,0,.2,0,Math.PI/2);for(const x of [-.6,.1,.7])put(log,new THREE.SphereGeometry(.09,10,8),dot,x,.42,0);
 for(const [x,h] of [[-.35,.4],[.05,.52],[.4,.3]]){put(mush,new THREE.CylinderGeometry(.07,.1,h,10),stem,x,h/2,0);put(mush,new THREE.SphereGeometry(.24,16,10,0,7,0,1.6),cap,x,h-.03,0);put(mush,new THREE.SphereGeometry(.045,8,6),dot,x,h+.19,.09);}
 for(let k=0;k<11;k++)put(briar,new THREE.ConeGeometry(.09,.55,7),thorn,-.75+k*.15,.22,(k%3-1)*.08,Math.sin(k*2)*.7,Math.cos(k*3)*.5);
 outline(g,.035);g.position.set((i%3-1)*1.7,0,-9-i*16);scene.add(g);logs.push(g);scenery.push(g);}
const foeColors=[[0x8a5a2b,0x6fbf3a],[0x6b8f3a,0x4a3020],[0x8fe4ff,0xffffff],[0xd62f1f,0xffa51f]];
const white2=mat(0xffffff),black=new THREE.MeshBasicMaterial({color:0x14101c});
function makeFoe(t){const g=new THREE.Group(),[c1,c2]=foeColors[t],a=mat(c1),b=mat(c2);
 const put=(geo,m,x,y,z,rz=0,rx=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.castShadow=true;g.add(o);return o;};
 const S=(r)=>new THREE.SphereGeometry(r,28,20),C=(r,h,n=8)=>new THREE.ConeGeometry(r,h,n);
 if(t===2){put(new THREE.IcosahedronGeometry(.45,0),a,0,.55,0);put(new THREE.IcosahedronGeometry(.3,0),b,0,1.12,0);for(const x of [-.55,.55]){put(new THREE.IcosahedronGeometry(.19,0),a,x,.55,0);put(C(.09,.45,5),a,x*.6,1.05,0,-x);}}
 else{put(S(.42),a,0,.55,0);put(S(.3),a,0,1.1,.05);for(const x of [-.48,.48])put(S(.15),a,x,.55,.05);
  if(t===0)for(const x of [-.36,.36])put(C(.09,.4),a,x,1.2,0,-x*4);
  if(t===1){for(const x of [-.12,.12])put(C(.05,.17),white2,x,1.03,.33);put(new THREE.CylinderGeometry(.13,.07,.8),b,.62,.8,.1,-.4);}
  if(t===3){for(const x of [-.16,.16])put(C(.07,.3),b,x,1.42,0,-x*2);for(const x of [-.6,.6])put(C(.3,.75,3),b,x,.9,-.2,x*2.4);put(C(.16,.7),a,0,.35,-.6,0,-1.7);}}
 for(const x of [-.11,.11]){put(S(.08),white2,x,1.17,.29);put(S(.038),black,x,1.16,.365).userData.noInk=true;}
 for(const x of [-.2,.2])put(S(.14),b,x,.12,.08);
 for(const x of [-.12,.12]){put(new THREE.BoxGeometry(.17,.045,.05),black,x,1.28,.34,x*3.2).userData.noInk=true;put(S(.014),white2,x+.012,1.175,.4).userData.noInk=true;}
 put(new THREE.TorusGeometry(.11,.025,8,20,Math.PI),black,0,.98,.33).userData.noInk=true;for(const x of [-.06,.06])put(C(.028,.09,6),white2,x,1.06,.35,0,Math.PI);
 if(t!==2){put(new THREE.TorusGeometry(.38,.05,8,32),b,0,.45,0,0,Math.PI/2);put(S(.06),gold,0,.45,.42);put(S(.07),a,0,1.06,.34);for(const x of [-.5,.5]){put(S(.11),a,x*1.15,.34,.14);for(const k of [-.06,0,.06])put(C(.025,.1,5),white2,x*1.15+k,.3,.25,0,1.7);}}
 else for(let k=0;k<7;k++)put(new THREE.OctahedronGeometry(.11),b,Math.cos(k)*.38,.75+Math.sin(k*3)*.3,-.22-Math.sin(k)*.1,k).scale.y=2;
 outline(g,.026);return g;}
const foes=[];for(let i=0;i<9;i++){const g=new THREE.Group();for(let t=0;t<4;t++)g.add(makeFoe(t));g.position.set(0,0,-15-i*16.1);Object.assign(g.userData,{foe:true,hp:1,x:(i%3-1)*1.4,p:i*2});scene.add(g);foes.push(g);scenery.push(g);}
const potion=new THREE.Group();{const red=mat(0xff2d55),glass=mat(0xdffaff),cork=mat(0x9a5a2e);for(const [geo,m,y] of [[new THREE.SphereGeometry(.27,16,12),red,0],[new THREE.CylinderGeometry(.09,.09,.22),glass,.33],[new THREE.CylinderGeometry(.11,.11,.09),cork,.48]]){const o=new THREE.Mesh(geo,m);o.position.y=y;potion.add(o);}outline(potion,.035);}potion.visible=false;scene.add(potion);
const spells=[],spellGeo=new THREE.SphereGeometry(.17,12,8),spellMat=new THREE.MeshBasicMaterial({color:0x7ff9ff});
const bossNames=['Súper Duende','Súper Ogro','Súper Monstruo de Hielo','Súper Dragón'];
const boss=new THREE.Group();for(let t=0;t<4;t++){const b=makeFoe(t),crown=new THREE.Mesh(new THREE.CylinderGeometry(.24,.18,.18,6,1,true),new THREE.MeshBasicMaterial({color:0xffd21f,side:THREE.DoubleSide}));crown.position.set(0,t===2?1.48:1.5,0);b.add(crown);boss.add(b);}boss.scale.setScalar(1.3);boss.visible=false;scene.add(boss);
let arenaZ=0,bossOn=false,bossDead=false,bossHp=0,bossT=0;
const flyGeo=new THREE.SphereGeometry(.035,6,5),flyMat=new THREE.MeshBasicMaterial({color:0xfff6a0}),flies=new THREE.Group();scene.add(flies);
for(let i=0;i<60;i++){const f=new THREE.Mesh(flyGeo,flyMat);f.position.set((Math.random()-.5)*11,.4+Math.random()*3,-Math.random()*22+3);f.userData.y=f.position.y;flies.add(f);}
const wood=mat(0xd9a066),stone=mat(0x8c93a8),moss=mat(0x5fb04a);
logs.forEach(g=>{const stump=new THREE.Group(),rocks=new THREE.Group();g.add(stump,rocks);
 const put=(p,geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o;};
 put(stump,new THREE.CylinderGeometry(.34,.45,.42,12),bark,0,.21,0);put(stump,new THREE.CylinderGeometry(.3,.3,.03,12),wood,0,.43,0);for(const x of [-.45,.45])put(stump,new THREE.ConeGeometry(.14,.4,6),bark,x,.1,0).rotation.z=-x*3;
 for(const [x,r] of [[-.45,.3],[.05,.42],[.55,.25]]){put(rocks,new THREE.DodecahedronGeometry(r),stone,x,r*.6,0);put(rocks,new THREE.SphereGeometry(r*.6,10,6),moss,x,r*1.3,0).scale.y=.35;}
 outline(stump,.035);outline(rocks,.035);});
const glowTex=canvasTex(64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.25,'rgba(255,255,255,.7)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);});
function glow(color,size,parent){const o=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));o.scale.setScalar(size);parent.add(o);return o;}
const fx=[];function flash(pos,color,size,life,grow=0){const o=glow(color,size,scene);o.position.copy(pos);fx.push({o,life,max:life,grow});}
flies.children.forEach(f=>glow(0xfff2a0,.28,f));glow(0x6ff7ff,.9,potion);
const orb=new THREE.Mesh(new THREE.SphereGeometry(1.6,20,14),new THREE.MeshBasicMaterial({color:0xfff6d0,fog:false}));orb.position.set(8,13,-55);sky.add(orb);glow(0xffe9a0,12,orb).material.fog=false;
const tuftMat=mat(0x4fbf4a),tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(.07,.32,4),tuftMat,900),dummy=new THREE.Object3D();
for(let i=0;i<300;i++){const x=(i%2?1:-1)*(3.3+Math.random()*7),z=-Math.random()*30,h=.6+Math.random();for(let k=0;k<3;k++){dummy.position.set(x,.1*h,z-k*30+30);dummy.scale.set(1,h,1);dummy.rotation.z=(Math.random()-.5)*.5;dummy.updateMatrix();tufts.setMatrixAt(i*3+k,dummy.matrix);}}
tufts.frustumCulled=false;scene.add(tufts);
const props=[],dead=mat(0x241530),water=new THREE.MeshBasicMaterial({color:0x5cff9a,transparent:true,opacity:.55}),ice=mat(0x9fe8ff),lava=new THREE.MeshBasicMaterial({color:0xff6a10}),basalt=mat(0x35181c);
for(let i=0;i<16;i++){const g=new THREE.Group(),v=[0,1,2,3].map(()=>{const q=new THREE.Group();g.add(q);return q;});
 const put=(p,geo,m,x,y,z,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;p.add(o);return o;};
 put(v[0],new THREE.CylinderGeometry(.09,.13,1.5,10),stem,0,.75,0);put(v[0],new THREE.SphereGeometry(.75,28,14,0,7,0,1.5),cap,0,1.4,0);
 put(v[1],new THREE.CylinderGeometry(.06,.24,2.8,7),dead,0,1.4,0);for(const d of [-1,1])put(v[1],new THREE.CylinderGeometry(.03,.09,1.3,6),dead,d*.45,1.9+d*.3,0,-d*.9);put(v[1],new THREE.CircleGeometry(.9,28),water,0,.02,0).rotation.x=-Math.PI/2;
 for(const [x,h,r] of [[0,2.3,0],[-.45,1.4,.35],[.45,1.1,-.4]])put(v[2],new THREE.ConeGeometry(.28,h,6),ice,x,h/2,0,r);
 put(v[3],new THREE.ConeGeometry(.9,2.2,7),basalt,0,1.1,0);put(v[3],new THREE.ConeGeometry(.3,.55,7),lava,0,2,0);put(v[3],new THREE.CircleGeometry(1.3,28),lava,0,.015,0).rotation.x=-Math.PI/2;
 g.position.set((i%2?1:-1)*(4.3+i%3*.5),0,-i*9);scene.add(g);props.push(g);scenery.push(g);}
const portal=new THREE.Group(),portalMat=new THREE.MeshBasicMaterial({color:0x8ff6ff,transparent:true,opacity:.65,side:THREE.DoubleSide});
{const st=mat(0x6a6f8c),arch=new THREE.Mesh(new THREE.TorusGeometry(3.3,.35,14,48,Math.PI),st),disc=new THREE.Mesh(new THREE.CircleGeometry(3,48,0,Math.PI),portalMat);portal.add(arch,disc);for(const x of [-3.3,3.3]){const c=new THREE.Mesh(new THREE.BoxGeometry(.8,1,.8),st);c.position.set(x,.5,0);portal.add(c);}}portal.visible=false;scene.add(portal);
let paused=false,composer=null;
function levelCard(done){paused=true;release();for(const k in keys)keys[k]=false;$('banner').hidden=true;$('cardDone').textContent='¡Nivel '+done+' superado!';$('cardNext').textContent='Nivel '+level+' · '+theme.name;$('card').hidden=false;}
$('cardButton').onclick=()=>{$('card').hidden=true;paused=false;safeUntil=performance.now()+2000;banner(theme.name);};
const sparks=[],sparkGeo=new THREE.OctahedronGeometry(.07),sparkMat=new THREE.MeshBasicMaterial({color:0xfff09a});
function burst(p){for(let i=0;i<10;i++){const m=new THREE.Mesh(sparkGeo,sparkMat);m.position.copy(p);scene.add(m);sparks.push({m,life:.5,v:new THREE.Vector3((Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3)});}}

// Aprendiz de hechicero original: sombrero, túnica, bufanda y varita.
const hero=new THREE.Group();hero.rotation.y=Math.PI;scene.add(hero);
const skin=mat(0xffd0a6),robe=mat(0x2b2466),trim=mat(0x7b4fd6),teal=mat(0x1fc2b0),boot=mat(0x3b2418),hair=mat(0x6a3b22),white=mat(0xffffff),eye=mat(0x14101c);
function add(p,geo,m,pos,scale=[1,1,1],rot=[0,0,0]){const o=new THREE.Mesh(geo,m);o.position.set(...pos);o.scale.set(...scale);o.rotation.set(...rot);o.castShadow=true;p.add(o);return o;}
const ball=new THREE.SphereGeometry(1,48,36),cyl=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,20);
add(hero,cyl(.24,.4,.9),robe,[0,.99,0],[1,1,.75]);add(hero,cyl(.4,.41,.07),trim,[0,.55,0],[1,1,.75]);
add(hero,cyl(.3,.31,.08),boot,[0,.99,0],[1,1,.77]);add(hero,new THREE.BoxGeometry(.1,.09,.04),gold,[0,.99,.245]);
add(hero,new THREE.TorusGeometry(.17,.07,10,24),teal,[0,1.43,0],[1,1,1],[Math.PI/2,0,0]);
add(hero,ball,skin,[0,1.73,0],[.28,.31,.27]);
for(const x of [-.1,.1]){add(hero,ball,white,[x,1.73,.245],[.068,.062,.03]);add(hero,ball,eye,[x*.95,1.725,.275],[.032,.044,.012]).userData.noInk=true;add(hero,new THREE.BoxGeometry(.11,.022,.02),hair,[x,1.825,.262],[1,1,1],[0,0,-x]).userData.noInk=true;}
add(hero,new THREE.TorusGeometry(.07,.012,6,14,Math.PI*.7),eye,[0,1.645,.26],[1,1,1],[0,0,Math.PI*1.15]).userData.noInk=true;
const specs=new THREE.MeshBasicMaterial({color:0xff1f2d});
for(const x of [-.1,.1])add(hero,new THREE.TorusGeometry(.085,.016,8,24),specs,[x,1.73,.295]).userData.noInk=true;
add(hero,new THREE.BoxGeometry(.05,.018,.018),specs,[0,1.745,.3]).userData.noInk=true;
const iris=mat(0x2a7fd6),blush=mat(0xff8f86),shine=new THREE.MeshBasicMaterial({color:0xffffff});
for(const x of [-.1,.1]){add(hero,ball,iris,[x*.95,1.72,.283],[.02,.028,.008]).userData.noInk=true;add(hero,ball,shine,[x*.95+.014,1.74,.295],[.011,.011,.006]).userData.noInk=true;add(hero,ball,blush,[x*1.75,1.66,.215],[.04,.022,.02]).userData.noInk=true;}
add(hero,ball,skin,[0,1.685,.27],[.025,.03,.035]);for(const x of [-.28,.28])add(hero,ball,skin,[x,1.72,.04],[.045,.065,.035]);
for(const [x,y,z] of [[-.14,.8,.27],[.17,.68,.29],[.05,1.17,.24]])add(hero,new THREE.OctahedronGeometry(.035),gold,[x,y,z]);
const cape=new THREE.Group();cape.position.set(0,1.42,-.04);hero.add(cape);const capeM=mat(0x9c2f7d);capeM.side=THREE.DoubleSide;add(cape,new THREE.CylinderGeometry(.25,.5,.85,32,1,true,Math.PI/2,Math.PI),capeM,[0,-.42,0]).userData.noInk=true;
// Pelo lacio y prolijo: casco, melena de una pieza, dos mechones y flequillo.
add(hero,ball,hair,[0,1.83,-.055],[.31,.27,.3]);add(hero,ball,hair,[0,1.55,-.17],[.28,.45,.13]);
for(const x of [-.275,.275])add(hero,ball,hair,[x,1.63,.02],[.065,.29,.11]);
add(hero,ball,hair,[-.07,1.91,.19],[.2,.07,.09],[0,0,.3]);add(hero,ball,hair,[.15,1.9,.18],[.12,.06,.09],[0,0,-.45]);
add(hero,cyl(.43,.45,.04),robe,[0,2.0,-.02]);add(hero,cyl(.265,.275,.09),trim,[0,2.06,-.02]);add(hero,new THREE.ConeGeometry(.26,.55,20),robe,[0,2.37,-.05],[1,1,1],[-.15,0,0]);
add(hero,new THREE.OctahedronGeometry(.055),gold,[0,2.07,.265]);
const locks=[];for(const x of [-.1,.12]){const p=new THREE.Group();p.position.set(x,1.43,-.3);hero.add(p);for(let k=0;k<5;k++)add(p,new THREE.BoxGeometry(.13,.13,.045),k%2?gold:teal,[0,-.07-k*.13,0]);p.userData.x=x;locks.push(p);}
const arms=[],legs=[];
for(const side of [-1,1]){
 const arm=new THREE.Group();arm.position.set(side*.39,1.34,0);hero.add(arm);add(arm,ball,robe,[0,-.05,0],[.14,.15,.14]);add(arm,cyl(.09,.085,.3),robe,[0,-.18,0]);
 const fore=new THREE.Group();fore.position.y=-.31;arm.add(fore);add(fore,cyl(.085,.12,.26),robe,[0,-.11,0]);add(fore,ball,skin,[0,-.27,0],[.08,.09,.08]);
 if(side<0){add(fore,cyl(.018,.028,.5),boot,[0,-.3,.22],[1,1,1],[Math.PI/2,0,0]);add(fore,ball,new THREE.MeshBasicMaterial({color:0x9ffcff}),[0,-.3,.49],[.055,.055,.055]).userData.noInk=true;}arms.push({obj:arm,low:fore,phase:side<0?0:Math.PI});
 const leg=new THREE.Group();leg.position.set(side*.15,.79,0);hero.add(leg);add(leg,cyl(.12,.1,.3),robe,[0,-.13,0]);add(leg,cyl(.095,.09,.14),robe,[0,-.31,0]);
 const shin=new THREE.Group();shin.position.y=-.36;leg.add(shin);add(shin,cyl(.09,.08,.25),robe,[0,-.12,0]);add(shin,ball,boot,[0,-.31,.06],[.13,.11,.21]);legs.push({obj:leg,low:shin,phase:side<0?Math.PI:0});
}
for(const o of hero.children)if(o.position.y>=1.5){o.position.sub(new THREE.Vector3(0,1.45,0)).multiplyScalar(1.3).y+=1.45;o.scale.multiplyScalar(1.3);}
outline(hero,.028);hero.scale.set(.68,.57,.68);
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.52,32),new THREE.MeshBasicMaterial({color:0x173c2c,transparent:true,opacity:.3}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;hero.add(shadow);

// Monedas sobre el sendero: al acercarse se recogen y otorgan XP.
let coinCount=Number(localStorage.whCoins||0),xp=Number(localStorage.whXp||0),totalMeters=Number(localStorage.whMeters||0),sessionMeters=0;
const coins=[];const coinGeo=new THREE.TorusGeometry(.22,.075,10,24);
for(let i=0;i<18;i++){const c=new THREE.Mesh(coinGeo,gold);c.userData.h=i%3===2?2.6:.95;c.position.set((Math.random()-.5)*4.4,c.userData.h,-5-i*5.2);c.rotation.x=Math.PI/2;c.castShadow=true;c.userData.isCoin=true;scene.add(c);coins.push(c);scenery.push(c);}
const $=id=>document.getElementById(id);function fmt(m){return m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m';}
const LEVEL_M=300;if(!localStorage.whRun3)localStorage.whRun3=Math.floor(Number(localStorage.whRun||0)/500)*300;let run=Number(localStorage.whRun3),farZ=0;
const themes=[
 {name:'Bosque encantado',sky:['#1b2a6b','#4fb7c9','#d9ffd0'],fog:0x8fd3c4,ground:0x3fae55,path:0xd9b070,a:0x13805a,b:0x2fb86a,hill:0x2b6f78,fly:0xfff6a0,light:2.1,obs:[0,1,3,4],pitch:1,speed:2.8},
 {name:'Pantano embrujado',sky:['#08041c','#3a1668','#a0489c'],fog:0x4a2a70,ground:0x35564a,path:0x7a6390,a:0x3d2163,b:0x6b35a0,hill:0x24124a,fly:0x7dff6a,light:1.4,obs:[1,2,3],pitch:.75,speed:3.1},
 {name:'Cumbres heladas',sky:['#3565b8','#a9d8ff','#ffffff'],fog:0xd6ecff,ground:0xeaf6ff,path:0xa9c4de,a:0xffffff,b:0x8fd0e8,hill:0xbcd9f5,fly:0xffffff,light:2.2,obs:[0,4,2],pitch:1.25,speed:3.4},
 {name:'Valle del dragón',sky:['#2a0610','#c2341f','#ffc04d'],fog:0xa04530,ground:0x4a2b2b,path:0xc47a45,a:0x8c1f18,b:0xe8641c,hill:0x3a1018,fly:0xff8a1f,light:1.8,obs:[2,4,3,0],pitch:.6,speed:3.7}];
let level=1+Math.floor(run/LEVEL_M),theme,bannerTimer;
function applyTheme(){theme=themes[(level-1)%themes.length];scene.background=canvasTex(4,256,g=>{const q=g.createLinearGradient(0,0,0,256);theme.sky.forEach((c,i)=>q.addColorStop(i*.4,c));g.fillStyle=q;g.fillRect(0,0,4,256);});scene.fog.color.set(theme.fog);grass.color.set(theme.ground);pathMat.color.set(theme.path);leafA.color.set(theme.a);leafB.color.set(theme.b);props.forEach(g=>g.children.forEach((c,k)=>c.visible=k===(level-1)%4));portal.visible=false;tuftMat.color.set(theme.b);hillMat.color.set(theme.hill);flyMat.color.set(theme.fly);hemi.intensity=theme.light;
 logs.forEach((g,i)=>{const t=theme.obs[i%theme.obs.length];g.userData.w=[1.3,.7,.95,.6,.95][t];g.children.filter(c=>c.isGroup).forEach((c,k)=>c.visible=k===t);});
 const t=(level-1)%4;foes.forEach(f=>{f.children.forEach((c,k)=>c.visible=k===t);f.userData.hp=t?2:1;f.visible=true;f.userData.dead=false;});potion.visible=false;bossOn=bossDead=boss.visible=false;boss.children.forEach((c,k)=>c.visible=k===t);hearts();
 banner('Nivel '+level+' · '+theme.name);}
function banner(text){const el=$('banner');el.textContent=text;el.hidden=false;clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>el.hidden=true,3500);}
function progress(m){run+=m;totalMeters+=m;localStorage.whMeters=totalMeters;if(!bossDead)run=Math.min(run,level*LEVEL_M-1);localStorage.whRun3=run;const l=1+Math.floor(run/LEVEL_M);if(l!==level){level=l;applyTheme();levelCard(l-1);[523,659,784,1047].forEach((f,i)=>tone(f,f,.35,.2,'square',i*.13));}refresh();}
function refresh(){$('toNext').textContent=run>=level*LEVEL_M-1?'¡JEFE!':Math.floor(run%LEVEL_M)+' / '+LEVEL_M+' m';$('distance').textContent=fmt(sessionMeters);$('totalDistance').textContent=fmt(totalMeters);$('xp').textContent=xp;$('totalXp').textContent=xp+' XP';$('coins').textContent=coinCount;$('totalCoins').textContent=coinCount;$('level').textContent=level;}
let joy={x:0,y:0},gpsActive=false,watchId=null,lastPos=null,prev=performance.now(),phase=0;
let audioCtx=null,master=null,noise=null,muted=false,note=0;
function unlockAudio(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audioCtx){audioCtx=new AC();master=audioCtx.createGain();master.gain.value=muted?0:1;const comp=audioCtx.createDynamicsCompressor(),vol=audioCtx.createGain();vol.gain.value=2.2;master.connect(vol);vol.connect(comp);comp.connect(audioCtx.destination);noise=audioCtx.createBuffer(1,audioCtx.sampleRate*.2,audioCtx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);setInterval(music,320);}if(audioCtx.state!=='running'){audioCtx.resume().catch(()=>{});const b=audioCtx.createBufferSource();b.buffer=audioCtx.createBuffer(1,1,22050);b.connect(audioCtx.destination);b.start();}}
try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
for(const ev of ['touchend','pointerup','click','keydown'])addEventListener(ev,unlockAudio,true);
function tone(f,end,dur,vol,type='sine',delay=0){if(!audioCtx)return;const t=audioCtx.currentTime+delay,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02);}
function thud(freq,vol){if(!audioCtx)return;const src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=noise;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;src.connect(f);f.connect(g);g.connect(master);src.start();}
function music(){if(document.hidden||audioCtx.state!=='running')return;const m=[523,0,659,784,0,880,784,0,659,0,587,523,0,440,523,0],n=m[note%16];if(n)tone(n*theme.pitch,n*theme.pitch,.5,.12,'triangle');if(note%8===0)tone((note%16?220:262)*theme.pitch,(note%16?220:262)*theme.pitch,1.6,.14);note++;}
function playCoinSound(){tone(988,988,.12,.12,'square');tone(1319,1319,.3,.12,'square',.08);}
addEventListener('pointerdown',unlockAudio);
$('muteButton').onclick=()=>{unlockAudio();tone(660,990,.25,.2,'square');muted=!muted;if(master)master.gain.value=muted?0:1;$('muteButton').textContent=muted?'🔇':'🔊';};
// Salto: botón en pantalla o barra espaciadora. Teclado: flechas o WASD.
let jumpY=0,vy=0,lastStep=0,lastBump=-999,gpsMode=false;const keys={};
function jump(){unlockAudio();if(jumpY>0)return;vy=7.8;jumpY=.001;tone(260,620,.22,.14,'square');}
$('jumpButton').addEventListener('pointerdown',e=>{e.preventDefault();jump();});
$('jumpButton').addEventListener('click',e=>{if(e.detail===0)jump();});
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump();return;}keys[e.code]=true;if(e.code.startsWith('Arrow'))e.preventDefault();unlockAudio();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
const area=$('stickArea'),stick=$('stick');let pointer=null;
function moveStick(e){const r=area.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,max=34,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
area.addEventListener('pointerdown',e=>{unlockAudio();pointer=e.pointerId;area.setPointerCapture(pointer);moveStick(e);});area.addEventListener('pointermove',e=>{if(pointer===e.pointerId)moveStick(e);});function release(){pointer=null;joy.x=0;joy.y=0;stick.style.transform='translate(0,0)';}area.addEventListener('pointerup',release);area.addEventListener('pointercancel',release);

let lives=Number(localStorage.whLives||5),safeUntil=0,lastSpell=0;
function hearts(){$('lives').textContent='❤️'.repeat(lives)+'🖤'.repeat(5-lives);localStorage.whLives=lives;}
function kill(f){f.userData.dead=true;f.visible=false;burst(f.position.clone().setY(.8));xp+=25;localStorage.whXp=xp;refresh();tone(500,90,.25,.2,'sawtooth');}
function cast(){unlockAudio();const now=performance.now();if(gpsMode||now-lastSpell<350)return;lastSpell=now;const m=new THREE.Mesh(spellGeo,spellMat),dir=Math.cos(hero.rotation.y)>0?1:-1;m.position.set(hero.position.x,hero.position.y+.7,hero.position.z+dir*.5);scene.add(m);glow(0x35e0ff,1.5,m);glow(0xffffff,.6,m);flash(m.position,0x9ffcff,2.2,.18,8);spells.push({m,dir,life:1});magic();}
function magic(){[1047,1319,1568,2093,2637,3136].forEach((f,i)=>{tone(f,f*1.01,.45,.07,'sine',i*.04);tone(f*1.006,f*1.02,.3,.03,'triangle',i*.04+.02);});tone(400,1800,.35,.05,'triangle');}
$('spellButton').addEventListener('pointerdown',e=>{e.preventDefault();cast();});
addEventListener('keydown',e=>{if(e.code==='KeyF'&&!e.repeat)cast();});
function hurt(now){safeUntil=now+1800;lives--;thud(250,1);tone(300,80,.4,.25,'square');
 if(lives<=0){lives=5;run=(level-1)*LEVEL_M;localStorage.whRun3=run;localStorage.whPotion=0;applyTheme();refresh();banner('¡Sin vidas! Reintentá el nivel '+level);safeUntil=now+3000;}hearts();}
function hitBoss(){bossHp--;burst(boss.position.clone().setY(1.6));tone(220,70,.25,.25,'square');
 if(bossHp>0){$('status').textContent=bossNames[(level-1)%4]+': faltan '+bossHp+' golpes';return;}
 boss.visible=bossOn=false;bossDead=true;for(let k=0;k<5;k++)burst(boss.position.clone().setY(.5+k*.4));xp+=100;localStorage.whXp=xp;progress(1);}
function fight(now,dt){
 if(!bossOn){if(bossDead||run<level*LEVEL_M-1)return;bossOn=true;arenaZ=hero.position.z;portal.position.set(0,0,arenaZ-11);portal.visible=true;bossT=Math.PI/2;bossHp=3+Math.min(level-1,3);boss.visible=true;banner('¡'+bossNames[(level-1)%4]+'! '+bossHp+' golpes');[196,156,131].forEach((f,i)=>tone(f,f*.9,.4,.25,'sawtooth',i*.22));}
 bossT+=dt*1.2;boss.position.set(Math.sin(bossT*.7)*1.7,Math.abs(Math.sin(now*.005))*.12,arenaZ-5-4.6*Math.sin(bossT));
 if(Math.abs(hero.position.z-boss.position.z)<.9&&Math.abs(hero.position.x-boss.position.x)<1.1&&hero.position.y<1.25){
  if(vy<0&&hero.position.y>.45){vy=7;safeUntil=now+700;hitBoss();}else if(now>safeUntil)hurt(now);}}
function combat(now,dt){fight(now,dt);logs.forEach(l=>l.visible=!bossOn);
 for(let i=spells.length-1;i>=0;i--){const q=spells[i];q.life-=dt;q.m.position.z+=q.dir*14*dt;
  for(let k=0;k<2;k++){const p=q.m.position.clone();p.x+=(Math.random()-.5)*.3;p.y+=(Math.random()-.5)*.3;p.z-=q.dir*k*.2;flash(p,k?0xb07bff:0x35e0ff,.5,.22,-1);}
  const f=foes.find(f=>!f.userData.dead&&Math.abs(f.position.z-q.m.position.z)<.6&&Math.abs(f.position.x-q.m.position.x)<.75&&q.m.position.y<2.1);
  if(f){burst(q.m.position);flash(q.m.position,0xb07bff,1.2,.3,12);if(--f.userData.hp<=0)kill(f);q.life=0;}
  else if(bossOn&&Math.abs(boss.position.z-q.m.position.z)<.9&&Math.abs(boss.position.x-q.m.position.x)<1.2){q.life=0;flash(q.m.position,0xb07bff,1.8,.35,14);hitBoss();}
  if(q.life<=0){scene.remove(q.m);spells.splice(i,1);}}
 for(const f of foes){f.visible=!f.userData.dead&&!bossOn;if(!f.visible)continue;const u=f.userData,dz=hero.position.z-f.position.z;
  f.position.x=THREE.MathUtils.clamp(u.x+Math.sin(now*.0012+u.p)*1.1,-2.5,2.5);f.position.y=Math.abs(Math.sin(now*.006+u.p))*.08;f.rotation.y=dz>0?0:Math.PI;
  if(Math.abs(dz)<.6&&Math.abs(hero.position.x-f.position.x)<.75&&hero.position.y<1.15){
   if(vy<0&&hero.position.y>.35){kill(f);vy=6;}else if(now>safeUntil)hurt(now);}}
 hero.visible=now>safeUntil||Math.floor(now/100)%2===0;
 if(level%2===0&&!potion.visible&&Number(localStorage.whPotion||0)!==level&&run%LEVEL_M>=150&&!gpsMode){potion.visible=true;potion.position.set((Math.random()-.5)*4,.55,hero.position.z-25);}
 if(potion.visible){potion.rotation.y+=dt*2;if(potion.position.z>hero.position.z+8){potion.visible=false;localStorage.whPotion=level;}
  if(lives<5&&Math.hypot(hero.position.x-potion.position.x,hero.position.z-potion.position.z)<.8&&hero.position.y<1.2){lives++;hearts();localStorage.whPotion=level;potion.visible=false;burst(potion.position);tone(400,1200,.6,.2,'triangle');$('status').textContent='¡Poción! +1 vida';}}}
applyTheme();refresh();
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-prev)/1000,.05);prev=now;if(paused){draw();return;}const k=(a,b)=>keys[a]||keys[b]?1:0;let ix=joy.x+k('ArrowRight','KeyD')-k('ArrowLeft','KeyA'),iy=joy.y+k('ArrowDown','KeyS')-k('ArrowUp','KeyW');const len=Math.hypot(ix,iy);if(len>1){ix/=len;iy/=len;}const moving=!bossOn||len>.12;
 if(jumpY>0){vy-=16*dt;jumpY+=vy*dt;if(jumpY<=0){jumpY=0;vy=0;thud(350,.5);}}
// Trota solo. Joystick abajo: se da vuelta (se le ve la cara) y vuelve.
 const trip=now-lastBump<700,back=iy>.35;
 if(!gpsMode){const v=bossOn?-3.2*iy:(back?-3.2*iy:theme.speed-Math.min(0,iy)*1.8)*(trip?.35:1);
  hero.position.x=THREE.MathUtils.clamp(hero.position.x+ix*dt*3.2,-2.6,2.6);hero.position.z-=v*dt;
  if(bossOn)hero.position.z=THREE.MathUtils.clamp(hero.position.z,arenaZ-1.5,arenaZ+2);
  hero.rotation.y=back&&!bossOn?ix*.45:Math.PI-ix*.45;
  if(!bossOn&&!trip&&jumpY<.4&&logs.some(l=>Math.abs(hero.position.x-l.position.x)<l.userData.w&&Math.abs(hero.position.z-l.position.z)<.3)){lastBump=now;thud(180,.9);$('status').textContent='¡Tropezaste! Saltá los obstáculos';}
  if(hero.position.z<farZ)progress(farZ-hero.position.z);}
 farZ=Math.min(farZ,hero.position.z);
 flies.position.z=hero.position.z;flies.children.forEach((f,i)=>f.position.y=f.userData.y+Math.sin(now*.002+i)*.25);
 phase+=dt*(moving?10+Math.max(0,-iy)*3:2);
 arms.forEach(o=>{o.obj.rotation.x=moving?Math.sin(phase+o.phase)*.75:Math.sin(phase+o.phase)*.03;o.low.rotation.x=moving?-1.3:-.15;});
 legs.forEach(o=>{o.obj.rotation.x=moving?Math.sin(phase+o.phase)*.8:0;o.low.rotation.x=moving?Math.max(0,Math.cos(phase+o.phase))*1.3:0;});
 locks.forEach((l,i)=>{l.rotation.x=(moving?.3:.04)+Math.sin(phase*(moving?1:.6)+i)*.1;l.rotation.z=l.userData.x*.35;});
 cape.rotation.x=(moving?.35:.08)+Math.sin(phase*.9)*.09;
 hero.position.y=jumpY>0?jumpY:moving?Math.abs(Math.sin(phase))*.08:0;shadow.position.y=(.012-hero.position.y)/.57;
 if(jumpY>0){arms.forEach(o=>o.obj.rotation.x=-2.3);legs.forEach((o,i)=>o.obj.rotation.x=i?.5:-.7);}
 const step=Math.floor(phase/Math.PI);lastStep=step;
 sun.position.set(-7,12,hero.position.z+7);sun.target.position.set(0,0,hero.position.z-4);sky.position.z=hero.position.z;
 for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.life-=dt;p.v.y-=7*dt;p.m.position.addScaledVector(p.v,dt);if(p.life<=0){scene.remove(p.m);sparks.splice(i,1);}}
 for(const c of coins){if(!c.userData.taken){c.rotation.y+=dt*1.8;c.position.y=c.userData.h+Math.sin(now*.002+c.position.z)*.09;if(Math.hypot(hero.position.x-c.position.x,hero.position.z-c.position.z)<.82&&Math.abs(hero.position.y+.6-c.position.y)<.85){burst(c.position);c.userData.taken=true;c.visible=false;coinCount++;xp+=15;localStorage.whCoins=coinCount;localStorage.whXp=xp;refresh();playCoinSound();$('status').textContent='¡Moneda recogida! +15 XP';}}}
 combat(now,dt);
 if(now-lastSpell<300){arms[0].obj.rotation.x=-1;arms[0].low.rotation.x=.3;}
 for(let i=fx.length-1;i>=0;i--){const e=fx[i];e.life-=dt;e.o.material.opacity=Math.max(0,e.life/e.max);e.o.scale.addScalar(e.grow*dt);if(e.life<=0){scene.remove(e.o);e.o.material.dispose();fx.splice(i,1);}}
 tufts.position.z=Math.floor(hero.position.z/30)*30;
 // Reutilizar decoración y monedas por delante del jugador para que el sendero no termine.
 for(const obj of scenery){if(obj.position.z>hero.position.z+18){obj.position.z-=145;if(obj.userData.foe){obj.userData.dead=false;obj.userData.hp=(level-1)%4?2:1;}
 if(obj.userData.isCoin){obj.userData.taken=false;obj.visible=true;obj.position.x=(Math.random()-.5)*4.4;}}}
 const target=new THREE.Vector3(hero.position.x*.65,3.1+jumpY*.35,hero.position.z+6.4);camera.position.lerp(target,1-Math.exp(-dt*10));camera.lookAt(hero.position.x*.5,1.05,hero.position.z-2.4);portalMat.opacity=.5+Math.sin(now*.004)*.2;draw();}
function draw(){if(composer)composer.render();else renderer.render(scene,camera);}
requestAnimationFrame(animate);
new ResizeObserver(()=>{camera.aspect=root.clientWidth/root.clientHeight;camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight);composer?.setSize(root.clientWidth,root.clientHeight);}).observe(root);

// Resplandor (bloom). Si el navegador no lo admite, el juego se ve sin él.
(async()=>{try{const base='https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/';
const [{EffectComposer},{RenderPass},{UnrealBloomPass},{OutputPass}]=await Promise.all(['EffectComposer','RenderPass','UnrealBloomPass','OutputPass'].map(n=>import(base+n+'.js')));
const w=root.clientWidth,h=root.clientHeight,pr=renderer.getPixelRatio();
const c=new EffectComposer(renderer,new THREE.WebGLRenderTarget(w*pr,h*pr,{samples:4,type:THREE.HalfFloatType}));
c.addPass(new RenderPass(scene,camera));c.addPass(new UnrealBloomPass(new THREE.Vector2(w/2,h/2),.45,.4,.92));c.addPass(new OutputPass());c.setSize(w,h);composer=c;}catch(e){console.warn('Sin bloom',e);}})();
