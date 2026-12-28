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
['hongo','hop','sun','Claro de Hongos','Hongo Anciano'],['hongo','zigzag','rain','Sendero Verde','Ninja Mayor'],['extra','hop','sun','Nido del Dragón','Dragoncito Rey'],['hongo','ambush','snow','Hongos Nevados','Hongo de Escarcha'],['duende','throw','rain','Choza del Duende','Gran Brujo'],
['extra','leap','sun','Ladera del Dragón','Dragón Saltarín'],['hongo','roll','snow','Ladera Blanca','Hongo Rodante'],['duende','patrol','rain','Pantano Verde','Rey Duende'],['extra','zigzag','sun','Arboleda Alta','Dragón Veloz'],['extra','leap','sun','Corazón del Bosque','Dragón del Bosque'],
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
  // Adoquines individuales con variación sutil para dar lectura de calle medieval.
  const pavers=[[],[],[]];
  for(let z=39;z>-120;z-=.58)for(let x=-4.55;x<=4.55;x+=.96){
    const seed=Math.abs(Math.floor(z*13+x*17));
    pavers[seed%3].push([x+(seed%2)*.08,.018,z,((seed%5)-2)*.012]);
  }
  [0x88877f,0x9b9990,0x777b79].forEach((c,i)=>many(box(.88,.065,.5),c,pavers[i]));

  const addPart=(parent,geo,color,x,y,z,sx=1,sy=1,sz=1,ry=0)=>{
    const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  };
  const barrelGeo=new THREE.CylinderGeometry(.28,.28,.62,12);
  const barrelBand=new THREE.TorusGeometry(.29,.035,6,16);
  function barrel(x,z){
    const g=new THREE.Group();g.position.set(x,0,z);town.add(g);
    addPart(g,barrelGeo,0x86502d,0,.34,0,1,.95,1);
    for(const y of [.16,.52]){const band=addPart(g,barrelBand,0x4c5154,0,y,0);band.rotation.x=Math.PI/2;}
    addPart(g,new THREE.CylinderGeometry(.24,.24,.035,12),0x6d4328,0,.66,0);
  }
  function cart(x,z,flip=1){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=flip*.08;town.add(g);
    addPart(g,box(1.35,.16,.92),0x80502f,0,.72,0);
    for(const side of [-1,1])addPart(g,box(1.35,.55,.09),0x9b6539,0,1.03,side*.43);
    addPart(g,box(.12,.13,1.55),0x68452d,0,.38,-.58);
    const wheelGeo=new THREE.CylinderGeometry(.38,.38,.12,16);
    for(const side of [-1,1]){
      const wheel=addPart(g,wheelGeo,0x493a2e,side*.76,.43,-.05);wheel.rotation.z=Math.PI/2;
      addPart(g,new THREE.CylinderGeometry(.09,.09,.14,10),0xb18a55,side*.76,.43,-.05).rotation.z=Math.PI/2;
    }
    addPart(g,box(.12,.12,.8),0x68452d,0,.42,-1.05);
    barrel(0,0); // no-op placeholder avoided below
  }
  function stall(x,z,flip=1,cloth=0x9c3e36){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=flip*.04;town.add(g);
    for(const dx of [-.9,.9])for(const dz of [-.42,.42])addPart(g,box(.09,1.85,.09),0x69452c,dx,.93,dz);
    addPart(g,box(2.05,.14,1.05),0x8b5a35,0,1.42,0);
    addPart(g,box(2.18,.12,1.12),cloth,0,2.08,0);
    for(let i=0;i<5;i++)addPart(g,box(.42,.025,1.13),i%2?0xe7d5b5:cloth,-.88+i*.44,2.16,0);
    for(let i=0;i<4;i++)addPart(g,new THREE.SphereGeometry(.16,8,6),[0x9c3d31,0xd6a33a,0x6b9c43,0xc7a66a][i],-.55+i*.36,.94,.1,.8,.75,.8);
  }
  // Fachadas de entramado de madera y detalles de herrería en las casas repetidas.
  const beams=[],upperBeams=[],trim=[];
  for(let z=32;z>-112;z-=8)for(const side of [-1,1]){
    beams.push([side*8.4,.55,z,0]);beams.push([side*8.4,2.45,z,0]);
    upperBeams.push([side*8.4,1.5,z,Math.PI/2]);
    trim.push([side*8.4,3.05,z,0]);
  }
  many(box(4.08,.13,.14),0x68472f,beams);
  many(box(4.08,.12,.12),0x68472f,upperBeams);
  many(box(4.12,.12,.14),0x68472f,trim);

  // Barriles, carros de carga y puestos de mercado distribuidos por tramos.
  for(let z=22;z>-112;z-=24){
    barrel(-5.35,z);barrel(5.35,z-7);
    cart(-5.45,z-10,1);
    stall(5.15,z-16,-1,z%48===22?0x9c3e36:0x3f6f83);
  }
  // Plaza central con fuente baja, bancos y jardineras.
  const plaza=addPart(town,new THREE.CircleGeometry(4.15,32),0xb1aa98,0,.012,-48,1,1,1);
  plaza.rotation.x=-Math.PI/2;
  addPart(town,new THREE.CylinderGeometry(1.05,1.25,.28,20),0x777f7e,0,.16,-48);
  addPart(town,new THREE.CylinderGeometry(.72,.72,.12,20),0x76aeb0,0,.36,-48);
  addPart(town,new THREE.CylinderGeometry(.1,.16,.5,10),0x8c9690,0,.58,-48);
  for(const x of [-3.5,3.5])for(const z of [-43,-53]){
    addPart(town,box(1.25,.35,.55),0x755338,x,.22,z);
    addPart(town,box(1.05,.45,.38),0x536f42,x,.58,z);
    addPart(town,new THREE.IcosahedronGeometry(.42,1),0x4d8a48,x,.95,z,.9,1.1,.9);
  }
  // Vegetación urbana en macetas, sin efectos de fuego ni estética infernal.
  for(let z=28;z>-112;z-=16)for(const x of [-5.9,5.9]){
    addPart(town,new THREE.CylinderGeometry(.28,.34,.42,10),0x9a7650,x,.21,z);
    addPart(town,new THREE.IcosahedronGeometry(.48,1),0x4d8a48,x,.78,z,.9,1.15,.9);
  }
  // Clima: nieve, lluvia o cielo despejado; nunca brasas en el bosque.
  const N=700,pos=new Float32Array(N*3);for(let i=0;i<N*3;i++)pos[i]=i%3===1?Math.random()*8:(Math.random()-.5)*24;
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pm=new THREE.PointsMaterial({transparent:true,depthWrite:false}),drops=new THREE.Points(geo,pm);drops.frustumCulled=false;drops.visible=false;scene.add(drops);
  let weather='';
  return{actor,demon,H,town,level:n=>{const [main,move,sky,name,boss]=L[n-1];return{main,move,weather:sky,name,boss,prev:L[n<=11?n-1:n-2][0]};},
    setWeather(w){weather=w;drops.visible=['snow','rain'].includes(w);
      pm.color.set(w==='rain'?0x9fc4ff:0xffffff);pm.size=w==='rain'?.055:.1;
      roof.material.color.set(w==='snow'?0xeef4ff:0xa8453a);
      road.material.color.set(w==='snow'?0xdfe9f5:w==='rain'?0x626f79:0x9a958c);
      road.material.roughness=w==='rain'?.48:.9;
      roadMat.roughness=w==='rain'?.48:.9;},
    tick(dt,heroZ){town.position.z=Math.floor(heroZ/16)*16;if(!drops.visible)return;drops.position.z=heroZ-4;
      const v=weather==='rain'?-9:-1.4,a=geo.attributes.position;
      for(let i=0;i<N;i++)a.setY(i,(a.getY(i)+v*dt*(1+(i%4)*.15)+8)%8);a.needsUpdate=true;}};
}
