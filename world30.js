// Campaña de 30 niveles: 1-10 calabozo, 11-20 bosque, 21-30 pueblo.
const H={infernal:1.5,hongo:1.15,extra:1.2,duende:1.3,zombie:1.3,robot:1.35,bicho:1.45};
// [monstruo principal, movimiento, clima, nombre, jefe]
const L=[
['infernal','','','Calabozo','Demonio del Calabozo'],
['infernal','','','Celdas Viejas','Demonio de las Celdas'],
['infernal','','','Sala de Armas','Demonio de las Espadas'],
['infernal','','','Cripta Real','Demonio de la Cripta'],
['infernal','','snow','Calabozo Helado','Demonio de Escarcha'],
['infernal','','snow','Pasillo Nevado','Demonio del Pasillo'],
['infernal','','snow','Fosa Blanca','Demonio de la Ventisca'],
['infernal','','ember','Fragua Ardiente','Demonio de la Fragua'],
['infernal','','ember','Galería de Lava','Demonio de Lava'],
['infernal','','ember','Trono de Fuego','Señor Infernal'],
['hongo','hop','sun','Claro de Hongos','Hongo Anciano'],['hongo','zigzag','sun','Sendero Verde','Ninja Mayor'],['extra','hop','sun','Nido del Dragón','Dragoncito Rey'],['hongo','ambush','rain','Hongos Nevados','Hongo de Escarcha'],['duende','throw','rain','Choza del Duende','Gran Brujo'],
['extra','leap','rain','Ladera del Dragón','Dragón Saltarín'],['hongo','roll','rain','Ladera Blanca','Hongo Rodante'],['duende','patrol','snow','Pantano Verde','Rey Duende'],['extra','zigzag','snow','Arboleda Alta','Dragón Veloz'],['extra','leap','snow','Corazón del Bosque','Dragón del Bosque'],
['zombie','march','sun','Plaza del Pueblo','Alcalde Zombi'],['zombie','patrol','rain','Calle Mojada','Zombi Mayor'],['robot','charge','sun','Mercado','Autómata Cargador'],['robot','zigzag','snow','Pueblo Nevado','Autómata de Nieve'],['bicho','march','rain','Taller','Gigante de Lata'],
['zombie','ambush','rain','Cementerio','Rey Zombi'],['bicho','patrol','snow','Tejados Blancos','Coloso de Cobre'],['robot','hop','sun','Feria','Autómata Saltarín'],['bicho','charge','rain','Puente Viejo','Máquina Furiosa'],['bicho','march','sun','La Última Plaza','Señor de la Corona']];

export async function makeCampaign(THREE,scene,makeSkeletonActor){
  const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader=new GLTFLoader(),models={};
  // Solo se conserva el modelo infernal usado por la rutina procedural de demon().
  // Los seis GLB rígidos de campaña dejan de descargarse: sus apariciones usan Skeletons.
  models.infernal=(await loader.loadAsync(new URL('./assets/chars/infernal.glb',document.baseURI).href)).scene;
  const clock=()=>performance.now()/1000;
  // Actores de campaña: se instancian desde los Skeletons riggeados cargados por KayKit.
  // height conserva la escala relativa de cada enemigo original.
  function actor(name,height,move,variant=0){
    if(typeof makeSkeletonActor!=='function')throw new Error('No se configuró el generador de Skeletons para la campaña.');
    return makeSkeletonActor(name,height,move,variant);
  }
  // Demonio: se corta la malla en cuerpo, brazos y piernas para articularlo.
  function demon(height){
    const group=new THREE.Group(),root=new THREE.Group();root.scale.setScalar(height);group.add(root);
    let source;models.infernal.traverse(o=>{if(o.isMesh)source||=o;});
    const g=source.geometry,pos=g.attributes.position,all=g.index.array,cut=[[],[],[],[],[]];
    for(let i=0;i<all.length;i+=3){let x=0,y=0;for(let k=0;k<3;k++){x+=pos.getX(all[i+k])/3;y+=pos.getY(all[i+k])/3;}
      const p=x<-.2?1:x>.19&&y>.22&&y<.76?2:y<.26?(x<0?3:4):0;cut[p].push(all[i],all[i+1],all[i+2]);}
    const pivots=[[0,0],[-.2,.66],[.2,.68],[-.1,.27],[.1,.27]].map(([px,py],p)=>{
      const part=g.clone();part.setIndex(cut[p]);const mesh=new THREE.Mesh(part,source.material),pivot=new THREE.Group();
      mesh.position.set(-px,-py,0);mesh.castShadow=true;mesh.frustumCulled=false;pivot.position.set(px,py,0);pivot.add(mesh);root.add(pivot);return pivot;});
    const [body,staff,arm,legL,legR]=pivots;let dead=0,hit=-9,thrown=-9;
    body.children[0].onBeforeRender=()=>{const t=clock(),s=Math.sin(t*4),a=(t-thrown)/.7;
      staff.rotation.x=-Math.max(0,Math.sin(t*2))*.5;staff.rotation.z=-.08+s*.05;
      arm.rotation.x=a<1?-Math.sin(a*Math.PI)*2.6:s*.5;arm.rotation.z=.15+Math.max(0,Math.sin(t*2+2))*.5;
      legL.rotation.x=s*.45;legR.rotation.x=-s*.45;
      root.position.y=Math.abs(s)*.08;root.position.x=Math.sin(t*1.3)*.35;root.rotation.y=Math.sin(t*2)*.12;
      root.rotation.x=dead?-Math.min(1,(t-dead)*2)*1.45:t-hit<.25?-.25:0;};
    group.userData.move='';group.userData.throw=()=>{thrown=clock();};
    group.userData.react=w=>{if(w==='die')dead=clock();else if(w==='hit')hit=clock();else dead=0;};
    return group;
  }
  // Pueblo: calle, casas y faroles que se repiten cada 16 m.
  const town=new THREE.Group();town.visible=false;scene.add(town);
  const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9,flatShading:true}),d=new THREE.Object3D();
  function many(geo,color,list){const m=new THREE.InstancedMesh(geo,mat(color),list.length);
    list.forEach(([x,y,z,ry=0],i)=>{d.position.set(x,y,z);d.rotation.y=ry;d.updateMatrix();m.setMatrixAt(i,d.matrix);});
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;town.add(m);return m;}
  const walls=[[],[],[]],roofs=[],doors=[],panes=[],posts=[],lamps=[];
  for(let z=32;z>-112;z-=8)for(const s of [-1,1]){const k=Math.abs(z/8+(s>0?1:0))%3;
    walls[k].push([s*8.4,1.5,z]);roofs.push([s*8.4,3.9,z,Math.PI/4]);doors.push([s*6.38,.75,z]);
    for(const o of [-1.5,1.5])panes.push([s*6.38,1.8,z+o]);posts.push([s*5.4,1.1,z+4]);lamps.push([s*5.4,2.3,z+4]);}
  const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
  [0xf2d7a6,0xd98c6a,0x9fc3d9].forEach((c,i)=>many(box(4,3,5),c,walls[i]));
  const roof=many(new THREE.ConeGeometry(3.7,1.9,4),0xa8453a,roofs);
  many(box(.08,1.5,.9),0x6b4226,doors);many(box(.08,.7,.8),0x6fd0ff,panes);many(box(.14,2.2,.14),0x3a3a44,posts);many(new THREE.OctahedronGeometry(.25),0xffd66b,lamps);
  const roadMat=mat(0x9a958c);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(10.4,160),roadMat);road.rotation.x=-Math.PI/2;road.position.set(0,-.025,-32);road.receiveShadow=true;town.add(road);
  // Clima: nieve, lluvia o cielo despejado; nunca brasas en el bosque.
  const BASE_WEATHER_COUNT=700,FOREST_SNOW_COUNT=1800,N=FOREST_SNOW_COUNT;
  const pos=new Float32Array(N*3);for(let i=0;i<N*3;i++)pos[i]=i%3===1?Math.random()*8:(Math.random()-.5)*24;
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  // Textura procedural de copo cristalino, con seis brazos y ramificaciones definidas.
  const snowCanvas=document.createElement('canvas');snowCanvas.width=snowCanvas.height=64;
  const snowCtx=snowCanvas.getContext('2d');snowCtx.translate(32,32);
  snowCtx.strokeStyle='#ffffff';snowCtx.lineWidth=3.2;snowCtx.lineCap='round';snowCtx.lineJoin='round';
  for(let arm=0;arm<6;arm++){
    snowCtx.save();snowCtx.rotate(arm*Math.PI/3);
    snowCtx.beginPath();snowCtx.moveTo(0,0);snowCtx.lineTo(0,-27);snowCtx.stroke();
    for(const y of [-12,-19]){
      snowCtx.beginPath();snowCtx.moveTo(0,y);snowCtx.lineTo(-5,y-5);snowCtx.moveTo(0,y);snowCtx.lineTo(5,y-5);snowCtx.stroke();
    }
    snowCtx.restore();
  }
  snowCtx.fillStyle='#ffffff';snowCtx.beginPath();snowCtx.arc(0,0,3.8,0,Math.PI*2);snowCtx.fill();
  const snowflakeTexture=new THREE.CanvasTexture(snowCanvas);snowflakeTexture.colorSpace=THREE.SRGBColorSpace;
  const pm=new THREE.PointsMaterial({transparent:true,depthWrite:false,sizeAttenuation:true}),drops=new THREE.Points(geo,pm);
  drops.frustumCulled=false;drops.visible=false;scene.add(drops);
  let weather='',enhancedForestSnow=false;
  return{actor,demon,H,town,level:n=>{const [main,move,sky,name,boss]=L[n-1];return{main,move,weather:sky,name,boss,prev:L[n<=11?n-1:n-2][0]};},
    setWeather(w,forestSnow=false){
      weather=w;enhancedForestSnow=!!forestSnow&&w==='snow';drops.visible=['snow','rain'].includes(w);
      geo.setDrawRange(0,enhancedForestSnow?FOREST_SNOW_COUNT:BASE_WEATHER_COUNT);
      pm.map=enhancedForestSnow?snowflakeTexture:null;pm.needsUpdate=true;
      pm.color.set(w==='rain'?0x9fc4ff:0xf4f8ff);
      pm.size=w==='rain'?.055:enhancedForestSnow?.34:.1;
      pm.alphaTest=enhancedForestSnow?.08:0;pm.opacity=enhancedForestSnow?.96:1;
      roof.material.color.set(w==='snow'?0xeef4ff:0xa8453a);
      road.material.color.set(w==='snow'?0xdfe9f5:w==='rain'?0x626f79:0x9a958c);
      road.material.roughness=w==='rain'?.48:.9;
      roadMat.roughness=w==='rain'?.48:.9;
    },
    tick(dt,heroZ){town.position.z=Math.floor(heroZ/16)*16;if(!drops.visible)return;drops.position.z=heroZ-4;
      const v=weather==='rain'?-9:enhancedForestSnow?-1.45:-1.4,a=geo.attributes.position;
      for(let i=0;i<N;i++)a.setY(i,(a.getY(i)+v*dt*(1+(i%4)*.15)+8)%8);a.needsUpdate=true;}};
}
