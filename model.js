// Each drawing uses its own calibration from the HDB block-plan scale.
function buildFlat(scene, plan) {
  const k = plan.unitsPerMetre,
    root = new THREE.Group(),
    shell = new THREE.Group(),
    fittings = new THREE.Group();
  scene.add(root);
  root.scale.setScalar(1 / k);
  root.add(shell, fittings);
  const leaves = [],
    blockers = [],
    floors = [],
    materials = new Map(),
    cube = new THREE.BoxGeometry(),
    trim = "#816349",
    ivory = "#fff7e6",
    oak = "#d7a577",
    steel = "#697779",
    dark = "#41454a";
  let parent = root;
  function mat(color) {
    if (typeof color !== "string") return color;
    if (!materials.has(color))
      materials.set(
        color,
        new THREE.MeshStandardMaterial({ color, roughness: 0.82 }),
      );
    return materials.get(color);
  }
  function mesh(geo, color, x, h, z) {
    const obj = new THREE.Mesh(geo, mat(color));
    obj.position.set(x, h, z);
    obj.receiveShadow = true;
    obj.castShadow = true;
    parent.add(obj);
    return obj;
  }
  // Local x,z measure along the floor. Heights are metres.
  function box(x, z, w, d, y, h, color, r = 0) {
    const obj = mesh(
      r ? new RoundedBoxGeometry(w, h * k, d, 2, r) : cube,
      color,
      x + w / 2,
      (y + h / 2) * k,
      z + d / 2,
    );
    if (!r) obj.scale.set(w, h * k, d);
    return obj;
  }
  function disk(x, z, r, y, h, color) {
    return mesh(
      new THREE.CylinderGeometry(r, r, h * k, 24),
      color,
      x,
      (y + h / 2) * k,
      z,
    );
  }
  function local(x, z, a, fn) {
    const prev = parent;
    parent = new THREE.Group();
    prev.add(parent);
    parent.position.set(x, 0, z);
    parent.rotation.y = (-a * Math.PI) / 180;
    fn();
    parent = prev;
  }
  function obstacle(obj, moving = false) {
    obj.updateWorldMatrix(true, false);
    blockers.push([new THREE.Box3().setFromObject(obj), moving]);
    return obj;
  }
  function points(path) {
    let x = 0,
      z = 0;
    const pts = [];
    for (const [, cmd, u, v] of path.matchAll(/([MHVZ])(-?\d+)?\s*(-?\d+)?/g)) {
      if (cmd === "M" || cmd === "H") x = +u;
      if (cmd === "M") z = +v;
      if (cmd === "V") z = +u;
      if (cmd !== "Z") pts.push([x, z, cmd]);
    }
    return pts;
  }
  function surface(pts, style) {
    const shape = new THREE.Shape(
      pts.map(([x, z]) => new THREE.Vector2(x, -z)),
    );
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16 * k,
      bevelEnabled: false,
    });
    const obj = mesh(geo, style, 0, (-0.16 + floors.length * 0.0006) * k, 0);
    obj.rotation.x = -Math.PI / 2;
    obj.castShadow = false;
    floors.push(pts);
  }

  const finishes = createFinishes(k);
  const ctx = {
    root,
    shell,
    fittings,
    k,
    leaves,
    floors,
    blockers,
    box,
    mesh,
    disk,
    obstacle,
    local,
    points,
    surface,
    mat,
    ivory,
    trim,
    steel,
    oak,
    finishes,
    setParent: (group) => {
      parent = group;
    },
  };
  const architecture = buildShell(ctx, plan);
  buildFurniture(ctx, plan);
  preparePalette(fittings, plan);
  // Tag the complete assembly, including unpainted details like book pages.
  const zones = walkZones(plan.id);
  root.updateMatrixWorld(true);
  for (const part of fittings.children) {
    const center = new THREE.Box3()
      .setFromObject(part)
      .getCenter(new THREE.Vector3())
      .multiplyScalar(k);
    let owner;
    part.traverse((o) => {
      owner ||= o.material?.userData.paintId
        ?.split(" / ")
        .slice(0, -1)
        .join(" / ");
    });
    owner ||= zones.find(
      ([, x, z, u, v]) =>
        center.x >= x && center.x <= u && center.z >= z && center.z <= v,
    )?.[0];
    part.traverse((o) => (o.userData.owner = owner));
  }
  const refreshShade = contactShading(root);
  // Batch only static opaque parts; doors and the walk-only ceiling switch
  // independently. Preserve local boxes for shading and camera framing.
  const independent = new Set([...leaves, architecture.ceiling]);
  for (const group of [shell, fittings]) batchGeometry(group, independent);
  const isolate = roomIsolation(ctx, architecture);
  return {
    root,
    shell,
    fittings,
    blockers,
    floors,
    leaves,
    ...architecture,
    refreshShade,
    isolate,
  };
}

function batchGeometry(group, independent) {
  group.updateWorldMatrix(true, true);
  const toLocal = group.matrixWorld.clone().invert();
  const batches = new Map();
  function collect(o) {
    if (o.userData.dynamic || independent.has(o) || !o.visible) return;
    if (
      o.isMesh &&
      !o.isInstancedMesh &&
      !Array.isArray(o.material) &&
      !o.material.transparent &&
      o.geometry.attributes.normal &&
      o.geometry.attributes.uv
    ) {
      const key = [
        o.userData.owner,
        o.material.id,
        o.castShadow,
        o.receiveShadow,
        o.renderOrder,
      ].join(":");
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(o);
    }
    o.children.forEach(collect);
  }
  collect(group);
  for (const parts of batches.values()) {
    if (parts.length < 3) continue;
    const count = parts.reduce(
      (s, p) => s + p.geometry.attributes.position.count,
      0,
    );
    const triangles = parts.reduce(
      (s, p) =>
        s + (p.geometry.index?.count ?? p.geometry.attributes.position.count),
      0,
    );
    const positions = new Float32Array(3 * count),
      normals = new Float32Array(3 * count),
      uvs = new Float32Array(2 * count),
      indices =
        count > 65535 ? new Uint32Array(triangles) : new Uint16Array(triangles);
    const point = new THREE.Vector3(),
      transform = new THREE.Matrix4(),
      normalMatrix = new THREE.Matrix3();
    const boxes = [];
    let vertex = 0,
      index = 0;
    for (const part of parts) {
      const g = part.geometry,
        { position, normal, uv } = g.attributes;
      transform.multiplyMatrices(toLocal, part.matrixWorld);
      normalMatrix.getNormalMatrix(transform);
      if (!g.boundingBox) g.computeBoundingBox();
      boxes.push(g.boundingBox.clone().applyMatrix4(transform));
      for (let i = 0; i < position.count; i++) {
        point
          .fromBufferAttribute(position, i)
          .applyMatrix4(transform)
          .toArray(positions, 3 * (vertex + i));
        point
          .fromBufferAttribute(normal, i)
          .applyNormalMatrix(normalMatrix)
          .toArray(normals, 3 * (vertex + i));
        uvs[2 * (vertex + i)] = uv.getX(i);
        uvs[2 * (vertex + i) + 1] = uv.getY(i);
      }
      const size = g.index?.count ?? position.count;
      for (let i = 0; i < size; i++)
        indices[index++] = vertex + (g.index ? g.index.getX(i) : i);
      vertex += position.count;
      part.removeFromParent();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    const first = parts[0],
      merged = new THREE.Mesh(geo, first.material);
    merged.userData.boxes = boxes;
    merged.userData.owner = first.userData.owner;
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    merged.renderOrder = first.renderOrder;
    group.add(merged);
  }
}
// For a room view, build a closed slab and cap each cropped wall segment.
// Clipping the entire flat with camera planes would leave open mesh edges.
function roomIsolation(ctx, architecture) {
  const { root, k, shell, fittings, box, finishes, setParent } = ctx;
  const { walls, bays, cap, plaster, ceiling } = architecture;
  const fullBase = root.children.filter(
    (o) =>
      o !== shell &&
      o !== fittings &&
      o !== ceiling &&
      o !== fittings.userData.fixed,
  );
  const cache = new Map();
  function makeRoom(room) {
    const group = new THREE.Group();
    root.add(group);
    setParent(group);
    const [a, b, c, d] = room.bounds;
    const wet = /bath|kitchen|yard|shelter|balcony|patio/i.test(room.name);
    const material = finishes.floor(
      wet ? "tile" : plan.id === 1 || plan.id === 3 ? "concrete" : "wood",
    );
    const pad = 12;
    const w = c - a + 2 * pad,
      h = d - b + 2 * pad;
    box(a - pad, b - pad, w, h, -0.35, 0.18, "#92694b", 2).castShadow = false;
    box(a - pad, b - pad, w, h, -0.25, 0.245, "#cca77c", 1.5).castShadow =
      false;
    const floor = box(
      a - pad + 1,
      b - pad + 1,
      w - 2,
      h - 2,
      -0.03,
      0.035,
      material,
    );
    floor.castShadow = false;
    floor.geometry = floor.geometry.clone();
    const uv = floor.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
    for (const [x, z, width, depth] of walls) {
      const u = Math.max(a - pad, x),
        v = Math.max(b - pad, z);
      const dx = Math.min(x + width, c + pad) - u,
        dz = Math.min(z + depth, d + pad) - v;
      if (
        dx < 2 ||
        dz < 2 ||
        x >= c + 2 ||
        z >= d + 2 ||
        x + width <= a - 2 ||
        z + depth <= b - 2
      )
        continue;
      box(u, v, dx, dz, 0, 1.027, plaster);
      box(u - 0.1, v - 0.1, dx + 0.2, dz + 0.2, 1.027, 0.016, cap);
      box(u - 0.6, v - 0.6, dx + 1.2, dz + 1.2, 0.005, 0.048, "#d9c8b7");
    }
    setParent(root);
    return group;
  }
  let active;
  return (room) => {
    if (active) active.visible = false;
    for (const o of fullBase) o.visible = !room;
    for (const child of fittings.children)
      child.visible = !room || child.userData.owner === room.name;
    for (const child of fittings.userData.fixed?.children || [])
      child.visible = !room || child.userData.owner === room.name;
    for (const child of shell.children) child.visible = !room;
    if (!room) return;
    if (!cache.has(room.name)) cache.set(room.name, makeRoom(room));
    active = cache.get(room.name);
    active.visible = true;
    const [a, b, c, d] = room.bounds;
    for (const { bay, x, z } of bays)
      bay.visible = x >= a - 6 && z >= b - 6 && x <= c + 6 && z <= d + 6;
  };
}
