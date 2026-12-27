// Scenic expansion inspired by the Modular Terrain and Modular Village kits.
export async function loadKitWorld(THREE, scene) {
  const forest=new THREE.Group(), village=new THREE.Group(); scene.add(forest,village);
  forest.visible=village.visible=false;
  const mat=(c,r=.88,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const wood=mat(0x68432b),wood2=mat(0x98623b),leaf1=mat(0x315f3d),leaf2=mat(0x477c43),leaf3=mat(0x78934b),stone=mat(0x77766c),stone2=mat(0xaaa18b),moss=mat(0x577b3b),flower=[0xe8d06b,0xd77a83,0xb8a0df,0xe8e2c9].map(c=>mat(c));
  const stucco=mat(0xc8b18c),plaster=mat(0xe0cda8),roof=mat(0x873f2d),roof2=mat(0x5d3028),dark=mat(0x30251f),glass=mat(0x91b8b2,.3),iron=mat(0x343b3a,.4,.65);
  const box=new THREE.BoxGeometry(1,1,1),sphere=new THREE.IcosahedronGeometry(1,1);
  function mesh(g,m,p,s,rot,group){const o=new THREE.Mesh(g,m);o.position.set(...p);if(s)o.scale.set(...s);if(rot)o.rotation.set(...rot);o.castShadow=o.receiveShadow=true;group.add(o);return o;}
  function tree(x,z,h,kind=0){const g=new THREE.Group();g.position.set(x,0,z);forest.add(g);mesh(new THREE.CylinderGeometry(.13*h/4,.22*h/4,h*.48,8),wood,[0,h*.24,0],null,null,g);
    if(kind%2){for(let i=0;i<4;i++)mesh(new THREE.ConeGeometry(h*(.25-i*.035),h*.34,7),i%2?leaf1:leaf2,[0,h*(.43+i*.16),0],null,[0,i*.3,0],g);}
    else for(let i=0;i<6;i++){const a=i*Math.PI/3;mesh(sphere,i%3===0?leaf3:i%2?leaf1:leaf2,[Math.cos(a)*h*.14,h*(.56+(i%3)*.1),Math.sin(a)*h*.14],[h*.25,h*.23,h*.24],null,g);}
  }
  function bush(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);forest.add(g);for(let i=0;i<5;i++){const a=i*1.256;mesh(sphere,i%2?leaf1:leaf2,[Math.cos(a)*.35*s,.35*s+(i%2)*.12*s,Math.sin(a)*.3*s],[.42*s,.36*s,.4*s],null,null,g);}}
  function rock(x,z,s=1){mesh(new THREE.DodecahedronGeometry(.55*s,0),stone,[x,.28*s,z],[1.2,.8,1],null,forest);}
  // Dense hilly woodland: trees, bushes, ground cover, rocks, mushrooms and ruins.
  for(let i=0;i<34;i++){const side=i%2?1:-1;tree(side*(6.1+(i%5)*.9),-8-(i*4.1)%137,3.3+(i%4)*.65,i);}
  for(let i=0;i<27;i++){const side=i%2?1:-1;bush(side*(4.4+(i%4)*.55),-5-(i*5.1)%138,.75+(i%3)*.18);}
  for(let i=0;i<24;i++){const side=i%2?1:-1,z=-7-(i*5.7)%136;rock(side*(3.6+(i%3)*.5),z,.45+(i%3)*.18);}
  for(let i=0;i<46;i++){const side=i%2?1:-1,x=side*(3.4+(i%5)*.34),z=-6-(i*3.1)%138;mesh(new THREE.ConeGeometry(.09,.34,5),i%4===0?moss:leaf3,[x,.17,z],[1,1,1],[0,i,0],forest);if(i%4===0)mesh(new THREE.SphereGeometry(.075,7,5),flower[i%4],[x,.34,z],[1,1,1],null,forest);}
  for(let i=0;i<5;i++){const x=(i%2?1:-1)*(7.4+(i%3)*.6),z=-29-i*25;mesh(new THREE.CylinderGeometry(.25,.34,2.6,6),stone,[x,1.3,z],null,[0,.2*i,.08],forest);mesh(new THREE.CylinderGeometry(.33,.25,.22,6),moss,[x,2.65,z],null,null,forest);}
  // Campsite and a small rope bridge landmark.
  for(const [x,z] of [[-5.6,-46],[5.7,-94]]){mesh(new THREE.CylinderGeometry(.08,.1,2.1,7),wood,[x,1,z],null,[0,0,.18],forest);mesh(new THREE.ConeGeometry(1.05,1.25,4),wood2,[x,1.55,z],[1,1,1],[0,Math.PI/4,0],forest);}
  mesh(new THREE.CylinderGeometry(.48,.55,.25,10),stone,[ -4.1,.13,-46],null,null,forest);mesh(new THREE.ConeGeometry(.23,.45,7),mat(0xe18b39),[-4.1,.45,-46],null,null,forest);
  // Village building module: stucco/stone facades, timber framing and pitched roofs.
  function house(x,z,variant=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=x<0?Math.PI/2:-Math.PI/2;village.add(g);const w=2.6+(variant%2)*.35,h=2.25+(variant%3)*.18;
    mesh(box,variant%2?stone2:stucco,[0,h/2,0],[w,h,.42],null,g);
    // triangular gable prism
    const shape=new THREE.Shape();shape.moveTo(-w*.58,0);shape.lineTo(w*.58,0);shape.lineTo(0,1.15);shape.closePath();const geo=new THREE.ExtrudeGeometry(shape,{depth:.5,bevelEnabled:false});geo.translate(0,h, -.25);mesh(geo,roof,[0,0,0],null,null,g);
    for(const xx of [-w*.48,w*.48])mesh(box,wood,[xx,h/2,.23],[.13,h+.1,.13],null,g);
    mesh(box,wood2,[0,.13,.25],[w+.12,.16,.16],null,g);
    mesh(box,dark,[0,.88,.23],[.68,1.55,.08],null,g);
    mesh(box,wood2,[0,.88,.3],[.08,1.55,.08],null,g);mesh(box,wood2,[0,.88,.3],[.68,.08,.08],null,g);
    for(const xx of [-.82,.82]){mesh(box,wood,[xx,1.55,.24],[.62,.65,.1],null,g);mesh(box,glass,[xx,1.55,.31],[.45,.48,.04],null,g);mesh(box,wood2,[xx,1.55,.35],[.06,.56,.05],null,g);mesh(box,wood2,[xx,1.55,.35],[.52,.06,.05],null,g);}
    mesh(box,roof2,[0,h+1.05,0],[w+.5,.12,.78],null,g);
    mesh(box,wood,[0,h+.02,.28],[w+.05,.12,.12],null,g);
  }
  for(let row=0;row<5;row++){const z=-26-row*27;house(-8.1,z,row);house(8.1,z+9,row+1);}
  // Main gate, market, well, carts, barrels, crates and lanterns.
  mesh(box,stone,[0,1.45,-14],[.65,2.9,.7],null,village);mesh(box,stone,[0,2.8,-14],[5.1,.48,.8],null,village);
  mesh(new THREE.TorusGeometry(1.15,.2,8,16,Math.PI),stone,[0,2.1,-14],[1.55,1.25,1],null,village);
  function barrel(x,z,s=1){mesh(new THREE.CylinderGeometry(.34*s,.38*s,.85*s,10),wood2,[x,.43*s,z],null,null,village);for(const y of [.16,.7])mesh(new THREE.TorusGeometry(.35*s,.035*s,6,12),iron,[x,y*s,z],[1,1,1],[Math.PI/2,0,0],village);}
  function crate(x,z){mesh(box,wood2,[x,.42,z],[.75,.75,.75],null,village);for(let y of [.08,.76])mesh(box,wood,[x,y,z+.39],[.78,.07,.05],null,village);mesh(box,wood,[x,.42,z+.4],[.07,.72,.05],null,village);}
  for(const [x,z] of [[-3.3,-34],[3.4,-38],[-4.1,-69],[4.2,-91]])barrel(x,z,.85);
  for(const [x,z] of [[-3.6,-56],[3.7,-62]])crate(x,z);
  // Stone well
  mesh(new THREE.CylinderGeometry(.72,.8,.7,12),stone2,[-2.6,.36,-48],null,null,village);mesh(new THREE.CylinderGeometry(.54,.54,.08,12),dark,[-2.6,.73,-48],null,null,village);
  for(const x of [-3.25,-1.95])mesh(new THREE.CylinderGeometry(.07,.08,1.65,7),wood, [x,1.45,-48],null,null,village);
  mesh(box,wood,[-2.6,2.25,-48],[1.55,.12,.16],null,village);
  // Hay cart, wheels and load
  mesh(box,wood2,[3.2,.55,-59],[1.65,.65,.95],null,village);
  for(const x of [2.55,3.85])mesh(new THREE.TorusGeometry(.43,.08,8,18),wood,[x,.47,-59],[1,1,1],[Math.PI/2,0,0],village);
  mesh(sphere,mat(0xb9a06c),[3.2,1.15,-59],[.85,.42,.48],null,village);
  // Street lanterns and market canopy
  for(const [x,z] of [[-4.8,-27],[4.8,-76],[-4.8,-111]]){mesh(new THREE.CylinderGeometry(.055,.08,2.7,7),iron,[x,1.35,z],null,null,village);mesh(box,iron,[x,2.72,z],[.55,.12,.55],null,village);mesh(new THREE.SphereGeometry(.18,8,6),mat(0xffd58a,.3),[x,2.48,z],[1,1,1],null,village);}
  mesh(box,roof,[0,2.4,-42],[4.3,.18,2.1],null,village);for(const x of [-1.9,1.9])mesh(new THREE.CylinderGeometry(.07,.09,2.4,7),wood,[x,1.2,-42],null,null,village);
  return {show(level){forest.visible=level>=6&&level<=15;village.visible=level>=16&&level<=20;},tick(heroZ){const offset=Math.floor(heroZ/160)*160;forest.position.z=offset;village.position.z=offset;}};
}