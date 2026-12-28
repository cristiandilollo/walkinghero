import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export async function loadLevel11Ogre(THREE){
 const gltf=await new GLTFLoader().loadAsync(new URL('./assets/chars/ogro_orco_bosque_v5.glb',import.meta.url).href);
 if(!gltf.scene)throw new Error('GLB sin escena.');
 const root=gltf.scene.getObjectByName('OgroGuardianRoot');if(!root)throw new Error('No se encontró OgroGuardianRoot.');
 root.scale.setScalar(2/3);gltf.scene.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(gltf.scene),center=bounds.getCenter(new THREE.Vector3());
 gltf.scene.position.set(-center.x,-bounds.min.y,-center.z);gltf.scene.updateMatrixWorld(true);
 gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
 const names=['Idle_A','Walking_A','Running_A','Melee_1H_Attack_Chop','Hit_A','Death_A'];
 const clips=new Map(gltf.animations.map(clip=>[clip.name,clip])),missing=names.filter(name=>!clips.has(name));
 if(missing.length)throw new Error('Faltan animaciones: '+missing.join(', '));
 const mixer=new THREE.AnimationMixer(gltf.scene),actions={};names.forEach(name=>actions[name]=mixer.clipAction(clips.get(name)));
 let current=null,currentName='',locked=false,locomotion='walk',nextAttackAt=0;
 const loop=name=>{const action=actions[name];if(!action||(current===action&&!locked))return;if(current&&current!==action)current.fadeOut(.1);action.reset();action.enabled=true;action.setLoop(THREE.LoopRepeat,Infinity);action.clampWhenFinished=false;action.fadeIn(.1).play();current=action;currentName=name;locked=false;};
 const resume=()=>loop(locomotion==='run'?'Running_A':'Walking_A');
 const playOnce=(name,interrupt=false)=>{const action=actions[name];if(!action||currentName==='Death_A'||(locked&&!interrupt))return false;if(current&&current!==action)current.fadeOut(.08);action.reset();action.enabled=true;action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.fadeIn(.08).play();current=action;currentName=name;locked=true;return true;};
 mixer.addEventListener('finished',event=>{if(event.action!==current||!locked)return;if(currentName!=='Death_A'){locked=false;resume();}});
 const data=gltf.scene.userData;data.isLevel11Ogre=true;data.move='patrol';
 data.updateAnimation=dt=>{if(Number.isFinite(dt)&&dt>0)mixer.update(Math.min(dt,.05));};
 data.setLocomotion=kind=>{locomotion=kind==='run'?'run':'walk';if(!locked)resume();};
 data.attack=()=>{const now=performance.now();if(now<nextAttackAt)return false;const ok=playOnce('Melee_1H_Attack_Chop');if(ok)nextAttackAt=now+1650;return ok;};
 data.react=what=>{if(what==='die')playOnce('Death_A',true);else if(what==='hit')playOnce('Hit_A',true);else if(what==='revive'&&currentName==='Death_A'){locked=false;resume();}};
 resume();return gltf.scene;
}