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
  // Sendero de tierra, matas, arbustos, hongos y sierras al fondo.
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 160), mat(snow ? 0xc9d8ea : 0xb98a55));
  trail.rotation.x = -Math.PI / 2; trail.position.set(0, -.03, -32); trail.receiveShadow = true; group.add(trail);
  const tufts = [], bushes = [], caps = [], stems = [], hills = [], edges = [];
  for (let z = 16; z > -112; z -= 16) {
    for (let i = 0; i < 26; i++) tufts.push([(i % 2 ? 1 : -1) * (4.8 + rnd(i + 60) * 5), .15, z - rnd(i + 90) * 16, .6 + rnd(i) * .7]);
    for (let i = 0; i < 8; i++) {
      const s = i % 2 ? 1 : -1;
      bushes.push([s * (5.6 + rnd(i + 130) * 2), .35, z - i * 2, .5 + rnd(i + 7) * .45]);
      edges.push([s * (4.95 + rnd(i + 200) * .3), .05, z - i * 2 - 1, .12 + rnd(i + 210) * .14]);
    }
    for (let i = 0; i < 3; i++) { const x = (i % 2 ? 1 : -1) * 5.3, at = z - 3 - i * 5; stems.push([x, .18, at, 1]); caps.push([x, .42, at, 1]); }
    for (const s of [-1, 1]) hills.push([s * 24, -1, z - (s > 0 ? 6 : 0), 7 + rnd(s + 5) * 3]);
  }
  many(new THREE.ConeGeometry(.16, .45, 4), snow ? 0xaac4d8 : 0x3f9a34, tufts);
  many(new THREE.IcosahedronGeometry(.8, 1), snow ? 0xe6f0fa : 0x2f8a3c, bushes);
  many(new THREE.DodecahedronGeometry(1), snow ? 0xaebccd : 0x8d8f99, edges);
  many(new THREE.CylinderGeometry(.07, .1, .36, 6), 0xf3e6cc, stems);
  many(new THREE.SphereGeometry(.24, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xd9463b, caps);
  many(new THREE.ConeGeometry(1.4, 1.3, 7), snow ? 0x9fb6d0 : 0x3c7f5a, hills);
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
    group, snow,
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

// Obstáculos del bosque: tronco caído, rocas y tocón.
export function forestObstacles(THREE, logs) {
  const mat = color => new THREE.MeshStandardMaterial({color, roughness: .9, flatShading: true});
  const bark = mat(0x6b4226), wood = mat(0xd9a866), stone = mat(0x756b55), moss = mat(0x477d3d), earth = mat(0x806044);
  const ring = new THREE.RingGeometry(.82, 1, 32), ringMat = new THREE.MeshBasicMaterial({color: 0xffb020, transparent: true, opacity: .75, depthWrite: false});
  logs.forEach((log, i) => {
    const kit = new THREE.Group(), kind = i % 3;
    const add = (geo, m, x, y, z, sx = 1, sy = sx, sz = sx) => {
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; kit.add(o); return o;
    };
    if (kind === 0) {
      add(new THREE.CylinderGeometry(.33, .36, 1.8, 9), bark, 0, .34, 0).rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.25, .25, .04, 9), wood, s * .91, .34, 0).rotation.z = Math.PI / 2;
      add(new THREE.IcosahedronGeometry(.2, 0), moss, .25, .64, 0, 1.8, .5, 1.2);
    } else if (kind === 1) {
      const rock = new THREE.DodecahedronGeometry(1,1);
      add(rock, earth, -.34, .25, 0, .48, .3, .4);
      add(rock, stone, .34, .2, .08, .34, .24, .3);
      add(rock, earth, .05, .13, -.28, .28, .18, .24);
      for (const [x, z, rz] of [[-.72,.12,-.32],[.72,.08,.32],[-.38,-.42,-.55],[.4,-.4,.48]]) {
        const root = add(new THREE.CylinderGeometry(.07,.14,.9,7),bark,x,.16,z,.8,.75,.8);
        root.rotation.z=rz;
      }
      add(new THREE.IcosahedronGeometry(.2,1), moss, -.32, .48, 0, 1.4, .35, 1.1);
    } else {
      add(new THREE.CylinderGeometry(.4,.52,.62,8), bark, 0, .31, 0);
      add(new THREE.CylinderGeometry(.34,.34,.035,9), wood, 0, .63, 0);
      for (const x of [-.68,.68]) {
        const root=add(new THREE.CylinderGeometry(.07,.14,.8,7),bark,x,.13,.04,.8,.7,.8);
        root.rotation.z=x>0?-.62:.62;
      }
      add(new THREE.IcosahedronGeometry(.2,1),moss,.1,.65,.05,1.7,.35,1.1);
    }
    const width = [1.9, 1.6, 1.25][kind], r = add(ring, ringMat, 0, .07, 0, width * .65, width * .45, 1);
    r.rotation.x = -Math.PI / 2; r.castShadow = false;
    kit.visible = false; log.add(kit); log.userData.forest = kit; log.userData.forestW = width / 2 + .1; log.userData.forestD = [.58,.62,.56][kind]; log.userData.forestClearance = [.98,.9,.84][kind];
  });
}
