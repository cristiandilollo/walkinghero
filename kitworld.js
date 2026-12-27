// WalkHero — integración de los modelos originales KayKit Modular Terrain y Modular Village.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export async function loadKitWorld(THREE, scene) {
 const loader=new GLTFLoader();
 const [terrain,villagePack]=await Promise.all([loader.loadAsync('./assets/kits/terrain.glb'),loader.loadAsync('./assets/kits/village.glb')]);
 const forest=new THREE.Group(),village=new THREE.Group();forest.name='KayKit Original Terrain';village.name='KayKit Original Village';scene.add(forest,village);forest.visible=village.visible=false;
 function prefab(source,prefix){const root=new THREE.Group();root.name=prefix;source.traverse(n=>{if(n.isMesh&&n.name.startsWith(prefix)){const part=n.clone();part.castShadow=true;part.receiveShadow=true;root.add(part);}});return root;}
 function add(source,prefix,target,x,z,s=1,yaw=0){const o=prefab(source,prefix);if(!o.children.length)return null;o.position.set(x,0,z);o.scale.setScalar(s);o.rotation.y=yaw;target.add(o);return o;}
 const trees=['Hilly_Prop_Tree_Oak_1_','Hilly_Prop_Tree_Oak_3_','Hilly_Prop_Tree_Cedar_1_','Hilly_Prop_Tree_Pine_1_'];
 for(let i=0;i<34;i++){const side=i%2?1:-1;add(terrain.scene,trees[i%4],forest,side*(4.1+(i%5)*.9),-7-(i*4.05)%137,.88+(i%4)*.11,i*.73);}
 const bushes=['Hilly_Prop_Bush_1_','Hilly_Prop_Bush_3_'];
 for(let i=0;i<26;i++){const side=i%2?1:-1;add(terrain.scene,bushes[i%2],forest,side*(3.8+(i%4)*.52),-5-(i*5.15)%138,.8+(i%3)*.14,i*.91);}
 const rocks=['Hilly_Prop_Rock_1_','Hilly_Prop_Rock_3_'];
 for(let i=0;i<22;i++){const side=i%2?1:-1;add(terrain.scene,rocks[i%2],forest,side*(3.5+(i%3)*.55),-8-(i*6.1)%137,.55+(i%3)*.16,i*.67);}
 for(let i=0;i<16;i++){const side=i%2?1:-1;add(terrain.scene,i%2?'Hilly_Prop_Flower_Rose_':'Hilly_Prop_Flower_Sunflower_',forest,side*(3.45+(i%4)*.4),-10-i*7.4,.65+(i%3)*.12,i);}
 for(let i=0;i<8;i++)add(terrain.scene,'Hilly_Prop_Mushroom_1_',forest,(i%2?1:-1)*(3.6+(i%3)*.35),-17-i*14,.75+(i%2)*.18,i*.8);
 for(let i=0;i<5;i++)add(terrain.scene,'Hilly_Prop_Ruins_Pillar_1_',forest,(i%2?1:-1)*7.1,-25-i*25,1,i*.35);
 add(terrain.scene,'Hilly_Prop_Camp_Campfire_',forest,-4.7,-46);
 add(terrain.scene,'Hilly_Prop_Camp_Lean_To_',forest,5.3,-93);
 add(terrain.scene,'Hilly_Prop_Camp_Wood_Pile_',forest,-5.4,-96);
 add(terrain.scene,'Hilly_Prop_Stump_',forest,4.3,-49);
 add(terrain.scene,'Hilly_Prop_Stepping_Stones_1_',forest,-4.2,-118);
 add(terrain.scene,'Cliff_Prop_Bridge_Rope_Middle_',forest,0,-132);
 // Piezas modulares originales de la aldea.
 add(villagePack.scene,'Stone_Arch_',village,0,-15,1.45);
 for(let row=0;row<5;row++){const z=-27-row*26,side=row%2?1:-1;
  add(villagePack.scene,'Stone_Doorway_Wide_Tall_1_',village,-7.5,z,1.45,Math.PI/2);
  add(villagePack.scene,'Stone_Wall_1_',village,-7.5,z-3.2,1.35,Math.PI/2);
  add(villagePack.scene,'Stone_Wall_2_',village,-7.5,z+3.2,1.35,Math.PI/2);
  add(villagePack.scene,'Stucco_Doorway_Wide_Tall_',village,7.5,z+8,1.45,-Math.PI/2);
  add(villagePack.scene,'Stucco_Window_Double_Wide_',village,7.5,z+4.4,1.3,-Math.PI/2);
  add(villagePack.scene,'Roof_Straight_Side_',village,7.5,z+8,1.3);
  add(villagePack.scene,'Stone_Steps_',village,side*5.5,z+1.5);
 }
 const barrels=['Prop_Barrel_1_','Prop_Barrel_2_'];
 for(let i=0;i<8;i++)add(villagePack.scene,barrels[i%2],village,(i%2?1:-1)*(3.4+(i%3)*.5),-31-i*13,1.4,i*.7);
 for(let i=0;i<5;i++)add(villagePack.scene,'Prop_Crate_1_',village,(i%2?1:-1)*4.2,-42-i*19,1.1,i*.4);
 add(villagePack.scene,'Prop_Well_1_',village,-2.9,-54,1.35);
 add(villagePack.scene,'Prop_Cart_1_Hay_',village,3.4,-67,1.2,Math.PI/2);
 for(let i=0;i<5;i++)add(villagePack.scene,'Prop_Lamp_Street_',village,(i%2?1:-1)*4.9,-25-i*25,1.5);
 add(villagePack.scene,'Wall_Prop_Sign_1_',village,-4.5,-83,1.2);
 add(villagePack.scene,'Wall_Prop_Bell_1_',village,4.5,-109,1.2);
 const period=140;
 return {show(level){forest.visible=level>=6&&level<=15;village.visible=level>=16&&level<=20;},tick(heroZ){const offset=Math.floor(Math.max(0,-heroZ)/period)*period;forest.position.z=offset;village.position.z=offset;}};
}