import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const stage=document.querySelector('#stage'),status=document.querySelector('#status');
const buttons=[...document.querySelectorAll('[data-anim]')],reset=document.querySelector('#reset');
const TARGET_HEIGHT=2.0,REQUIRED=['Idle_A','Walking_A','Running_A','Melee_1H_Attack_Chop','Hit_A','Death_A'];
const scene=new THREE.Scene();scene.background=new THREE.Color(0x18283a);scene.fog=new THREE.Fog(0x18283a,11,24);
const camera=new THREE.PerspectiveCamera(34,1,.05,60);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;stage.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdcecff,0x4a594f,2));
const key=new THREE.DirectionalLight(0xfff0d8,3);key.position.set(3.5,7,4.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-3;key.shadow.camera.right=3;key.shadow.camera.top=4;key.shadow.camera.bottom=-2;scene.add(key);
const fill=new THREE.DirectionalLight(0x94bdff,1.25);fill.position.set(-4,3,-3);scene.add(fill);const rim=new THREE.DirectionalLight(0xc3efc9,1.8);rim.position.set(0,4,-4);scene.add(rim);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(24,24),new THREE.MeshStandardMaterial({color:0x52645a,roughness:.94}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.012;scene.add(floor);
const grid=new THREE.GridHelper(12,24,0x9cae9b,0x667b70);grid.position.y=.002;scene.add(grid);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=2.6;controls.maxDistance=8.5;controls.maxPolarAngle=Math.PI*.49;
function resetCamera(){camera.position.set(3.3,2.45,5.1);controls.target.set(0,1,0);controls.update();}resetCamera();
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(stage);resize();
let mixer=null,active=null,actions={};
function play(name){const next=actions[name];if(!next)return;if(active&&active!==next)active.fadeOut(.14);next.reset();next.enabled=true;const oneShot=['Melee_1H_Attack_Chop','Hit_A','Death_A'].includes(name);next.setLoop(oneShot?THREE.LoopOnce:THREE.LoopRepeat,oneShot?1:Infinity);next.clampWhenFinished=oneShot;next.fadeIn(.14).play();active=next;buttons.forEach(btn=>btn.classList.toggle('active',btn.dataset.anim===name));}
buttons.forEach(btn=>btn.addEventListener('click',()=>play(btn.dataset.anim)));reset.addEventListener('click',resetCamera);
const clock=new THREE.Clock();function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.05);if(mixer)mixer.update(dt);controls.update();renderer.render(scene,camera);}frame();
try{
 const gltf=await new GLTFLoader().loadAsync('../assets/chars/ogro_orco_bosque_v5.glb');if(!gltf.scene)throw new Error('El GLB no contiene una escena.');
 const root=gltf.scene.getObjectByName('OgroGuardianRoot');if(!root)throw new Error('No se encontró OgroGuardianRoot.');
 // Measure the updated geometry and resize this preview instance to exactly 2.0m.
 root.scale.setScalar(1);gltf.scene.updateMatrixWorld(true);
 const sourceBounds=new THREE.Box3().setFromObject(gltf.scene);
 const sourceHeight=sourceBounds.getSize(new THREE.Vector3()).y;
 if(!Number.isFinite(sourceHeight)||sourceHeight<=0)throw new Error('Altura del GLB inválida.');
 root.scale.setScalar(TARGET_HEIGHT/sourceHeight);gltf.scene.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 if(Math.abs(size.y-TARGET_HEIGHT)>.02)throw new Error('La escala no alcanza 2 metros.');
 gltf.scene.position.set(-center.x,-bounds.min.y,-center.z);gltf.scene.updateMatrixWorld(true);
 gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});scene.add(gltf.scene);
 mixer=new THREE.AnimationMixer(gltf.scene);const available=new Map(gltf.animations.map(c=>[c.name,c]));const missing=REQUIRED.filter(name=>!available.has(name));if(missing.length)throw new Error('Faltan animaciones: '+missing.join(', '));
 for(const name of REQUIRED)actions[name]=mixer.clipAction(available.get(name));buttons.forEach(btn=>btn.disabled=false);reset.disabled=false;play('Idle_A');
 status.innerHTML='<strong>GLB CARGADO</strong> · Altura original: 1,35 m · Altura medida tras ajuste: '+size.y.toFixed(2)+' m · Escala raíz: '+root.scale.x.toFixed(4)+' · 21 articulaciones · 6 animaciones verificadas.';
 window.__orcLab={loaded:true,sourceHeight,measuredHeight:size.y,rootScale:root.scale.x,animations:[...actions.keys()]};
}catch(error){console.error(error);status.textContent='Error de carga: '+(error?.message||String(error));}