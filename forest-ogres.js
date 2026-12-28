import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Load the optimized updated v7 GLB once; clones share geometry/materials/textures,
// while each clone gets independent bones and its own AnimationMixer.
export async function loadForestOgres(THREE){
 const url=new URL('./assets/chars/ogro_orco_bosque_v5.glb',import.meta.url).href;
 const gltf=await new GLTFLoader().loadAsync(url);
 if(!gltf.scene)throw new Error('El GLB del ogro no contiene escena.');
 const names=['Idle_A','Walking_A','Running_A','Melee_1H_Attack_Chop','Hit_A','Death_A'];
 const clips=new Map((gltf.animations||[]).map(clip=>[clip.name,clip]));
 const missing=names.filter(name=>!clips.has(name));
 if(missing.length)throw new Error('Faltan animaciones del ogro: '+missing.join(', '));

 return function createForestOgre(instanceIndex){
  const model=SkeletonUtils.clone(gltf.scene);
  const root=model.getObjectByName('OgroGuardianRoot');
  if(!root)throw new Error('No se encontró OgroGuardianRoot en la copia.');
  root.scale.setScalar(2/3);
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  const center=bounds.getCenter(new THREE.Vector3());
  model.position.set(-center.x,-bounds.min.y,-center.z);
  model.updateMatrixWorld(true);
  model.traverse(object=>{
   if(!object.isMesh)return;
   object.castShadow=true;
   object.receiveShadow=true;
   object.frustumCulled=false;
  });

  const mixer=new THREE.AnimationMixer(model),actions={};
  for(const name of names)actions[name]=mixer.clipAction(clips.get(name));
  let activeName='',activeAction=null,locked=false,locomotion='walk',nextAttackAt=0;

  function playLoop(name){
   const next=actions[name];
   if(!next||(activeAction===next&&!locked))return;
   if(activeAction&&activeAction!==next)activeAction.fadeOut(.12);
   next.reset();next.enabled=true;next.setLoop(THREE.LoopRepeat,Infinity);
   next.clampWhenFinished=false;next.fadeIn(.12).play();
   activeAction=next;activeName=name;locked=false;
  }
  function resumeLocomotion(){playLoop(locomotion==='run'?'Running_A':'Walking_A');}
  function playOnce(name,interrupt=false){
   const next=actions[name];
   if(!next||activeName==='Death_A'||(locked&&!interrupt))return false;
   if(activeAction&&activeAction!==next)activeAction.fadeOut(.08);
   next.reset();next.enabled=true;next.setLoop(THREE.LoopOnce,1);
   next.clampWhenFinished=true;next.fadeIn(.08).play();
   activeAction=next;activeName=name;locked=true;return true;
  }
  mixer.addEventListener('finished',event=>{
   if(event.action!==activeAction||!locked)return;
   if(activeName!=='Death_A'){locked=false;resumeLocomotion();}
  });

  const data=model.userData;
  data.isForestOgre=true;
  data.instanceIndex=instanceIndex;
  data.move='patrol';
  data.updateAnimation=dt=>{if(Number.isFinite(dt)&&dt>0)mixer.update(Math.min(dt,.05));};
  data.setLocomotion=kind=>{locomotion=kind==='run'?'run':'walk';if(!locked)resumeLocomotion();};
  data.attack=()=>{
   const now=performance.now();
   if(now<nextAttackAt)return false;
   const started=playOnce('Melee_1H_Attack_Chop');
   if(started)nextAttackAt=now+1650;
   return started;
  };
  data.react=what=>{
   if(what==='die')playOnce('Death_A',true);
   else if(what==='hit')playOnce('Hit_A',true);
   else if(what==='revive'&&activeName==='Death_A'){locked=false;resumeLocomotion();}
  };
  data.animationName=()=>activeName;
  resumeLocomotion();
  return model;
 };
}
