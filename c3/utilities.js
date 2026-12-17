// Use the same source-sheet calibration for lights, airflow, walls and cameras.
function buildUtilities(flat, plan) {
  const k = plan.unitsPerMetre;
  const point = ([x, z]) => [c3Scale.x(x), c3Scale.z(z)];
  const view = [0, 0, 926, 850];
  const labels = ["Day", "Evening", "TV", "Night"];
  const defaults = { supply: true, pipe: false, drain: false, ledge: false };
  const layers = { ...defaults };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let speed = 0,
    aim = 24,
    routine = "",
    accent = "#9989ff";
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
  const circuits = [];
  const presets = {
    fan: [12, 42, 7, 0],
    down: [24, 66, 6, 0],
    pendant: [40, 70, 12, 0],
    task: [50, 86, 16, 0],
    accent: [0, 42, 12, 0],
    bath: [20, 72, 8, 12],
    entry: [16, 53, 13, 25],
    store: [0, 0, 0, 0],
    cove: [15, 72, 35, 6],
    path: [0, 16, 28, 65],
  };
  const key = {
    fan: "F",
    pendant: "P",
    task: "T",
    accent: "A",
    cove: "C",
    path: "N",
  };
  const color = {
    F: "#35778a",
    P: "#765088",
    T: "#34785d",
    D: "#bb6325",
    A: "#7348c1",
    C: "#997228",
    N: "#586d98",
  };
  function circuit(room, title, kind, ...source) {
    const levels = presets[kind];
    circuits.push({
      id: circuits.length,
      room,
      title,
      kind,
      levels,
      positions: source.map(point),
      amount: levels[0],
      last: levels[1] || 70,
      letter: key[kind] || "D",
    });
  }
  const fixtureRadius = 0.55;
  circuit("Living room", "Fan light", "fan", [654, 447]);
  circuit(
    "Living room",
    "Downlights",
    "down",
    [617, 414],
    [688, 414],
    [617, 486],
    [688, 486],
  );
  circuit("Living room", "Cove light", "cove", [701, 449]);
  circuit("Dining area", "Ring pendant", "pendant", [637, 362]);
  circuit(
    "Entry & hall",
    "Downlights",
    "entry",
    [693, 327],
    [559, 395],
    [436, 395],
  );
  circuit(
    "Entry & hall",
    "Path lights",
    "path",
    [585, 377.4],
    [449, 413.6],
    [414, 377.4],
  );
  circuit("Study", "Downlights", "down", [415, 322], [451, 352]);
  circuit("Study", "Accent strip", "accent", [422, 306]);
  circuit("Main bedroom", "Fan light", "fan", [346, 446]);
  circuit(
    "Main bedroom",
    "Downlights",
    "down",
    [316, 411],
    [371, 411],
    [317, 486],
    [372, 486],
  );
  for (const [name, x] of [
    ["Bedroom 2", 449],
    ["Bedroom 3", 550],
  ]) {
    circuit(name, "Fan light", "fan", [x, 482]);
    circuit(name, "Downlights", "down", [x - 26, 451], [x + 26, 451], [x, 516]);
  }
  circuit("Kitchen", "Downlights", "down", [554, 295], [553, 350]);
  circuit("Kitchen", "Worktop light", "task", [530, 267]);
  circuit("Yard", "Ceiling light", "down", [552, 237]);
  circuit("Main bath", "Ceiling light", "bath", [344, 347]);
  circuit("Bath 2", "Ceiling light", "bath", [492, 346]);
  circuit("Shelter", "Ceiling light", "store", [606, 249]);
  circuit(
    plan.patio ? "Patio" : "Balcony",
    "Outdoor light",
    "down",
    [655, 532],
  );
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
      const tint =
        ch.kind === "accent"
          ? [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16))
          : [255, 189, 115];
      for (const [x, z] of ch.positions) {
        const a = (x * 32) / k,
          b = (z * 32) / k;
        const r =
          32 *
          ({
            task: 1.35,
            path: 0.83,
            accent: 1.42,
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
          stop.addColorStop(
            p,
            "rgba(" + tint.join(",") + "," + intensity * t + ")",
          );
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
    const mount = new THREE.Group();
    mount.userData.utility = "uLamp" + ch.id;
    fixtures.add(mount);
    ch.mount = mount;
    for (const [x, z] of ch.positions) {
      if (ch.kind === "fan") {
        add(mount, tube(1.5, 0.21), bronze, x, 2.5, z);
        add(mount, tube(8.5, 0.11), bronze, x, 2.37, z);
        const r = fixtureRadius * k;
        for (let j = 0; j < 3; j++) {
          const angle = (Math.PI * 2 * j) / 3 + 0.32;
          const blade = add(
            mount,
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
        add(mount, tube(6.65, 0.025), ch.emitter, x, 2.305, z);
      } else if (ch.kind === "pendant") {
        add(mount, tube(4, 0.05), bronze, x, 2.58, z);
        add(mount, tube(0.62, 0.69), bronze, x, 2.24, z);
        for (let j = 0; j < 3; j++) {
          const theta = (j * 2 * Math.PI) / 3;
          const wire = add(
            mount,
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
            mount,
            new THREE.TorusGeometry(16, 1.4, 8, 40),
            m,
            x,
            y,
            z,
          ).rotation.x = Math.PI / 2;
      } else if (["task", "cove", "accent"].includes(ch.kind)) {
        const study = ch.kind === "accent",
          work = ch.kind === "task";
        const span = study ? 70 : work ? 86 : 162;
        add(
          mount,
          new THREE.BoxGeometry(study ? span : 2.6, 2.1, study ? 2.6 : span),
          ch.emitter,
          x,
          2.584,
          z,
        );
      } else if (ch.kind === "path") {
        add(mount, new THREE.BoxGeometry(8, 3, 2), ch.emitter, x, 0.22, z);
      } else {
        add(mount, tube(5, 0.05), white, x, 2.579, z);
        add(mount, tube(4.2, 0.014), ch.emitter, x, 2.548, z);
      }
    }
  }
  // These visual routes are illustrative. The supplied plan shows only
  // the A/C ledge, with no installation details or rated airflows.
  const acPositions = [
    ["Living room", [609, 446], [685, 446]],
    ["Main bedroom", [389, 444], [317, 444]],
    ["Bedroom 2", [405, 466], [477, 466]],
    ["Bedroom 3", [593, 465], [521, 465]],
    ["Study", [462, 338], [412, 338]],
  ];
  const kitchenDevices = [
    ["Cooker hood", [529, 290], [524, 290]],
    ["Prep fan", [529, 216], [546, 254]],
    ["Yard window", [511, 232], [553, 268]],
  ];
  const lines = [
    [
      "pipe",
      [
        [609, 446],
        [606, 396],
        [443, 396],
        [443, 324],
        [432, 324],
        [432, 284],
      ],
    ],
    [
      "pipe",
      [
        [593, 465],
        [593, 396],
      ],
    ],
    [
      "pipe",
      [
        [405, 466],
        [405, 396],
        [443, 396],
      ],
    ],
    [
      "pipe",
      [
        [389, 444],
        [389, 396],
        [405, 396],
      ],
    ],
    [
      "pipe",
      [
        [462, 338],
        [443, 338],
      ],
    ],
    [
      "drain",
      [
        [609, 446],
        [611, 388],
        [510, 388],
        [510, 354],
      ],
    ],
    [
      "drain",
      [
        [593, 465],
        [587, 465],
        [587, 388],
      ],
    ],
    [
      "drain",
      [
        [405, 466],
        [411, 466],
        [411, 388],
        [365, 388],
        [365, 350],
      ],
    ],
    [
      "drain",
      [
        [389, 444],
        [382, 444],
        [382, 388],
      ],
    ],
    [
      "drain",
      [
        [462, 338],
        [495, 338],
        [495, 354],
      ],
    ],
  ].map(([layer, points]) => ({ layer, points: points.map(point) }));
  const lineTones = {
    pipe: "#9265a0",
    drain: "#3380b5",
    ledge: "#c77b30",
    supply: "#168278",
  };
  const routes3d = new THREE.Group();
  airGroup.add(routes3d);
  for (const route of lines) {
    const path = new THREE.CurvePath();
    const h = (route.layer === "pipe" ? 2.46 : 2.25) * k;
    let last;
    for (const [x, z] of route.points) {
      const p = new THREE.Vector3(x, h, z);
      if (last) path.add(new THREE.LineCurve3(last, p));
      last = p;
    }
    route.mesh = add(
      routes3d,
      new THREE.TubeGeometry(
        path,
        Math.ceil(path.getLength() / 3),
        1.65,
        7,
        false,
      ),
      basic(lineTones[route.layer]),
      0,
      0,
      0,
    );
  }
  const ledge = add(
    routes3d,
    new THREE.BoxGeometry(278, 1.6, 60),
    new THREE.MeshBasicMaterial({
      color: lineTones.ledge,
      transparent: true,
      opacity: 0.48,
    }),
    c3Scale.x(393),
    0.03,
    c3Scale.z(281),
  );
  function unit([room, start, end], i, isKitchen) {
    const letter = isKitchen ? String(i + 1) : String.fromCharCode(65 + i);
    const [x, z] = point(start);
    const item = new THREE.Group();
    item.userData.utility = "uToggle" + letter;
    airGroup.add(item);
    const col = isKitchen && i === 0 ? "#b65d2f" : "#007d78";
    const mat = basic(col);
    const group = new THREE.Group();
    const startHeight = isKitchen ? [1.04, 2.03, 1.87][i] : 2.16;
    const endHeight = isKitchen ? [1.65, 1.14, 1.48][i] : 1.31;
    const points = [x, z, ...point(end)];
    let rotor, head;
    if (!isKitchen) {
      const side = points[2] > x ? 1 : -1;
      add(item, new RoundedBoxGeometry(16, 21.8, 65, 3, 3), white, x, 2.2, z);
      add(
        item,
        new THREE.BoxGeometry(2.5, 3.8, 58),
        basic("#425858"),
        x + side * 7.6,
        2.125,
        z,
      );
      add(
        item,
        new THREE.BoxGeometry(2.6, 2.2, 3.6),
        mat,
        x + side * 8,
        2.25,
        z + 21,
      );
    } else if (i === 1) {
      head = new THREE.Group();
      head.position.set(x, 2.03 * k, z);
      item.add(head);
      rotor = new THREE.Group();
      head.add(rotor);
      add(
        item,
        new RoundedBoxGeometry(6, 7, 12, 2, 1.4),
        white,
        x,
        2.05,
        z - 7,
      );
      add(head, new THREE.TorusGeometry(11, 0.95, 8, 32), white, 0, 0, 0);
      add(head, new THREE.TorusGeometry(8, 0.35, 6, 32), white, 0, 0, 1.4);
      add(head, new THREE.SphereGeometry(2.6, 16, 10), mat, 0, 0, 0);
      for (let n = 0; n < 5; n++) {
        const a = (n * 2 * Math.PI) / 5;
        const blade = add(
          rotor,
          new RoundedBoxGeometry(8, 4, 1.2, 2, 0.5),
          bronze,
          Math.cos(a) * 5.5,
          (Math.sin(a) * 5.5) / k,
          0,
        );
        blade.rotation.z = a + 0.25;
      }
    } else if (i === 0) {
      add(
        item,
        new RoundedBoxGeometry(4, 2, 46, 2, 0.6),
        mat,
        c3Scale.x(528.9),
        1.733,
        z,
      );
    } else {
      add(item, new RoundedBoxGeometry(2.6, 13.5, 3, 2, 0.7), mat, x, 1.61, z);
    }
    item.add(group);
    const shaft = add(
      group,
      new THREE.CylinderGeometry(1.8, 1.8, 1, 10),
      mat,
      0,
      0,
      0,
    );
    const tip = add(group, new THREE.ConeGeometry(6, 13, 12), mat, 0, 0, 0);
    function direct() {
      if (head) {
        const theta = THREE.MathUtils.degToRad(aim);
        head.rotation.set(0.35, theta, 0, "YXZ");
        const reach = speed === 2 ? 106 : 79;
        points[2] = x + Math.sin(theta) * reach;
        points[3] = z + Math.cos(theta) * reach;
      }
      const direction = new THREE.Vector3(
        points[2] - x,
        (endHeight - startHeight) * k,
        points[3] - z,
      );
      const length = direction.length() - 11;
      direction.normalize();
      group.position.set(x, startHeight * k, z).addScaledVector(direction, 11);
      group.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction,
      );
      shaft.scale.y = length - 12;
      shaft.position.y = (length - 12) / 2;
      tip.position.y = length - 6;
    }
    direct();
    return {
      room,
      letter,
      points,
      on: !isKitchen,
      item,
      group,
      mat,
      color: col,
      isKitchen,
      rotor,
      direct,
      targetY: isKitchen && i === 0 ? 1.48 : startHeight,
    };
  }
  const air = acPositions.map((spec, i) => unit(spec, i, false));
  const kitchen = kitchenDevices.map((spec, i) => unit(spec, i, true));
  const allAir = air.concat(kitchen);
  const [hood, fan, yard] = kitchen;
  const modes = (key) => `<div class="u-views" role="group" aria-label="View">
    ${btn(key + "Plan", "Plan", "map")} ${btn(key + "Cube", "3D", "box")} ${btn(key + "Walk", "Walk", "footprints")}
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
    C: "Cove",
    A: "Accent",
    N: "Night path",
  })
    .map(
      ([key, name]) =>
        `<span><b style="--unit:${color[key]}">${key}</b>${name}</span>`,
    )
    .join("");
  function dimmer(ch) {
    const name = ch.room + " " + ch.title;
    const detail =
      {
        fan: "Soft fill",
        task: "Prep area",
        pendant: "Dining table",
        accent: "Wall wash",
        cove: "Indirect light",
      }[ch.kind] || ch.positions.length + " × dimmable";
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
      ${room === "Study" ? '<label class="c3-tone">Accent colour <input type="color" id="uColour" value="#9989ff"></label>' : ""}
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
      <p class="u-copy">Fixture locations and light levels are illustrative.</p>
    </div>`;
  const focusRoom = (slot) =>
    slot === hood ? "Kitchen" : slot.isKitchen ? "Yard" : slot.room;
  const speedLabels = ["Off", "Low", "High"];
  function airSwitch(slot) {
    const note =
      slot === hood
        ? "Over the hob"
        : slot === fan
          ? "Prep area"
          : slot === yard
            ? "Fresh air"
            : "Across the room";
    const focus =
      "Look at the " +
      slot.room.toLowerCase() +
      (slot.isKitchen ? "" : " aircon");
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
      <div id="uCookModes" class="c3-segment">
        <button data-cook="prep">Prep</button><button data-cook="cook">Cooking</button><button data-cook="after">After</button>
      </div>
      ${allAir.map(airSwitch).join("")}
      <div id="uDirection">
        <h3>Prep fan speed</h3>
        <div class="c3-segment" role="group" aria-label="Prep fan speed">
          ${speedLabels.map((name, i) => `<button data-speed="${i}">${name}</button>`).join("")}
        </div>
        <label for="uAim" class="c3-tone">Air direction <output id="uAngle" for="uAim"></output></label>
        <input id="uAim" type="range" min="0" max="30" step="1">
        <div class="c3-ends"><span>Along counter</span><span>Towards aisle</span></div>
        <p class="u-copy" id="uKitchenTip" role="status"></p>
      </div>
      <div id="uLayers">
        <h3>View layers</h3>
        <div class="c3-layers">
          ${Object.entries({
            supply: "Airflow",
            pipe: "Refrigerant",
            drain: "Drainage",
            ledge: "A/C ledge",
          })
            .map(
              ([key, name]) =>
                `<button data-layer="${key}" style="--tone:${lineTones[key]}"><i></i>${name}</button>`,
            )
            .join("")}
        </div>
        <p class="u-copy">Tap a unit or its marker to switch it on or off. Use the eye to see it from inside the room.</p>
        <p class="u-copy">Example positions and routes only. A site check is needed for clearances, wall openings and drain slopes.</p>
      </div>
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
    const size = Math.max(15, Math.min(29, fit * 38));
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
      if (airPage === "rooms") {
        if (layers.ledge)
          routes.push(
            `<rect x="87" y="147" width="277" height="68" rx="7" fill="${lineTones.ledge}" opacity=".4"/>`,
          );
        for (const line of lines) {
          if (!layers[line.layer]) continue;
          const coords = line.points.map((p) => p.join(",")).join(" ");
          routes.push(`<polyline points="${coords}" stroke="white" stroke-width="9" fill="none" stroke-linejoin="round"/>
            <polyline points="${coords}" stroke="${lineTones[line.layer]}" stroke-width="5.5" ${line.layer === "drain" ? 'stroke-dasharray="8 5"' : ""} fill="none" stroke-linejoin="round"/>`);
        }
      }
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
        if (!slot.on || (!slot.isKitchen && !layers.supply)) continue;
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
    // Match the lowered shell in dollhouse mode. The fixed hood and
    // hob keep their full height, so the hood indicator follows them.
    airGroup.scale.y = walk ? 1 : airPage === "rooms" ? 0.46 : 1;
    fan.item.scale.y = yard.item.scale.y = walk ? 1 : 0.45;
    fixtures.scale.y = walk ? 1 : 0.76;
    routes3d.visible = airPage === "rooms";
    ledge.visible = layers.ledge;
    for (const route of lines) route.mesh.visible = layers[route.layer];
    isOn("fans", fixtures.visible);
    $("fans").title =
      (fixtures.visible ? "Hide" : "Show") + " ceiling fans and lights";
    isOn("walkLights", lighting);
    isOn("walkAir", airTab);
    for (const prefix of ["uLight", "uAir"]) {
      isOn(prefix + "Plan", mode === "plan");
      isOn(prefix + "Cube", mode === "cube");
      isOn(prefix + "Walk", walk);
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
        .lerp(
          new THREE.Color(ch.kind === "accent" ? accent : "#fff7c7"),
          Math.sqrt(ch.amount / 100),
        );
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
    $("uColour").value = accent;
    $("uLayers").hidden = kitchenMode;
    $("uDirection").hidden = $("uCookModes").hidden = !kitchenMode;
    for (const b of $("uLayers").querySelectorAll("[data-layer]"))
      isActive(b, layers[b.dataset.layer]);
    for (const b of $("uDirection").querySelectorAll("[data-speed]"))
      isActive(b, speed === Number(b.dataset.speed));
    for (const b of $("uCookModes").querySelectorAll("[data-cook]"))
      isActive(b, routine === b.dataset.cook);
    $("uAim").value = aim;
    $("uAngle").value = aim + "°";
    $("uKitchenTip").textContent =
      routine === "after"
        ? "The hood runs with the yard window open. Switch off once steam has cleared."
        : speed
          ? "Turn the prep fan off before using a gas hob or frying."
          : hood.on && !yard.on
            ? "Open the yard window to bring in outdoor air."
            : "Arrows show example directions. Actual airflow depends on the fittings and conditions outside.";
    fan.on = speed > 0;
    fan.direct();
    $("uToggle2").querySelector("small").textContent = speedLabels[speed];
    $("uToggle3").querySelector("small").textContent = yard.on
      ? "Open"
      : "Closed";
    for (const slot of allAir) {
      $("uSlot" + slot.letter).hidden = slot.isKitchen !== kitchenMode;
      isOn("uToggle" + slot.letter, slot.on);
      slot.item.visible = slot.isKitchen === kitchenMode;
      slot.group.visible = slot.on && (slot.isKitchen || layers.supply);
      slot.mat.color.set(slot.on ? slot.color : "#948677");
    }
    paintLight();
    visible();
    paintPlan();
    requestDraw();
  }
  function isActive(button, on) {
    button.setAttribute("aria-pressed", String(on));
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
  $("uReset").onclick = () => {
    accent = "#9989ff";
    preset(evening ? 1 : 0);
  };
  $("uColour").oninput = (e) => {
    accent = e.target.value;
    const strip = circuits.find((c) => c.kind === "accent");
    edit(strip, strip.amount || 50);
  };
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
    if (group === kitchen) {
      speed = on ? 1 : 0;
      routine = "";
    }
    update();
  };
  for (const button of $("uLayers").querySelectorAll("[data-layer]")) {
    const key = button.dataset.layer;
    button.onclick = () => {
      layers[key] = !layers[key];
      update();
    };
  }
  for (const b of $("uCookModes").querySelectorAll("[data-cook]"))
    b.onclick = () => {
      routine = b.dataset.cook;
      const prep = routine === "prep";
      hood.on = yard.on = !prep;
      speed = prep ? 1 : 0;
      if (prep) aim = 24;
      update();
    };
  for (const button of $("uDirection").querySelectorAll("[data-speed]"))
    button.onclick = () => {
      speed = Number(button.dataset.speed);
      routine = "";
      update();
    };
  $("uAim").oninput = (e) => {
    aim = Number(e.target.value);
    if (!speed) speed = 1;
    routine = "";
    update();
  };
  function inspect(slot) {
    if (mode !== "walk") setMode("walk");
    if (document.body.classList.contains("wide")) $("expandView").click();
    openTab("air");
    walk.goTo(focusRoom(slot));
    // From the room entrance the bathroom's return wall hides the hood.
    if (slot === hood) walk.teleport(c3Scale.x(558) / k, c3Scale.z(304) / k);
    const [x, z] = slot.points;
    walk.aimAt(x / k, slot.targetY, z / k);
  }
  for (const s of allAir) {
    $("uToggle" + s.letter).onclick = () => {
      if (s.isKitchen) routine = "";
      if (s === fan) speed = (speed + 1) % 3;
      else s.on = !s.on;
      update();
    };
    $("uFocus" + s.letter).onclick = () => inspect(s);
  }
  for (const prefix of ["uAir", "uLight"]) {
    for (const [suffix, next] of [
      ["Plan", "plan"],
      ["Cube", "cube"],
    ]) {
      $(prefix + suffix).onclick = () => {
        setMode(next);
        visible();
        paintPlan();
      };
    }
    $(prefix + "Walk").onclick = () => {
      if (prefix === "uAir") inspect(airPage === "rooms" ? air[0] : hood);
      else {
        setMode("walk");
        if (document.body.classList.contains("wide")) $("expandView").click();
        openTab("lighting");
        walk.goTo("Living room");
      }
    };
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
  // Keep the viewer's shareable utility routes. The letters refer to
  // C3's own map markers and the kitchen links target its actual fittings.
  function visitLink(route) {
    const hash = route.replace(/^#realistic\//i, "#").toLowerCase();
    const match =
      /^#(walkthrough\/)?(lighting|coves|aircon|kitchen-airflow)(?:\/(3d|[a-e]|hood|fan|yard|prep|cook|after))?$/.exec(
        hash,
      );
    if (!match) return false;
    const [, inside, page, detail] = match;
    const lighting = page === "lighting" || page === "coves";
    const isKitchen = page === "kitchen-airflow";
    if (!lighting) airPage = isKitchen ? "kitchen" : "rooms";
    if (!inside) setMode(detail === "3d" ? "cube" : "plan");
    openTab(lighting ? "lighting" : "air");
    if (lighting) {
      if (page === "coves") $("uMood1").click();
      if (inside) $("uLightWalk").click();
    } else {
      if (isKitchen && ["prep", "cook", "after"].includes(detail)) {
        $("uCookModes")
          .querySelector('[data-cook="' + detail + '"]')
          .click();
      } else update();
      if (inside) {
        const unit = isKitchen
          ? { hood, fan, yard, cook: hood, after: yard }[detail] || fan
          : air.find((slot) => slot.letter.toLowerCase() === detail) || air[0];
        inspect(unit);
      }
    }
    return true;
  }
  update();
  let lastFrame = 0;
  return {
    visitLink,
    actionAt(hit) {
      let obj = hit?.object;
      while (obj && !obj.userData.utility) obj = obj.parent;
      if (!obj) return null;
      const button = $(obj.userData.utility);
      const label =
        button.getAttribute("aria-label") ||
        button.querySelector("span").firstChild.textContent;
      return { label, run: () => button.click() };
    },
    setTab(name) {
      tab = name;
      visible();
      paintPlan();
      requestDraw();
    },
    frame(t) {
      if (currentMode !== mode) visible();
      // Without the dining table, move the pendant up for headroom.
      for (const ch of circuits) {
        ch.mount.visible =
          mode !== "cube" ||
          !currentRoom ||
          ch.room === currentRoom ||
          (ch.room === "Entry & hall" && currentRoom === "Entry");
        if (ch.kind === "pendant") {
          const offset = flat.fittings.visible ? 0 : 0.85;
          ch.mount.position.y = k * offset;
          ch.mount.children.forEach((o, i) => (o.visible = !offset || i >= 5));
        }
      }
      if (
        mode !== "plan" &&
        tab === "air" &&
        airPage === "kitchen" &&
        speed &&
        !still.matches
      ) {
        fan.rotor.rotation.z -= Math.min(75, t - lastFrame) * (0.006 * speed);
        requestDraw();
      }
      lastFrame = t;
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
        accent,
        speed,
        aim,
        routine,
        layers: { ...layers },
      };
    },
    restore(state = {}) {
      ceiling = !!state.ceiling;
      previewCeiling = state.previewCeiling !== false;
      airPage = state.airPage === "kitchen" ? "kitchen" : "rooms";
      accent = /^#[0-9a-f]{6}$/i.test(state.accent) ? state.accent : "#9989ff";
      speed = [0, 1, 2].includes(state.speed) ? state.speed : 0;
      aim = Number.isFinite(state.aim)
        ? THREE.MathUtils.clamp(state.aim, 0, 30)
        : 24;
      routine = state.routine || "";
      for (const key in defaults)
        layers[key] = state.layers?.[key] ?? defaults[key];
      backup = null;
      mood = Number.isInteger(state.mood) ? state.mood : evening ? 1 : 0;
      circuits.forEach(
        (c, i) =>
          (c.amount = Number.isFinite(state.levels?.[i])
            ? Math.round(Math.max(0, Math.min(100, state.levels[i])))
            : (c.levels[mood] ?? 0)),
      );
      allAir.forEach((a, i) => (a.on = state.air?.[i] ?? !a.isKitchen));
      update();
    },
  };
}
