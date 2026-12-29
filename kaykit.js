// Personajes KayKit (CC0): héroes, enemigos y jefe del nivel 1.
export async function loadKayKit(THREE) {
  const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
  const [{GLTFLoader}, SkeletonUtils] = await Promise.all([
    import(base + 'loaders/GLTFLoader.js'), import(base + 'utils/SkeletonUtils.js')]);
  const loader = new GLTFLoader();
  const load = name => loader.loadAsync(new URL('./assets/heroes/' + name + '.glb', document.baseURI).href);
  const [general, movement, mage, ranger, barbarian, knight, rogueFull, hooded, ...skeletons] = await Promise.all(
    ['Rig_Medium_General', 'Rig_Medium_MovementBasic', 'Mage', 'Ranger', 'Barbarian', 'Knight', 'Rogue', 'Rogue_Hooded', 'Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Rogue'].map(load));
  const melee = await load('animations/Rig_Medium_CombatMelee').catch(() => null);
  const clips = [...general.animations, ...movement.animations, ...(melee?.animations || [])];
  const chop = THREE.AnimationClip.findByName(clips, 'Melee_1H_Attack_Chop') ? 'Melee_1H_Attack_Chop' : 'Throw';

  function make(gltf, height, names) {
    const model = SkeletonUtils.clone(gltf.scene);
    model.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    model.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    model.scale.setScalar(height / (size.y || height));
    const group = new THREE.Group(); group.add(model);
    const mixer = new THREE.AnimationMixer(model), actions = {};
    for (const [key, clipName] of Object.entries(names)) {
      const clip = THREE.AnimationClip.findByName(clips, clipName);
      if (clip) actions[key] = mixer.clipAction(clip);
    }
    actions.idle?.play();
    // Los enemigos se animan solos al dibujarse.
    let last = 0;
    const tick = () => {
      let mesh; model.traverse(o => { if (!mesh && o.isSkinnedMesh) mesh = o; });
      mesh.onBeforeRender = () => {
        const now = performance.now();
        if (now !== last) { mixer.update(Math.min((now - (last || now)) / 1000, .05)); last = now; }
      };
    };
    return {group, mixer, actions, tick};
  }
  function react(e) {
      const {idle, hit, die, attack} = e.actions;
      let state = 'idle';
      const play = (next, once) => {
        e.mixer.stopAllAction(); state = once;
        next.reset(); next.setLoop(once === 'idle' ? THREE.LoopRepeat : THREE.LoopOnce); next.clampWhenFinished = true; next.play();
      };
      e.mixer.addEventListener('finished', () => { if (state === 'hit') play(idle, 'idle'); });
      e.group.userData.attack = () => {
        if (state !== 'idle' || !attack) return null;
        play(attack, 'hit');
        const duration = attack.getClip()?.duration || 1.1;
        return {duration, releaseAt: duration * .63};
      };
    e.group.userData.react = what => {
        if (what === 'die') play(die, 'die');
        else if (what === 'hit') play(hit, 'hit');
        else if (state === 'die') play(idle, 'idle');
      };
  }
  const hero = {idle: 'Idle_A', walk: 'Walking_A', run: 'Running_A', jump: 'Jump_Idle', attack: 'Throw'};
  // Personajes propios armados sobre los modelos base.
  const solid = color => new THREE.MeshStandardMaterial({color, roughness: .8, flatShading: true});
  function dress(c, {tint, parts, beard, mohawk, axe}) {
    c.group.traverse(o => {
      if (o.name.includes('BearHat')) o.visible = false;
      if (o.isMesh && parts.some(p => o.name.includes(p))) { o.material = o.material.clone(); o.material.color.set(tint); }
    });
    const add = (bone, geo, color, x, y, z, rx = 0) => {
      const m = new THREE.Mesh(geo, solid(color)); m.position.set(x, y, z); m.rotation.x = rx;
      c.group.getObjectByName(bone)?.add(m);
    };
    if (beard) { add('head', new THREE.ConeGeometry(.34, .75, 7), beard, 0, -.08, .47, Math.PI); add('head', new THREE.BoxGeometry(.56, .13, .14), beard, 0, .28, .53); }
    if (mohawk) for (let i = 0; i < 5; i++) add('head', new THREE.ConeGeometry(.13, .45, 5), mohawk, 0, 1.02 - Math.abs(i - 2) * .07, .36 - i * .18, (2 - i) * .25);
    if (axe) { add('handslotr', new THREE.CylinderGeometry(.05, .05, 1.1, 6), 0x7a4a2a, 0, .3, 0); add('handslotr', new THREE.BoxGeometry(.55, .36, .07), 0xaab4c0, 0, .75, 0); }
    return c.group;
  }
  // Detalles cosméticos exclusivos de la maga. El GLB y sus animaciones originales se conservan.
  function enhanceMage(character){
    const model=character.group.children[0];
    const head=model?.getObjectByName('head');
    const chest=model?.getObjectByName('chest');
    const spine=model?.getObjectByName('spine');
    if(!head||!chest||!spine)return character;
    const gold=new THREE.MeshStandardMaterial({color:0xd8b56f,metalness:.78,roughness:.3});
    const paleGold=new THREE.MeshStandardMaterial({color:0xf5dfaa,metalness:.68,roughness:.3});
    const hair=new THREE.MeshStandardMaterial({color:0x30203f,metalness:.08,roughness:.74});
    const hairLight=new THREE.MeshStandardMaterial({color:0x76558f,metalness:.12,roughness:.55});
    const amethyst=new THREE.MeshStandardMaterial({color:0xb28aff,metalness:.32,roughness:.2,emissive:0x482080,emissiveIntensity:.38});
    const moonstone=new THREE.MeshStandardMaterial({color:0x8ce6ed,metalness:.38,roughness:.18,emissive:0x1a687d,emissiveIntensity:.48});
    const add=(parent,geometry,material,position,rotation=[0,0,0])=>{
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.set(position[0],position[1],position[2]);
      mesh.rotation.set(rotation[0],rotation[1],rotation[2]);
      mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
    };
    const tube=(parent,points,radius,material,segments=28)=>{
      const curve=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(point[0],point[1],point[2])));
      return add(parent,new THREE.TubeGeometry(curve,segments,radius,8,false),material,[0,0,0]);
    };
    // Filete fino siguiendo el borde delantero del ala del sombrero original.
    tube(head,[[-.82,.55,.02],[-.72,.55,.43],[-.43,.55,.69],[0,.55,.82],[.43,.55,.69],[.72,.55,.43],[.82,.55,.02]],.012,gold,42);
    // Broche celeste y amatista en el frente del sombrero.
    add(head,new THREE.TorusGeometry(.105,.014,9,36),paleGold,[0,.72,.76]);
    const crest=add(head,new THREE.OctahedronGeometry(.078,1),moonstone,[0,.72,.79]);
    crest.scale.set(.72,1.25,.58);
    for(const side of [-1,1]){
      const jewel=add(head,new THREE.OctahedronGeometry(.034,1),amethyst,[side*.22,.64,.62]);
      jewel.scale.set(.7,1.2,.65);
      tube(head,[[side*.23,.59,.56],[side*.16,.67,.68],[0,.72,.77]],.007,paleGold,16);
    }
    // Mechones laterales largos que enmarcan el rostro; siguen el movimiento de la cabeza.
    for(const side of [-1,1]){
      tube(head,[[side*.31,.28,.15],[side*.4,.08,.2],[side*.41,-.17,.19],[side*.34,-.4,.16],[side*.27,-.53,.12]],.048,hair,34);
      tube(head,[[side*.34,.24,.19],[side*.43,.04,.23],[side*.43,-.16,.21],[side*.36,-.38,.18]],.009,hairLight,26);
      const cuff=add(head,new THREE.TorusGeometry(.047,.009,7,24),gold,[side*.405,-.19,.2],[Math.PI/2,0,side*.18]);
      cuff.scale.set(.88,1,.8);
      const bead=add(head,new THREE.OctahedronGeometry(.034,1),paleGold,[side*.35,-.43,.17]);
      bead.scale.set(.72,1.25,.72);
    }
    // Diadema del cuello, broche central y pequeñas hombreras ornamentales.
    tube(chest,[[-.23,.17,.12],[-.14,.23,.19],[0,.25,.22],[.14,.23,.19],[.23,.17,.12]],.012,gold,24);
    add(chest,new THREE.TorusGeometry(.095,.014,9,32),paleGold,[0,.1,.235]);
    const chestGem=add(chest,new THREE.OctahedronGeometry(.064,1),amethyst,[0,.1,.26]);
    chestGem.scale.set(.78,1.25,.6);
    for(const side of [-1,1]){
      add(chest,new THREE.SphereGeometry(.075,16,12),gold,[side*.28,.14,.12]).scale.set(1.25,.62,.7);
      const shoulderGem=add(chest,new THREE.OctahedronGeometry(.045,1),moonstone,[side*.29,.16,.19]);
      shoulderGem.scale.set(.75,1.18,.55);
      tube(chest,[[side*.22,.17,.15],[side*.3,.1,.18],[side*.34,.02,.12]],.008,paleGold,14);
    }
    // Emblema bordado en la parte posterior de la capa, visible al correr.
    tube(spine,[[-.2,.38,-.18],[-.16,.12,-.22],[0,-.08,-.25],[.16,.12,-.22],[.2,.38,-.18]],.012,gold,26);
    const backGem=add(spine,new THREE.OctahedronGeometry(.062,1),amethyst,[0,.12,-.255]);
    backGem.scale.set(.7,1.3,.55);
    return character;
  }

  const foeAnims = {idle: 'Idle_A', hit: 'Hit_A', die: 'Death_A'};
  function foe(kind, height) {
    const dwarf = kind === 'dwarf';
    const bandit = kind === 'bandit';
    const c = make(dwarf ? barbarian : bandit ? hooded : rogueFull, height, {...foeAnims, idle: dwarf ? 'Jump_Idle' : bandit ? 'Running_A' : 'Walking_C'}); c.tick(); react(c);
    c.group.userData.move = dwarf ? 'hop' : bandit ? 'charge' : 'patrol';
    if (bandit) return c.group;
    dress(c, dwarf ? {tint: 0x8fb8ff, parts: ['Body', 'Leg'], beard: 0xc9ced6, axe: true}
      : {tint: 0x86d63a, parts: ['Head', 'Arm', 'Leg'], mohawk: 0xe5352b, axe: true});
    if (dwarf) c.group.scale.set(1.2, .82, 1.2);
    return c.group;
  }
  // Jefe de calabozo: esqueleto gigante rojizo con cuernos, animado por huesos.
  function demon() {
    const e = make(skeletons[1], 2.1, {idle: 'Idle_B', hit: 'Hit_B', die: 'Death_B', attack: 'Throw'});
    e.tick(); react(e);
    e.group.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(0xff6a4a); o.material.emissive?.set(0x3a0800); } });
    const horn = new THREE.MeshStandardMaterial({color: 0x2a1a16, roughness: .6, flatShading: true});
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(.17, .7, 6), horn);
      m.position.set(s * .5, .85, 0); m.rotation.z = -s * .65; e.group.getObjectByName('head')?.add(m);
    }
    e.group.userData.throw = e.group.userData.attack;
    return e.group;
  }
  return {
    demon,
    foe,
    ally: () => { const c = make(mage, 1.5, {idle: 'Idle_A', run: 'Running_A'}); dress(c, {tint: 0x5f8dff, parts: ['Hat', 'Cape', 'Body'], beard: 0xffffff}); return c; },
    mage: enhanceMage(make(mage, 1.7, hero)),
    ranger: make(ranger, 1.65, hero),
    boss: () => { const b = make(barbarian, 2.3, {idle: 'Idle_B', hit: 'Hit_B', die: 'Death_B'}); b.tick(); react(b); return b.group; },
    boss2: () => { const b = make(knight, 2.5, {idle: 'Idle_B', hit: 'Hit_B', die: 'Death_B'}); b.tick(); react(b); return b.group; },
    enemy: i => {
      const rogue = i % skeletons.length === 2; // Skeleton_Rogue
      const e = make(skeletons[i % skeletons.length], 1.35, {idle: i % 2 ? 'Walking_A' : 'Walking_C', hit: 'Hit_A', die: 'Death_A', attack: rogue ? 'Throw' : chop});
      e.tick();
      react(e);
      e.group.userData.move = 'march';
      e.group.userData.canThrowBones = rogue;
      if(rogue)e.group.userData.throw=e.group.userData.attack;
      return e.group;
    }
  };
}
