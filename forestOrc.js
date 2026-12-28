// WalkHero forest orc: lazy GLB loader and isolated animation controller.
export async function loadForestOrc(THREE) {
  const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
  const [{ GLTFLoader }, SkeletonUtils] = await Promise.all([
    import(base + 'loaders/GLTFLoader.js'),
    import(base + 'utils/SkeletonUtils.js')
  ]);
  const loader = new GLTFLoader();
  const url = new URL('./assets/chars/ogro_orco_bosque_v5.glb', import.meta.url).href;
  const gltf = await loader.loadAsync(url);
  const required = [
    'Idle_A', 'Walking_A', 'Running_A',
    'Melee_1H_Attack_Chop', 'Hit_A', 'Death_A'
  ];
  const clips = new Map((gltf.animations || []).map(clip => [clip.name, clip]));
  const missing = required.filter(name => !clips.has(name));
  if (!gltf.scene || missing.length) {
    throw new Error('GLB del orco incompleto: ' + (missing.join(', ') || 'escena vacía'));
  }

  // Keep the uploaded GLB root transform, UVs, mesh, texture and materials unchanged.
  return function createForestOrc() {
    const model = SkeletonUtils.clone(gltf.scene);
    model.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      object.frustumCulled = false;
    });

    const actor = new THREE.Group();
    actor.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    for (const name of required) actions[name] = mixer.clipAction(clips.get(name));

    let activeName = '';
    let activeAction = null;
    let locked = false;
    let locomotion = 'walk';
    let nextAttackAt = 0;

    function playLoop(name) {
      const next = actions[name];
      if (!next || (activeAction === next && !locked)) return;
      if (activeAction && activeAction !== next) activeAction.fadeOut(0.12);
      next.reset();
      next.enabled = true;
      next.setLoop(THREE.LoopRepeat, Infinity);
      next.clampWhenFinished = false;
      next.fadeIn(0.12).play();
      activeAction = next;
      activeName = name;
      locked = false;
    }

    function resumeLocomotion() {
      playLoop(locomotion === 'run' ? 'Running_A' : 'Walking_A');
    }

    function playOnce(name, interrupt = false) {
      const next = actions[name];
      if (!next || activeName === 'Death_A' || (locked && !interrupt)) return false;
      if (activeAction && activeAction !== next) activeAction.fadeOut(0.08);
      next.reset();
      next.enabled = true;
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
      next.fadeIn(0.08).play();
      activeAction = next;
      activeName = name;
      locked = true;
      return true;
    }

    mixer.addEventListener('finished', event => {
      if (event.action !== activeAction || !locked) return;
      if (activeName !== 'Death_A') resumeLocomotion();
    });

    actor.userData.isForestOrc = true;
    actor.userData.move = 'patrol';
    actor.userData.updateAnimation = dt => {
      if (Number.isFinite(dt) && dt > 0) mixer.update(Math.min(dt, 0.05));
    };
    actor.userData.setLocomotion = kind => {
      locomotion = kind === 'run' ? 'run' : 'walk';
      if (!locked) resumeLocomotion();
    };
    actor.userData.attack = () => {
      const now = performance.now();
      if (now < nextAttackAt) return false;
      const started = playOnce('Melee_1H_Attack_Chop');
      if (started) nextAttackAt = now + 1650;
      return started;
    };
    actor.userData.react = what => {
      if (what === 'die') playOnce('Death_A', true);
      else if (what === 'hit') playOnce('Hit_A', true);
      else if (what === 'revive' && activeName === 'Death_A') {
        locked = false;
        resumeLocomotion();
      }
    };
    actor.userData.animationName = () => activeName;
    resumeLocomotion();
    return actor;
  };
}
