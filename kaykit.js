// Personajes KayKit (CC0): héroes, enemigos y jefe del nivel 1.
export async function loadKayKit(THREE) {
  const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
  const [{GLTFLoader}, SkeletonUtils] = await Promise.all([
    import(base + 'loaders/GLTFLoader.js'), import(base + 'utils/SkeletonUtils.js')]);
  const loader = new GLTFLoader();
  const load = name => loader.loadAsync(new URL('./assets/heroes/' + name + '.glb', document.baseURI).href);
  let orcGLTF = null, orcLoadPromise = null;
  const loadOrc = () => {
    if (orcGLTF) return Promise.resolve(true);
    if (!orcLoadPromise) {
      const url = new URL('./assets/chars/ogro_orco_bosque_v5.glb', document.baseURI).href;
      orcLoadPromise = loader.loadAsync(url).then(gltf => {
        const required = ['Idle_A','Walking_A','Running_A','Melee_1H_Attack_Chop','Hit_A','Death_A'];
        const available = new Set((gltf.animations || []).map(clip => clip.name));
        const missing = required.filter(name => !available.has(name));
        if (!gltf.scene || missing.length) throw new Error('GLB del orco incompleto. Animaciones faltantes: ' + missing.join(', '));
        orcGLTF = gltf;
        return true;
      }).catch(error => {
        console.warn('No se pudo cargar el GLB del orco del bosque:', error);
        return false;
      });
    }
    return orcLoadPromise;
  };
  function makeOrc() {
    if (!orcGLTF?.scene) return null;
    const model = SkeletonUtils.clone(orcGLTF.scene);
    model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      for (const material of materials) {
        if (material?.map) {
          material.map.colorSpace = THREE.SRGBColorSpace;
          material.map.needsUpdate = true;
        }
      }
    });
    // Se conserva la escala y transformación raíz del GLB; no recalcular ni redimensionar.
    const group = new THREE.Group();
    group.add(model);
    const mixer = new THREE.AnimationMixer(model), actions = {};
    for (const name of ['Idle_A','Walking_A','Running_A','Melee_1H_Attack_Chop','Hit_A','Death_A']) {
      const clip = THREE.AnimationClip.findByName(orcGLTF.animations, name);
      if (clip) actions[name] = mixer.clipAction(clip);
    }
    let mode = '', locked = false, locomotion = 'walk', lastFrame = -1;
    const playLoop = key => {
      const action = actions[key] || actions.Walking_A || actions.Idle_A;
      if (!action) return;
      mixer.stopAllAction();
      action.reset();
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = false;
      action.play();
      mode = key; locked = false;
    };
    const playOnce = key => {
      const action = actions[key];
      if (!action || locked) return;
      mixer.stopAllAction();
      action.reset();
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
      mode = key; locked = true;
    };
    const resumeLocomotion = () => playLoop(locomotion === 'run' ? 'Running_A' : 'Walking_A');
    mixer.addEventListener('finished', event => {
      if (locked && (mode === 'Melee_1H_Attack_Chop' || mode === 'Hit_A')) resumeLocomotion();
    });
    group.userData.move = 'patrol';
    group.userData.animatedGLB = true;
    group.userData.attack = () => playOnce('Melee_1H_Attack_Chop');
    group.userData.react = what => {
      if (what === 'die') playOnce('Death_A');
      else if (what === 'hit') playOnce('Hit_A');
      else if (what === 'revive' && mode === 'Death_A') resumeLocomotion();
    };
    group.userData.setLocomotion = kind => {
      const next = kind === 'run' ? 'run' : 'walk';
      locomotion = next;
      if (!locked && mode !== (next === 'run' ? 'Running_A' : 'Walking_A')) resumeLocomotion();
    };
    resumeLocomotion();
    let skin;
    model.traverse(o => { if (!skin && o.isSkinnedMesh) skin = o; });
    if (skin) skin.onBeforeRender = () => {
      const now = performance.now();
      if (now !== lastFrame) {
        mixer.update(Math.min((now - (lastFrame < 0 ? now : lastFrame)) / 1000, .05));
        lastFrame = now;
      }
    };
    return group;
  }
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
      e.group.userData.attack = () => { if (state === 'idle' && attack) play(attack, 'hit'); };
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
    get orcAvailable() { return !!orcGLTF; },
    loadOrc,
    orc: makeOrc,
    demon,
    foe,
    ally: () => { const c = make(mage, 1.5, {idle: 'Idle_A', run: 'Running_A'}); dress(c, {tint: 0x5f8dff, parts: ['Hat', 'Cape', 'Body'], beard: 0xffffff}); return c; },
    mage: make(mage, 1.7, hero),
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
