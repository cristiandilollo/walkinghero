// Bosque con KayKit Forest Nature Pack (CC0).
export async function loadForestPack(THREE, worlds, logs) {
  const {GLTFLoader} = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  const names = ['Tree_1_A', 'Tree_2_A', 'Tree_3_A', 'Tree_4_A', 'Tree_Bare_1_A', 'Bush_1_A', 'Bush_2_A', 'Grass_1_A', 'Grass_2_A', 'Rock_1_A', 'Rock_2_A', 'Rock_3_A'];
  const models = {};
  await Promise.all(names.map(async n => {
    const g = (await loader.loadAsync(new URL(`./assets/forest/${n}_Color1.gltf`, document.baseURI).href)).scene;
    g.updateMatrixWorld(true); models[n] = g;
  }));
  const rnd = i => { const v = Math.sin(i * 57.3) * 43758.5; return v - Math.floor(v); };
  const snowy = new Map();
  function withSnow(material) {
    if (!snowy.has(material)) {
      const m = material.clone();
      m.onBeforeCompile = sh => {
        sh.vertexShader = 'varying float vUp;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nmat4 wm = modelMatrix;\n#ifdef USE_INSTANCING\nwm = wm * instanceMatrix;\n#endif\nvUp = normalize(mat3(wm) * objectNormal).y;');
        sh.fragmentShader = 'varying float vUp;\n' + sh.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .94, 1.), max(.2, smoothstep(.1, .65, vUp)));');
      };
      m.customProgramCacheKey = () => 'snow'; snowy.set(material, m);
    }
    return snowy.get(material);
  }
  // nombre, cantidad cada 16 m, x mínima, x variable, altura mínima, altura variable
  const layout = [['Tree_1_A', 2, 8.2, 5, 3.6, 2], ['Tree_2_A', 2, 8.2, 5, 3.2, 2], ['Tree_3_A', 1, 8.5, 5, 3.8, 2], ['Tree_4_A', 1, 8.5, 5, 3.4, 2],
    ['Tree_Bare_1_A', 1, 8.8, 5, 3, 1], ['Bush_1_A', 3, 6.6, 2, .6, .6], ['Bush_2_A', 3, 6.8, 2, .5, .5],
    ['Grass_1_A', 12, 5.8, 3, .3, .3], ['Grass_2_A', 12, 5.8, 3, .25, .3], ['Rock_1_A', 1, 6.6, 2, .3, .5], ['Rock_3_A', 1, 6.8, 2, .3, .6]];
  const dummy = new THREE.Object3D();
  for (const {group, snow} of worlds) {
    for (const child of [...group.children]) if (child.isInstancedMesh) group.remove(child);
    layout.forEach(([name, count, x0, dx, h0, dh], n) => {
      const model = models[name], box = new THREE.Box3().setFromObject(model), tall = box.max.y - box.min.y || 1;
      const list = [];
      for (let z = 32; z > -112; z -= 16) for (let i = 0; i < count; i++) {
        const s = i + n * 31; // mismo patrón en cada tramo
        dummy.position.set((i % 2 === n % 2 ? 1 : -1) * (x0 + rnd(s + 1) * dx), 0, z - rnd(s + 2) * 16);
        dummy.rotation.set(0, rnd(s + 3) * 6.3, 0); dummy.scale.setScalar((h0 + rnd(s + 4) * dh) / tall); dummy.updateMatrix();
        list.push(dummy.matrix.clone());
      }
      model.traverse(o => {
        if (!o.isMesh) return;
        const mesh = new THREE.InstancedMesh(o.geometry, snow ? withSnow(o.material) : o.material, list.length);
        list.forEach((m, k) => mesh.setMatrixAt(k, m.clone().multiply(o.matrixWorld)));
        mesh.castShadow = name.startsWith('Tree'); mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh);
      });
    });
  }
  // Obstáculos: tronco seco caído, roca grande y par de rocas.
  function fit(name, width, maxHeight, lying) {
    const inner = new THREE.Group(), copy = models[name].clone(); inner.add(copy);
    if (lying) copy.rotation.z = Math.PI / 2;
    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const s = width / size.x, sy = Math.min(s, maxHeight / size.y), holder = new THREE.Group();
    inner.position.set(-c.x, -box.min.y, -c.z); holder.add(inner); holder.scale.set(s, sy, Math.min(s, 1 / size.z));
    holder.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    return holder;
  }
  logs.forEach((log, i) => {
    const kit = log.userData.forest; if (!kit) return;
    const ring = kit.children[kit.children.length - 1];
    kit.clear(); kit.add(ring);
    if (i % 3 === 0) {
      // Tronco caído original, apoyado en el suelo del sendero.
      kit.add(fit('Tree_Bare_1_A', 1.9, .75, true));
    } else if (i % 3 === 1) {
      // Grupo irregular de piedras pequeñas: se evita el bloque monolítico de Rock_2_A.
      const stones = [
        ['Rock_1_A', .82, .58, -.43, 0],
        ['Rock_3_A', .72, .52, .35, .08],
        ['Rock_1_A', .48, .38, .02, -.23]
      ];
      for (const [name,width,height,x,z] of stones) {
        const rock = fit(name,width,height);
        rock.position.set(x,0,z);
        rock.rotation.y = x * 1.7;
        kit.add(rock);
      }
      const moss = fit('Bush_1_A', .88, .3);
      moss.position.set(0,.02,.05);
      kit.add(moss);
    } else {
      for (const x of [-.34, .34]) {
        const r = fit('Rock_1_A', .75, .75);
        r.position.x = x; kit.add(r);
      }
      const moss = fit('Grass_2_A', .62, .22);
      moss.position.set(0,.02,.08);kit.add(moss);
    }
  });
}
