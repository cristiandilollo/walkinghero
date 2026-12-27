// Modular Terrain + Modular Village scenery for WalkHero.
export async function loadKitWorld(THREE, scene) {
  const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  const [terrainGLB, villageGLB] = await Promise.all([
    loader.loadAsync(new URL('./assets/kits/terrain.glb', document.baseURI).href),
    loader.loadAsync(new URL('./assets/kits/village.glb', document.baseURI).href)
  ]);
  function extract(root, names) {
    root.updateMatrixWorld(true); const result = {};
    for (const name of names) {
      const group = new THREE.Group(); group.name = name;
      root.traverse(o => {
        if (!o.isMesh || !o.name.startsWith(name + '_')) return;
        const mesh = o.clone(); mesh.geometry = o.geometry;
        mesh.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
        mesh.applyMatrix4(o.matrixWorld); mesh.position.set(0,0,0); mesh.rotation.set(0,0,0); mesh.scale.set(1,1,1); mesh.updateMatrix();
        mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
      });
      if (group.children.length) { group.updateMatrixWorld(true); result[name] = group; }
    }
    return result;
  }
  const terrainNames=['Hilly_Prop_Tree_Oak_1','Hilly_Prop_Tree_Oak_3','Hilly_Prop_Tree_Cedar_1','Hilly_Prop_Tree_Pine_1','Hilly_Prop_Bush_1','Hilly_Prop_Bush_3','Hilly_Prop_Camp_Campfire','Hilly_Prop_Camp_Lean_To','Hilly_Prop_Camp_Wood_Pile','Hilly_Prop_Flower_Sunflower','Hilly_Prop_Flower_Rose','Hilly_Prop_Mushroom_1','Hilly_Prop_Rock_1','Hilly_Prop_Rock_3','Hilly_Prop_Ruins_Pillar_1','Hilly_Prop_Stump','Hilly_Prop_Stepping_Stones_1','Cliff_Prop_Bridge_Rope_Middle'];
  const villageNames=['Prop_Barrel_1','Prop_Barrel_2','Prop_Cart_1_Hay','Prop_Crate_1','Prop_Hay_1','Prop_Lamp_Street','Prop_Well_1','Stone_Arch','Stone_Wall_1','Stone_Wall_2','Stone_Wall_3','Stone_Doorway_Wide_Tall_1','Stone_Steps','Stucco_Doorway_Wide_Tall','Stucco_Window_Double_Wide','Wall_Prop_Door_Ornate','Wall_Prop_Sign_1','Wall_Prop_Bell_1','Roof_Straight_Side','Roof_Straight_Corner_Outer','Roof_Prop_Chimney_Stone','Wood_Floor_Straight_1','Wood_Post_Large','Wood_Railing_Straight'];
  const forestModels=extract(terrainGLB.scene,terrainNames), villageModels=extract(villageGLB.scene,villageNames);
  function fitted(models,name,height) {
    const src=models[name]; if(!src)return null;
    const g=src.clone(true); g.updateMatrixWorld(true); const box=new THREE.Box3().setFromObject(g),size=box.getSize(new THREE.Vector3());
    const scale=height/Math.max(size.y,.001); g.scale.setScalar(scale); g.position.y=-box.min.y*scale;
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); return g;
  }
  const forest=new THREE.Group(),village=new THREE.Group(); forest.visible=village.visible=false; scene.add(forest,village);
  const rnd=i=>{const v=Math.sin(i*91.7+17)*43758.5453;return v-Math.floor(v);};
  function scatter(group,models,nameList,count,xMin,xMax,hMin,hMax,zStart=-8,zEnd=-142) {
    for(let i=0;i<count;i++){
      const name=nameList[i%nameList.length],h=hMin+rnd(i+23)*(hMax-hMin),g=fitted(models,name,h); if(!g)continue;
      const side=i%2?1:-1; g.position.x=side*(xMin+rnd(i+51)*(xMax-xMin));g.position.z=zStart-rnd(i+91)*(zStart-zEnd);g.rotation.y=rnd(i+121)*Math.PI*2;group.add(g);
    }
  }
  scatter(forest,forestModels,['Hilly_Prop_Tree_Oak_1','Hilly_Prop_Tree_Oak_3','Hilly_Prop_Tree_Cedar_1','Hilly_Prop_Tree_Pine_1'],24,6.2,11,3.2,5.8);
  scatter(forest,forestModels,['Hilly_Prop_Bush_1','Hilly_Prop_Bush_3'],22,4.8,7.2,.65,1.25);
  scatter(forest,forestModels,['Hilly_Prop_Rock_1','Hilly_Prop_Rock_3','Hilly_Prop_Stump','Hilly_Prop_Mushroom_1'],24,3.6,6.2,.35,1.1);
  scatter(forest,forestModels,['Hilly_Prop_Flower_Sunflower','Hilly_Prop_Flower_Rose','Hilly_Prop_Stepping_Stones_1'],20,3.5,5.2,.25,.8);
  scatter(forest,forestModels,['Hilly_Prop_Ruins_Pillar_1'],5,7,10,2.2,3.1);
  for(const [name,x,z,h] of [['Hilly_Prop_Camp_Lean_To',-5.7,-46,2.5],['Hilly_Prop_Camp_Campfire',-4.3,-46,.75],['Hilly_Prop_Camp_Wood_Pile',-6.8,-49,.8],['Cliff_Prop_Bridge_Rope_Middle',5.8,-91,1.5]]){const g=fitted(forestModels,name,h);if(g){g.position.x=x;g.position.z=z;forest.add(g);}}
  function place(name,x,z,h,rot=0){const g=fitted(villageModels,name,h);if(!g)return null;g.position.x=x;g.position.z=z;g.rotation.y=rot;village.add(g);return g;}
  for(let row=0;row<4;row++){
    const z=-25-row*31;
    for(const side of [-1,1]){
      const x=side*(7.5+(row%2)*1.1),yaw=side<0?Math.PI/2:-Math.PI/2;
      place('Stone_Wall_1',x,z,2.7,yaw);place('Stone_Doorway_Wide_Tall_1',x,z-1.1,2.9,yaw);
      place('Roof_Straight_Side',x,z,3.6,yaw);place('Roof_Prop_Chimney_Stone',x+side*.4,z-.2,1.15,yaw);
      place('Wall_Prop_Door_Ornate',x,z-1.2,1.9,yaw);
    }
  }
  place('Stone_Arch',0,-15,3.7,0);place('Stone_Steps',0,-17,1.1,0);
  place('Prop_Well_1',-2.6,-39,1.8);place('Prop_Cart_1_Hay',3.2,-54,1.9,Math.PI/2);
  place('Prop_Lamp_Street',-4.2,-25,2.7);place('Prop_Lamp_Street',4.2,-71,2.7);
  place('Prop_Barrel_1',-3.4,-33,.9);place('Prop_Barrel_2',3.5,-36,.95);place('Prop_Crate_1',-3.8,-57,.8);place('Prop_Hay_1',4.1,-59,1.2);
  place('Wall_Prop_Sign_1',-5.4,-45,1.1,Math.PI/2);place('Wall_Prop_Bell_1',5.4,-85,1.25,-Math.PI/2);
  scatter(village,villageModels,['Prop_Barrel_1','Prop_Barrel_2','Prop_Crate_1','Prop_Hay_1'],12,3.4,5.8,.65,1.1);
  return {show(level){forest.visible=level>=6&&level<=15;village.visible=level>=16&&level<=20;},tick(heroZ){const offset=Math.floor(heroZ/160)*160;forest.position.z=offset;village.position.z=offset;}};
}