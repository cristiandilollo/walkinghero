// Personajes KayKit (CC0): héroes, enemigos y jefe del nivel 1.
export async function loadKayKit(THREE) {
  const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
  const [{GLTFLoader}, SkeletonUtils] = await Promise.all([
    import(base + 'loaders/GLTFLoader.js'), import(base + 'utils/SkeletonUtils.js')]);
  const loader = new GLTFLoader();
  const load = name => loader.loadAsync(new URL('./assets/heroes/' + name + '.glb', document.baseURI).href);
  const [general, movement, mage, ranger, barbarian, knight, ...skeletons] = await Promise.all(
    ['Rig_Medium_General', 'Rig_Medium_MovementBasic', 'Mage', 'Ranger', 'Barbarian', 'Knight', 'Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Rogue', 'Skeleton_Mage'].map(load));
  const clips = [...general.animations, ...movement.animations];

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
  return {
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
