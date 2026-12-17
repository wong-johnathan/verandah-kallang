// C3 takes its horizontal measurements from the source drawing. Vertical
// dimensions are illustrative, in metres. All segments use the same scale.
function buildShell(ctx, plan) {
  const {
    root,
    shell,
    k,
    leaves,
    box,
    mesh,
    disk,
    obstacle,
    local,
    surface,
    ivory,
    trim,
    steel,
    finishes,
    setParent,
  } = ctx;
  const { x: X, z: Z } = c3Scale;
  const sheet = (corners) => corners.map(([x, z]) => [X(x), Z(z)]);
  const outline = sheet([
    [292, 304],
    [397, 304],
    [397, 300],
    [444, 300],
    [444, 280],
    [508, 280],
    [508, 206],
    [634, 206],
    [634, 300],
    [723, 300],
    [723, 356],
    [719, 356],
    [719, 388],
    [709, 388],
    [709, 582],
    [601, 582],
    [601, 530],
    [397, 530],
    [397, 510],
    [292, 510],
  ]);
  // The base includes the RC and A/C ledges. They are not walkable. The
  // ground-floor C3(p) has a garden gate and no bedroom RC ledges.
  const rim = sheet([
    [288, 301],
    [318, 301],
    [318, 259],
    [465, 259],
    [465, 201],
    [639, 201],
    [639, 295],
    [728, 295],
    [728, 357],
    [723, 357],
    [723, 390],
    [714, 390],
    [714, 585],
    [599, 585],
    [599, 555],
    ...(plan.patio
      ? [
          [596, 555],
          [596, 534],
          [504, 534],
          [504, 555],
          [494, 555],
          [494, 534],
          [402, 534],
          [402, 555],
        ]
      : []),
    [392, 555],
    ...(plan.patio
      ? [
          [392, 513],
          [297, 513],
          [297, 536],
        ]
      : [[392, 536]]),
    [288, 536],
  ]);
  const shape = (points) =>
    new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  setParent(root);
  function plinth(bottom, height, bevel, colour) {
    const base = new THREE.ExtrudeGeometry(shape(rim), {
      depth: (height - 2 * bevel) * k,
      bevelEnabled: true,
      bevelThickness: bevel * k,
      bevelSize: bevel * k,
      bevelSegments: 3,
    });
    base.rotateX(-Math.PI / 2);
    mesh(base, colour, 0, (bottom + bevel) * k, 0).castShadow = false;
  }
  plinth(-0.35, 0.2, 0.031, "#88644d");
  plinth(-0.28, 0.225, 0.05, "#bf9870");
  plinth(-0.105, 0.093, 0.032, "#e4c694");
  const pad = 100;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(...rim.map(([x]) => x)) + 2 * pad;
  canvas.height = Math.max(...rim.map(([, z]) => z)) + 2 * pad;
  const c = canvas.getContext("2d");
  c.translate(pad, pad);
  c.beginPath();
  rim.forEach(([x, z]) => c.lineTo(x, z));
  c.closePath();
  for (const [blur, alpha, dx, dz] of [
    [50, 0.2, 12, 23],
    [18, 0.18, 5, 10],
    [7, 0.21, 1, 4],
  ]) {
    c.shadowColor = "rgba(100,58,32," + alpha + ")";
    c.shadowBlur = blur;
    c.shadowOffsetX = dx;
    c.shadowOffsetY = dz;
    c.fill();
  }
  c.shadowColor = "transparent";
  c.globalCompositeOperation = "destination-out";
  c.fill();
  const shadow = mesh(
    new THREE.PlaneGeometry(canvas.width, canvas.height),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
    canvas.width / 2 - pad,
    -0.352 * k,
    canvas.height / 2 - pad,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.receiveShadow = shadow.castShadow = false;
  shadow.raycast = () => {};
  shadow.userData.ignoreFit = true;

  // The original floor is continuous under all doorways. Slim, coplanar
  // tile finishes lap beneath nearby partitions to conceal thresholds.
  surface(outline, finishes.floor("wood"));
  const tile = finishes.floor("tile");
  for (const room of [
    [
      [292, 304],
      [397, 304],
      [397, 375],
      [292, 375],
    ],
    [
      [469, 314],
      [508, 314],
      [508, 206],
      [634, 206],
      [634, 300],
      [601, 300],
      [601, 375],
      [469, 375],
    ],
    [
      [601, 508],
      [709, 508],
      [709, 582],
      [601, 582],
    ],
  ])
    surface(sheet(room), tile);
  const ceiling = new THREE.Group();
  ctx.ceiling = ceiling;
  root.add(ceiling);
  ceiling.visible = false;
  setParent(ceiling);
  const roof = mesh(
    new THREE.ShapeGeometry(shape(outline)),
    new THREE.MeshStandardMaterial({
      color: "#fffaf1",
      side: THREE.DoubleSide,
    }),
    0,
    2.6 * k,
    0,
  );
  roof.rotation.x = -Math.PI / 2;
  roof.castShadow = false;
  const plaster = "#f5eee2",
    cap = "#f7e5cd",
    stone = "#dbd5ca",
    frame = "#4b5959",
    wood = finishes.oak,
    brass = "#bc905c";
  const glass = new THREE.MeshStandardMaterial({
    color: "#b9e2ed",
    roughness: 0.12,
    transparent: true,
    opacity: 0.07,
    depthWrite: false,
  });
  const etched = new THREE.MeshBasicMaterial({
    color: 0xd7e4e2,
    side: THREE.DoubleSide,
  });
  const sheer = new THREE.MeshStandardMaterial({
    color: "#fffaf0",
    roughness: 1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  const walls = [],
    bays = [];
  // Buildings are drawn in source coordinates; use drawing units inside
  // each transformed window/door assembly.
  function piece(x0, z0, x1, z1, y, h, material) {
    return box(X(x0), Z(z0), 2 * (x1 - x0), 2 * (z1 - z0), y, h, material);
  }
  function wall(x0, z0, x1, z1) {
    const x = X(x0),
      z = Z(z0),
      w = 2 * (x1 - x0),
      d = 2 * (z1 - z0);
    walls.push([x, z, w, d]);
    setParent(root);
    box(x, z, w, d, -0.16, 0.16, stone).castShadow = false;
    setParent(shell);
    obstacle(box(x, z, w, d, 0, 2.6, plaster));
    box(x - 0.15, z - 0.15, w + 0.3, d + 0.3, 2.6, 0.035, cap);
    box(x - 0.7, z - 0.7, w + 1.4, d + 1.4, 0.003, 0.086, "#d9c8b7");
  }
  for (const segment of c3Walls) wall(...segment);
  // The dividing fins project past both the C3 and ground-floor windows.
  for (const [x, z] of [
    [289, 510],
    [393, 530],
    [495, 530],
    [597, 530],
  ])
    wall(x, z, x + 7, z + 24);

  // Non-habitable recess behind Bath 2, bounded by solid walls on all
  // four sides. It must never be a valid target for map or VR teleport.
  ctx.blockers.push([
    new THREE.Box3(
      new THREE.Vector3(X(467) / k, 0, Z(280) / k),
      new THREE.Vector3(X(509) / k, 2.6, Z(315) / k),
    ),
    false,
  ]);
  setParent(shell);
  piece(467, 282, 506, 312, 0, 0.03, "#b3bab8").castShadow = false;
  // Flush DB/ST cupboard leaves and finger pull.
  for (const y of [0.06, 1.06])
    piece(704.3, 356, 704.97, 388, y, 0.98, "#e0d6c3");
  piece(703.8, 358, 704.4, 359, 0.86, 0.34, brass);

  // Thin sheet curtains hang just clear of the window frame. Folds are
  // actual geometry so the fabric shades correctly from inside the room.
  function curtains(x, z, w, sill, top) {
    setParent(ceiling);
    local(x, z, 0, () => {
      const width = w * 0.094,
        h = (top + 0.11 - sill) * k;
      for (const edge of [0, w - width]) {
        const g = new THREE.PlaneGeometry(width, h, 32, 4),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i) / width + 0.5,
            t = p.getY(i) / h + 0.5,
            wave = Math.cos(6 * Math.PI * u);
          p.setXYZ(
            i,
            p.getX(i) * (1.08 - 0.16 * t),
            p.getY(i) - wave * 0.43 * (1 - t),
            wave * (1.6 - 0.35 * t) - 0.72 * (1 - t),
          );
        }
        g.computeVertexNormals();
        mesh(g, sheer, edge + width / 2, sill * k + h / 2, -9.6).castShadow =
          false;
      }
      box(-1, -11.4, w + 2, 4.6, top + 0.09, 0.045, ivory).castShadow = false;
    });
  }

  // Each window's X axis follows the sheet from left to right. A vertical
  // bay rotates +X to +Z. Side is the local direction of the outdoors.
  function windowUnit(x0, z0, length, vertical, side, kind, name) {
    const x = X(x0),
      z = Z(z0),
      w = length * 2,
      main = kind === "bed",
      wet = kind === "bath",
      sill = wet ? 1.44 : main ? 0.85 : 1.06,
      top = 2.33,
      panes = Math.ceil(w / (k * 0.93));
    const bay = new THREE.Group();
    bay.position.set(x, 0, z);
    bay.rotation.y = vertical ? -Math.PI / 2 : 0;
    bay.userData.dynamic = true;
    if (main) bay.userData.blind = { width: w, sill, top };
    shell.add(bay);
    bays.push({
      bay,
      main,
      name,
      x: x + (vertical ? 0 : w / 2),
      z: z + (vertical ? w / 2 : 0),
      sign: -side,
    });
    setParent(bay);
    obstacle(box(0, -3.8, w, 7.6, 0, sill, plaster));
    box(0, -5, w, 10, sill - 0.042, 0.06, stone);
    box(0, -3.8, w, 7.6, top + 0.032, 2.6 - top, plaster);
    for (const y of [sill, top]) box(0, -2.4, w, 4.8, y, 0.041, frame);
    for (let i = 0; i <= panes; i++)
      box((i * w) / panes - 1.05, -2.2, 2.1, 4.4, sill, top - sill, frame);
    const view = mesh(
      new THREE.PlaneGeometry(w, (top - sill) * k),
      wet ? etched : finishes.sky,
      w / 2,
      ((top + sill) * k) / 2,
      side * 1.65,
    );
    if (side > 0) view.rotation.y = Math.PI;
    view.castShadow = view.receiveShadow = false;
    box(0, -0.8, w, 1.6, sill, top - sill, glass).castShadow = false;
    box(0, -1.7, w, 3.4, wet ? 1.98 : 1.33, 0.036, frame);
    if (main) curtains(x, z, w, sill, top);
  }
  windowUnit(296, 510, 98, false, 1, "bed", "Main bedroom");
  windowUnit(401, 530, 94, false, 1, "bed", "Bedroom 2");
  windowUnit(503, 530, 94, false, 1, "bed", "Bedroom 3");
  windowUnit(292.5, 347, 26, true, 1, "bath", "Main bath");
  windowUnit(405, 300, 35, false, -1, "study", "Study");
  windowUnit(508, 212, 64, true, 1, "yard", "Yard");

  // Exterior service ledge to the north. Low rails are deliberately
  // separate from the collision outline and floor used by the map.
  setParent(root);
  const ledge = "#a4b0ad",
    edge = "#768786";
  piece(319, 260, 397, 304, -0.12, 0.12, ledge).castShadow = false;
  piece(397, 260, 444, 300, -0.12, 0.12, ledge).castShadow = false;
  piece(444, 260, 467, 280, -0.12, 0.12, ledge).castShadow = false;
  piece(467, 204, 508, 280, -0.12, 0.12, ledge).castShadow = false;
  setParent(shell);
  for (const [x0, z0, x1, z1] of [
    [319, 260, 467, 261],
    [319, 260, 320, 303],
    [466, 206, 467, 261],
  ]) {
    piece(x0, z0, x1, z1, 0, 0.1, edge);
    piece(x0, z0, x1, z1, 1.025, 0.045, edge);
    const n = Math.ceil((x1 - x0 + z1 - z0) / 7);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0 - 1) * i) / n,
        z = z0 + ((z1 - z0 - 1) * i) / n;
      piece(x, z, x + 1, z + 1, 0.1, 0.93, edge).castShadow = false;
    }
  }
  // Railing along the high yard wall, under the window.
  piece(466, 204, 508, 206, 0, 1.07, stone);
  setParent(root);
  if (!plan.patio) {
    for (const [x0, z0, x1, z1] of [
      [290, 510, 397, 534],
      [394, 530, 499, 554],
      [499, 530, 601, 554],
    ]) {
      piece(x0, z0, x1, z1, -0.135, 0.135, "#b9c1bb").castShadow = false;
      piece(x0, z1 - 1.5, x1, z1, -0.02, 0.08, edge);
      for (const x of [x0, x1 - 2]) piece(x, z0, x + 2, z1, 0, 0.06, edge);
    }
  }

  // Solid jambs remain part of collision geometry. The folded/open leaves
  // shown on the cutaway retract in the walk so no door blocks circulation.
  for (const [px, pz, span, angle, hinge, side, kind] of [
    [677, 302, 37, 0, 1, 1, "entry"],
    [578, 244, 31, 90, 1, -1, "shelter"],
    [397, 378, 36, 90, 1, 1, "bed"],
    [359, 375, 31, 0, 1, -1, "bath"],
    [432, 375, 34, 0, 1, -1, "study"],
    [474, 375, 32, 0, 0, -1, "bath"],
    [460, 417, 34, 0, 1, 1, "bed"],
    [503, 417, 34, 0, 0, 1, "bed"],
  ]) {
    const x = X(px),
      z = Z(pz),
      w = span * 2,
      entry = kind === "entry",
      utility = kind === "shelter",
      bath = kind === "bath",
      depth = entry ? 9 : utility ? 20 : angle ? 16 : 9,
      edge = utility ? steel : bath ? "#cbbca9" : trim;
    setParent(shell);
    local(x, z, angle, () => {
      for (const end of [0, w - 2.4])
        obstacle(box(end, -depth / 2, 2.4, depth, 0, 2.15, edge));
      if (entry || bath || utility)
        box(0, -depth / 2, w, depth, 0.007, 0.009, stone).castShadow = false;
      const length = w - 6;
      const pos = hinge ? w - 3 : 3;
      const door = box(
        pos - 1.4,
        side < 0 ? -length : 0,
        2.8,
        length,
        0.012,
        2.1,
        utility ? "#a5b3b1" : bath ? ivory : wood,
      );
      door.castShadow = false;
      leaves.push(door, disk(pos, side * (length - 6), 2.8, 0.98, 0.06, frame));
    });
    setParent(ceiling);
    local(x, z, angle, () => {
      box(0, -depth / 2, w, depth, 2.14, 0.46, plaster);
      box(-0.45, -depth / 2 - 0.4, w + 0.9, depth + 0.8, 2.092, 0.054, edge);
      for (const p of [-1.1, w - 3.4])
        box(p, -depth / 2 - 0.55, 4.5, depth + 1.1, 0, 2.145, edge);
      if (!entry) return;
      obstacle(box(2.3, -2, w - 4.6, 4, 0.006, 2.09, wood));
      for (let i = 0; i < 7; i++)
        box(49 + i * 3, 2, 1.1, 0.32, 0.06, 1.98, "#8b613e");
      box(7, 2, 5.3, 1.2, 0.85, 0.31, frame);
      box(8.5, 3.2, 2.3, 2.2, 0.875, 0.24, brass);
      disk(w / 2, 2.2, 1.1, 1.53, 0.018, frame);
      box(2.3, 2, w - 4.6, 0.41, 0.03, 0.043, trim);
    });
  }

  // A three-track sliding door stays open toward the terrace. Only the
  // stacked leaves on the left block the walking path.
  const slider = new THREE.Group();
  slider.position.set(X(614), 0, Z(508));
  slider.userData.dynamic = true;
  shell.add(slider);
  bays.push({
    bay: slider,
    main: true,
    name: "Living room",
    x: X(659.5),
    z: Z(508),
    sign: -1,
  });
  setParent(slider);
  for (const u of [0, 179]) obstacle(box(u, -3.3, 3, 6.6, 0, 2.34, frame));
  for (let i = 0; i < 3; i++) {
    const a = 1.35 + 1.7 * i,
      b = -2.1 + i * 2.1;
    box(0, b - 0.65, 182, 1.3, 0.003, 0.014, steel).castShadow = false;
    box(a, b - 0.5, 59, 1, 0.04, 2.23, glass).castShadow = false;
    for (const edge of [a, a + 57])
      box(edge, b - 0.9, 2, 1.8, 0.013, 2.31, frame);
    for (const y of [0.017, 2.26]) box(a, b - 0.84, 59, 1.68, y, 0.052, frame);
  }
  box(62, -4, 1.9, 2, 0.91, 0.27, frame);
  ctx.blockers.push([
    new THREE.Box3(
      new THREE.Vector3(X(614) / k, 0, Z(506) / k),
      new THREE.Vector3(X(646) / k, 2.35, Z(510) / k),
    ),
    false,
  ]);
  setParent(ceiling);
  piece(614, 506, 705, 510, 2.32, 0.28, plaster);
  piece(614, 505.7, 705, 510.3, 2.27, 0.06, frame);
  curtains(X(614), Z(508), 182, 0.04, 2.33);

  // Keep railings in the isolated terrace view as well as the full home.
  // The exterior beyond is rendered only in a walk and carries no collision.
  const terrace = new THREE.Group();
  terrace.userData.dynamic = true;
  shell.add(terrace);
  bays.push({ bay: terrace, main: false, x: X(655), z: Z(559) });
  setParent(terrace);
  const railGlass = new THREE.MeshStandardMaterial({
    color: "#a5d0cc",
    roughness: 0.1,
    opacity: 0.16,
    transparent: true,
    depthWrite: false,
  });
  function rail(x, z, length, vertical, gate = false) {
    local(X(x), Z(z), vertical ? 90 : 0, () => {
      const w = length * 2,
        n = Math.ceil(w / (1.04 * k));
      obstacle(box(0, -2.2, w, 4.4, 0, 0.075, frame));
      box(-0.6, -2.1, w + 1.2, 4.2, 1.053, 0.055, frame);
      for (let i = 0; i <= n; i++)
        box((i * w) / n - 1.2, -1.25, 2.4, 2.5, 0.062, 1, frame);
      if (plan.patio) {
        for (let i = 7; i < w - 3; i += 7)
          box(i, -0.8, 1.5, 1.6, 0.065, 1, steel).castShadow = false;
        if (gate) {
          box(w - 7, -2.5, 6.8, 5, 0.76, 0.19, frame);
          box(w - 14, -3.9, 10, 1.6, 0.86, 0.033, brass);
        }
      } else box(0, -0.5, w, 1, 0.073, 0.98, railGlass).castShadow = false;
    });
  }
  rail(601, 554, 28, true);
  rail(709, 569, 13, true);
  if (plan.patio) {
    rail(601, 582, 7, false);
    rail(608, 582, 35, false, true);
    rail(643, 582, 66, false);
  } else rail(601, 582, 108, false);

  // A single panoramic projection continues round all three sides, so
  // the scene remains stationary while crossing the living room slider.
  setParent(ceiling);
  for (const [x, z, len, side] of [
    [655, 583.6, 113, false],
    [599.6, 557, 58, true],
    [710.4, 575, 23, true],
  ]) {
    const g = new THREE.PlaneGeometry(len * 2, 4.3 * k);
    if (side) g.rotateY(Math.PI / 2);
    const sky = mesh(g, finishes.sky, X(x), 1.29 * k, Z(z));
    sky.rotation.y = Math.PI;
    sky.receiveShadow = sky.castShadow = false;
    sky.raycast = () => {};
  }
  setParent(root);
  return { ceiling, rim, walls, bays, plaster, cap, skyMaterial: finishes.sky };
}
