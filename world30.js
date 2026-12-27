// Campaña de 30 niveles: 1-10 calabozo, 11-20 bosque, 21-30 pueblo.
const H={caballero:1.45,infernal:1.5,hongo:1.15,extra:1.2,duende:1.3,zombie:1.3,robot:1.35,bicho:1.45};
// [monstruo principal, movimiento, clima, nombre, jefe]
const L=[
['caballero','patrol','','Calabozo','Caballero de Hierro'],['caballero','charge','','Celdas Viejas','Capitán de la Guardia'],['caballero','patrol','','Sala de Armas','Maestro de Armas'],['caballero','march','','Cripta Real','Guardián Real'],
['caballero','charge','snow','Calabozo Helado','Caballero de Escarcha'],['infernal','march','snow','Pasillo Nevado','Coloso Helado'],['caballero','zigzag','snow','Fosa Blanca','Señor de la Ventisca'],
['infernal','patrol','ember','Fragua Ardiente','Herrero Infernal'],['infernal','charge','ember','Galería de Lava','Verdugo de Brasas'],['infernal','march','ember','Trono de Fuego','Señor Infernal'],
['hongo','hop','','Claro de Hongos','Hongo Anciano'],['hongo','zigzag','','Sendero Verde','Ninja Mayor'],['extra','hop','','Nido del Dragón','Dragoncito Rey'],['hongo','ambush','snow','Hongos Nevados','Hongo de Escarcha'],['duende','throw','','Choza del Duende','Gran Brujo'],
['extra','leap','','Ladera del Dragón','Dragón Saltarín'],['hongo','roll','snow','Ladera Blanca','Hongo Rodante'],['duende','patrol','','Pantano Verde','Rey Duende'],['extra','zigzag','','Arboleda Alta','Dragón Veloz'],['extra','leap','','Corazón del Bosque','Dragón del Bosque'],
['zombie','march','sun','Plaza del Pueblo','Alcalde Zombi'],['zombie','patrol','rain','Calle Mojada','Zombi Mayor'],['robot','charge','sun','Mercado','Autómata Cargador'],['robot','zigzag','snow','Pueblo Nevado','Autómata de Nieve'],['bicho','march','rain','Taller','Gigante de Lata'],
['zombie','ambush','rain','Cementerio','Rey Zombi'],['bicho','patrol','snow','Tejados Blancos','Coloso de Cobre'],['robot','hop','sun','Feria','Autómata Saltarín'],['bicho','charge','rain','Puente Viejo','Máquina Furiosa'],['infernal','march','sun','La Última Plaza','Señor de la Corona']];

export async function makeCampaign(THREE,scene){
  const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader=new GLTFLoader(),models={};
  await Promise.all(Object.keys(H).map(async n=>{models[n]=(await loader.loadAsync(new URL(`./assets/chars/${n}.glb`,document.baseURI).href)).scene;}));
  const clock=()=>performance.now()/1000;
  // Modelos sin esqueleto: se animan moviendo el cuerpo entero.
  function actor(name,height,move){
    const group=new THREE.Group(),root=new THREE.Group(),model=models[name].clone();
    model.scale.setScalar(height);if(name==='robot')model.rotation.y=Math.PI/2;root.add(model);group.add(root);
    let dead=0,hit=-9,mesh;model.traverse(o=>{if(o.isMesh){o.castShadow=true;mesh||=o;}});
    mesh.onBeforeRender=()=>{const t=clock()+group.id,s=Math.sin(t*5);
      root.position.y=Math.abs(s)*.07;root.rotation.z=s*.07;root.scale.y=1+Math.sin(t*10)*.025;
      root.rotation.x=dead?-Math.min(1,(clock()-dead)*2.5)*1.45:clock()-hit<.25?-.35:Math.max(0,Math.sin(t*2))**6*.4;};
    group.userData.move=move;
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
  const road=new THREE.Mesh(new THREE.PlaneGeometry(10.4,160),mat(0x9a958c));road.rotation.x=-Math.PI/2;road.position.set(0,-.025,-32);road.receiveShadow=true;town.add(road);
  // Clima: nieve, lluvia o brasas.
  const N=700,pos=new Float32Array(N*3);for(let i=0;i<N*3;i++)pos[i]=i%3===1?Math.random()*8:(Math.random()-.5)*24;
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pm=new THREE.PointsMaterial({transparent:true,depthWrite:false}),drops=new THREE.Points(geo,pm);drops.frustumCulled=false;drops.visible=false;scene.add(drops);
  let weather='';
  return{actor,H,town,level:n=>{const [main,move,sky,name,boss]=L[n-1];return{main,move,weather:sky,name,boss,prev:L[Math.max(0,n-2)][0]};},
    setWeather(w){weather=w;drops.visible=['snow','rain','ember'].includes(w);
      pm.color.set(w==='rain'?0x9fc4ff:w==='ember'?0xff8a2a:0xffffff);pm.size=w==='rain'?.06:.1;
      roof.material.color.set(w==='snow'?0xeef4ff:0xa8453a);road.material.color.set(w==='snow'?0xdfe9f5:w==='rain'?0x5f6470:0x9a958c);},
    tick(dt,heroZ){town.position.z=Math.floor(heroZ/16)*16;if(!drops.visible)return;drops.position.z=heroZ-4;
      const v=weather==='rain'?-9:weather==='ember'?1.1:-1.4,a=geo.attributes.position;
      for(let i=0;i<N;i++)a.setY(i,(a.getY(i)+v*dt*(1+(i%4)*.15)+8)%8);a.needsUpdate=true;}};
}
