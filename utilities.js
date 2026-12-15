// Optional concept previews, separate from the furniture and HDB source data.
function buildUtilities(flat, plan) {
  const k = plan.unitsPerMetre;
  const type = plan.id < 3 ? 0 : plan.id < 5 ? 1 : plan.id - 3;
  const twoRoom = type < 2;
  const labels = ["Day", "Evening", "TV", "Night"];
  const views = [
    [-31, -18, 664, 910],
    [-21, -22, 780, 837],
    [-27, -20, 896, 874],
    [-32, -20, 1106, 910],
    [-32, -20, 1106, 910],
  ];
  const view = views[type];
  let tab = "layouts",
    ceiling = false,
    previewCeiling = true,
    mood = 0,
    backup = null,
    airPage = "rooms",
    evening = false;
  let currentMode = "",
    dirty = true;
  const stage = $("stage"),
    drawing = $("drawing");
  const btn = (id, label, name, extra = "") =>
    `<button type="button" id="${id}" ${extra}>${icon(name)}<span>${label}</span></button>`;
  const isOn = (id, on) => $(id).setAttribute("aria-pressed", String(on));
  // Keep the fixture coordinates in the same units as each drawing.
  const circuits = [];
  const presets = {
    fan: [12, 50, 9, 0],
    down: [22, 65, 15, 0],
    pendant: [28, 68, 12, 0],
    task: [40, 86, 16, 0],
    bath: [20, 72, 8, 12],
    entry: [16, 53, 13, 25],
    store: [0, 0, 0, 0],
  };
  const key = {
    fan: "F",
    pendant: "P",
    task: "T",
    bath: "D",
    entry: "D",
    store: "D",
    down: "D",
  };
  const color = { F: "#35778a", P: "#765088", T: "#34785d", D: "#bb6325" };
  function circuit(room, title, kind, positions) {
    const id = circuits.length;
    const levels = presets[kind];
    circuits.push({
      id,
      room,
      title,
      kind,
      positions,
      levels,
      amount: levels[0],
      last: levels[1] || 70,
      letter: key[kind],
    });
  }
  const [lx, lz] = [
    [166, 190],
    [410, 171],
    [677, 257],
    [895, 302],
    [895, 302],
  ][type];
  const dining = plan.objects.find(
    (o) => o[0] === "smalltable" || o[0] === "dining",
  );
  const beds = plan.objects.filter((o) => o[0] === "bed" && o[3] > 90);
  const bedroomNames = beds.map((b, i) =>
    twoRoom ? "Bedroom" : i === 0 ? "Main bedroom" : "Bedroom " + (i + 1),
  );
  const bedCentres = [
    [[424, 218]],
    [[178, 210]],
    [
      [171, 184],
      [407, 186],
    ],
    [
      [168, 217],
      [401, 203],
      [641, 204],
    ],
    [
      [168, 217],
      [401, 203],
      [641, 204],
    ],
  ][type];
  const fixtureRadius = twoRoom ? 0.48 : 0.58;
  circuit("Living room", "Fan light", "fan", [[lx, lz]]);
  circuit("Living room", "Downlights", "down", [
    [lx - 72, lz - 50],
    [lx + 72, lz + 50],
  ]);
  if (dining)
    circuit("Dining area", "Ring pendant", "pendant", [[dining[1], dining[2]]]);
  bedCentres.forEach(([x, z], i) => {
    circuit(bedroomNames[i], "Fan light", "fan", [[x, z]]);
    const dz = plan.id === 5 && i === 1 ? -48 : 48;
    circuit(bedroomNames[i], "Downlights", "down", [
      [x - 72, z - dz],
      [x + 72, z + dz],
    ]);
  });
  if (plan.id === 4)
    circuit("Extra bed", "Ceiling light", "down", [[183, 469]]);
  const wet = plan.rooms.filter((r) => /kitchen|bath|shelter|yard/i.test(r[2]));
  let bathIndex = 0;
  for (const [x, z, label] of wet) {
    const bath = label === "Bath",
      storage = label === "Shelter";
    let room = label;
    if (bath && !twoRoom)
      room = bathIndex++ === 0 ? "Main bath" : "Common bath";
    // Leave the printed room names readable beneath the plan markers.
    let pos = [x, z + 48];
    if (label === "Kitchen")
      pos = [[432, 741], [582, 412], null, [606, 643], [652, 648]][type];
    if (label === "Kitchen / utility") pos = [377, 585];
    if (label === "Dry kitchen") pos = [467, 447];
    if (storage && twoRoom) pos = [x, z + 39];
    if (bath && type >= 3) pos = x < 335 ? [229, 574] : [416, 492];
    if (storage && type === 4) pos = [599, 495];
    circuit(room, "Ceiling light", bath ? "bath" : storage ? "store" : "down", [
      pos,
    ]);
    if (label === "Kitchen" || label === "Kitchen / utility")
      circuit(room, "Worktop light", "task", [
        [
          [406, 620],
          [671, 403],
          [432, 728],
          [606, 774],
          [627, 776],
        ][type],
      ]);
  }
  circuit("Entry", "Downlight", "entry", [plan.entry]);
  // One low-resolution light field shared by all opaque surfaces. Only
  // fixture edits redraw it, avoiding one WebGL light per switch.
  const field = document.createElement("canvas");
  field.width = field.height = 512;
  const ctx = field.getContext("2d"),
    texture = new THREE.CanvasTexture(field);
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const materials = new Set();
  flat.root.traverse((obj) => {
    if (obj.material?.isMeshStandardMaterial && !obj.material.transparent)
      materials.add(obj.material);
  });
  for (const material of materials) {
    const prior = material.onBeforeCompile;
    const cache = material.customProgramCacheKey();
    material.customProgramCacheKey = () => cache + "-fixture-field";
    material.onBeforeCompile = function (shader, renderer) {
      prior.call(this, shader, renderer);
      shader.uniforms.fixtureField = { value: texture };
      if (!shader.vertexShader.includes("varying vec3 worldPoint;")) {
        shader.vertexShader =
          "varying vec3 worldPoint;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\n worldPoint=(modelMatrix*vec4(transformed,1.)).xyz;",
          );
        shader.fragmentShader =
          "varying vec3 worldPoint;\n" + shader.fragmentShader;
      }
      shader.fragmentShader =
        "uniform sampler2D fixtureField;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        vec3 glow = texture2D(fixtureField,worldPoint.xz/16.0).rgb;
        outgoingLight += glow * diffuseColor.rgb * mix(0.62,1.0,abs(inverseTransformDirection(normal, viewMatrix).y));
        #include <opaque_fragment>
      `,
        );
    };
    material.needsUpdate = true;
  }
  function paintLight() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 512, 512);
    ctx.globalCompositeOperation = "lighter";
    for (const ch of circuits) {
      if (!ch.amount) continue;
      const intensity = ((evening ? 1 : 0.66) * ch.amount) / 100;
      for (const [x, z] of ch.positions) {
        const a = (x * 32) / k,
          b = (z * 32) / k;
        const r =
          32 *
          ({
            task: 1.35,
            fan: 2.3,
            pendant: 1.75,
            entry: 1.75,
            bath: 1.62,
            store: 1.55,
          }[ch.kind] || 1.9);
        const stop = ctx.createRadialGradient(a, b, 0, a, b, r);
        for (const [p, t] of [
          [0, 0.84],
          [0.45, 0.54],
          [0.8, 0.1],
          [1, 0],
        ])
          stop.addColorStop(p, "rgba(255,189,115," + intensity * t + ")");
        ctx.fillStyle = stop;
        ctx.fillRect(a - r, b - r, 2 * r, 2 * r);
      }
    }
    ctx.globalCompositeOperation = "source-over";
    texture.needsUpdate = true;
  }
  const fixtures = new THREE.Group(),
    airGroup = new THREE.Group();
  fixtures.name = "Ceiling preview";
  airGroup.name = "Airflow preview";
  flat.root.add(fixtures, airGroup);
  const basic = (c) => new THREE.MeshBasicMaterial({ color: c });
  const wood = new THREE.MeshStandardMaterial({
    color: 0x986a4e,
    roughness: 0.58,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x825937,
    roughness: 0.44,
  });
  const white = new THREE.MeshStandardMaterial({ color: 0xfffbf2 });
  function add(group, geo, material, x, y, z) {
    const o = new THREE.Mesh(geo, material);
    o.position.set(x, y * k, z);
    group.add(o);
    return o;
  }
  const tube = (r, h) => new THREE.CylinderGeometry(r, r, h * k, 28);
  for (const ch of circuits) {
    ch.emitter = basic(0xffecc0);
    for (const [x, z] of ch.positions) {
      if (ch.kind === "fan") {
        add(fixtures, tube(1.5, 0.21), bronze, x, 2.5, z);
        add(fixtures, tube(8.5, 0.11), bronze, x, 2.37, z);
        const r = fixtureRadius * k;
        for (let j = 0; j < 3; j++) {
          const angle = (Math.PI * 2 * j) / 3 + 0.32;
          const blade = add(
            fixtures,
            new RoundedBoxGeometry(r - 4, 2.3, 11, 2, 1.1),
            wood,
            x + Math.cos(angle) * (r * 0.5 + 2),
            2.37,
            z + Math.sin(angle) * (r * 0.5 + 2),
          );
          blade.rotation.order = "YXZ";
          blade.rotation.y = -angle;
          blade.rotation.x = 0.12;
        }
        add(fixtures, tube(6.65, 0.025), ch.emitter, x, 2.305, z);
      } else if (ch.kind === "pendant") {
        add(fixtures, tube(4, 0.05), bronze, x, 2.58, z);
        add(fixtures, tube(0.62, 0.69), bronze, x, 2.24, z);
        for (let j = 0; j < 3; j++) {
          const theta = (j * 2 * Math.PI) / 3;
          const wire = add(
            fixtures,
            tube(0.35, Math.hypot(0.18, 16 / k)),
            bronze,
            x + Math.sin(theta) * 8,
            1.815,
            z + Math.cos(theta) * 8,
          );
          wire.rotation.order = "YXZ";
          wire.rotation.y = theta;
          wire.rotation.x = -Math.atan2(16, 0.18 * k);
        }
        for (const [y, m] of [
          [1.73, bronze],
          [1.703, ch.emitter],
        ])
          add(
            fixtures,
            new THREE.TorusGeometry(16, 1.4, 8, 40),
            m,
            x,
            y,
            z,
          ).rotation.x = Math.PI / 2;
      } else {
        add(fixtures, tube(5, 0.05), white, x, 2.579, z);
        add(fixtures, tube(4.2, 0.014), ch.emitter, x, 2.548, z);
      }
    }
  }
  // Arrows indicate only the proposed air direction. They do not estimate
  // thermodynamic performance, pressure, compliance or pipe routing.
  const acPositions = [
    [
      [62, 180, 250, 184],
      [531, 216, 344, 216],
    ],
    [
      [504, 143, 328, 143],
      [73, 215, 246, 215],
    ],
    [
      [556, 253, 794, 253],
      [65, 176, 251, 176],
      [530, 203, 323, 203],
    ],
    [
      [773, 272, 1005, 272],
      [58.5, 225, 246, 225],
      [301, 193, 493, 193],
      [747, 212, 551, 212],
    ],
    [
      [773, 272, 1005, 272],
      [58.5, 225, 246, 225],
      [301, 193, 493, 193],
      [747, 212, 551, 212],
    ],
  ][type];
  const kitchenArrows = [
    [
      [357, 689, 385, 618],
      [536, 751, 367, 740],
    ],
    [
      [569, 439, 676, 440],
      [619, 204, 571, 315],
    ],
    [
      [421, 697, 497, 663],
      [296, 583, 445, 589],
    ],
    [
      [650, 702, 640, 769],
      [517, 646, 700, 649],
    ],
    [
      [688, 702, 640, 769],
      [517, 646, 735, 649],
    ],
  ][type];
  function unit(room, letter, points, isKitchen = false) {
    const [x, z, u, v] = points;
    const item = new THREE.Group();
    airGroup.add(item);
    const fanType = isKitchen && letter === "2";
    const color = isKitchen && !fanType ? "#be6a27" : "#007d78";
    const mat = basic(color),
      group = new THREE.Group();
    item.add(group);
    const outlet = new THREE.Group();
    item.add(outlet);
    const height = 2.18;
    if (!isKitchen) {
      const sign = u > x ? 1 : -1;
      add(
        outlet,
        new RoundedBoxGeometry(17, 24, 67, 3, 3),
        white,
        x,
        height,
        z,
      );
      add(
        outlet,
        new THREE.BoxGeometry(2.5, 4, 61),
        basic("#425858"),
        x + sign * 7.9,
        height - 0.074,
        z,
      );
      add(
        outlet,
        new THREE.BoxGeometry(2.6, 2.2, 3.6),
        mat,
        x + sign * 8,
        height + 0.043,
        z + 22,
      );
    }
    const direction = new THREE.Vector3(
      u - x,
      (isKitchen && !fanType ? 0.62 : -0.86) * k,
      v - z,
    ).normalize();
    const origin = new THREE.Vector3(
      x,
      (isKitchen && !fanType ? 1.1 : 2.1) * k,
      z,
    ).addScaledVector(direction, 11);
    const length =
      new THREE.Vector3(
        u - x,
        (isKitchen && !fanType ? 0.62 : -0.86) * k,
        v - z,
      ).length() - 12;
    const arrow = new THREE.Group();
    group.add(arrow);
    arrow.position.copy(origin);
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, length - 14, 10),
      mat,
    );
    shaft.position.y = (length - 14) * 0.5;
    arrow.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(6.5, 15, 12), mat);
    tip.position.y = length - 7;
    arrow.add(tip);
    return {
      room,
      letter,
      points,
      on: true,
      item,
      group,
      mat,
      color,
      isKitchen,
    };
  }
  const air = acPositions.map((points, i) =>
    unit(
      i === 0 ? "Living room" : bedroomNames[i - 1],
      String.fromCharCode(65 + i),
      points,
    ),
  );
  const kitchen = kitchenArrows.map((points, i) =>
    unit(i === 0 ? "Hood intake" : "Fresh air", String(i + 1), points, true),
  );
  const allAir = air.concat(kitchen);
  const modes = (key) => `<div class="u-views" role="group" aria-label="View">
    ${btn(key + "Plan", "Plan", "map")} ${btn(key + "Cube", "3D view", "box")}
  </div>`;
  const close = (id, label) =>
    `<div class="u-walk"><h3>${label}</h3>${btn(id, "Close", "x")}</div>`;
  const lightRows = new Map();
  for (const ch of circuits) {
    if (!lightRows.has(ch.room)) lightRows.set(ch.room, []);
    lightRows.get(ch.room).push(ch);
  }
  const legend = Object.entries({
    F: "Fan",
    D: "Downlight",
    P: "Pendant",
    T: "Worktop",
  })
    .map(
      ([key, name]) =>
        `<span><b style="--unit:${color[key]}">${key}</b>${name}</span>`,
    )
    .join("");
  function dimmer(ch) {
    const name = ch.room + " " + ch.title;
    const detail =
      { fan: "Soft fill", task: "Prep area", pendant: "Above the table" }[
        ch.kind
      ] || ch.positions.length + " × dimmable";
    return `<div class="u-dimmer" style="--tone:${color[ch.letter]}">
      ${btn("uLamp" + ch.id, ch.letter, "lightbulb", 'aria-label="Toggle ' + name + '"')}
      <label for="uLevel${ch.id}">${ch.title}<small>${detail}</small></label>
      <output id="uOut${ch.id}" for="uLevel${ch.id}"></output>
      <input id="uLevel${ch.id}" aria-label="${name} brightness" type="range" min="0" max="100">
    </div>`;
  }
  const groups = [...lightRows]
    .map(
      ([room, rows]) => `
    <details open><summary>${room}<small>${rows.length}</small>${icon("chevron-down")}</summary>
      ${rows.map(dimmer).join("")}
    </details>`,
    )
    .join("");
  const moods = labels
    .map((label, i) =>
      btn("uMood" + i, label, ["sun", "sunset", "tv", "moon"][i]),
    )
    .join("");
  $("lightingPanel").innerHTML = `
    <div class="u-head">
      ${close("uExitLight", "Lighting")} ${modes("uLight")}
      <div class="u-moods">${moods}</div>
      <div class="u-row">${btn("uAll", "All off", "power")} ${btn("uReset", "Reset lights", "rotate-ccw")}</div>
    </div>
    <div class="u-scroll">
      <p class="u-copy">Example fixtures · Adjust a room or select a scene.</p>
      <div class="u-legend">${legend}</div>
      ${groups}
      <p class="u-copy">Fittings and brightness are illustrative. HDB does not specify these placements.</p>
    </div>`;
  const focusRoom = (slot) =>
    slot.isKitchen
      ? plan.id === 5
        ? "Kitchen / utility"
        : "Kitchen"
      : slot.room;
  function airSwitch(slot) {
    const note = slot.isKitchen
      ? slot.letter === "1"
        ? "Towards the hood"
        : "From the window"
      : "Across the room";
    const focus = "View " + focusRoom(slot) + " in 3D";
    return `<div class="u-unit" id="uSlot${slot.letter}" style="--unit:${slot.color}">
      <button type="button" id="uToggle${slot.letter}"><b>${slot.letter}</b><span>${slot.room}<small>${note}</small></span><i></i></button>
      <button class="u-focus" type="button" id="uFocus${slot.letter}" title="${focus}" aria-label="${focus}">${icon("eye")}</button>
    </div>`;
  }
  $("airPanel").innerHTML = `
    <div class="u-head">
      ${close("uExitAir", "Airflow")}
      <div class="u-pages">${btn("uRooms", "Aircon", "air-vent")} ${btn("uKitchen", "Kitchen", "cooking-pot")}</div>
      ${modes("uAir")}
    </div>
    <div class="u-scroll">
      <div class="u-row"><h3 id="uAirTitle"></h3>${btn("uAirAll", "All off", "power")}</div>
      ${allAir.map(airSwitch).join("")}
      <p class="u-copy">Use the switches to show or hide airflow arrows. Unit positions and air directions are illustrative and separate from HDB’s plan.</p>
    </div>`;
  const overlay = document.createElement("div");
  overlay.id = "utilityOverlay";
  stage.append(overlay);
  function paintPlan() {
    const active = mode === "plan" && ["air", "lighting"].includes(tab);
    overlay.hidden = !active;
    if (!active) return;
    const [ox, oz, w, h] = view;
    const width = drawing.clientWidth,
      height = drawing.clientHeight;
    const fit = Math.min(width / w, height / h);
    const x = drawing.offsetLeft + (width - w * fit) / 2,
      y = drawing.offsetTop + (height - h * fit) / 2;
    const size = Math.max(19, Math.min(31, fit * 36));
    Object.assign(overlay.style, {
      left: x + "px",
      top: y + "px",
      width: w * fit + "px",
      height: h * fit + "px",
      transform: drawing.style.transform,
    });
    if (!dirty && overlay.dataset.fit === String(fit)) return;
    overlay.dataset.fit = fit;
    dirty = false;
    const group = airPage === "rooms" ? air : kitchen;
    const pins = [];
    function mark(u, v, name, label, on, col, id) {
      const left = ((u - ox) / w) * 100,
        top = ((v - oz) / h) * 100;
      pins.push(`<button type="button" aria-pressed="${on}" aria-label="${name}" title="${name}" data-id="${id}"
        style="left:${left}%;top:${top}%;--unit:${col};--size:${size}px">${label}</button>`);
    }
    const routes = [];
    if (tab === "lighting") {
      for (const ch of circuits)
        for (const [u, v] of ch.positions) {
          mark(
            u,
            v,
            ch.room + " " + ch.title,
            ch.letter,
            ch.amount > 0,
            color[ch.letter],
            "uLamp" + ch.id,
          );
          if (ch.amount)
            routes.push(
              `<circle cx="${u}" cy="${v}" r="${k * 0.97}" fill="url(#uLit)" opacity="${ch.amount / 135}"/>`,
            );
        }
    } else {
      for (const slot of group) {
        const [u, v, a, b] = slot.points;
        mark(
          u,
          v,
          slot.room,
          slot.letter,
          slot.on,
          slot.color,
          "uToggle" + slot.letter,
        );
        if (!slot.on) continue;
        const theta = (180 * Math.atan2(b - v, a - u)) / Math.PI;
        const path = `M${u} ${v}L${a} ${b}`;
        routes.push(`
          <path d="${path}" stroke="white" stroke-width="9"/>
          <path d="${path}" stroke="${slot.color}" stroke-width="6"/>
          <path d="${path}" class="u-current" stroke="white" stroke-dasharray="6 15" stroke-width="2"/>
          <path transform="translate(${a} ${b}) rotate(${theta})" d="M-16 -9L2 0L-16 9" stroke-linejoin="round" fill="none" stroke-width="6" stroke="${slot.color}"/>`);
      }
    }
    const focused = Array.from(overlay.querySelectorAll("button")).indexOf(
      document.activeElement,
    );
    overlay.innerHTML = `<svg aria-hidden="true" viewBox="${view.join(" ")}">
      <defs><radialGradient id="uLit"><stop stop-color="#ffb946"/><stop offset="1" stop-color="#ffb946" stop-opacity="0"/></radialGradient></defs>
      ${routes.join("")}
    </svg>${pins.join("")}`;
    const buttons = overlay.querySelectorAll("button");
    if (focused >= 0) buttons[focused]?.focus({ preventScroll: true });
    for (const button of buttons) {
      button.onpointerdown = (e) => e.stopPropagation();
      button.onclick = (e) => {
        e.stopPropagation();
        $(button.dataset.id).click();
      };
    }
  }
  function visible() {
    const walk = mode === "walk";
    const lighting = tab === "lighting",
      airTab = tab === "air";
    fixtures.visible = walk || (lighting ? previewCeiling : ceiling);
    airGroup.visible = airTab;
    isOn("fans", fixtures.visible);
    $("fans").title =
      (fixtures.visible ? "Hide" : "Show") + " ceiling fans and lights";
    isOn("walkLights", lighting);
    isOn("walkAir", airTab);
    for (const prefix of ["uLight", "uAir"]) {
      isOn(prefix + "Plan", mode === "plan");
      isOn(prefix + "Cube", mode === "cube");
    }
    $("airPanel").classList.toggle("u-walking", walk);
    $("lightingPanel").classList.toggle("u-walking", walk);
    currentMode = mode;
    dirty = true;
  }
  function update() {
    dirty = true;
    const muted = circuits.every((c) => !c.amount);
    $("uAll").querySelector("span").textContent = muted ? "All on" : "All off";
    for (let i = 0; i < labels.length; i++) isOn("uMood" + i, mood === i);
    for (const ch of circuits) {
      const input = $("uLevel" + ch.id);
      input.value = ch.amount;
      input.style.setProperty("--pct", ch.amount + "%");
      $("uOut" + ch.id).textContent = ch.amount + "%";
      isOn("uLamp" + ch.id, ch.amount > 0);
      ch.emitter.color
        .set("#948677")
        .lerp(new THREE.Color("#fff7c7"), Math.sqrt(ch.amount / 100));
    }
    const kitchenMode = airPage === "kitchen";
    const group = kitchenMode ? kitchen : air;
    isOn("uRooms", !kitchenMode);
    isOn("uKitchen", kitchenMode);
    $("uAirTitle").textContent = kitchenMode
      ? "Kitchen airflow"
      : "Indoor units";
    $("uAirAll").querySelector("span").textContent = group.some((x) => x.on)
      ? "All off"
      : "All on";
    for (const slot of allAir) {
      $("uSlot" + slot.letter).hidden = slot.isKitchen !== kitchenMode;
      isOn("uToggle" + slot.letter, slot.on);
      slot.item.visible = slot.isKitchen === kitchenMode;
      slot.group.visible = slot.on;
      slot.mat.color.set(slot.on ? slot.color : "#948677");
    }
    paintLight();
    visible();
    paintPlan();
    requestDraw();
  }
  function preset(i) {
    mood = i;
    backup = null;
    for (const ch of circuits) ch.amount = ch.levels[i];
    update();
  }
  function edit(ch, n) {
    ch.amount = n;
    if (n > 0) ch.last = n;
    backup = null;
    mood = -1;
    update();
  }
  $("uAll").onclick = () => {
    if (circuits.some((c) => c.amount)) {
      backup = circuits.map((ch) => ch.amount);
      for (const ch of circuits) ch.amount = 0;
    } else for (const ch of circuits) ch.amount = backup?.[ch.id] ?? 70;
    mood = -1;
    update();
  };
  $("uReset").onclick = () => preset(evening ? 1 : 0);
  for (let i = 0; i < labels.length; i++)
    $("uMood" + i).onclick = () => {
      if (evening !== (i !== 0)) setNight(i !== 0);
      preset(i);
    };
  for (const ch of circuits) {
    $("uLamp" + ch.id).onclick = () => edit(ch, ch.amount === 0 ? ch.last : 0);
    $("uLevel" + ch.id).oninput = (e) => edit(ch, Number(e.target.value));
  }
  $("uRooms").onclick = () => {
    airPage = "rooms";
    update();
  };
  $("uKitchen").onclick = () => {
    airPage = "kitchen";
    update();
  };
  $("uAirAll").onclick = () => {
    const group = airPage === "rooms" ? air : kitchen;
    const on = !group.some((x) => x.on);
    group.forEach((x) => (x.on = on));
    update();
  };
  for (const s of allAir) {
    $("uToggle" + s.letter).onclick = () => {
      s.on = !s.on;
      update();
    };
    $("uFocus" + s.letter).onclick = () => showRoom(focusRoom(s));
  }
  for (const prefix of ["uAir", "uLight"]) {
    $(prefix + "Plan").onclick = () => setMode("plan");
    $(prefix + "Cube").onclick = () => setMode("cube");
  }
  $("uExitAir").onclick = $("uExitLight").onclick = () => openTab("layouts");
  function openWalkTab(name) {
    const collapsed = document.body.classList.contains("wide");
    if (collapsed) $("expandView").click();
    openTab(tab === name && !collapsed ? "layouts" : name);
  }
  $("walkAir").onclick = () => openWalkTab("air");
  $("walkLights").onclick = () => openWalkTab("lighting");
  $("fans").onclick = () => {
    if (tab === "lighting") previewCeiling = !previewCeiling;
    else ceiling = !ceiling;
    visible();
    requestDraw();
  };
  update();
  return {
    setTab(name) {
      tab = name;
      visible();
      paintPlan();
      requestDraw();
    },
    frame(t) {
      if (currentMode !== mode) visible();
      paintPlan();
    },
    setNight(on) {
      evening = on;
      preset(on ? 1 : 0);
    },
    save() {
      return {
        ceiling,
        previewCeiling,
        mood,
        levels: circuits.map((c) => c.amount),
        air: allAir.map((a) => a.on),
        airPage,
      };
    },
    restore(state = {}) {
      ceiling = !!state.ceiling;
      previewCeiling = state.previewCeiling !== false;
      airPage = state.airPage === "kitchen" ? "kitchen" : "rooms";
      backup = null;
      mood = Number.isInteger(state.mood) ? state.mood : evening ? 1 : 0;
      circuits.forEach(
        (c, i) =>
          (c.amount = Number.isFinite(state.levels?.[i])
            ? Math.round(Math.max(0, Math.min(100, state.levels[i])))
            : (c.levels[mood] ?? 0)),
      );
      allAir.forEach((a, i) => (a.on = state.air?.[i] !== false));
      update();
    },
  };
}
