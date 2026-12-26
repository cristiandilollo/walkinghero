// Personajes KayKit (CC0): héroes, enemigos y jefe del nivel 1.
export async function loadKayKit(THREE) {
  const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
  const [{GLTFLoader}, SkeletonUtils] = await Promise.all([
    import(base + 'loaders/GLTFLoader.js'), import(base + 'utils/SkeletonUtils.js')]);
  const loader = new GLTFLoader();
  const load = name => loader.loadAsync(new URL('./assets/heroes/' + name + '.glb', document.baseURI).href);
  const [general, movement, mage, ranger, barbarian, rogue] = await Promise.all(
    ['Rig_Medium_General', 'Rig_Medium_MovementBasic', 'Mage', 'Ranger', 'Barbarian', 'Rogue_Hooded'].map(load));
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
  const hero = {idle: 'Idle_A', walk: 'Walking_A', run: 'Running_A', jump: 'Jump_Idle'};
  return {
    mage: make(mage, 1.7, hero),
    ranger: make(ranger, 1.65, hero),
    boss: () => { const b = make(barbarian, 2.3, {idle: 'Idle_B'}); b.tick(); return b.group; },
    enemy: i => {
      const e = make(rogue, 1.25, {idle: i % 2 ? 'Idle_A' : 'Idle_B'}); e.tick(); return e.group;
    }
  };
}
