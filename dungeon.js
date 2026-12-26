// Escenario del nivel 1 con KayKit Dungeon (CC0). Patrón que se repite cada 16 m.
export async function loadDungeon(THREE, district, makeGlow) {
  const {GLTFLoader} = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  const names = ['wall', 'wallDecorationA', 'pillar', 'torchWall', 'banner', 'barrel', 'crate', 'floorDecoration_tilesLarge'];
  const models = await Promise.all(names.map(n =>
    loader.loadAsync(new URL(`./assets/dungeon/${n}.gltf.glb`, document.baseURI).href)));
  const places = Object.fromEntries(names.map(n => [n, []]));
  const dummy = new THREE.Object3D(), flames = [];
  const put = (name, x, y, z, ry = 0, sx = 1, sz = sx) => {
    dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sx, sz);
    dummy.updateMatrix(); places[name].push(dummy.matrix.clone());
  };
  for (let z = 16; z > -96; z -= 16) {
    for (const side of [-1, 1]) {
      const inward = -side * Math.PI / 2;
      for (let k = 0; k < 4; k++) put(k === 2 ? 'wallDecorationA' : 'wall', side * 7, 0, z - k * 4, inward);
      put('pillar', side * 6.3, 0, z + 2, 0, 1.1);
      put('torchWall', side * 6.2, 2.2, z - 2, inward);
      put('banner', side * 6.1, 3.7, z - 10, inward);
      put('barrel', side * 5.6, .45, z - 4.5, 0, 1.1);
      put('barrel', side * 5.7, .45, z - 5.6, 1, 1);
      put('crate', side * 5.6, .55, z - 13, side * .4);
      const flame = makeGlow(0xff9a3c, 1.6, district);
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
    const light = new THREE.PointLight(0xff8a30, 14, 11, 2);
    light.position.set(x, 3, z); district.add(light);
  }
  return (now, heroZ) => {
    district.position.z = Math.floor(heroZ / 16) * 16;
    flames.forEach((f, i) => f.scale.setScalar(1.6 + Math.sin(now * .011 + i * 2) * .18));
  };
}
