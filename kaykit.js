// Personajes KayKit (CC0): héroes, enemigos y jefe del nivel 1.
export async function loadKayKit(THREE) {
  const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
  const [{GLTFLoader}, SkeletonUtils] = await Promise.all([
    import(base + 'loaders/GLTFLoader.js'), import(base + 'utils/SkeletonUtils.js')]);
  const loader = new GLTFLoader();
  const load = name => loader.loadAsync(new URL('./assets/heroes/' + name + '.glb', document.baseURI).href);
  const [general, movement, melee, ranged, advanced, special, mannequin, mage, ranger, barbarian, knight, rogueFull, hooded, ...skeletons] = await Promise.all([
    ...['Rig_Medium_General', 'Rig_Medium_MovementBasic'].map(load),
    ...['Rig_Medium_CombatMelee', 'Rig_Medium_CombatRanged', 'Rig_Medium_MovementAdvanced', 'Rig_Medium_Special'].map(name =>
      loader.loadAsync(new URL('./assets/heroes/animations/' + name + '.glb', document.baseURI).href)),
    load('Mannequin_Medium'), load('Mage'), load('Ranger'), load('Barbarian'), load('Knight'), load('Rogue'), load('Rogue_Hooded'),
    load('Skeleton_Minion'), load('Skeleton_Warrior'), load('Skeleton_Rogue')
  ]);
  const clips = [...general.animations, ...movement.animations, ...melee.animations, ...ranged.animations, ...advanced.animations, ...special.animations]
    .filter((clip, index, all) => clip.name !== 'T-Pose' && all.findIndex(other => other.name === clip.name) === index);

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
      const {idle, hit, die} = e.actions;
      let state = 'idle';
      const play = (next, once) => {
        e.mixer.stopAllAction(); state = once;
        next.reset(); next.setLoop(once === 'idle' ? THREE.LoopRepeat : THREE.LoopOnce); next.clampWhenFinished = true; next.play();
      };
      e.mixer.addEventListener('finished', () => { if (state === 'hit') play(idle, 'idle'); });
      e.group.userData.react = what => {
        if (what === 'die') play(die, 'die');
        else if (what === 'hit') play(hit, 'hit');
        else if (state === 'die') play(idle, 'idle');
      };
  }
  const hero = {idle: 'Idle_A', walk: 'Walking_A', run: 'Running_A', jump: 'Jump_Idle'};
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
  const foeAnims = {idle: 'Idle_A', hit: 'Hit_A', die: 'Death_A'};
  function foe(kind, height = 1.35, tint = 0x78909c) {
    if (kind === 'mannequin') {
      const c = make(mannequin, height, {idle: 'Idle_A', hit: 'Hit_A', die: 'Death_A', attack: 'Melee_1H_Attack_Slice_Horizontal', ranged: 'Ranged_Bow_Release', dodge: 'Dodge_Backward'});
      c.tick(); react(c);
      c.group.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const recolor = m => { const clone = m.clone(); clone.color?.set(tint); clone.roughness = .72; return clone; };
        o.material = Array.isArray(o.material) ? o.material.map(recolor) : recolor(o.material);
      });
      // Rostro fantástico sobre el hueso de la cabeza: acompaña las animaciones.
      const head = c.group.getObjectByName('head');
      if (head) {
        const socket = new THREE.MeshStandardMaterial({color:0x211b25,roughness:.95});
        const bone = new THREE.MeshStandardMaterial({color:0xd8c5a5,roughness:.82,flatShading:true});
        const iris = new THREE.MeshStandardMaterial({color:0xffd58a,emissive:0x8b4b12,emissiveIntensity:.38,roughness:.28});
        const detail = (geo, material, x, y, z, sx=1, sy=1, sz=1, rz=0) => {
          const m = new THREE.Mesh(geo, material); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.rotation.z=rz;
          m.castShadow=true; m.userData.faceDetail=true; head.add(m); return m;
        };
        for (const side of [-1,1]) {
          detail(new THREE.SphereGeometry(.083,16,12),socket,side*.105,.055,.205,1.12,.82,.42,side*.12);
          detail(new THREE.SphereGeometry(.043,16,12),iris,side*.105,.055,.235,.9,.9,.5);
          detail(new THREE.BoxGeometry(.17,.035,.045),socket,side*.105,.145,.205,1,.8,.8,-side*.18);
        }
        detail(new THREE.SphereGeometry(.055,14,10),bone,0,-.005,.225,.72,1.35,.55);
        detail(new THREE.BoxGeometry(.17,.025,.035),socket,0,-.145,.215,1,.75,.7);
        for (const side of [-1,1]) detail(new THREE.ConeGeometry(.025,.085,7),bone,side*.055,-.17,.225,1,1,1,Math.PI);
      }
      c.group.userData.move = 'patrol';
      c.group.userData.playAnimation = name => {
        const next = c.actions[name]; if (!next) return;
        c.mixer.stopAllAction(); next.reset(); next.setLoop(name === 'idle' ? THREE.LoopRepeat : THREE.LoopOnce); next.clampWhenFinished = name !== 'idle'; next.play();
      };
      return c.group;
    }
    const dwarf = kind === 'dwarf';
    const bandit = kind === 'bandit' || kind === 'hooded';
    const adventurer = {
      barbarian, knight, rogue: rogueFull, hooded, mage, ranger
    };
    const model = dwarf ? barbarian : bandit ? hooded : (adventurer[kind] || rogueFull);
    const idle = dwarf ? 'Jump_Idle' : bandit ? 'Running_A' : 'Idle_A';
    const c = make(model, height, {...foeAnims, idle}); c.tick(); react(c);
    c.group.userData.move = dwarf ? 'hop' : bandit ? 'charge' : 'patrol';
    if (bandit || !dwarf) return c.group;
    dress(c, {tint: 0x8fb8ff, parts: ['Body', 'Leg'], beard: 0xc9ced6, axe: true});
    c.group.scale.set(1.2, .82, 1.2);
    return c.group;
  }
  return {
    foe,
    ally: () => { const c = make(mage, 1.5, {idle: 'Idle_A', run: 'Running_A'}); dress(c, {tint: 0x5f8dff, parts: ['Hat', 'Cape', 'Body'], beard: 0xffffff}); return c; },
    mage: make(mage, 1.7, hero),
    ranger: make(ranger, 1.65, hero),
    boss: () => { const b = make(barbarian, 2.3, {idle: 'Idle_B', hit: 'Hit_B', die: 'Death_B'}); b.tick(); react(b); return b.group; },
    boss2: () => { const b = make(knight, 2.5, {idle: 'Idle_B', hit: 'Hit_B', die: 'Death_B'}); b.tick(); react(b); return b.group; },
    enemy: i => {
      const e = make(skeletons[i % skeletons.length], 1.35, {idle: i % 2 ? 'Idle_A' : 'Idle_B', hit: 'Hit_A', die: 'Death_A'});
      e.tick();
      react(e);
      return e.group;
    }
  };
}
