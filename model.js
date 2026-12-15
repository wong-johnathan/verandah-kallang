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
    teal = "#9cc5bf",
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
  function finish(tile) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const c = canvas.getContext("2d");
    c.fillStyle = tile ? "#bac5bd" : "#d1bda2";
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += tile ? 128 : 32)
      for (
        let x = tile ? 0 : ((y % 96) / 32) * 80 - 256;
        x < 512;
        x += tile ? 128 : 256
      ) {
        c.fillStyle = tile
          ? "#e2e6df"
          : ["#f2dfc3", "#f3e1ca", "#eed9bb", "#ebd5b7"][
              (y / 32 + Math.floor(x / 256) + 4) % 4
            ];
        c.fillRect(x, y, tile ? 126 : 255, tile ? 126 : 31);
      }
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.setScalar(1 / (k * 2.4));
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map });
  }
  const tiles = finish(true),
    timber = finish(false);
  function wall(x, z, w, d) {
    obstacle(box(x, z, w, d, -0.16, 2.76, "#f8ead5"));
    box(x - 0.2, z - 0.2, w + 0.4, d + 0.4, 2.6, 0.045, "#a88870");
    box(x - 0.45, z - 0.45, w + 0.9, d + 0.9, 0, 0.17, "#d1b494");
  }
  function windowUnit(x, z, w, a) {
    // The last span at the entrance is the threshold.
    if (z > 620 && a === 0) {
      box(x, z - 6, w, 12, -0.12, 0.13, trim);
      return;
    }
    local(x, z, a, () => {
      obstacle(box(0, -5, w, 10, 0, 0.85, ivory));
      box(0, -6, w, 12, 0.84, 0.06, trim);
      const panes = Math.ceil(w / k);
      box(
        0,
        -1,
        w,
        2,
        0.9,
        1.42,
        new THREE.MeshStandardMaterial({
          color: "#9ed1e0",
          transparent: true,
          opacity: 0.46,
        }),
      ).castShadow = false;
      for (let j = 0; j <= panes; j++)
        box((j * w) / panes - 1.4, -3, 2.8, 6, 0.9, 1.58, steel);
      box(0, -3, w, 6, 2.32, 0.1, steel);
      box(0, -5, w, 10, 2.42, 0.22, ivory);
    });
  }
  function bed(x, z, w, a, c) {
    local(x, z, a, () => {
      const l = Math.min(1.99 * k, 187);
      obstacle(box(0, 0, l, w, 0.06, 0.25, trim, 3), true);
      box(0, 0, 5, w, 0, 0.96, oak, 2);
      box(4, 1, l - 5, w - 2, 0.3, 0.2, ivory, 5);
      box(36, 0, l - 35, w, 0.41, 0.16, "#fff5e7", 5);
      box(39, -0.6, 12, w + 1, 0.52, 0.09, "#e8d9bf", 3);
      box(l - 42, -1, 32, w + 2, 0.47, 0.12, c, 3);
      const n = w > 90 ? 2 : 1;
      for (let j = 0; j < n; j++)
        box(9, 5 + (j * w) / n, 24, w / n - 10, 0.5, 0.13, "#fffef7", 6);
    });
  }
  function sofa(x, z, w, a, c, n) {
    local(x, z, a, () => {
      const depth = 68;
      obstacle(box(0, 0, w, depth, 0.06, 0.22, c, 5), true);
      box(0, 0, w, 15, 0.23, 0.56, c, 5);
      for (let i = 0; i < n; i++) {
        const cw = (w - 18) / n,
          s = 9 + i * cw;
        box(s, 13, cw - 1, depth - 14, 0.27, 0.18, c, 5);
        box(s, 9, cw - 1, 14, 0.43, 0.4, c, 5).rotation.x = -0.14;
      }
      for (const s of [0, w - 10]) box(s, 4, 10, depth - 5, 0.23, 0.38, c, 4);
      for (const s of [12, w - 34])
        box(
          s,
          23,
          22,
          10,
          0.44,
          0.26,
          s === 12 ? ivory : "#d68b60",
          4,
        ).rotation.x = -0.32;
    });
  }
  function cabinet(x, z, w, d, a, n, height) {
    local(x, z, a, () => {
      obstacle(box(0, 0, w, d, 0, height, oak), true);
      for (let j = 0; j < n; j++) {
        box(
          (j * w) / n + 0.45,
          0.5,
          w / n - 0.9,
          d,
          0.04,
          height - 0.05,
          "#ebc8a1",
          0.6,
        );
        box(((j + 0.5) * w) / n - 3, d + 0.5, 6, 1, height * 0.65, 0.025, trim);
      }
      box(
        -0.4,
        -0.4,
        w + 0.8,
        d + 1,
        height,
        0.033,
        height > 0.7 && height < 1 ? ivory : "#dcb78f",
        1,
      );
    });
  }
  function table(x, z, w, d, h = 0.75) {
    obstacle(box(x, z, w, d, h - 0.06, 0.06, oak, 2), true);
    for (const s of [x + 4, x + w - 7])
      for (const t of [z + 4, z + d - 7]) box(s, t, 3, 3, 0, h - 0.06, trim);
  }
  function chair(x, z, a) {
    local(x, z, a, () => {
      table(-15, -14, 30, 28, 0.45);
      box(-15, 10, 30, 4, 0.42, 0.4, oak, 2);
      box(-14, -14, 28, 24, 0.45, 0.05, "#e3b790", 2);
    });
  }
  function sink(x, z, w, d) {
    box(x, z, w, d, 0.88, 0.055, ivory, 2);
    box(x + 4, z + 4, w - 8, d - 8, 0.935, 0.01, "#bfcac6", 1);
    disk(x + w / 2, z + 4, 1.6, 0.94, 0.16, steel);
    box(x + w / 2 - 1.5, z + 4, 3, 10, 1.08, 0.025, steel);
  }
  function hob(x, z, w, d) {
    box(x, z, w, d, 0.88, 0.045, dark, 2);
    for (const i of [0.27, 0.73])
      disk(x + w * i, z + d / 2, 8, 0.925, 0.012, steel);
  }
  function plant(x, z, r, y) {
    disk(x, z, r * 0.57, y, 0.13, "#b8724c");
    for (let j = 0; j < 7; j++) {
      const a = j * 0.8976;
      const leaf = mesh(
        new THREE.SphereGeometry(1, 8, 6),
        j % 2 ? "#61815c" : "#8fa76a",
        x + r * 0.44 * Math.sin(a),
        y * k + 14,
        z + r * 0.44 * Math.cos(a),
      );
      leaf.scale.set(r * 0.28, r * 0.37, r * 0.65);
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = a;
      leaf.rotation.x = 0.45;
    }
  }
  for (const [type, ...args] of plan.objects) {
    const [x, z, w, d, a, n] = args;
    parent = fittings;
    switch (type) {
      case "floor":
        parent = root;
        surface(points(x), [1, 3].includes(plan.id) ? "#e3dcd1" : timber);
        break;
      case "tile":
        parent = root;
        surface(
          [
            [x, z],
            [x + w, z],
            [x + w, z + d],
            [x, z + d],
          ],
          tiles,
        );
        break;
      case "walls": {
        parent = shell;
        let last;
        for (const [u, v, cmd] of points(x)) {
          if (cmd !== "M") {
            const [i, j] = last;
            wall(
              Math.min(i, u) - (i === u ? z / 2 : 0),
              Math.min(j, v) - (j === v ? z / 2 : 0),
              Math.abs(i - u) || z,
              Math.abs(j - v) || z,
            );
          }
          last = [u, v];
        }
        break;
      }
      case "block":
        if (w === 6) box(x, z, w, d, 0.48, 0.78, dark, 1);
        else {
          parent = shell;
          wall(x, z, w, d);
        }
        break;
      case "win":
        parent = shell;
        windowUnit(...args);
        break;
      case "door":
        parent = shell;
        local(x, z, d, () => {
          leaves.push(parent);
          box(-2, a > 0 ? -w : 0, 4, w, 0, 2.1, oak);
          disk(2, -a * (w - 7), 2, 0.95, 0.05, trim);
        });
        break;
      case "fold":
        parent = shell;
        local(x, z, d, () => {
          for (const t of [0, 4]) box(t, 0, 3, w * 0.4, 0, 2, ivory);
        });
        break;
      case "path":
        if (z === "#7b776a") {
          parent = shell;
          const p = points(x);
          obstacle(
            box(
              p[0][0] - 1,
              p[0][1],
              3,
              p.at(-1)[1] - p[0][1],
              0,
              2.15,
              "#d7e0d9",
            ),
          );
        }
        if (z === "#887963") {
          parent = shell;
          box(269, 518, 31, 7, 0, 2, ivory);
        }
        break;
      case "bed":
        bed(...args);
        break;
      case "sofa":
        sofa(...args);
        break;
      case "rug":
        box(x, z, w, d, 0.01, 0.018, "#cfbb9c", 1);
        box(x + 4, z + 4, w - 8, d - 8, 0.028, 0.006, "#ebd8bd");
        break;
      case "cabinet": {
        const wardrobe =
          z === 330 ||
          z === 331 ||
          z === 405 ||
          z === 260 ||
          z === 411 ||
          z === 313;
        if (wardrobe && a === 0) cabinet(x + w, z + d, w, d, 180, n, 1.94);
        else cabinet(...args, wardrobe ? 1.94 : d < 40 ? 0.44 : 0.85);
        break;
      }
      case "media":
        local(x, z, w, () => {
          cabinet(0, 0, 112, 24, 0, 3, 0.44);
          box(12, 9, 88, 4, 0.48, 0.68, dark, 1);
        });
        break;
      case "chair":
        chair(...args);
        break;
      case "smalltable":
        table(x - 32, z - 32, 64, 64);
        chair(x - 37, z, 90);
        chair(x + 37, z, -90);
        if (w) chair(x, z + 37, 0);
        plant(x, z, 8, 0.75);
        break;
      case "dining":
        local(x, z, d, () => {
          const len = w * 18;
          table(-29, -len / 2, 58, len);
          for (let j = 0; j < w / 2; j++)
            for (const s of [-1, 1])
              chair(39 * s, 18 + j * 36 - len / 2, -90 * s);
          plant(0, 0, 8, 0.75);
        });
        break;
      case "plant":
        plant(x, z, w, w === 12 ? 0.42 : w <= 14 ? 0.48 : 0);
        break;
      case "toilet":
        local(x, z, w, () => {
          box(0, -18, 14, 36, 0, 0.8, ivory, 3);
          disk(31, 0, 16, 0, 0.43, ivory);
          disk(31, 0, 10, 0.43, 0.01, "#c6d4d4");
        });
        break;
      case "basin":
        if (x !== 400) box(x, z, w, d, 0, 0.88, "#e6d5bd");
        sink(x, z, w, d);
        break;
      case "machine":
        obstacle(box(x, z, 50, 50, 0, 0.85, "#f7f7ef", 2), true);
        disk(x + 25, z + 25, 17, 0.85, 0.02, steel);
        break;
      case "kitchen":
        local(x, z, d, () => {
          cabinet(0, 0, w, 48, 0, 4, 0.85);
          sink(a ? w - 61 : 8, 4, 52, 40);
          hob(a ? 12 : w - 66, 4, 54, 40);
        });
        break;
      case "rect":
        if (a === "#f9f9f6" || a === "#fafaf6") {
          parent = root;
          box(x, z, w, d, -0.13, 0.13, "#b8c1bc");
        } else if (a === "url(#oak)") table(x, z, w, d, 0.42);
        else if (a === "#ced2c7") local(x + w, z, 90, () => hob(0, 0, d, w));
        else if (w >= 53 && w <= 60) {
          obstacle(box(x, z, w, d, 0, 1.73, "#becac9", 2), true);
          box(x, z, w, d, 1.23, 0.018, steel);
        } else cabinet(x, z, w, d, 0, 2, 0.85);
        break;
    }
  }
  // Connect the floor polygons through the openings in the wall centre lines.
  parent = root;
  const bridges =
    plan.id <= 2
      ? [
          [169, 420, 20, 75],
          [286, 412, 20, 88],
          [285, 578, 49, 149],
        ]
      : plan.id <= 4
        ? [
            [337, 554, 20, 95],
            [507, 555, 24, 82],
            [501, 244, 29, 210],
          ]
        : plan.id === 5
          ? [
              [51, 402, 331, 14],
              [680, 497, 20, 76],
              [535, 463, 18, 90],
            ]
          : [
              [151, 454, 341, 18],
              [491, 605, 27, 148],
              [502, 588, 241, 30],
              ...(plan.id === 6
                ? [[906, 550, 20, 94]]
                : [
                    [534, 451, 80, 28],
                    [739, 591, 77, 33],
                  ]),
            ];
  for (const [x, z, w, d] of bridges) {
    floors.push([
      [x, z],
      [x + w, z],
      [x + w, z + d],
      [x, z + d],
    ]);
    box(x, z, w, d, -0.157, 0.156, "#e7dcc9").castShadow = false;
  }
  const ceiling = box(-500, -500, 2200, 2000, 2.625, 0.04, "#fff7ed");
  ceiling.castShadow = false;
  ceiling.visible = false;
  return { root, shell, fittings, blockers, floors, leaves, ceiling };
}
