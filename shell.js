// Shell coordinates use the same drawing scale as the corresponding HDB plan.
// One continuous slab per flat keeps thresholds joined, including through
// bathroom, shelter, kitchen and yard openings. Ledges sit outside the slab.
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
    points,
    surface,
    ivory,
    trim,
    steel,
    finishes,
    setParent,
  } = ctx;
  const blinds = [];
  const small = plan.id < 3,
    flex = plan.id < 5,
    three = plan.id === 5;
  const outline = small
    ? "M42 100H551V395H468V574H552V809H334V742H159V657H181V525H42Z"
    : flex
      ? "M53 73H524V183H716V662H516V717H136V538H53Z"
      : three
        ? "M46 71H535V156H827V633H535V774H282V558H46Z"
        : plan.id === 6
          ? "M40 91H754V171H1034V718H750V810H383V612H134V464H40Z"
          : "M40 91H754V171H1034V682H814V810H383V612H134V464H40Z";
  const wetAreas = small
    ? [
        "M293 395H468V574H293Z",
        "M320 574H552V809H334V742H320Z",
        "M42 394H175V525H42Z",
      ]
    : flex
      ? ["M516 183H716V662H516Z", "M136 538H348V717H136Z"]
      : three
        ? ["M46 410H542V630H535V774H282V558H46Z", "M690 486H827V633H690Z"]
        : [
            "M134 464H503V612H134Z",
            ...(plan.id === 6
              ? ["M383 612H503V598H748V810H383Z", "M915 514H1034V718H915Z"]
              : ["M383 612H814V810H383Z", "M507 470H685V608H507Z"]),
          ];
  setParent(root);
  // Extend the display base beneath columns and ledges. This perimeter is
  // separate from the indoor boundary so the plinth never becomes walkable.
  const rim = small
    ? "M30 38H54V94H539V78H563V608H619V780H563V821H322V757H154V651H175V537H30Z"
    : flex
      ? "M41 34H87V67H492V34H536V120H719V171H728V674H534V746H484V732H41Z"
      : three
        ? "M35 37H96V66H486V37H546V151H817V137H839V644H547V785H228V643H35Z"
        : "M29 36H79V86H480V36H549V86H715V36H765V166H1023V153H1045V" +
          (plan.id === 6 ? "729H765" : "692H837") +
          "V821H329V695H124V480H29Z";
  const baseShape = new THREE.Shape(
    points(rim).map(([x, z]) => new THREE.Vector2(x, -z)),
  );
  function slab(bottom, depth, bevel, color) {
    const geo = new THREE.ExtrudeGeometry(baseShape, {
      depth: (depth - 2 * bevel) * k,
      bevelEnabled: true,
      bevelThickness: bevel * k,
      bevelSize: bevel * k,
      bevelSegments: 3,
    });
    geo.rotateX(-Math.PI / 2);
    mesh(geo, color, 0, (bottom + bevel) * k, 0).castShadow = false;
  }
  slab(-0.35, 0.2, 0.031, "#88644d");
  slab(-0.28, 0.225, 0.05, "#bf9870");
  slab(-0.105, 0.093, 0.032, "#e4c694");
  // A broad contact shadow anchors the stepped base independently of the
  // movable sunlight. Its extent is excluded from plan framing and picking.
  const pad = 100;
  const boundary = points(rim);
  const width = Math.max(...boundary.map((p) => p[0])) + pad * 2;
  const depth = Math.max(...boundary.map((p) => p[1])) + pad * 2;
  const paper = document.createElement("canvas");
  paper.width = width;
  paper.height = depth;
  const c = paper.getContext("2d");
  c.translate(pad, pad);
  c.beginPath();
  boundary.forEach(([x, z]) => c.lineTo(x, z));
  c.closePath();
  for (const [blur, alpha, dx, dz] of [
    [50, 0.2, 12, 23],
    [18, 0.18, 5, 10],
    [7, 0.21, 1, 4],
  ]) {
    c.shadowColor = "rgba(101,59,34," + alpha + ")";
    c.shadowBlur = blur;
    c.shadowOffsetX = dx;
    c.shadowOffsetY = dz;
    c.fill();
  }
  c.shadowColor = "transparent";
  c.globalCompositeOperation = "destination-out";
  c.fill();
  const shadow = mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(paper),
      transparent: true,
      depthWrite: false,
    }),
    width * 0.5 - pad,
    -0.352 * k,
    depth * 0.5 - pad,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.receiveShadow = shadow.castShadow = false;
  shadow.raycast = () => {};
  shadow.userData.ignoreFit = true;
  surface(
    points(outline),
    finishes.floor(plan.id === 1 || plan.id === 3 ? "concrete" : "wood"),
  );
  const tile = finishes.floor("tile");
  for (const path of wetAreas) surface(points(path), tile);
  const ceiling = new THREE.Group();
  root.add(ceiling);
  ceiling.visible = false;
  setParent(ceiling);
  const shape = new THREE.Shape(
    points(outline).map(([x, z]) => new THREE.Vector2(x, -z)),
  );
  const roof = mesh(
    new THREE.ShapeGeometry(shape),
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
  const reflectionMaterial = new THREE.MeshBasicMaterial({ color: 0xb2ccdb });
  const plaster = "#f5eee2",
    cap = "#f7e5cd",
    frames = "#535c5b",
    stone = "#d7d4c8",
    wood = finishes.oak;
  const sheer = new THREE.MeshStandardMaterial({
    color: "#fff9ef",
    roughness: 1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const glazing = new THREE.MeshStandardMaterial({
    color: "#badbe4",
    roughness: 0.14,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const walls = [],
    bays = [];
  function wall(x, z, w, d) {
    walls.push([x, z, w, d]);
    setParent(root);
    box(x, z, w, d, -0.16, 0.16, stone).castShadow = false;
    setParent(shell);
    obstacle(box(x, z, w, d, 0, 2.6, plaster));
    box(x - 0.18, z - 0.18, w + 0.36, d + 0.36, 2.6, 0.036, cap);
    box(x - 0.95, z - 0.95, w + 1.9, d + 1.9, 0.001, 0.095, "#d9c8b7");
  }
  // Square off all turns in a wall run without narrowing open doorways.
  function wallRun(path, t) {
    const pts = points(path);
    for (let j = 1; j < pts.length; j++) {
      const [u, v, cmd] = pts[j];
      if (cmd === "M") continue;
      const [i, h, prev] = pts[j - 1],
        vertical = i === u;
      const start = prev === "M" ? 0 : t / 2,
        end = pts[j + 1] && pts[j + 1][2] !== "M" ? t / 2 : 0;
      if (vertical)
        wall(
          u - t / 2,
          Math.min(h, v) - (v > h ? start : end),
          t,
          Math.abs(v - h) + start + end,
        );
      else
        wall(
          Math.min(i, u) - (u > i ? start : end),
          v - t / 2,
          Math.abs(u - i) + start + end,
          t,
        );
    }
  }
  function curtains(w) {
    // Cloth folds hang beside the opening, above the sill. Their ridges
    // use actual normals so fabric catches light as the view turns.
    const width = w * 0.133;
    for (const edge of [0, w - width]) {
      const g = new THREE.PlaneGeometry(width, 1.54 * k, 40, 5),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / width + 0.5,
          t = p.getY(i) / (1.54 * k) + 0.5;
        const wave = Math.cos(8 * Math.PI * u);
        p.setXYZ(
          i,
          p.getX(i) * (1.1 - 0.2 * t),
          p.getY(i) - wave * 0.7 * (1 - t),
          wave * (2.6 - 0.7 * t) + 1.5 * (1 - t),
        );
      }
      g.computeVertexNormals();
      mesh(g, sheer, edge + width / 2, 1.675 * k, 6.1).castShadow = false;
    }
    box(-1, 3, w + 2, 5, 2.43, 0.048, ivory).castShadow = false;
  }
  function windowUnit(x, z, w, a) {
    if (z > 620 && a === 0) return;
    const indoor = x === 501 && a === 90;
    const main = a === 0 && z <= 171;
    const wet = !main && w < 90 && !indoor;
    const sill = wet ? 1.45 : 0.85,
      top = 2.33,
      panes = Math.ceil(w / (k * 0.88));
    setParent(shell);
    const bay = new THREE.Group();
    bay.position.set(x, 0, z);
    bay.rotation.y = (-a * Math.PI) / 180;
    bay.userData.dynamic = true;
    bays.push({ bay, x: x + (a ? 0 : w / 2), z: z + (a ? w / 2 : 0) });
    shell.add(bay);
    setParent(bay);
    {
      obstacle(box(0, -5, w, 10, 0, sill, plaster));
      box(0, -6, w, 12, sill - 0.04, 0.066, stone);
      box(0, -5, w, 10, top + 0.04, 2.6 - top, plaster);
      box(0, -3, w, 6, sill, 0.04, frames);
      box(0, -3, w, 6, top, 0.045, frames);
      for (let i = 0; i <= panes; i++)
        box((i * w) / panes - 1.2, -2.5, 2.4, 5, sill, top - sill, frames);
      box(0, -1, w, 2, sill, top - sill, glazing).castShadow = false;
      if (!indoor) {
        // A plane behind the glass is visible only above the sill.
        const side = (a === 90 && !small) || (a === 0 && z > 500) ? 1 : -1;
        const backdrop = mesh(
          new THREE.PlaneGeometry(w, (top - sill) * k),
          wet
            ? new THREE.MeshBasicMaterial({
                color: 0xd7e5e5,
                side: THREE.DoubleSide,
              })
            : finishes.sky,
          w / 2,
          (sill + top) * k * 0.5,
          side * 1.5,
        );
        backdrop.castShadow = backdrop.receiveShadow = false;
      }
      if (main) {
        const index = blinds.length;
        const names = small
          ? ["Living room", "Bedroom"]
          : flex
            ? ["Bedroom", "Living room"]
            : three
              ? ["Main bedroom", "Bedroom 2", "Living room"]
              : ["Main bedroom", "Bedroom 2", "Bedroom 3", "Living room"];
        // Use a single suspended panel for both scaled and walk-through
        // windows. The dedicated group stays separate from static batches.
        const fabric = finishes.cloth("#fff4dd");
        box(-0.6, 2, w + 1.2, 7, 2.345, 0.112, "#e6dbc5", 1.1);
        const panel = box(0.2, 5.2, w - 0.4, 1, 0, 1, fabric);
        // The exterior face remains visible when the cutaway is turned.
        const backing = box(0.6, -2.15, w - 1.2, 0.2, 0, 1, fabric);
        backing.castShadow = false;
        const bar = box(0.4, 4.7, w - 0.8, 2, 0, 0.036, "#e4d2b4");
        const edging = box(0.4, 4.65, w - 0.8, 2.1, 0, 0.01, "#987855");
        const update = (drop) => {
          const span = (2.35 - sill) * drop;
          panel.visible = span > 0.001;
          panel.position.y = k * (2.35 - span * 0.5);
          panel.scale.y = Math.max(0.001, span * k);
          backing.visible = panel.visible;
          backing.position.y = panel.position.y;
          backing.scale.y = panel.scale.y;
          bar.position.y = k * (2.341 - span);
          edging.position.y = k * (2.318 - span);
        };
        update(0);

        const pane = box(0, -0.1, w, 0.2, sill, top - sill, reflectionMaterial);
        pane.castShadow = false;
        leaves.push(pane);
        for (let i = 0; i < panes; i++) {
          const shine = box(
            ((i + 0.42) * w) / panes,
            1.4,
            2.8,
            0.2,
            sill + 0.08,
            top - sill - 0.15,
            "#e9f6fa",
          );
          shine.geometry = shine.geometry.clone();
          const p = shine.geometry.attributes.position;
          for (let j = 0; j < p.count; j++)
            p.setX(j, p.getX(j) + p.getY(j) * 4.8);
          shine.castShadow = false;
          leaves.push(shine);
        }
        box(0, 1.8, w, 1.1, 1.35, 0.042, frames);
        bay.traverse((o) => (o.userData.blindId = index));
        blinds.push({
          name: names[index],
          x: x + w / 2,
          z,
          width: w,
          update,
          group: bay,
        });
        setParent(ceiling);
        local(x, z, 0, () => curtains(w));
      }
    }
    setParent(shell);
  }
  function ledge(x, z, w, d, ac) {
    setParent(root);
    box(x, z, w, d, -0.14, 0.14, "#b0bdb9");
    const lip = "#868f89";
    for (const end of [0, d - 2]) box(x, z + end, w, 2, -0.025, 0.1, lip);
    for (const end of [0, w - 2]) box(x + end, z, 2, d, -0.025, 0.1, lip);
    if (ac) return;
    if (w < d) {
      for (let i = 9; i < w - 5; i += 9)
        box(x + i, z + 4, 2.2, d - 8, -0.02, 0.046, lip);
    } else {
      for (let i = 9; i < d - 5; i += 9)
        box(x + 4, z + i, w - 8, 2.2, -0.02, 0.046, lip);
    }
  }
  for (const [type, x, z, w, d, a] of plan.objects) {
    if (type === "walls") wallRun(x, z);
    if (type === "block" && w !== 6) wall(x, z, w, d);
    if (type === "win") windowUnit(x, z, w, d);
    if (type === "rect" && (a === "#fafaf6" || a === "#f9f9f6"))
      ledge(
        x,
        z,
        w,
        d,
        small ? x === 468 : flex ? x === 46 : three ? x === 37 : x === 125,
      );
  }
  // The bathroom corner in Type 1 sits just above the window.
  if (small) wall(462.5, 401, 11, 13);
  // Spans are measured between jambs, in drawing units. The entrance is
  // closed in a walk so that the flat never opens into an empty sky.
  const portals = small
    ? [
        [194, 742, 113, 0, "entry", 0, -1],
        [175, 428, 63, 90, "shelter", 0, -1],
        [293, 417, 87, 90, "fold", 1, 1],
      ]
    : flex
      ? [
          [369, 717, 115, 0, "entry", 1, -1],
          [516, 554, 93, 90, "shelter", 0, 1],
          [348, 557, 87, 90, "fold", 0, 1],
        ]
      : three
        ? [
            [566, 633, 101, 0, "entry", 0, -1],
            [690, 505, 58, 90, "shelter", 0, 1],
            [275, 322, 83, 90, "bed", 1, 1],
            [294, 311, 82, 0, "bed", 0, -1],
            [121, 410, 71, 0, "fold", 0, 1],
            [294, 410, 76, 0, "fold", 1, 1],
          ]
        : [
            [376, 370, 89, 90, "bed", 0, 1],
            [437, 365, 75, 0, "bed", 1, -1],
            [534, 365, 76, 0, "bed", 0, -1],
            [224, 464, 70, 0, "fold", 0, 1],
            [406, 464, 77, 0, "fold", 1, 1],
            [501, 668, 76, 90, "fold", 1, 1],
            ...(plan.id === 6
              ? [
                  [778, 718, 101, 0, "entry", 1, -1],
                  [915, 564, 71, 90, "shelter", 0, 1],
                ]
              : [
                  [898, 682, 100, 0, "entry", 1, -1],
                  [542, 470, 57, 0, "shelter", 0, -1],
                ]),
          ];
  for (const [x, z, w, a, kind, right, side] of portals) {
    const front = kind === "entry",
      utility = kind === "shelter",
      fold = kind === "fold";
    const color = utility ? "#8e9996" : fold ? "#dfd8cb" : trim;
    const depth = front || utility ? 21 : 11;
    setParent(shell);
    local(x, z, a, () => {
      for (const u of [0, w - 2.6])
        obstacle(box(u, -depth / 2, 2.6, depth, 0, 2.14, color));
      if (front || fold)
        box(0, -depth / 2, w, depth, 0.013, 0.011, stone).castShadow = false;
      if (front) blockOpening(x, z, w);
      // Keep the panels folded to one side of the bathroom doorway.
      if (fold) {
        const length = Math.min(23, w * 0.32);
        obstacle(
          box(
            right ? w - 8 : 2,
            side < 0 ? -length : 0,
            6,
            length,
            0,
            2.09,
            ivory,
          ),
        );
        box(
          right ? w - 5 : 5,
          side < 0 ? -length : 0,
          1,
          length,
          0.01,
          2.09,
          stone,
        );
      } else {
        local(right ? w - 4 : 4, 0, 0, () => {
          const panel = front ? 0.71 * w : w - 6;
          const start = side < 0 ? -panel : 0,
            grip = side * (panel - 7);
          const door = box(
            -2,
            start,
            4,
            panel,
            0,
            2.1,
            utility ? "#b0bab6" : wood,
          );
          leaves.push(door, disk(0, grip, 3, 0.95, 0.048, frames));
          if (front)
            leaves.push(
              box(right ? 8 - w : panel, -2, w - panel - 8, 4, 0, 2.1, wood),
            );
        });
      }
    });
    // Lintels show at full height only, keeping the cutaway easy to read.
    setParent(ceiling);
    local(x, z, a, () => {
      box(0, -depth / 2, w, depth, 2.14, 0.46, plaster);
      box(-0.8, -depth / 2 - 0.5, w + 1.6, depth + 1, 2.09, 0.055, color);
      if (front) {
        box(2.6, -2, w - 5.2, 4, 0.02, 2.07, wood);
        const handle = right ? w * 0.27 : w * 0.73;
        box(handle - 2, -3.4, 4, 1.4, 0.84, 0.31, frames);
        box(handle - 1.2, -5.5, 2.4, 2.5, 0.87, 0.23, "#bda07a");
        box(handle, -3, 1, 1, 0.01, 2.08, trim);
      }
    });
  }
  // Walk-only collision at the closed entrance, independent of panel state.
  function blockOpening(x, z, w) {
    ctx.blockers.push([
      new THREE.Box3(
        new THREE.Vector3(x / k, 0, (z - 3) / k),
        new THREE.Vector3((x + w) / k, 2.2, (z + 3) / k),
      ),
      false,
    ]);
  }
  if (flex) {
    // Park the sliding partition as in the brochure. Its floor track spans
    // the rest of the opening so the flexible bedroom remains accessible.
    const x = small ? 294 : 298,
      start = small ? 106 : 79,
      stop = small ? 272 : 226,
      edge = small ? 382 : 390;
    setParent(shell);
    obstacle(box(x - 1.8, start, 3.6, stop - start, 0, 2.16, "#dbe0d8"));
    for (const z of [start, stop]) box(x - 2.3, z, 4.6, 2, 0, 2.16, frames);
    box(x - 1.5, stop, 3, edge - stop, 0.004, 0.007, steel).castShadow = false;
    setParent(ceiling);
    box(x - 3, start, 6, edge - start, 2.16, 0.44, plaster);
    box(x - 3, start, 6, edge - start, 2.13, 0.03, frames);
    if (plan.id === 4) {
      setParent(shell);
      obstacle(box(269, 518, 32, 7, 0, 2.1, ivory));
      setParent(ceiling);
      box(297, 390, 6, 144, 2.1, 0.5, plaster);
    }
  }
  setParent(root);
  return {
    ceiling,
    blinds,
    rim: boundary,
    walls,
    bays,
    plaster,
    cap,
    skyMaterial: finishes.sky,
    reflectionMaterial,
  };
}
