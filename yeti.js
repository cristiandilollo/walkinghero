// Yetis: usan assets/heroes/Yeti.glb (o .gltf) si está; si no, uno procedural.
export async function loadYetis(THREE) {
  let file = null;
  try {
    const {GLTFLoader} = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
    for (const ext of ['glb', 'gltf']) {
      file = await new GLTFLoader().loadAsync(new URL('./assets/heroes/Yeti.' + ext, document.baseURI).href).catch(() => null);
      if (file) break;
    }
  } catch {}
  const mat = color => new THREE.MeshStandardMaterial({color, roughness: .85});
  const fur = mat(0xf4f8ff), shade = mat(0xcfe0f5), skin = mat(0x6fa8d6), dark = mat(0x1d2a44), horn = mat(0xd9c7a0);
  const ball = new THREE.IcosahedronGeometry(1, 3);
  function part(parent, material, x, y, z, sx, sy = sx, sz = sx, geo = ball) {
    const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m;
  }
  function procedural() {
    const root = new THREE.Group(), arms = [];
    const body = part(root, fur, 0, .95, 0, .62, .72, .5);
    part(root, shade, 0, .85, .3, .42, .5, .25);
    part(root, fur, 0, 1.7, .08, .42, .38, .38);
    part(root, skin, 0, 1.65, .38, .29, .25, .14);
    part(root, dark, 0, 1.53, .5, .14, .06, .05);
    for (const s of [-1, 1]) {
      part(root, dark, s * .11, 1.73, .5, .05);
      part(root, fur, s * .13, 1.83, .46, .15, .06, .08);
      part(root, horn, s * .34, 2.02, .05, .09, .34, .09, new THREE.ConeGeometry(1, 1, 8)).rotation.z = -s * .6;
      part(root, fur, s * .28, .3, 0, .24, .34, .27); part(root, skin, s * .28, .07, .12, .22, .1, .3);
      const arm = new THREE.Group(); arm.position.set(s * .62, 1.35, 0); root.add(arm); arms.push(arm);
      part(arm, fur, s * .08, -.32, 0, .22, .46, .22); part(arm, skin, s * .1, -.78, .03, .19);
    }
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4, y = 1 - i / 22, r = Math.sqrt(Math.max(0, 1 - y * y));
      const tuft = part(body, fur, Math.cos(a) * r, y, Math.sin(a) * r, .16, .34, .16, new THREE.ConeGeometry(1, 1, 5)); tuft.rotation.x = Math.PI;
    }
    return {root, pose(t, since, dead) {
      body.scale.y = .72 + Math.sin(t * 2) * .015;
      const throwing = since < .6 ? Math.sin(since / .6 * Math.PI) : 0;
      arms.forEach((a, i) => { a.rotation.x = -throwing * 2.6 + Math.sin(t * 2 + i) * .06; });
      root.rotation.x = -Math.min(1, dead * 2.5) * 1.45;
    }};
  }
  function fromFile() {
    return import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js').then(SkeletonUtils => () => {
      const root = new THREE.Group(), model = SkeletonUtils.clone(file.scene);
      const box = new THREE.Box3().setFromObject(model); model.scale.multiplyScalar(2.1 / (box.max.y - box.min.y || 2.1)); root.add(model);
      model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      const mixer = new THREE.AnimationMixer(model);
      const find = re => { const c = file.animations.find(a => re.test(a.name)); return c && mixer.clipAction(c); };
      const acts = {idle: find(/idle/i), attack: find(/punch|attack|weapon|bite/i), die: find(/death/i), hit: find(/hit/i)};
      let now = null, last = 0;
      const play = name => {
        if (now === name || !acts[name]) return; now = name; mixer.stopAllAction();
        acts[name].reset().setLoop(name === 'idle' ? THREE.LoopRepeat : THREE.LoopOnce); acts[name].clampWhenFinished = true; acts[name].play();
      };
      return {root, pose(t, since, dead, hitSince) {
        play(dead ? 'die' : since < .7 ? 'attack' : hitSince < .5 ? 'hit' : 'idle');
        mixer.update(Math.min(.05, t - last)); last = t;
      }};
    });
  }
  const build = file ? await fromFile() : procedural;
  return () => {
    const y = build(), group = new THREE.Group(); group.add(y.root);
    let dead = 0, thrown = -9, hit = -9;
    const clock = () => performance.now() / 1000;
    group.userData.move = 'yeti';
    group.userData.react = what => {
      if (what === 'die') dead = clock(); else if (what === 'hit') hit = clock(); else dead = 0;
    };
    group.userData.throw = () => { thrown = clock(); };
    group.userData.update = () => { const t = clock(); y.pose(t, t - thrown, dead ? t - dead + .001 : 0, t - hit); };
    return group;
  };
}
