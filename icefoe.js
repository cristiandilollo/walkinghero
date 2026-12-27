// Demonio de hielo (modelo de Quaternius recoloreado), animado por código.
export async function loadIceFoe(THREE, path = 'heroes/DemonioHielo', skin = null, height = 1.2, move = 'ice') {
  const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
  const [{GLTFLoader}, SkeletonUtils] = await Promise.all([import(base + 'loaders/GLTFLoader.js'), import(base + 'utils/SkeletonUtils.js')]);
  const file = await new GLTFLoader().loadAsync(new URL(`./assets/${path}.glb`, document.baseURI).href);
  const map = skin && await new THREE.TextureLoader().loadAsync(new URL(`./assets/monsters/${skin}.jpg`, document.baseURI).href);
  if (map) { map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; }
  const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
  return () => {
    const model = SkeletonUtils.clone(file.scene), root = new THREE.Group(), group = new THREE.Group();
    model.updateMatrixWorld(true);
    const headY = model.getObjectByName('Head')?.getWorldPosition(new THREE.Vector3()).y;
    model.scale.multiplyScalar(height * .78 / (headY || height * .78)); root.add(model); group.add(root);
    let mesh;
    model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.isSkinnedMesh) mesh ||= o; if (map) { o.material = o.material.clone(); o.material.map = map; } } });
    const bone = n => model.getObjectByName(n), bones = {};
    for (const n of ['upperarm_l', 'upperarm_r', 'thigh_l', 'thigh_r', 'spine_02', 'Head']) { const b = bone(n); if (b) bones[n] = [b, b.quaternion.clone()]; }
    const q = new THREE.Quaternion(), world = new THREE.Quaternion(), parent = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();
    // Gira un hueso en coordenadas del personaje, sin depender de sus ejes propios.
    const turn = (name, rotation) => {
      const [o] = bones[name]; group.getWorldQuaternion(world); o.parent.getWorldQuaternion(parent); parent.premultiply(world.invert());
      o.quaternion.premultiply(parent).premultiply(rotation).premultiply(parent.invert()); o.updateMatrixWorld(true);
    };
    const aim = (arm, hand, dir) => {
      if (!bones[arm] || !bone(hand)) return;
      group.updateWorldMatrix(true, true); bones[arm][0].getWorldPosition(a); bone(hand).getWorldPosition(b);
      group.worldToLocal(a); group.worldToLocal(b); turn(arm, q.setFromUnitVectors(b.sub(a).normalize(), dir));
    };
    const X = new THREE.Vector3(1, 0, 0), clock = () => performance.now() / 1000;
    let dead = 0, hit = -9;
    function pose() {
      const t = clock() + group.id, step = Math.sin(t * 4);
      for (const [o, rest] of Object.values(bones)) o.quaternion.copy(rest);
      group.updateWorldMatrix(true, true);
      const side = Math.sign(bone('hand_l')?.getWorldPosition(a).applyMatrix4(group.matrixWorld.clone().invert()).x || 1);
      const swing = Math.max(0, Math.sin(t * 2)) ** 3; // golpe de maza
      aim('upperarm_l', 'hand_l', V(side * .45, -1, .15 + step * .2));
      aim('upperarm_r', 'hand_r', V(-side * .45, -1 + swing * 2, .15 + swing * .7));
      for (const [n, s] of [['thigh_l', 1], ['thigh_r', -1]]) if (bones[n]) turn(n, q.setFromAxisAngle(X, step * s * .3));
      root.position.y = Math.abs(step) * .05;
      root.rotation.x = dead ? -Math.min(1, (clock() - dead) * 2.5) * 1.45 : clock() - hit < .25 ? -.3 : 0;
    }
    let last = 0;
    if (mesh) mesh.onBeforeRender = () => { const now = performance.now(); if (now !== last) { last = now; pose(); } };
    group.userData.move = move;
    group.userData.react = what => { if (what === 'die') dead = clock(); else if (what === 'hit') hit = clock(); else dead = 0; };
    return group;
  };
}
