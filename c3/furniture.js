// Type C3 is traced at 36.4 source pixels per metre. The model doubles
// drawing units per pixel. Both camera modes use these furniture footprints.
const c3Furniture = {
  beds: [
    // Room, headboard x, top edge, width, direction, fabric.
    ["Main bedroom", 296, 427.5, 66, 1, "#829783"],
    ["Bedroom 2", 401, 457.5, 55, 1, "#c98567"],
    ["Bedroom 3", 596.5, 457.5, 55, -1, "#7a9da4"],
  ],
  wardrobes: [
    ["Main bedroom", 296, 377],
    ["Bedroom 2", 401, 419],
    ["Bedroom 3", 538.5, 419],
  ],
  dining: [614, 637, 660].flatMap((x) => [
    [x, 340, 180],
    [x, 385.5, 0],
  ]),
  sofa: { x: 704.5, z: 422, width: 153, depth: 52 },
  bedLength: 138,
  pillow: 17.5,
};

function c3Seats() {
  const seats = new Map();
  const { beds, dining, sofa, bedLength, pillow } = c3Furniture;
  const { x: X, z: Z, unitsPerMetre: k } = c3Scale;
  // Heading zero faces the top edge of the plan. Eye heights and contact
  // surfaces are distinct so the same seat works for both cameras.
  function add(kind, room, item, label, p, q, heading, height, tilt, surface) {
    const id = "seat/" + seats.size;
    seats.set(id, {
      kind,
      room,
      label,
      p,
      q,
      heading,
      height,
      tilt,
      surface,
      paintId: room + " / " + item,
      ...(kind === "bed" && { length: (bedLength - pillow) / k }),
    });
  }
  add(
    "sofa",
    "Living room",
    "Sofa",
    "Sit · Sofa",
    X(sofa.x) - 27,
    Z(sofa.z) + sofa.width / 2,
    -Math.PI / 2,
    1.15,
    -8,
    0.46,
  );
  for (const [i, [x, z, a]] of dining.entries()) {
    add(
      "chair",
      "Dining area",
      "Dining chairs",
      "Sit · Dining chair " + (i + 1),
      X(x),
      Z(z),
      (a * Math.PI) / 180,
      1.16,
      -14,
      0.46,
    );
  }
  for (const [room, x, z, w, direction] of beds) {
    add(
      "bed",
      room,
      "Bedding",
      "Lie down · " + room,
      X(x) + direction * pillow,
      Z(z) + w,
      (direction * Math.PI) / 2,
      0.84,
      8,
      0.59,
    );
  }
  return seats;
}

// The fixed group is attached directly to the flat. Only movable pieces
// use fittings.visible or add removable obstructions to the walk mesh.
function buildFurniture(ctx, plan) {
  const {
    root,
    fittings,
    k,
    box,
    mesh,
    obstacle,
    local,
    finishes,
    setParent,
    blockers,
  } = ctx;
  const { x: X, z: Z } = c3Scale;
  const fixed = new THREE.Group();
  root.add(fixed);
  fittings.userData.fixed = fixed;
  // Wall-mounted fixtures above the cut line stay attached to their walls
  // in walk mode and disappear with the ceiling in the dollhouse view.
  const upper = new THREE.Group();
  ctx.ceiling.add(upper);
  fittings.userData.upper = upper;
  const pale = "#b7c5bb",
    wood = "#c69367",
    warm = "#fffbf4";
  function piece(parent, room, name, thumb, initial, x, z, angle = 0) {
    const group = new THREE.Group();
    parent.add(group);
    group.position.set(X(x), 0, Z(z));
    group.rotation.y = (-angle * Math.PI) / 180;
    group.userData.owner = room;
    group.userData.paint = {
      room,
      name,
      thumb,
      initial,
      fixed: parent === fixed,
    };
    setParent(group);
    return group;
  }
  function subgroup(parent) {
    const group = new THREE.Group();
    parent.add(group);
    setParent(group);
    return group;
  }
  function highParts(base) {
    const group = subgroup(upper);
    group.position.copy(base.position);
    group.rotation.copy(base.rotation);
    group.userData.paint = base.userData.paint;
    group.userData.owner = base.userData.owner;
  }
  const { oak, cloth } = finishes;
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xfffbf4,
    roughness: 0.27,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: 0xabc0bd,
    metalness: 0.28,
    roughness: 0.3,
  });
  const linen = cloth("#fffcf4"),
    brass = "#ad8553",
    dark = "#31363b",
    walnut = "#78543e";
  const leafColors = ["#507656", "#2c5646", "#88a263", "#3d6d48"];
  const geoCache = new Map();
  function cached(key, factory) {
    if (!geoCache.has(key)) geoCache.set(key, factory());
    return geoCache.get(key);
  }
  function cylinder(x, z, r, y, h, color, base = r) {
    const geo = cached(
      "cone" + base / r,
      () => new THREE.CylinderGeometry(1, base / r, 1, 24),
    );
    const o = mesh(geo, color, x, (y + h / 2) * k, z);
    o.scale.set(r, h * k, r);
    return o;
  }
  function ring(x, z, r, y, thickness, color) {
    const geo = cached(
      "ring" + thickness / r,
      () => new THREE.TorusGeometry(1, thickness / r, 6, 36),
    );
    const o = mesh(geo, color, x, y * k, z);
    o.rotation.x = Math.PI / 2;
    o.scale.setScalar(r);
    return o;
  }
  // Soft pinched edges, gently inflated centre, small folds towards the seams.
  function cushion(x, z, w, d, y, h, color) {
    const geo = cached("pillow", () => {
      const g = new THREE.BoxGeometry(1, 1, 1, 16, 2, 14),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i) * 2,
          b = p.getY(i) * 2,
          c = p.getZ(i) * 2;
        const fullness = Math.pow(Math.max(0, (1 - a * a) * (1 - c * c)), 0.5);
        const pinch =
          0.036 * (Math.cos(a * 15) + Math.sin(c * 16)) * (1 - fullness);
        p.setXYZ(
          i,
          a * (0.455 + 0.045 * c * c),
          b * (0.07 + 0.43 * fullness + pinch),
          c * (0.455 + 0.045 * a * a),
        );
      }
      g.computeVertexNormals();
      return g;
    });
    const o = mesh(geo, cloth(color), x, y * k, z);
    o.scale.set(w, h * k, d);
    return o;
  }
  function throwBlanket(l, w, tone, y) {
    const geo = cached("throw" + w, () => {
      const g = new THREE.PlaneGeometry(1, 1, 34, 48),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i),
          v = p.getY(i),
          s = Math.abs(v) * 2;
        const drop = Math.max(0, s - 0.79) / 0.21;
        const folds =
          Math.cos(u * 31 + v) * 0.7 +
          Math.cos(u * 48 + 2 * v) * 0.45 +
          Math.sin(u * 13 - v) * 1.1;
        p.setXYZ(
          i,
          u * 32 + v * 2 + Math.cos(v * 7),
          folds * 0.81 - 14 * drop ** 1.65,
          -Math.sign(v) *
            (Math.min(1, s / 0.79) * (w / 2 + 0.65) +
              1.6 * Math.sin(drop * 1.57)),
        );
      }
      g.computeVertexNormals();
      return g;
    });
    const material = cloth(tone);
    material.side = THREE.DoubleSide;
    mesh(geo, material, l - 24, y * k, 0);
  }
  // One combined leaf mesh for each size category. The leaves curve out
  // from the pot, with a V-shaped centre vein and a tapered silhouette.
  function foliage(tall) {
    const geo = cached("foliage" + tall, () => {
      const pos = [],
        color = [],
        index = [];
      const count = tall ? 19 : 14;
      for (let j = 0; j < count; j++) {
        const theta = j * 2.39996,
          t = j / count,
          spread = 1.05 - 0.75 * t;
        const height = tall ? 1.75 + 1.45 * t : 0.86 + 0.9 * t;
        const width = tall ? 0.238 : 0.19;
        const co = Math.cos(theta),
          si = Math.sin(theta);
        const tone = new THREE.Color(leafColors[j % 4]);
        for (let row = 0; row <= 9; row++) {
          const f = row / 9,
            R = f * spread;
          const rise = f * height - f * f * (tall ? 1.46 : 0.78);
          const b = pos.length / 3;
          for (let col = -1; col <= 1; col++) {
            const leafWidth =
              width * col * Math.pow(Math.sin(f * Math.PI), 0.75);
            pos.push(
              R * co + leafWidth * si,
              rise + 0.28 * Math.abs(leafWidth),
              R * si - leafWidth * co,
            );
            const tint = col === 0 ? 1.19 : 0.95;
            color.push(tone.r * tint, tone.g * tint, tone.b * tint);
          }
          if (row < 9)
            index.push(
              b,
              b + 3,
              b + 1,
              b + 1,
              b + 3,
              b + 4,
              b + 1,
              b + 4,
              b + 2,
              b + 2,
              b + 4,
              b + 5,
            );
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
      g.setIndex(index);
      g.computeVertexNormals();
      return g;
    });
    return geo;
  }
  const greens = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.86,
  });
  function plant(x, z, r, y) {
    const tall = y === 0,
      pot = tall ? "#dbab84" : "#eee0c6",
      size = tall ? 0.65 : 0.52;
    const h = ((tall ? 1.15 : 0.92) * r) / k;
    cylinder(x, z, size * r, y, h, pot, r * size * 0.77);
    cylinder(x, z, r * size * 0.88, y + h, 0.004, "#684832");
    ring(x, z, r * size * 0.97, y + h, 0.047 * r, pot);
    const leaf = mesh(foliage(tall), greens, x, (y + h) * k, z);
    leaf.scale.set(r, r * (tall ? 1.55 : 1), r);
    leaf.rotation.y = x * 0.54;
    // Keep sparse leaves from casting a solid cuboid of ambient shade.
    leaf.castShadow = false;
  }
  function table(x, z, w, d, h = 0.75) {
    obstacle(box(x, z, w, d, h - 0.054, 0.054, oak, 2), true);
    box(x + 3, z + 3, w - 6, d - 6, h - 0.091, 0.04, walnut);
    for (const u of [x + 5, x + w - 5])
      for (const v of [z + 5, z + d - 5]) {
        const leg = cylinder(u, v, 2.25, 0, h - 0.074, walnut, 1.45);
        leg.rotation.z = Math.sign(u - x - w / 2) * 0.042;
        leg.rotation.x = -Math.sign(v - z - d / 2) * 0.042;
      }
  }
  function chair(x, z, a) {
    local(x, z, a, () => {
      const seat = 0.419;
      obstacle(box(-15, -14, 30, 28, seat - 0.06, 0.06, oak, 2), true);
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          const leg = cylinder(11 * s, 10 * t, 1.54, 0, seat - 0.04, walnut, 1);
          leg.rotation.x = -t * 0.1;
          leg.rotation.z = s * 0.115;
        }
      box(
        -14.7,
        -13.7,
        29.4,
        27.4,
        seat - 0.005,
        0.046,
        cloth("#ded1b5"),
        1.85,
      );
      const back = cached("chairback", () => {
        const g = new THREE.BoxGeometry(30, 0.22 * k, 2.3, 10, 1, 1),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++)
          p.setZ(i, p.getZ(i) - Math.pow(p.getX(i) / 15, 2) * 5);
        g.computeVertexNormals();
        return g;
      });
      for (const s of [-11, 11])
        cylinder(s, 11, 1.15, seat, 0.34, walnut).rotation.x = 0.09;
      mesh(back, oak, 0, (seat + 0.27) * k, 15).rotation.x = 0.09;
    });
  }
  function placeSetting(x, z) {
    cylinder(x, z, 10.8, 0.751, 0.008, "#d4b38b");
    cylinder(x, z, 9.2, 0.759, 0.02, porcelain, 7.6);
    ring(x, z, 7.5, 0.778, 0.28, "#d2ccb6");
    box(x - 3, z - 5, 6, 10, 0.779, 0.014, cloth("#85957f"), 0.5);
  }

  // Closed objects stay in the same frame as their movable parts. The
  // camera, map and collisions use the physical frame, never the pillows.
  for (const [room, x, z, span, sign, tone] of c3Furniture.beds) {
    const group = piece(
      fittings,
      room,
      "Bedding",
      "bed",
      tone,
      x,
      z + (sign < 0 ? span : 0),
      sign < 0 ? 180 : 0,
    );
    const width = span * 2,
      length = c3Furniture.bedLength,
      pivot = 54;
    group.userData.dynamic = true;
    box(4, 4, length - 8, width - 8, 0, 0.12, walnut);
    obstacle(box(0, 0, length, width, 0.09, 0.19, oak, 2), true);
    box(0, 0, 5, width, 0.06, 0.96, oak, 2);
    box(3, 3, 4, width - 6, 0.31, 0.66, cloth("#d5c3a9"), 2);
    // The three actuators rotate about their own pivots. The ankle
    // section is carried by the knee so the blanket follows the foot.
    const duvet = cloth("#f3ecdf");
    const jointHeight = 0.53;
    const thigh = 64,
      shin = 94;
    box(pivot, 1, thigh - pivot, width - 2, 0.28, 0.274, linen, 2);
    box(pivot, -0.4, thigh - pivot, width + 0.8, 0.39, 0.2, duvet, 2);
    box(
      pivot - 0.2,
      -0.6,
      thigh - pivot + 1,
      width + 1.2,
      0.52,
      0.096,
      linen,
      2.5,
    );
    const knee = subgroup(group);
    knee.position.set(thigh, jointHeight * k, 0);
    box(0, 1, shin - thigh, width - 2, -0.25, 0.274, linen, 1.6);
    box(0, -0.4, shin - thigh, width + 0.8, -0.14, 0.2, duvet, 1.6);
    const join = cylinder(
      shin - thigh,
      width / 2,
      0.058 * k,
      -width / (2 * k),
      width / k,
      duvet,
    );
    join.rotation.x = Math.PI / 2;
    const ankle = subgroup(knee);
    ankle.position.x = shin - thigh;
    box(0, 1, length - shin, width - 2, -0.25, 0.274, linen, 2);
    box(0, -0.4, length - shin + 0.2, width + 0.8, -0.14, 0.2, duvet, 2);
    local(0, width / 2, 0, () =>
      throwBlanket(length - shin, width, tone, 0.617 - jointHeight),
    );
    const head = subgroup(group);
    head.position.set(pivot, 0.52 * k, 0);
    box(5 - pivot, 1, pivot - 5, width - 2, -0.24, 0.31, linen, 3);
    for (const side of [1, 3]) {
      const pillow = cushion(
        c3Furniture.pillow - pivot + 3,
        (side * width) / 4,
        28,
        width / 2 - 5,
        0.13,
        0.158,
        "#fffdf5",
      );
      pillow.rotation.z = -0.11;
    }
    group.userData.interaction = {
      type: "bed",
      room,
      width,
      depth: length,
      head,
      knee,
      ankle,
    };
  }

  for (const [room, x, z] of c3Furniture.wardrobes) {
    const group = piece(
      fittings,
      room,
      "Wardrobe",
      "wardrobe",
      "#e1d0b8",
      x,
      z,
    );
    group.userData.dynamic = true;
    const width = 116,
      depth = 46,
      height = 2.3;
    obstacle(box(0, 0, width, depth, 0, 0.084, oak), true);
    box(0, 0, width, 1.6, 0.08, height - 0.08, oak);
    for (const edge of [0, width - 1.7])
      box(edge, 0, 1.7, depth, 0.08, height - 0.08, oak);
    box(0, 0, width, depth, height - 0.024, 0.024, oak);
    box(width / 2 - 0.8, 1, 1.6, depth - 9, 0.08, height - 0.111, oak);
    for (const shelf of [0.21, 0.67, 1.1, 1.53, 1.94]) {
      box(1.7, 1, width / 2 - 2, depth - 8, shelf, 0.026, oak);
      if (shelf > 1.9) continue;
      for (let i = 0; i < 3; i++) {
        const col = ["#b6bdab", "#ece3cd", "#acbbc1", "#c08e70"][
          (i + Math.floor(shelf * 4)) % 4
        ];
        box(
          8 + (i % 2),
          9,
          38 - i,
          25 - i,
          shelf + 0.027 + 0.09 * i,
          0.09,
          cloth(col),
          2.8,
        );
      }
    }
    box(58, 1, 56, depth - 8, 1.94, 0.026, oak);
    const rod = cylinder(86, 20, 0.86, 1.46, 56 / k, chrome);
    rod.rotation.z = Math.PI / 2;
    for (let i = 0; i < 7; i++) {
      const col = ["#7b919c", "#f1dbc3", "#d3b1a2", "#d2dbc5"][i % 4];
      cylinder(65 + i * 6.8, 20, 0.46, 1.69, 0.145, brass);
      const garment = box(
        62.7 + i * 6.8,
        6,
        4.6,
        28,
        0.71 - 0.045 * (i % 3),
        1 + 0.045 * (i % 3),
        cloth(col),
        2,
      );
      garment.rotation.x = ((i % 3) - 1) * 0.022;
    }
    const doors = [];
    for (let i = 0; i < 2; i++) {
      const door = subgroup(group);
      const left = i ? 57.75 : 1.75;
      const face = i ? 43.75 : 40.5;
      box(left, face, 56.5, 1.85, 0.084, height - 0.108, "#e1d0b8", 0.75);
      box(
        left + (i ? 52 : 3),
        face + 1.86,
        1.45,
        0.84,
        0.78,
        0.54,
        walnut,
        0.36,
      );
      doors.push(door);
    }
    group.userData.interaction = {
      type: "wardrobe",
      room,
      width,
      depth,
      doors,
    };
  }

  const sofa = c3Furniture.sofa;
  const couch = piece(
    fittings,
    "Living room",
    "Sofa",
    "sofa",
    "#879f8b",
    sofa.x,
    sofa.z,
    90,
  );
  couch.userData.dynamic = true;
  const cover = cloth("#879f8b");
  const w = sofa.width,
    d = sofa.depth;
  for (const s of [7, w - 7])
    for (const t of [7, d - 7]) cylinder(s, t, 2.7, 0, 0.125, walnut, 1.85);
  obstacle(box(0, 0, w, d, 0.12, 0.18, cover, 4), true);
  box(0, 0, w, 9, 0.255, 0.55, cover, 4);
  for (let i = 0; i < 3; i++) {
    const width = (w - 15) / 3,
      s = 7.5 + i * width;
    box(s, 10, width - 0.45, d - 10, 0.29, 0.17, cover, 5);
    box(s, 6, width - 0.45, 12, 0.42, 0.44, cover, 5).rotation.x = -0.14;
  }
  for (const s of [0, w - 8]) box(s, 3, 8, d - 4, 0.235, 0.38, cover, 3.6);
  cushion(24, 21, 32, 31, 0.618, 0.164, "#fff8e4").rotation.set(
    1.13,
    -0.2,
    0.21,
  );
  cushion(w - 24, 21, 30, 31, 0.612, 0.162, "#ba694c").rotation.set(
    1.13,
    0.15,
    -0.17,
  );
  const chaise = subgroup(couch);
  for (const s of [7, 39]) cylinder(s, d + 37, 2.7, 0, 0.125, walnut, 1.85);
  obstacle(box(0, d, 46, 44, 0.12, 0.18, cover, 4), true);
  fittings.userData.chaiseBox = blockers.at(-1)[0];
  box(0, d, 46, 44, 0.29, 0.17, cover, 5);
  chaise.visible = false;
  fittings.userData.chaise = chaise;

  piece(fittings, "Living room", "Coffee table", "coffee", wood, 641.5, 446.5);
  table(0, 0, 32, 58, 0.42);
  local(16, 35, 10, () => {
    box(-10, -7, 20, 14, 0.42, 0.032, "#8a654c", 0.7);
    box(-9.8, -6.8, 19.6, 13.6, 0.452, 0.024, "#f6ecdc", 0.5);
    box(-10, -7, 20, 14, 0.476, 0.007, "#708f85");
  });
  plant(16, 14, 8, 0.42);

  piece(fittings, "Dining area", "Dining table", "dining", wood, 605, 348.5);
  table(0, 0, 128, 57);
  for (const x of [18, 64, 110])
    for (const z of [13.5, 43.5]) placeSetting(x, z);
  plant(64, 28.5, 5, 0.75);
  for (const [x, z, a] of c3Furniture.dining) {
    piece(fittings, "Dining area", "Dining chairs", "chair", wood, x, z);
    chair(0, 0, a);
  }

  // The refrigerator and washer have designated appliance spaces on the
  // drawing but are not supplied. They disappear with the loose furniture.
  piece(fittings, "Kitchen", "Fridge", "fridge", "#c5cfcb", 596, 313.5, 90);
  obstacle(box(0, 0, 53, 52, 0, 1.76, "#a4b3b2", 2), true);
  for (const [y, h] of [
    [0.035, 1.17],
    [1.23, 0.521],
  ])
    box(0, 51, 53, 2.7, y, h, "#c5cfcb", 1);
  for (const [y, h] of [
    [0.83, 0.31],
    [1.276, 0.175],
  ])
    box(3, 53.35, 1.2, 1.4, y, h, dark, 0.5);
  box(0, 51, 53, 1.6, 1.204, 0.022, dark);

  piece(fittings, "Yard", "Washer", "washer", "#e9e9e4", 543.5, 211);
  obstacle(box(0, 0, 43, 44, 0, 0.85, "#e9e9e4", 2), true);
  cylinder(21.5, 24, 16, 0.85, 0.015, chrome);
  cylinder(21.5, 24, 14.5, 0.865, 0.008, "#394548");
  cylinder(21.5, 24, 12, 0.873, 0.006, "#54676c");
  box(4, 1, 35, 6, 0.849, 0.015, dark, 0.5);
  for (const u of [31, 36]) cylinder(u, 4, 1.5, 0.864, 0.016, chrome);

  function basin(width, depth, y) {
    box(0, 0, width, depth, y, 0.064, porcelain, 2.2);
    box(2.5, 6, width - 5, depth - 9, y + 0.062, 0.006, "#b4c6c6", 0.45);
    cylinder(width / 2, depth / 2 + 2, 1.6, y + 0.068, 0.002, chrome);
    cylinder(width / 2, 3, 1.12, y + 0.063, 0.17, chrome);
    box(width / 2 - 1, 2, 2, 11, y + 0.215, 0.02, chrome, 0.5);
    cylinder(width / 2, 12, 0.95, y + 0.195, 0.04, chrome);
  }

  // With the run turned through -90 degrees its +Z axis faces the aisle.
  // The hob and bowl line up with their respective symbols on the drawing.
  const kitchen = piece(
    fixed,
    "Kitchen",
    "Cabinets",
    "cabinet",
    pale,
    512,
    311,
    -90,
  );
  kitchen.userData.dynamic = true;
  const width = 154,
    depth = 46;
  obstacle(box(0, 0, width, depth, 0, 0.094, walnut));
  box(0, 0, width, 2, 0.094, 0.758, oak);
  for (const side of [0, 75.9, 152.3])
    box(side, 0, 1.7, depth - 2, 0.094, 0.758, oak);
  box(77, 1, 75, 41, 0.096, 0.752, oak);
  for (const x of [77.6, 115.5]) {
    box(x, 43.8, 37.2, 2, 0.096, 0.753, pale, 0.6);
    box(x + 10, 45.8, 17, 1.1, 0.75, 0.017, brass, 0.32);
  }
  box(-0.45, -0.16, width + 0.9, depth + 0.74, 0.85, 0.033, porcelain, 1);
  box(0, 0, width, 1.2, 0.883, 0.135, "#e4e1d6");
  local(104, 4, 0, () => basin(40, 37, 0.883));
  box(12, 4, 60, 39, 0.883, 0.024, dark, 0.88);
  for (const x of [28, 56]) {
    ring(x, 24, 9, 0.909, 0.47, "#b7bfbe");
    ring(x, 24, 5.4, 0.909, 0.22, "#8a9694");
  }
  for (const x of [39.5, 44.5]) cylinder(x, 39, 1.25, 0.909, 0.016, chrome);
  highParts(kitchen);
  box(13, 0, 58, 32, 1.72, 0.079, dark, 1.2);
  box(14, 30.5, 56, 2, 1.728, 0.065, chrome, 0.4);
  box(26, 0, 32, 17, 1.79, 0.64, chrome, 1);
  for (const x of [21, 60]) cylinder(x, 25, 2, 1.714, 0.008, "#fff1bd");
  const drawers = [];
  for (let i = 0; i < 3; i++) {
    const y = 0.097 + i * 0.251;
    const drawer = subgroup(kitchen);
    drawer.name = ["Pots", "Bowls", "Cutlery"][i];
    box(1.8, 43.9, 73.9, 2, y, 0.244, pale, 0.6);
    box(30, 46, 18, 1.35, y + 0.173, 0.02, brass, 0.48);
    box(4, 4, 70, 40, y + 0.012, 0.018, oak);
    for (const sx of [4, 72.8]) box(sx, 4, 1.2, 40, y + 0.023, 0.136, oak);
    box(5, 4, 68, 1, y + 0.022, 0.139, oak);
    if (i === 0) {
      for (const sx of [21, 56]) {
        cylinder(sx, 25, 12, y + 0.03, 0.112, dark, 11.5);
        cylinder(sx, 25, 11.2, y + 0.142, 0.026, chrome, 12.3);
        cylinder(sx, 25, 3.6, y + 0.168, 0.02, dark);
        box(sx - 16, 24, 32, 2, y + 0.113, 0.018, chrome);
      }
    } else if (i === 1) {
      for (const sx of [18, 39, 60])
        for (let row = 0; row < 3; row++) {
          cylinder(sx, 25, 9.4, y + 0.03 + row * 0.04, 0.056, porcelain, 6.6);
          ring(sx, 25, 9, y + 0.085 + row * 0.04, 0.4, "#cfbf9d");
        }
    } else {
      for (let sx = 14; sx < 71; sx += 10) {
        box(sx, 6, 0.8, 36, y + 0.03, 0.065, oak);
        cylinder(sx - 4.6, 15, 2.75, y + 0.04, 0.016, chrome).scale.z = 1.46;
        box(sx - 5.25, 16, 1.3, 21, y + 0.039, 0.018, chrome, 0.52);
      }
    }
    drawers.push(drawer);
  }
  kitchen.userData.interaction = {
    type: "kitchen",
    room: "Kitchen",
    width,
    depth,
    drawers,
  };

  function vanity(room, x, z, width, angle) {
    const base = piece(fixed, room, "Vanity", "vanity", pale, x, z, angle);
    // The service ledge runs behind both the WC and the basin.
    const [start, span] = room === "Main bath" ? [-70, 128] : [-60, 114];
    obstacle(box(start, -18, span, 18, 0, 0.982, "#deddd0"));
    box(start, -18, span, 18.3, 0.982, 0.03, porcelain);
    obstacle(box(0, 0, width, 27, 0.11, 0.69, oak));
    for (const side of [0, width / 2]) {
      box(side + 0.5, 26.8, width / 2 - 1, 1.25, 0.11, 0.68, pale, 0.48);
      box(side + width / 4 - 4, 28, 8, 0.9, 0.68, 0.018, brass, 0.4);
    }
    basin(width, 28, 0.8);
    highParts(base);
    box(1, -17.9, width - 2, 1.5, 1.11, 0.79, "#807562", 0.68);
    box(2, -16.5, width - 4, 0.4, 1.13, 0.75, "#bbd1d1");
  }
  function toilet(room, x, z, angle) {
    piece(fixed, room, "Toilet", "toilet", warm, x, z, angle);
    obstacle(box(-14, 0, 28, 13, 0, 0.77, porcelain, 2.8));
    cylinder(0, 6, 2, 0.77, 0.01, chrome);
    cylinder(0, 25, 14.2, 0, 0.39, porcelain, 10.5).scale.z *= 1.22;
    const seat = cylinder(0, 25, 14, 0.39, 0.04, porcelain);
    seat.scale.z *= 1.24;
    obstacle(seat);
    cylinder(0, 25, 10, 0.43, 0.004, "#99adaa").scale.z *= 1.26;
    ring(0, 25, 11.6, 0.425, 2.3, porcelain).scale.z *= 1.26;
  }
  function shower(room, x, z, w, d) {
    const base = piece(fixed, room, "Shower", "sink", "#abc0bd", x, z);
    box(w / 2 - 6, d - 16, 12, 9, 0.005, 0.006, chrome);
    for (let i = 0; i < 5; i++)
      box(w / 2 - 4.8 + i * 2.1, d - 15, 0.82, 7, 0.011, 0.002, "#627274");
    const glass = new THREE.MeshStandardMaterial({
      color: 0xb1d7db,
      roughness: 0.12,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const screen = obstacle(box(w - 1, 0, 1, 31, 0, 1, glass));
    screen.castShadow = false;
    box(w - 1.5, 29.5, 2, 1.5, 0, 1, chrome);
    highParts(base);
    box(w - 1, 0, 1, 31, 1, 1.08, glass).castShadow = false;
    box(w - 1.5, 0, 2, 31, 2.08, 0.022, chrome);
    box(w - 1.5, 29.5, 2, 1.5, 1, 1.08, chrome);
    box(w / 2 - 5, 0, 10, 4, 0.98, 0.111, chrome, 1);
    cylinder(w / 2, 2, 0.94, 1.03, 1.08, chrome);
    box(w / 2 - 0.86, 2, 1.72, 19, 2.092, 0.023, chrome, 0.66);
    cylinder(w / 2, 21, 8, 2.063, 0.035, chrome);
    cylinder(w / 2, 21, 7.6, 2.056, 0.009, "#5d6d6e");
  }
  vanity("Main bath", 364, 315, 54, 0);
  toilet("Main bath", 347, 315, 0);
  shower("Main bath", 296, 329, 66, 88);
  vanity("Bath 2", 524, 346, 50, 90);
  toilet("Bath 2", 524, 328, 90);
  shower("Bath 2", 474, 316, 48, 52);
  setParent(root);
}
