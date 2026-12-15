// All furniture is placed in plan coordinates. Height arguments are metres.
// Reuse component geometries across rooms, even where the fabric differs.
function buildFurniture(ctx, plan) {
  const { fittings, k, box, mesh, obstacle, local, finishes, setParent } = ctx;
  setParent(fittings);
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
  function throwBlanket(l, w, tone) {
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
          u * 40 + v * 2 + Math.cos(v * 7),
          folds * 0.81 - 14 * drop ** 1.65,
          -Math.sign(v) *
            (Math.min(1, s / 0.79) * (w / 2 - 2) + 4 * Math.sin(drop * 1.57)),
        );
      }
      g.computeVertexNormals();
      return g;
    });
    const material = cloth(tone);
    material.side = THREE.DoubleSide;
    mesh(geo, material, l - 33, 0.617 * k, 0);
  }
  function bed(x, z, w, a, c) {
    const tone =
      c === "#abb69d" ? "#829783" : c === "#a6b9ba" ? "#7a9da4" : "#c98567";
    local(x, z, a, () => {
      const l = Math.min(1.99 * k, 187),
        n = w > 90 ? 2 : 1;
      box(4, 4, l - 8, w - 8, 0, 0.12, walnut);
      obstacle(box(0, 0, l, w, 0.09, 0.19, oak, 2), true);
      box(0, 0, 6, w, 0.06, 0.95, oak, 3);
      box(3, 3, 6, w - 6, 0.31, 0.65, cloth("#d5c3a9"), 3);
      box(5, 1, l - 6, w - 2, 0.27, 0.24, linen, 5);
      box(42, -0.4, l - 41, w + 0.8, 0.38, 0.21, cloth("#f3ecdf"), 6);
      box(38, -0.6, 16, w + 1.2, 0.5, 0.12, linen, 4);
      local(0, w / 2, 0, () => throwBlanket(l, w, tone));
      for (let i = 0; i < n; i++) {
        const zc = ((i + 0.5) * w) / n;
        cushion(22, zc, 32, w / n - 6, 0.613, 0.205, "#fffffb").rotation.z =
          -0.38;
        cushion(
          34,
          zc,
          24,
          Math.min(44, w / n - 11),
          0.648,
          0.15,
          tone,
        ).rotation.z = -0.63;
      }
    });
  }
  function sofa(x, z, w, a, c, n) {
    const cover = cloth(n === 1 ? "#ce8f70" : "#879f8b"),
      depth = 65;
    local(x, z, a, () => {
      for (const s of [8, w - 8])
        for (const t of [8, depth - 8])
          cylinder(s, t, 2.7, 0, 0.135, walnut, 1.85);
      obstacle(box(0, 0, w, depth, 0.115, 0.195, cover, 5), true);
      box(0, 0, w, 13, 0.255, 0.515, cover, 5);
      for (let i = 0; i < n; i++) {
        const width = (w - 17) / n,
          s = 8.5 + i * width;
        box(s, 12, width - 0.55, depth - 12, 0.29, 0.17, cover, 5);
        box(s, 8, width - 0.55, 16, 0.416, 0.458, cover, 7).rotation.x = -0.16;
      }
      for (const s of [0, w - 10])
        box(s, 3, 10, depth - 4, 0.235, 0.388, cover, 5);
      if (n !== 1) {
        const first = cushion(25, 29, 32, 33, 0.62, 0.175, "#fff8e4");
        first.rotation.set(1.13, -0.2, 0.21);
        const last = cushion(w - 24, 28, 30, 31, 0.604, 0.16, "#ba694c");
        last.rotation.set(1.17, 0.17, -0.14);
      } else
        cushion(w / 2, 27, 39, 21, 0.555, 0.14, "#f7e3bd").rotation.x = 1.16;
    });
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
  function cabinet(x, z, w, d, a, n, height, reverse = false) {
    const tall = height > 1,
      counter = height > 0.7 && !tall;
    const front = counter ? "#b7c5bb" : tall ? "#e1d0b8" : oak;
    local(x, z, a, () => {
      const sign = reverse ? -1 : 1,
        edge = reverse ? 0 : d;
      box(2, 2, w - 4, d - 4, 0, 0.09, walnut);
      obstacle(box(0, 0, w, d, 0.08, height - 0.08, oak), true);
      for (let j = 0; j < n; j++) {
        const span = w / n,
          s = j * span;
        box(
          s + 0.45,
          reverse ? -1.2 : d - 0.3,
          span - 0.9,
          1.5,
          0.085,
          height - 0.092,
          front,
          0.5,
        );
        const hx = tall ? s + (j % 2 ? 3 : span - 3) : s + (span - 11) / 2;
        box(
          hx,
          edge + sign * 1.5 - 0.65,
          tall ? 1.25 : 11,
          1.3,
          tall ? 0.81 : height - 0.085,
          tall ? 0.35 : 0.016,
          tall ? walnut : brass,
        );
      }
      box(
        -0.45,
        -0.55,
        w + 0.9,
        d + 1.1,
        height,
        0.033,
        counter ? porcelain : oak,
        0.9,
      );
    });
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
  function chair(x, z, a, bar = false) {
    local(x, z, a, () => {
      const seat = bar ? 0.61 : 0.435;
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
      if (bar) return;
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
  function dining(x, z, count, a) {
    local(x, z, a, () => {
      const length = (36 * count) / 2;
      table(-29, -length / 2, 58, length);
      for (let j = 0; j < count / 2; j++) {
        const row = 18 + 36 * j - length / 2;
        for (const side of [-1, 1]) {
          chair(39 * side, row, -90 * side);
          placeSetting(16 * side, row);
        }
      }
      plant(0, 0, 7, 0.75);
    });
  }
  function smallTable(x, z, third) {
    table(x - 32, z - 32, 64, 64);
    chair(x - 37, z, 90);
    chair(x + 37, z, -90);
    if (third) chair(x, z + 37, 0);
    placeSetting(x - 18, z - 1);
    placeSetting(x + 18, z - 1);
    if (third) placeSetting(x, z + 18);
    plant(x, z - 16, 7, 0.75);
  }
  // Screen reflection in diffuse daylight, viewed from the seating area.
  function television(x, z, width, a) {
    local(x, z, a, () => {
      const h = (0.54 * width) / k;
      box(-width / 2, -1.7, width, 3.4, 0.56, h, dark, 1.4);
      const screen = new THREE.MeshStandardMaterial({
        color: "#33424a",
        roughness: 0.26,
        metalness: 0.32,
      });
      box(-width / 2 + 1, 1.65, width - 2, 0.28, 0.58, h - 0.031, screen);
      for (const s of [-1, 1]) {
        box(width * s * 0.32 - 1, -1, 2, 2, 0.485, 0.08, dark);
        box(width * s * 0.32 - 2, -6, 4, 14, 0.474, 0.016, dark);
      }
    });
  }
  function sink(x, z, w, d, reverse) {
    local(x + w / 2, z + d / 2, reverse ? 180 : 0, () => {
      box(-w / 2, -d / 2, w, d, 0.88, 0.067, porcelain, 2.4);
      box(-w / 2 + 3, -d / 2 + 7, w - 6, d - 10, 0.945, 0.004, "#bccbc9", 0.16);
      cylinder(0, 2, 1.5, 0.949, 0.004, chrome);
      cylinder(0, -d / 2 + 3, 1.23, 0.943, 0.168, chrome);
      box(-1.16, -d / 2 + 2, 2.32, 12, 1.095, 0.021, chrome, 0.55);
      cylinder(0, -d / 2 + 12, 1.08, 1.07, 0.038, chrome);
    });
  }
  function hob(x, z, w, d) {
    box(x, z, w, d, 0.883, 0.024, dark, 0.91);
    for (const s of [0.27, 0.73]) {
      ring(x + w * s, z + d / 2, 8, 0.908, 0.49, "#b7bfbe");
      ring(x + w * s, z + d / 2, 5, 0.908, 0.2, "#8a9694");
    }
    for (const s of [-2.5, 2.5])
      cylinder(x + w / 2 + s, z + d - 3, 1.32, 0.909, 0.017, chrome);
  }
  function toilet(x, z, a) {
    local(x, z, a, () => {
      obstacle(box(0, -17, 14, 34, 0, 0.77, porcelain, 3), true);
      cylinder(6, 0, 2, 0.77, 0.01, chrome);
      cylinder(29, 0, 15, 0, 0.39, porcelain, 10.5).scale.x *= 1.27;
      const seat = cylinder(29, 0, 14.3, 0.39, 0.04, porcelain);
      seat.scale.x *= 1.29;
      obstacle(seat, true);
      cylinder(29, 0, 10, 0.43, 0.004, "#99adaa").scale.x *= 1.35;
      ring(29, 0, 12, 0.425, 2.54, porcelain).scale.x *= 1.3;
    });
  }
  function refrigerator(x, z, w, d) {
    const reverse = z > 650;
    local(x + w / 2, z + d / 2, reverse ? 180 : 0, () => {
      obstacle(box(-w / 2, -d / 2, w, d, 0, 1.76, "#a4b3b2", 2), true);
      box(-w / 2, d / 2 - 1, w, 2.7, 0.035, 1.17, "#c5cfcb", 1);
      box(-w / 2, d / 2 - 1, w, 2.7, 1.23, 0.521, "#c5cfcb", 1);
      box(-w / 2 + 3, d / 2 + 1.4, 1.2, 1.4, 0.83, 0.31, dark, 0.5);
      box(-w / 2 + 3, d / 2 + 1.4, 1.2, 1.4, 1.276, 0.175, dark, 0.5);
      box(-w / 2, -d / 2, w, d, 1.204, 0.022, dark);
    });
  }
  function washer(x, z) {
    obstacle(box(x, z, 50, 50, 0, 0.849, "#e9e9e4", 2), true);
    cylinder(x + 25, z + 27, 18, 0.85, 0.015, chrome);
    cylinder(x + 25, z + 27, 15.8, 0.865, 0.008, "#394548");
    cylinder(x + 25, z + 27, 13, 0.873, 0.006, "#54676c");
    box(x + 5, z + 1, 40, 6, 0.849, 0.015, dark, 0.5);
    for (const u of [36, 41]) cylinder(x + u, z + 4, 1.5, 0.864, 0.016, chrome);
  }
  for (const object of plan.objects) {
    const [type, ...args] = object;
    const start = fittings.children.length;
    const [x, z, w, d, a, n] = args;
    switch (type) {
      case "bed":
        bed(...args);
        break;
      case "sofa":
        sofa(...args);
        break;
      case "rug":
        box(x, z, w, d, 0.008, 0.018, finishes.rug, 0.65);
        break;
      case "plant":
        plant(x, z, w, w === 12 ? 0.42 : w <= 14 ? 0.473 : 0);
        break;
      case "media":
        local(x, z, w, () => {
          cabinet(0, 0, 112, 24, 0, 3, 0.44);
          television(56, 10, 91, 0);
        });
        break;
      case "block":
        if (w === 6) television(x + 3, z + d / 2, d, plan.id <= 2 ? -90 : 90);
        break;
      case "cabinet": {
        const wardrobe = [330, 331, 405, 260, 411, 313].includes(z);
        const height = wardrobe ? 1.94 : d < 40 ? 0.44 : 0.85;
        // Run the L-shaped counter into the inside corner of the back wall.
        if (x === 690) cabinet(x + w, z, 797 - z, w, 90, n + 1, height);
        else if (x === 528) cabinet(x, z + d, d, w, -90, n, height);
        else
          cabinet(
            ...args,
            height,
            (wardrobe && a === 0) || z === 748 || z === 469 || x === 471,
          );
        break;
      }
      case "chair":
        chair(x, z, w, true);
        break;
      case "dining":
        dining(...args);
        break;
      case "smalltable":
        smallTable(...args);
        break;
      case "toilet":
        toilet(...args);
        break;
      case "machine":
        washer(x, z);
        break;
      case "basin":
        if (x === 59 || x === 295) {
          const left = x === 59;
          local(left ? x : x + w, left ? z + d : z, left ? -90 : 90, () => {
            cabinet(0, 0, d, w, 0, 2, 0.85);
            sink(0, 0, d, w, false);
          });
        } else {
          if (x !== 400) cabinet(x, z, w, d, 0, 2, 0.85, true);
          sink(x, z, w, d, true);
        }
        break;
      case "kitchen":
        local(x, z, d, () => {
          const reverse = z > 650;
          cabinet(0, 0, w, 48, 0, 4, 0.85, reverse);
          sink(a ? w - 61 : 8, 4, 52, 40, reverse);
          hob(a ? 12 : w - 66, 4, 54, 40);
        });
        break;
      case "rect":
        if (a === "#fafaf6" || a === "#f9f9f6") break;
        if (a === "url(#oak)") {
          table(x, z, w, d, 0.42);
          local(x + w / 2, z + d * 0.68, 12, () => {
            box(-12, -9, 24, 18, 0.42, 0.032, "#8a654c", 0.7);
            box(-11, -8.8, 22.5, 17.6, 0.452, 0.024, "#f6ecdc", 0.5);
            box(-11, -8.8, 22.5, 17.6, 0.476, 0.007, "#708f85");
          });
        } else if (a === "#ced2c7") local(x + w, z, 90, () => hob(0, 0, d, w));
        else if (w >= 53 && w <= 60) refrigerator(x, z, w, d);
        else if (w < d) cabinet(x + w, z, 712 - z, w, 90, 2, 0.85);
        else cabinet(x, z, w, d, 0, 2, 0.85, true);
        break;
    }
    for (const part of fittings.children.slice(start))
      part.userData.planObject = object;
  }
}
