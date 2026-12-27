// Escenario del nivel 1 con KayKit Dungeon (CC0). Patrón que se repite cada 16 m.
export async function loadDungeon(THREE, district, makeGlow, crypt = false) {
  const {GLTFLoader} = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  const names = ['wall', 'wallDecorationA', 'pillar', 'torchWall', 'banner', 'barrel', 'crate', 'floorDecoration_tilesLarge', 'wall_broken'];
  const alt = crypt ? {pillar: 'pillar_broken', barrel: 'barrelDark', crate: 'crateDark'} : {};
  const fire = crypt ? 0x4dff8a : 0xff9a3c;
  const models = await Promise.all(names.map(n =>
    loader.loadAsync(new URL(`./assets/dungeon/${alt[n] || n}.gltf.glb`, document.baseURI).href)));
  const places = Object.fromEntries(names.map(n => [n, []]));
  const dummy = new THREE.Object3D(), flames = [];
  const put = (name, x, y, z, ry = 0, sx = 1, sz = sx) => {
    dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sx, sz);
    dummy.updateMatrix(); places[name].push(dummy.matrix.clone());
  };
  // Decoración lateral: se mantienen aproximadamente 30% de cajas y barriles.
  for (let row = 0, z = 32; z > -96; z -= 16, row++) {
    for (const side of [-1, 1]) {
      const inward = -side * Math.PI / 2;
      for (let k = 0; k < 4; k++) put(crypt && k % 2 ? 'wall_broken' : k === 2 ? 'wallDecorationA' : 'wall', side * 7, 0, z - k * 4, inward);
      put('pillar', side * 6.3, 0, z + 2, 0, 1.1);
      put('torchWall', side * 6.2, 2.2, z - 2, inward);
      if (!crypt) put('banner', side * 6.1, 3.7, z - 10, inward);
      if ([0, 3, 6].includes(row)) put('barrel', side * 5.6, .45, z - 4.5, 0, 1.1);
      if ([1, 4].includes(row)) put('barrel', side * 5.7, .45, z - 5.6, 1, 1);
      if ([2, 5].includes(row)) put('crate', side * 5.6, .55, z - 13, side * .4);
      const flame = makeGlow(fire, 1.6, district);
      flame.position.set(side * 5.65, 3.2, z - 2); flames.push(flame);
    }
    for (const x of [-3.12, 3.12]) for (const dz of [0, 8])
      put('floorDecoration_tilesLarge', x, -.03, z - dz, 0, 1.08, 1.39);
  }
  district.clear();
  models.forEach((gltf, i) => {
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const list = places[names[i]], mesh = new THREE.InstancedMesh(o.geometry, o.material, list.length);
      list.forEach((m, k) => mesh.setMatrixAt(k, m.clone().multiply(o.matrixWorld)));
      mesh.receiveShadow = true; mesh.castShadow = names[i] !== 'wall'; mesh.frustumCulled = false;
      district.add(mesh);
    });
  });
  flames.forEach(f => district.add(f));
  for (const z of [-2, -18, -34]) for (const x of [-5, 5]) {
    const light = new THREE.PointLight(fire, 14, 11, 2);
    light.position.set(x, 3, z); district.add(light);
  }
  return (now, heroZ) => {
    district.position.z = Math.floor(heroZ / 16) * 16;
    flames.forEach((f, i) => f.scale.setScalar(1.6 + Math.sin(now * .011 + i * 2) * .18));
  };
}

// Obstáculos claros: cajas, barril acostado y pinchos, con un aro de aviso.
export async function loadObstacles(THREE, logs) {
  const {GLTFLoader} = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  const [crate, barrel, brokenPillar] = await Promise.all(['crate', 'barrel', 'pillar_broken'].map(n =>
    loader.loadAsync(new URL(`./assets/dungeon/${n}.gltf.glb`, document.baseURI).href).then(g => g.scene)));
  const ringGeo = new THREE.RingGeometry(.82, 1, 32);
  const ringMat = new THREE.MeshBasicMaterial({color: 0xffb020, transparent: true, opacity: .7, depthWrite: false});
  function fit(parts, width) {
    const inner = new THREE.Group(); inner.add(...parts); inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner), s = width / (box.max.x - box.min.x), c = box.getCenter(new THREE.Vector3());
    inner.scale.setScalar(s); inner.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    inner.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    return inner;
  }
  logs.forEach((log, i) => {
    let parts, width;
    if (i % 3 === 0) {
      parts = [-.56, .56].map(x => { const c = crate.clone(); c.position.x = x; return c; }); width = 1.6;
    } else if (i % 3 === 1) {
      const b = barrel.clone(); b.rotation.z = Math.PI / 2; parts = [b]; width = 1.4;
    } else {
      const fallenPillar = brokenPillar.clone();
      fallenPillar.rotation.z = Math.PI / 2;
      parts = [fallenPillar]; width = 1.5;
    }
    const kit = new THREE.Group(), ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = .06; ring.scale.set(width * .68, width * .45, 1);
    kit.add(fit(parts, width), ring); log.add(kit);
    log.userData.kit = kit; log.userData.kitW = width / 2 + .12; log.userData.kitD = [.62,.58,.62][i%3]; log.userData.kitClearance = [1.18,.92,.95][i%3];
  });
}
