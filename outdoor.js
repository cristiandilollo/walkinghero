// Niveles 3 a 5 al aire libre: nieve y pradera. Patrón que se repite cada 16 m.
export function makeOutdoor(THREE, scene, snow) {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const rnd = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
  const mat = color => new THREE.MeshStandardMaterial({color, roughness: .9, flatShading: true});
  const dummy = new THREE.Object3D();
  function many(geo, color, list) {
    const mesh = new THREE.InstancedMesh(geo, mat(color), list.length);
    list.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y, z); dummy.scale.setScalar(s); dummy.rotation.y = i; dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh);
  }
  const trees = [], rocks = [], flowers = [];
  for (let z = 16; z > -112; z -= 16) for (let k = 0; k < 10; k++) {
    const side = k % 2 ? 1 : -1, r = rnd(k + 1);
    trees.push([side * (6.6 + rnd(k + 20) * 7), 0, z - k * 1.6, .8 + r * .7]);
    if (k < 4) rocks.push([side * (5.3 + r), .15, z - k * 4 - 2, .3 + rnd(k + 40) * .4]);
    for (let n = 0; n < 3; n++) flowers.push([side * (3.4 + rnd(k * 3 + n) * 2.4), .1, z - rnd(k * 7 + n) * 16, .09]);
  }
  const lift = y => trees.map(([x, , z, s]) => [x, y * s, z, s]);
  many(new THREE.CylinderGeometry(.18, .28, 1.4, 6), 0x7a4a2a, lift(.7));
  if (snow) {
    many(new THREE.ConeGeometry(1.25, 1.9, 7), 0x2f6b5a, lift(1.9));
    many(new THREE.ConeGeometry(.95, 1.6, 7), 0x3d7f6a, lift(2.8));
    many(new THREE.ConeGeometry(.62, 1.1, 7), 0xf2f8ff, lift(3.6));
    many(new THREE.DodecahedronGeometry(1), 0xdfeaf5, rocks);
  } else {
    many(new THREE.IcosahedronGeometry(1.15, 0), 0x4fae3f, lift(2.2));
    many(new THREE.IcosahedronGeometry(.75, 0), 0x74c94a, lift(3.2));
    many(new THREE.DodecahedronGeometry(1), 0x9a9da8, rocks);
    many(new THREE.OctahedronGeometry(1), 0xffd23f, flowers.filter((_, i) => i % 2));
    many(new THREE.OctahedronGeometry(1), 0xff6f91, flowers.filter((_, i) => !(i % 2)));
  }
  let flakes;
  if (snow) {
    const pos = new Float32Array(1500);
    for (let i = 0; i < 1500; i++) pos[i] = i % 3 === 1 ? rnd(i) * 8 : (rnd(i) - .5) * 24;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    flakes = new THREE.Points(geo, new THREE.PointsMaterial({color: 0xffffff, size: .09, transparent: true, depthWrite: false}));
    flakes.frustumCulled = false; scene.add(flakes); flakes.visible = false;
  }
  let began = 0;
  return {
    show(on, scenery = true) { group.visible = on && scenery; if (flakes) flakes.visible = on; began = 0; },
    tick(now, dt, heroZ) {
      group.position.z = Math.floor(heroZ / 16) * 16;
      if (!flakes) return;
      began ||= now;
      flakes.material.opacity = Math.min(1, (now - began) / 6000); // empieza a nevar de a poco
      flakes.position.z = heroZ - 4;
      const p = flakes.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - dt * (1 + (i % 5) * .2); if (y < 0) y += 8;
        p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(now * .001 + i) * dt * .3);
      }
      p.needsUpdate = true;
    }
  };
}
