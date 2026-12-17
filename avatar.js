// The shared walkthrough character, adapted from hdb-threejs. All joint
// coordinates stay in centimetres and the camera uses scene metres.
function buildAvatar() {
  const unit = plan.unitsPerMetre;
  const { PI, sin, cos, atan2, hypot, max, min, abs } = Math;
  const { clamp, smoothstep } = THREE.MathUtils;
  const rad = PI / 180;
  const view = $("view");
  const canvas = $("model");
  const saved = bundled?.avatar;
  const walker = {
    enabled: false,
    style: "male",
    height: 170,
    model: null,
    direction: 0,
    phase: 0,
    weight: 0,
    snap: true,
    clearance: 0,
  };
  view.insertAdjacentHTML(
    "beforeend",
    `<div class="walkOnly" id="walkDock">
 <div id="walkerBar" class="pill" role="group" aria-label="Walkthrough camera">
  <button id="thirdPerson" aria-pressed="false" title="Toggle third person (V)"><span>Third person</span></button>
  <button id="walkerSize" hidden aria-expanded="false" aria-controls="sizePanel" title="Choose character and height"><span>170 cm</span></button>
 </div>
</div>
<button id="restAction" class="walkOnly pill" hidden></button>
<div id="sizePanel" class="walkOnly" role="group" aria-labelledby="sizeLabel" hidden>
 <div class="line"><strong id="sizeLabel">Character</strong>
 <button id="dismissSize" aria-label="Close height controls">${icon("x")}</button></div>
 <div id="styleChoice" role="group" aria-label="Character style">
  <button id="styleMale" aria-pressed="true">Male</button>
  <button id="styleFemale" aria-pressed="false">Female</button>
 </div>
 <div id="sizeValue">
  <button id="heightDown" aria-label="Decrease height by 1 cm">${icon("minus")}</button>
  <output for="walkerHeight" id="sizeNumber">170 cm</output>
  <button id="heightUp" aria-label="Increase height by 1 cm">${icon("plus")}</button>
 </div>
 <input id="walkerHeight" aria-label="Character height in centimetres" type="range" min="100" max="210" step="1" value="170">
 <div class="line" id="sizeEnds"><span>100 cm</span><button id="heightReset" title="Reset to 170 cm" aria-label="Reset to 170 centimetres">${icon("rotate-ccw")}<span>Reset to 170 cm</span></button><span>210 cm</span></div>
</div>

`,
  );
  $("walkDock").appendChild($("walkHint"));
  $("walkHint").children[1].id = "dragTip";
  const standingIcon =
    '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="5" r="2"/><path d="M5 9h14m-7 0v5m-4 7 4-7 4 7"/></svg>';
  function setSizePanel(open) {
    $("sizePanel").hidden = !open;
    $("walkerSize").setAttribute("aria-expanded", open);
  }
  // The same small portraits mark the style selector and the current character.
  function portrait(female) {
    const hair = female ? "#582f27" : "#362722";
    return `<svg class="portrait" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="none">
   <circle cx="16" cy="16" r="16" fill="${female ? "#ffe6cc" : "#deecdd"}"/>
   <path d="M4.8 27.4q1-5.8 11.2-5.8t11.2 5.8a16 16 0 0 1-22.4 0" fill="${female ? "#bf6555" : "#458374"}"/>
   ${female ? '<path d="M6 14Q6 3 16 3t10 11l1 10q-7 1-11-3-4 4-11 3Z" fill="#582f27"/><ellipse cx="16" cy="23.5" rx="5.6" ry="2.3" fill="#fff1cc"/>' : ""}
   <rect x="8.6" y="6.7" width="14.8" height="16.5" rx="7" fill="#dc976b"/>
   <path d="${female ? "M7 17C4 0 28-2 25 17L21 10Q16 14 10 13Z" : "M8 16Q2 5 11 5C21-1 28 8 24 16L21 10Q16 14 10 12Z"}" fill="${hair}"/>
   <g fill="#382528"><circle cx="13" cy="16" r=".95"/><circle cx="19" cy="16" r=".95"/></g>
   <path d="M14.6 19q1.4 1.35 2.8 0" fill="none" stroke="#7a402e" stroke-width="1.1" stroke-linecap="round"/></svg>`;
  }
  function changeCharacter(style) {
    walker.style = style === "female" ? "female" : "male";
    walker.model?.setStyle(walker.style);
    const female = walker.style === "female";
    $("styleFemale").setAttribute("aria-pressed", female);
    $("styleMale").setAttribute("aria-pressed", !female);
    $("walkerSize").querySelector("svg")?.remove();
    $("walkerSize").insertAdjacentHTML("afterbegin", portrait(female));
    changeHeight(walker.height);
  }
  for (const [id, style] of [
    ["styleMale", "male"],
    ["styleFemale", "female"],
  ]) {
    $(id).insertAdjacentHTML("afterbegin", portrait(style === "female"));
    $(id).onclick = () => changeCharacter(style);
  }
  function changeHeight(value) {
    const cm = (walker.height = THREE.MathUtils.clamp(
      Math.round(value),
      100,
      210,
    ));
    $("walkerHeight").value = cm;
    $("walkerHeight").setAttribute("aria-valuetext", cm + " centimetres");
    $("sizeNumber").value = $("walkerSize").querySelector("span").textContent =
      cm + " cm";
    $("walkerSize").setAttribute(
      "aria-label",
      "Choose character and height, " +
        walker.style +
        ", " +
        cm +
        " centimetres",
    );
    $("heightDown").disabled = cm === 100;
    $("heightUp").disabled = cm === 210;
    walker.model?.root.scale.setScalar(cm / 17000);
    requestDraw();
  }
  function switchPerson(enabled) {
    setSizePanel(false);
    walker.enabled = enabled;
    if (enabled && !walker.model) {
      walker.model = createWalkerModel();
      walker.model.setStyle(walker.style);
      walker.model.root.scale.setScalar(walker.height / 17000);
      walker.model.root.visible = false;
      scene.add(walker.model.root);
    }
    walker.snap = true;
    walker.clearance = 0;
    if (!enabled) leave();
    $("thirdPerson").setAttribute("aria-pressed", enabled);
    $("thirdPerson").innerHTML =
      (enabled ? icon("eye") : standingIcon) +
      "<span>" +
      (enabled ? "First person" : "Third person") +
      "</span>";
    const label = "Switch to " + (enabled ? "first" : "third") + " person";
    $("thirdPerson").title = label + " (V)";
    $("thirdPerson").setAttribute("aria-label", label);
    $("walkerSize").hidden = !enabled;
    $("dragTip").innerHTML =
      icon("move") + (enabled ? "Drag to orbit" : "Drag to look");
    if (mode === "walk")
      canvas.setAttribute(
        "aria-label",
        (enabled ? "Third" : "First") +
          "-person walkthrough. Use WASD to walk, drag to " +
          (enabled ? "orbit" : "look around") +
          ", V to switch view and Escape to exit.",
      );
    requestDraw();
  }
  $("thirdPerson").onclick = () => switchPerson(!walker.enabled);
  $("walkerSize").onclick = () => setSizePanel($("sizePanel").hidden);
  $("dismissSize").onclick = () => {
    setSizePanel(false);
    $("walkerSize").focus();
  };
  $("heightDown").onclick = () => changeHeight(walker.height - 1);
  $("heightUp").onclick = () => changeHeight(walker.height + 1);
  $("heightReset").onclick = () => changeHeight(170);
  $("walkerHeight").oninput = (e) => changeHeight(e.target.valueAsNumber);
  document.addEventListener("pointerdown", (e) => {
    if (!$("sizePanel").hidden && !e.target.closest("#sizePanel,#walkerSize"))
      setSizePanel(false);
  });
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        mode !== "walk" ||
        inVR ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.code === "Escape" && !$("sizePanel").hidden) {
        e.preventDefault();
        e.stopImmediatePropagation();
        $("dismissSize").click();
      }
      if (
        e.code === "KeyV" &&
        !e.repeat &&
        !e.target.matches?.("input, select, textarea")
      ) {
        e.preventDefault();
        switchPerson(!walker.enabled);
      }
    },
    true,
  );

  function createWalkerRest({ root, pelvis, body, head, sides, shade }) {
    const { sin, cos, asin, acos, atan2, sqrt, hypot, PI, min, max } = Math,
      half = PI / 2;
    const clamp = THREE.MathUtils.clamp;
    const relative = new THREE.Quaternion(),
      target = new THREE.Euler();

    // Solve shoulder and elbow in the plane of the reach, accounting for
    // the sideways distance to the elbow and then to the palm. +f is forward.
    function reach({ arm, elbow, s }, x, y, f, out) {
      const side = s * out,
        across = x - arm.position.x - side;
      const a = sqrt(27 * 27 - side * side),
        b = sqrt(31 * 31 - across * across);
      const dy = y - arm.position.y,
        d = hypot(dy, f);
      const upper =
        atan2(f, -dy) -
        acos(clamp((d * d + a * a - b * b) / (2 * a * d), -1, 1));
      const lower = atan2(f - a * sin(upper), -dy - a * cos(upper));
      arm.rotation.set(upper, 0, asin(side / 27));
      relative.setFromEuler(target.set(lower, 0, asin(across / 31)));
      elbow.quaternion.copy(arm.quaternion).invert().multiply(relative);
    }

    function sit(seat, k, move) {
      const sofa = seat.kind === "sofa" || /sofa|armchair/i.test(seat.label);
      const stool = /stool/i.test(seat.label);
      const level =
        (seat.surface ?? (sofa ? 0.46 : stool ? 0.651 : 0.476)) * 100;
      const ground = 0;
      const y = level + 9.9 * k - (sofa ? 1.2 : 0.35) + move * 8 * k;
      const lean = (sofa ? 0.124 : -0.055) - move * 0.26;
      const facing = seat.heading;
      const forward = move * 5 * k + (sofa ? max(0, 35 - 31 * k) : 0);
      root.position.set(
        seat.p / unit + sin(facing) * forward * 0.01,
        y * 0.01,
        seat.q / unit - cos(facing) * forward * 0.01,
      );
      root.rotation.set(0, -facing, 0);
      pelvis.rotation.x = 0;
      body.rotation.set(lean, 0, 0);
      head.rotation.set((sofa ? 0.025 : -0.195) - lean + 0.12 * move, 0, 0);
      shade.position.set(0, (level + 0.52 - y) / k, -2);
      shade.scale.set(0.78, min(0.8, (sofa ? 54 : 36) / (84 * k)), 1);
      shade.rotation.set(-half, 0, 0);
      shade.material.opacity = 0.53 * (1 - move);
      for (const limb of sides) {
        const { leg, calf, shoe, s, shade: contact } = limb;
        // Preserve the shin length. The feet rest flat on the floor when
        // they reach it, and swing freely from a high seat otherwise.
        const drop = (y - ground) / k - 6.58;
        const thighDrop = clamp(drop - 40.5 + 0.23, 1.9, 4.1) + move * 8;
        const thigh = acos(thighDrop / 41);
        const shin = acos(min(1, (drop - thighDrop) / 40.5));
        const gap = max(0, drop - thighDrop - 40.5);
        leg.rotation.set(thigh, 0, 0);
        calf.rotation.set(shin - thigh, 0, 0);
        // The toe of the shoe is 16 cm ahead of the ankle.
        const toe =
          asin(min(0.78, (6.58 + gap) / hypot(6.58, 16))) - atan2(6.58, 16);
        shoe.rotation.set(-shin - toe, -0.095 * s, 0);
        contact.position.set(
          8.45 * s,
          (ground + 0.3 - y) / k,
          -41 * sin(thigh) - 40.5 * sin(shin) - 4.8,
        );
        contact.rotation.set(-half, 0, 0);
        contact.material.opacity = 0.44 / (1 + gap * 0.13);

        if (!sofa && k > 0.74) {
          // Rest the hands on the table to either side of the place setting.
          const dy = ((stool ? 91 : 75.5) - y) / k + 4.3;
          const df = (stool ? 27 : 35) / k - move * 5;
          reach(
            limb,
            (16 * s) / k,
            dy * cos(lean) - df * sin(lean),
            df * cos(lean) + dy * sin(lean),
            2,
          );
        } else {
          const df = 26 + 1.6 * s,
            dy = 11.6 - (df * thighDrop) / 41;
          reach(
            limb,
            s * 8.8,
            dy * cos(lean) - df * sin(lean),
            df * cos(lean) + dy * sin(lean),
            2.6,
          );
        }
        limb.elbow.rotateY(s * 1.42);
      }
    }

    function recline(seat, k, move) {
      const level = (seat.surface ?? 0.59) * 100;
      const back = seat.backAngle || 0;
      const feet = seat.legAngle || 0;
      const facing = seat.heading;
      // The pillow rotates with the adjustable head section, but the hips
      // remain on the fixed portion. Solve the back angle in local bed space.
      const hinge = ((seat.hinge ?? 0.742) - (seat.pillowOffset ?? 0.24)) * 100;
      const along = max(64 * k, hinge * smoothstep(back, 0, 0.15));
      const pillowRise =
        8.3 + hinge * sin(back) + (level - 52 + 8.3) * (cos(back) - 1);
      const y = level + 11.8 * k;
      root.position.set(
        seat.p / unit + sin(facing) * along * 0.01,
        y * 0.01,
        seat.q / unit - cos(facing) * along * 0.01,
      );
      root.rotation.set(0, -facing, 0);
      const torso =
        half - asin(clamp(pillowRise / (66 * k), 0, 0.83)) - move * 0.29;
      pelvis.rotation.x = torso;
      body.rotation.set(0, 0, 0);
      head.rotation.set(-0.145, -0.035, 0);
      shade.position.set(0, (level + 1.45 - y) / k, 0);
      shade.rotation.set(-half, 0, 0);
      shade.scale.set(0.99, 1.65, 1);
      shade.material.opacity = 0.6;
      // Bend at the hips and knees as the legs reach the foot of the bed.
      const span = ((seat.length ?? 1.57) * 100 - along) / k - 5;
      let lower = -5.7,
        slope = 0;
      if (seat.kneeHinge && seat.shinLength) {
        // A short visitor's heels can rest on the rising part of the bed.
        // Estimate the heel position, then solve the leg joints at that height.
        const heel = along + min(80, span) * k;
        const travel = max(
          0,
          heel - (seat.kneeHinge - seat.pillowOffset) * 100,
        );
        const run = seat.shinLength * 100 * cos(feet);
        slope = travel < run ? feet : seat.shinAngle;
        const blanket = 2 * smoothstep(travel, run - 1, run + 3);
        const rise =
          min(run, travel) * Math.tan(feet) +
          max(0, travel - run) * Math.tan(slope);
        lower += (rise + blanket) / k;
      }
      const knee = max(
        41 * sin(feet) - 1 + move * 7,
        lower + 2,
        lower * 0.5 + sqrt(max(0, 40.75 ** 2 - (span * 0.5) ** 2)),
      );
      for (const limb of sides) {
        const { leg, calf, shoe, s, shade: contact } = limb;
        const thigh = half + asin(clamp(knee / 41, -0.92, 0.92));
        const shin = half - asin(clamp((knee - lower) / 40.5, 0, 0.92));
        leg.rotation.set(thigh - torso, 0, 0);
        calf.rotation.set(shin - thigh, 0, 0);
        shoe.rotation.set(0.16, -0.12 * s, 0.06 * s);
        const ankle = 41 * sin(thigh) + 40.5 * sin(shin);
        contact.position.set(8.45 * s, lower - 5.45, -ankle);
        contact.rotation.set(slope - half, 0, 0);
        contact.material.opacity = 0.43;
        // Relaxed elbows beside the ribcage, hands folded over the waist.
        reach(limb, 5.4 * s, 8.2 + 2 * s, 16.2, 5.8);
      }
    }
    return function rest({ seat, scale, progress = 1 }) {
      const lying = isBed(seat);
      pelvis.position.set(0, 0, 0);
      for (const limb of sides) {
        limb.bare.visible = lying;
        limb.shoes.visible = !lying;
      }
      if (lying) recline(seat, scale, 1 - progress);
      else sit(seat, scale, 1 - progress);
    };
  }

  // The rig is modelled in centimetres at 170 cm standing height, facing -Z.
  // Static details are batched per joint so complexity doesn't cost a draw per stitch.
  function createWalkerModel() {
    const group = (parent, x = 0, y = 0, z = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      parent?.add(g);
      return g;
    };
    const root = group(),
      pelvis = group(root, 0, 88),
      body = group(pelvis),
      head = group(body, 0, 54, -1);
    const fabric = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
    });
    const parts = new Map();
    const add = (
      joint,
      g,
      color,
      x = 0,
      y = 0,
      z = 0,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => {
      const batch = parts.get(joint) || { v: [], n: [], c: [], i: [] };
      parts.set(joint, batch);
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      if (rz) g.rotateZ(rz);
      g.translate(x, y, z);
      const offset = batch.v.length / 3,
        c = new THREE.Color(color);
      batch.v.push(...g.attributes.position.array);
      batch.n.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++)
        batch.c.push(c.r, c.g, c.b);
      if (g.index) for (const i of g.index.array) batch.i.push(i + offset);
      else
        for (let i = 0; i < g.attributes.position.count; i++)
          batch.i.push(i + offset);
    };
    const oval = (p, c, x, y, z, a, b, d, ...r) =>
      add(
        p,
        new THREE.SphereGeometry(1, 16, 12).scale(a, b, d),
        c,
        x,
        y,
        z,
        ...r,
      );
    const box = (p, c, x, y, z, w, h, d, r, ...a) =>
      add(p, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, ...a);
    const seam = (p, c, r, path) => {
      const line = new THREE.CatmullRomCurve3(
        path.map((v) => new THREE.Vector3(...v)),
      );
      add(
        p,
        new THREE.TubeGeometry(
          line,
          Math.min(path.length * 3, 16),
          r,
          6,
          false,
        ),
        c,
      );
    };
    // Horizontal elliptical sections, bottom to top. The offsets let the same
    // profile form a curved fringe, a shirt with drape or a tapered trouser leg.
    function shape(p, c, rows, power = 1) {
      const pos = [],
        idx = [],
        n = 24;
      const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), power);
      rows.forEach(([y, rx, rz, z = 0, x = 0], k) => {
        for (let i = 0; i < n; i++) {
          const t = (i * 2 * Math.PI) / n;
          pos.push(x + rx * f(Math.cos(t)), y, z + rz * f(Math.sin(t)));
          if (k) {
            const a = (k - 1) * n + i,
              b = (k - 1) * n + ((i + 1) % n);
            idx.push(a, a + n, b, b, a + n, b + n);
          }
        }
      });
      const end = (rows.length - 1) * n;
      for (let i = 1; i < n - 1; i++)
        idx.push(0, i, i + 1, end, end + i + 1, end + i);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      add(p, g, c);
    }
    // Both outfits use the same joints and material. Only the vertex buffers are
    // swapped, so changing the style preserves an in-progress stride or seat pose.
    const sides = [-1, 1].map((s) => {
      const arm = group(body, s * 18.8, 41),
        elbow = group(arm, 0, -27);
      const leg = group(pelvis, s * 8.45, 0),
        calf = group(leg, 0, -41),
        shoe = group(calf, 0, -40.5);
      const bare = group(shoe),
        shoes = group(shoe);
      bare.visible = false;
      return { s, arm, elbow, leg, calf, shoe, bare, shoes };
    });
    const joints = new Map(),
      outfits = new Map();
    function setStyle(style) {
      const female = style === "female";
      if (!outfits.has(female)) outfits.set(female, makeOutfit(female));
      for (const [joint, g] of outfits.get(female)) {
        let mesh = joints.get(joint);
        if (mesh) mesh.geometry = g;
        else {
          mesh = new THREE.Mesh(g, fabric);
          mesh.receiveShadow = true;
          joints.set(joint, mesh);
          joint.add(mesh);
        }
      }
      for (const limb of sides)
        limb.arm.position.x = limb.s * (female ? 17.4 : 18.8);
    }
    function makeOutfit(female) {
      const skin = female ? "#dc986d" : "#cf885e",
        nose = female ? "#c17c5b" : "#c87e56",
        hair = female ? "#502c25" : "#352624",
        lock = female ? "#68382b" : "#432f29",
        dark = "#251d1f";
      const knit = female ? "#cd715d" : "#4e897b",
        rib = female ? "#a85648" : "#377365",
        thread = female ? "#ee9e78" : "#6c9f8d";
      const canvas = female ? "#4d6072" : "#dfc6a1",
        hem = female ? "#748191" : "#c8ae88",
        ivory = "#ffefce",
        gum = "#805442",
        gold = "#e8ae55";
      // Relaxed knit pullover with ribbing, inset collar and woven trim.
      shape(
        pelvis,
        canvas,
        [
          [-9, 8.9, 6.5],
          [-6, 14, 8.4, 0.66],
          [-3, 16.55, 10.52, 0.9],
          [3, 16.6, 10.5, 1],
          [8, 15, 9],
        ],
        0.87,
      );
      if (female) {
        shape(
          body,
          knit,
          [
            [1, 17.42, 12.3],
            [4, 18.4, 12.9],
            [8, 17.55, 12.2],
            [15, 15.4, 10.85],
            [21, 14.8, 10.5],
            [30, 16.64, 12.2, -0.7],
            [37, 17.08, 12.1, -0.45],
            [43, 17.15, 10.24],
            [47.2, 15.5, 8.4],
            [50, 9.21, 7],
            [51, 6.65, 5.98],
          ],
          0.92,
        );
      } else
        shape(
          body,
          knit,
          [
            [0.7, 16.75, 11.5],
            [2, 17.2, 11.7],
            [6, 17.86, 12.05],
            [10, 17.5, 11.8],
            [17, 17.1, 11.6],
            [30, 18.3, 12.6],
            [40, 19, 12.1],
            [45, 18.6, 10.7],
            [48, 16.7, 9],
            [51, 8.7, 7],
            [51.7, 5, 4],
          ],
          0.92,
        );
      shape(
        pelvis,
        rib,
        [
          [-3.25, 17.4, 12.41],
          [-2.5, 18.05, 13.1],
          [1.4, 18.25, 13.1],
          [2.1, 18.1, 13.06],
        ],
        0.8,
      );
      shape(
        pelvis,
        thread,
        [
          [-1.74, 18.17, 13.18],
          [-1.33, 18.19, 13.18],
        ],
        0.8,
      );
      shape(
        pelvis,
        knit,
        [
          [1.22, 18.16, 13.02],
          [1.75, 18.8, 13.34],
          [4.4, 18.95, 13.6],
          [7, 18.22, 12.77],
          [9.7, 17.16, 11.46],
        ],
        0.81,
      );
      box(
        pelvis,
        "#d3a061",
        -11,
        -0.38,
        11.74,
        2.49,
        3.21,
        0.46,
        0.2,
        0,
        -0.43,
      );
      if (female) {
        // Peter Pan collar, covered buttons and two shoulder tucks.
        shape(body, skin, [
          [46, 5.52, 5.31],
          [52, 4.85, 4.67],
          [58, 4.96, 5.09, -0.9],
        ]);
        shape(body, ivory, [
          [48.4, 10.6, 8.44],
          [49, 10.5, 8.09],
          [50.5, 8.8, 7.29],
          [51.24, 5.57, 5.26],
        ]);
        for (const s of [-1, 1]) {
          oval(
            body,
            ivory,
            4.85 * s,
            47.24,
            -8.26,
            4.89,
            2.91,
            0.86,
            0.44,
            s * -0.17,
            s * 0.39,
          );
          seam(body, rib, 0.24, [
            [6.32 * s, 46.52, 8.38],
            [8.9 * s, 41.4, 9.49],
            [10.37 * s, 38.7, 9.51],
          ]);
        }
        for (const [y, z] of [
          [42, -10.82],
          [36, -12.74],
          [30, -12.92],
        ])
          oval(body, gold, 0, y, z, 0.73, 0.75, 0.54);
      } else {
        // Raglan seams, neck tape and a little sewn-on loop at the back.
        seam(body, rib, 0.25, [
          [-17, 41, 5],
          [-12, 39.56, 9.82],
          [0, 39.03, 12.27],
          [12, 39.56, 9.82],
          [17, 41, 5],
        ]);
        seam(body, thread, 0.16, [
          [-17, 41.52, 5],
          [-12, 40, 9.78],
          [0, 39.54, 12.27],
          [12, 40, 9.78],
          [17, 41.52, 5],
        ]);
        seam(body, thread, 0.44, [
          [0, 43.45, 11.44],
          [0, 41.04, 12.51],
          [0, 38.39, 12.12],
        ]);
        shape(body, skin, [
          [48, 6.1, 5.7],
          [52, 5.7, 5.6],
          [58, 5.6, 5.4, -0.9],
        ]);
        shape(body, ivory, [
          [50, 6.8, 5.8],
          [52, 7.3, 6.5],
          [53, 6.2, 5.9],
        ]);
        shape(body, rib, [
          [48.6, 10, 7.4],
          [49.3, 10.1, 7.8],
          [51.6, 8.3, 7.1],
          [52.2, 7.4, 6.6],
        ]);
      }
      // Face, ears and swept dark hair.
      shape(
        head,
        skin,
        [
          [0.4, 2, 4, -3],
          [1, 4.3, 6.1, -2.7],
          [3, 7.2, 8, -2.2],
          [6, 9.3, 9.7, -1.4],
          [9, 10.45, 10.7, -0.7],
          [13, 10.7, 11],
          [19, 10.3, 10.4],
          [23, 8.4, 8.6],
          [25, 3, 5],
        ],
        0.94,
      );
      for (const s of [-1, 1]) {
        oval(head, skin, 10.3 * s, 9.3, 0.1, 1.9, 3, 1.9);
        oval(head, nose, 10.92 * s, 9.4, -1.05, 0.95, 1.75, 1);
        oval(head, dark, 4.25 * s, 10.2, -10.83, 1, 1.68, 0.64, 0, -s * 0.27);
        oval(head, "#fff8e9", 4.25 * s - 0.25, 10.81, -11.41, 0.27, 0.3, 0.2);
        if (female) {
          oval(head, gold, s * 11.49, 6.57, -2.26, 0.91, 1.04, 0.87);
          seam(head, dark, 0.26, [
            [s * 4.45, 11.35, -11.07],
            [s * 5.28, 11.48, -10.63],
            [s * 5.94, 11.81, -10.37],
          ]);
        }
        seam(head, hair, female ? 0.34 : 0.45, [
          [s * 2.5, 13.57, -10.93],
          [s * 4.6, 14, -10.43],
          [s * 6.5, 13.37, -9.39],
        ]);
      }
      oval(head, nose, 0, 8, -11, 1.16, 1.35, 1.16);
      seam(head, female ? "#aa453b" : "#834934", female ? 0.32 : 0.24, [
        [-2, 5.68, -10.86],
        [0, 5.1, -10.76],
        [2, 5.68, -10.86],
      ]);
      if (female) {
        // A short rounded bob lies close against the neck when reclining.
        shape(
          head,
          hair,
          [
            [-8.7, 4.7, 2.59, 10.08],
            [-7.4, 9.28, 4.36, 9.62],
            [-3, 12.38, 5.88, 8.44],
            [4.5, 12.3, 6.5, 8.25],
            [10, 12.06, 8.59, 5.92],
            [14, 12.06, 10.79, 3.35],
            [17, 12.29, 12.09, 1],
            [20, 12.42, 12.35, 0.29],
            [23, 11.25, 11.31, 0],
            [25.4, 9.12, 9.43, 0],
            [27.24, 5.41, 6.6, 0.05],
            [28, 0.87, 2],
          ],
          0.93,
        );
        for (const s of [-1, 1]) {
          shape(head, hair, [
            [-7.7, 1, 3.2, 1.9, 8.8 * s],
            [-6.6, 3.31, 6.39, 1, 10.37 * s],
            [-4, 4.04, 7.65, 1.56, 10.47 * s],
            [0, 3.9, 8.1, 2.56, 10.14 * s],
            [5, 2.92, 5.15, 4.1, 9.56 * s],
            [11, 2.86, 5.39, 3.44, 9.57 * s],
            [17, 3.52, 8.42, -0.69, 8.87 * s],
            [20, 2.91, 6.63, -1.68, 8.46 * s],
          ]);
          oval(
            head,
            lock,
            s * 9.6,
            15.75,
            -6.31,
            2.22,
            7.79,
            3.18,
            0.14,
            -s * 0.58,
            -s * 0.26,
          );
          seam(head, lock, 0.31, [
            [s * 8, 22.3, 8.18],
            [s * 10.12, 14, 9.69],
            [s * 11.62, 5.2, 10.78],
            [s * 11.15, -4.5, 10.79],
          ]);
        }
        oval(
          head,
          lock,
          3.43,
          20.39,
          -8.8,
          9.05,
          4.82,
          4.56,
          0.04,
          0.16,
          -0.46,
        );
        oval(head, hair, -6.88, 19.09, -7.4, 6.17, 4.7, 4.11, 0.04, -0.2, 0.7);
        // Half-up twist and a little gold clip.
        for (const s of [-1, 1]) {
          seam(head, "#603327", 1.71, [
            [s * 10.1, 17, 6.34],
            [s * 8.41, 14.1, 10.09],
            [s * 4.5, 12.84, 12.49],
            [0, 12, 13],
          ]);
          seam(head, lock, 0.37, [
            [s * 10.8, 16.6, 7.64],
            [s * 8.41, 13.78, 11.86],
            [s * 4.5, 12.54, 14.17],
            [0, 11.67, 14.67],
          ]);
        }
        box(head, gold, 0, 12.2, 14.69, 7.55, 1.69, 0.74, 0.37);
        oval(head, ivory, 0, 12.2, 15.03, 0.84, 0.83, 0.36);
      } else {
        // Comb the lower edge of the cap into a taper at the nape. Project
        // the curved highlights onto the same sections as the underlying mesh.
        const hairline = [
          [3.7, 4, 3.2, 7.9],
          [5, 6.9, 5.3, 6.35],
          [8, 9.1, 7.9, 5.2],
          [11, 10.9, 9.26, 4.15],
          [14, 11.54, 10.77, 2.65],
          [17, 11.8, 12, 0.84],
          [19, 11.9, 12.6, 0],
          [22, 11.7, 12, 0.16],
          [24, 10.6, 11.1, 0.23],
          [26, 8.35, 9.2, 0, 1],
          [27.4, 5.6, 6.7, 0.4, 1.5],
          [28, 1.8, 2.6, 0.4, 1.8],
        ];
        shape(head, hair, hairline);
        for (const [k, start, end] of [
          [0, 1, 11],
          [1, 1, 9],
          [2, 2, 8],
          [3, 4, 10],
        ]) {
          const path = [];
          for (let i = start; i <= end; i++) {
            const t = (Math.PI * i) / 12,
              y =
                17.8 +
                2.32 * k -
                3.6 * Math.sin(t - 0.52 * k) -
                3 * Math.cos(t);
            const n = hairline.findIndex((row) => row[0] > y),
              a = hairline[n - 1],
              b = hairline[n];
            const at = (j) =>
              THREE.MathUtils.lerp(
                a[j] || 0,
                b[j] || 0,
                (y - a[0]) / (b[0] - a[0]),
              );
            path.push([
              at(1) * Math.cos(t) + at(4),
              y,
              at(2) * Math.sin(t) + at(3),
            ]);
          }
          seam(head, "#402d27", 0.34, path);
        }
        oval(
          head,
          lock,
          2.42,
          21.67,
          -8.34,
          10.26,
          4.93,
          5.1,
          -0.08,
          0.06,
          -0.34,
        );
        oval(head, hair, -7.8, 19.8, -7.51, 4.74, 4.14, 3.79, 0.1, -0.32, 0.51);
        oval(head, lock, 9.11, 16.66, -3, 3.28, 6.97, 5.39, 0.03, -0.57, 0.18);
        oval(head, hair, -9.82, 16.6, -2.83, 2.63, 6.8, 5, 0.02, 0.51, -0.2);
      }
      for (const { s, arm, elbow, leg, calf, shoe, shoes, bare } of sides) {
        if (female) {
          shape(arm, skin, [
            [-30, 3.56, 3.8],
            [-27, 4.45, 4.88],
            [-19, 4.9, 5.3],
            [-10, 5.42, 5.65],
          ]);
          shape(arm, knit, [
            [-17.3, 5.65, 6],
            [-15.4, 6.3, 6.67],
            [-10.8, 7.45, 7.74],
            [-5, 7.43, 7.89],
            [0.5, 6.65, 7.02],
            [4, 5.29, 5.72],
            [6.22, 2.68, 3.53, 0, -0.77 * s],
            [7, 0.63, 0.71, 0, -1.57 * s],
          ]);
          shape(arm, rib, [
            [-18.43, 5.67, 6.09],
            [-18, 6.21, 6.5],
            [-14.56, 6.61, 6.87],
            [-14.1, 6.42, 6.84],
          ]);
          shape(arm, ivory, [
            [-17.42, 6.35, 6.65],
            [-16.53, 6.51, 6.79],
          ]);
        } else {
          shape(arm, knit, [
            [-29, 5.2, 5.3],
            [-27, 6.6, 6.4],
            [-18, 6.3, 6.66],
            [-11, 6.7, 7.4],
            [-3, 7.15, 7.8],
            [1.2, 6.7, 7.37],
            [4.6, 5.5, 5.76],
            [6.6, 3.7, 4, -0.3, -0.67 * s],
            [7.9, 1, 1, 0, -1.7 * s],
          ]);
          shape(arm, thread, [
            [-22.6, 6.59, 6.8],
            [-21.5, 6.6, 6.85],
          ]);
          shape(arm, ivory, [
            [-21.5, 6.59, 6.87],
            [-19.1, 6.58, 6.87],
          ]);
        }
        shape(elbow, skin, [
          [-25, 3.05, 3.63],
          [-20, 3.35, 3.8],
          [-12, 4.43, 4.7],
          [-5, 5.07, 5.44],
          [0, 4.52, 5.26],
        ]);
        if (female) {
          oval(elbow, skin, 0, 0.1, 0, 5.026, 4.85, 5.45);
          if (s === -1)
            shape(elbow, gold, [
              [-23, 3.62, 4.3],
              [-21.6, 3.71, 4.39],
            ]);
        } else {
          shape(elbow, knit, [
            [-8, 5.19, 5.7],
            [-6, 6.1, 6.35],
            [-2, 6.56, 6.64],
            [2, 6.36, 6.6],
            [4, 4.8, 5.6],
          ]);
          shape(elbow, rib, [
            [-9, 5.22, 5.46],
            [-8.5, 5.96, 6.08],
            [-5, 6.42, 6.48],
            [-4.38, 5.81, 5.95],
          ]);
        }
        shape(
          elbow,
          skin,
          [
            [-37, 1.1, 1.38, -0.34, -1.32 * s],
            [-36, 2.43, 3.28, 0, -0.78 * s],
            [-32, 2.86, 4.25],
            [-28, 3.16, 4.38],
            [-24, 3, 3.8],
            [-22, 2.7, 3.45],
          ],
          0.87,
        );
        oval(elbow, nose, -s * 1.77, -30, -3.2, 1.66, 3.8, 1.84, 0.4);
        if (s === 1) {
          shape(elbow, dark, [
            [-23.45, 3.34, 4.01],
            [-20.7, 3.59, 4.17],
          ]);
          box(elbow, "#aa8b68", 3.6, -22.1, 0, 1.1, 4.5, 4.1, 0.53);
          box(elbow, dark, 4.12, -22.1, 0, 0.51, 3.92, 3.6, 0.25);
        }
        shape(
          leg,
          canvas,
          [
            [-45, 4.5, 4.6],
            [-43, 6.25, 6.82],
            [-40, 6.94, 7.33],
            [-34, 6.74, 7.77],
            [-21, 7.75, 9.35],
            [-9, 8.42, 10.28, 0.12],
            [-5, 8.25, 9.93, 0.22],
            [-2, 8, 9, 0.36],
            [4, 6, 7.65, 0.37],
          ],
          0.92,
        );
        seam(leg, hem, 0.18, [
          [s * 8.41, -7, 0.2],
          [s * 8, -17, 0.3],
          [s * 7.05, -31, 0.15],
          [s * 6.92, -40, 0.05],
        ]);
        shape(calf, canvas, [
          [-37, 4.83, 5.27],
          [-34, 5.91, 6.2],
          [-30, 5.53, 6.3],
          [-19, 6.49, 7.1, 0.79],
          [-12, 6.9, 7.55, 0.84],
          [-4, 6.78, 7.02, 0.33],
          [0, 6.91, 7.44],
          [4, 5.38, 5.45],
        ]);
        shape(calf, hem, [
          [-37, 5.36, 5.69],
          [-36.36, 5.82, 6.47],
          [-33.41, 6.09, 6.59],
          [-33, 5.84, 6.14],
        ]);
        shape(shoe, ivory, [
          [0, 4.4, 4.72],
          [7, 4.36, 4.83],
        ]);
        // Keep the socked foot on the ankle pivot for lying down.
        shape(
          bare,
          ivory,
          [
            [-5.4, 3.89, 9.25, -4.35],
            [-4.68, 5.07, 11.05, -4.52],
            [-2, 5.28, 11.44, -4.57],
            [-0.35, 5.07, 10.39, -4.61],
            [1.7, 4.27, 5.19, -0.24],
            [3.69, 4.21, 4.41],
          ],
          0.8,
        );
        shape(bare, hem, [
          [-4.9, 4.71, 5.16, 0.92],
          [-2.53, 4.96, 5.5, 0.92],
          [0.2, 4.49, 4.77, 0.39],
        ]);
        box(shoes, gum, 0, -5.6, -4.8, 11.79, 1.8, 24.5, 0.88);
        box(shoes, ivory, 0, -4.22, -4.8, 12.06, 2.45, 24.92, 1.17);
        shape(
          shoes,
          "#eee3cf",
          [
            [-3.59, 5.78, 12.12, -4.7],
            [-1.9, 5.89, 12.1, -4.7],
            [-0.4, 5.67, 11.6, -4.5],
            [0.8, 5.4, 9.84, -3.1],
            [3, 5.13, 6.35, 0.2],
            [4.87, 4.94, 5.87, 0.27],
          ],
          0.75,
        );
        box(shoes, knit, 0, 0.12, 6.51, 6.3, 6, 1.78, 0.69, -0.21);
        for (const z of [-10, -7.8, -5.6])
          box(
            shoes,
            "#fff9ed",
            0,
            1.13 + (10 + z) * 0.52,
            z,
            6.25,
            0.6,
            0.87,
            0.23,
            -0.37,
          );
      }
      const geometry = new Map();
      for (const [joint, batch] of parts) {
        const g = new THREE.BufferGeometry();
        for (const [key, data] of [
          ["position", batch.v],
          ["normal", batch.n],
          ["color", batch.c],
        ])
          g.setAttribute(key, new THREE.Float32BufferAttribute(data, 3));
        g.setIndex(batch.i);
        geometry.set(joint, g);
      }
      parts.clear();
      if (female)
        for (const { arm, elbow, leg, calf, shoe, shoes, bare } of sides) {
          geometry.get(arm).scale(0.94, 1, 0.94);
          geometry.get(elbow).scale(0.88, 1, 0.88);
          geometry.get(leg).scale(0.98, 1, 0.98);
          geometry.get(calf).scale(0.92, 1, 0.92);
          for (const joint of [shoe, shoes, bare])
            geometry.get(joint).scale(0.92, 1, 0.95);
        }
      return geometry;
    }

    // Project two contact shadows under moving feet, plus soft ambient shade.
    const ink = document.createElement("canvas");
    ink.width = ink.height = 64;
    const pen = ink.getContext("2d"),
      radial = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [u, a] of [
      [0, 1],
      [0.52, 0.56],
      [0.8, 0.09],
      [1, 0],
    ])
      radial.addColorStop(u, "rgba(54,33,22," + a + ")");
    pen.fillStyle = radial;
    pen.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(ink);
    map.colorSpace = THREE.SRGBColorSpace;
    function shadow(w, d) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.33;
      root.add(mesh);
      return mesh;
    }
    const shade = shadow(82, 84);
    for (const limb of sides) limb.shade = shadow(23, 38);
    shade.material.opacity = 0.23;
    // One cycle is two steps over 125 cm. Solve each knee from the heel
    // position so the planted foot tracks the floor and the other clears it.
    function pose(phase, amount) {
      if (resting) {
        resting = false;
        root.rotation.x = root.rotation.z = 0;
        pelvis.rotation.set(0, 0, 0);
        shade.position.set(0, 0.33, 0);
        shade.material.opacity = 0.23;
        for (const sh of [shade, ...sides.map((l) => l.shade)]) {
          sh.visible = true;
          sh.scale.set(1, 1, 1);
          sh.rotation.set(-Math.PI / 2, 0, 0);
        }
        for (const { leg, calf, shoe, shoes, bare } of sides) {
          for (const joint of [leg, calf, shoe]) joint.rotation.set(0, 0, 0);
          shoes.visible = true;
          bare.visible = false;
        }
      }
      const tau = Math.PI * 2,
        cycle = (((phase / tau) % 1) + 1) % 1;
      const weight = Math.sin(phase) * amount,
        reach = Math.cos(phase) * amount;
      pelvis.position.set(
        1.49 * weight,
        88 - 1.8 * amount - 4.96 * reach * reach,
        0,
      );
      body.rotation.set(0.051 * amount, -0.132 * reach, 0.025 * weight);
      head.rotation.set(-0.046 * amount, 0.116 * reach, -0.021 * weight);
      for (const limb of sides) {
        const { s, arm, elbow, leg, calf, shoe } = limb;
        const t = ((cycle + (s < 0 ? 0.5 : 0)) % 1) * 2;
        const u = Math.max(0, t - 1),
          swing = Math.sin(u * Math.PI),
          lift = 10.6 * Math.pow(swing, 1.44) * amount;
        const z =
          (t <= 1
            ? 2 * t - 1
            : Math.cos(u * Math.PI) +
              (Math.sin(tau * u) * Math.exp(-6 * swing * swing)) / Math.PI) *
          31.25 *
          amount;
        const roll = -0.29 * amount * Math.sin(tau * u) * swing;
        const height = 6.5 + lift;
        const y = pelvis.position.y - height;
        const distance = Math.hypot(y, z);
        const bend = Math.acos(
          THREE.MathUtils.clamp(
            (distance * distance - 41 * 41 - 40.5 * 40.5) / (2 * 41 * 40.5),
            -1,
            1,
          ),
        );
        leg.rotation.x =
          Math.atan2(-z, y) +
          Math.atan2(40.5 * Math.sin(bend), 41 + 40.5 * Math.cos(bend));
        calf.rotation.x = -bend;
        shoe.rotation.x = roll - leg.rotation.x + bend;
        arm.rotation.set(-0.12 - 0.35 * s * reach, -0.04 * s, 0.111 * s);
        elbow.rotation.set(
          0.24 + amount * 0.12 - 0.11 * s * reach,
          0,
          -0.142 * s,
        );
        limb.shade.position.set(8.45 * s, 0.33, z - 4.8);
        limb.shade.material.opacity = 0.47 / (1 + lift * 0.42);
      }
    }
    let resting = false;
    const rest = createWalkerRest({
      root,
      pelvis,
      body,
      head,
      sides,
      shade,
      shadow,
    });
    pose(0, 0);
    return {
      root,
      pose,
      setStyle,
      rest(state) {
        resting = true;
        return rest(state);
      },
    };
  }

  const restMatrix = new THREE.Matrix4(),
    restPoint = new THREE.Vector3();
  function frameRestingModel(model, span, lying) {
    model.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    let l = Infinity,
      r = -Infinity,
      b = Infinity,
      t = -Infinity;
    model.traverseVisible((m) => {
      if (!m.isMesh || m.geometry.type === "PlaneGeometry") return;
      const p = m.geometry.attributes.position;
      restMatrix.multiplyMatrices(camera.matrixWorldInverse, m.matrixWorld);
      const stride = Math.max(1, Math.floor(p.count / 180));
      for (let i = 0; i < p.count; i += stride) {
        const v = restPoint.fromBufferAttribute(p, i).applyMatrix4(restMatrix);
        const x = -v.x / v.z,
          y = -v.y / v.z;
        l = Math.min(l, x);
        r = Math.max(r, x);
        b = Math.min(b, y);
        t = Math.max(t, y);
      }
    });
    const vertical = lying ? 0.68 : 0.74;
    span = Math.max(span, (r - l) / (0.84 * camera.aspect), (t - b) / vertical);
    camera.near = 0.025;
    camera.fov = (2 * Math.atan(span * 0.5)) / rad;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = (r + l) / (span * camera.aspect);
    camera.projectionMatrix.elements[9] = (t + b) / span;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  function isBed(seat) {
    return seat.kind === "bed" || /^Lie/i.test(seat.label);
  }
  const restAction = $("restAction");
  restAction.onclick = () => walk.goTo(restAction.dataset.key);
  const spot = new THREE.Vector3();
  function suggestRest(yaw) {
    let best = null,
      score = 1.35;
    if (flat.fittings.visible) {
      const room = walk.roomAt(position.x * unit, position.z * unit);
      const shared = (name) => name === "Living room" || name === "Dining area";
      for (const [key, seat] of walk.seats) {
        if (seat.room !== room && !(shared(seat.room) && shared(room)))
          continue;
        const bed = isBed(seat);
        const x = seat.p / unit + (bed ? 0.6 * sin(seat.heading) : 0);
        const z = seat.q / unit - (bed ? 0.6 * cos(seat.heading) : 0);
        const distance = hypot(x - position.x, z - position.z);
        const ahead = (x - position.x) * sin(yaw) - (z - position.z) * cos(yaw);
        if (distance > (bed ? 2.9 : 2.45) || ahead < -0.12) continue;
        const p = spot
          .set(x, seat.surface ?? (bed ? 0.59 : 0.47), z)
          .project(camera);
        if (p.z < -1 || p.z > 1 || abs(p.x) > 0.99 || abs(p.y) > 1) continue;
        const rank =
          distance / 4 +
          abs(p.x) * 0.45 +
          0.7 * (1 - ahead / max(0.01, distance));
        if (rank < score) {
          best = key;
          score = rank;
        }
      }
    }
    if (best && restAction.dataset.key !== best) {
      const seat = walk.seats.get(best);
      restAction.dataset.key = best;
      restAction.innerHTML =
        icon(isBed(seat) ? "bed-double" : "armchair") +
        "<span>" +
        seat.label +
        "</span>";
    }
    restAction.hidden = !best;
  }
  // Keep the same navigation origin as the floor map. Offset the model's
  // shoulders slightly when the eye point is right against a wall or cupboard.
  function placeCharacter(point) {
    point.set(position.x, 0.002, position.z);
    const radius = clamp(walker.height * 0.00133, 0.15, 0.27);
    for (const [box, loose] of flat.blockers) {
      if (walk.hiddenObstacle(loose, box)) continue;
      const x = point.x - clamp(point.x, box.min.x, box.max.x);
      const z = point.z - clamp(point.z, box.min.z, box.max.z);
      const d = hypot(x, z);
      if (d === 0 || d >= radius) continue;
      const push = (radius - d) / d;
      if (walk.canMove(point.x + x * push, point.z + z * push)) {
        point.x += x * push;
        point.z += z * push;
      }
    }
  }
  const feet = new THREE.Vector3();
  function stride(dt, yaw) {
    const { root, pose } = walker.model;
    placeCharacter(feet);
    const dx = feet.x - root.position.x,
      dz = feet.z - root.position.z;
    const step = hypot(dx, dz);
    if (walker.snap || step > 0.26) {
      walker.direction = yaw;
      root.rotation.y = -yaw;
      walker.clearance = walker.phase = walker.weight = 0;
      walker.snap = false;
    } else {
      if (step > 0.0002) {
        walker.direction = atan2(dx, -dz);
        walker.phase =
          (walker.phase + (step * 2 * PI) / (125 * root.scale.y)) % (2 * PI);
      }
      const delta = walker.direction + root.rotation.y;
      const turn = atan2(sin(delta), cos(delta));
      root.rotation.y -= turn * (reduced.matches ? 1 : 1 - Math.exp(-dt * 16));
      const goal = step > 0.0002 ? 1 : 0;
      walker.weight +=
        (goal - walker.weight) * (reduced.matches ? 1 : 1 - Math.exp(-dt * 18));
      if (abs(goal - walker.weight) < 0.015) walker.weight = goal;
      if (abs(turn) > 0.003 || walker.weight !== goal || goal) requestDraw();
    }
    root.position.copy(feet);
    pose(walker.phase, walker.weight);
  }
  // Keep the near plane between the visitor and the wall behind them, and
  // use an off-axis projection so door jambs stay vertical in tight places.
  function follow(dt, yaw, pitch) {
    const sx = sin(yaw),
      cz = cos(yaw);
    const side = clamp(0.0014 * walker.height, 0.16, 0.29);
    function clear(d) {
      const x = feet.x - d * sx,
        z = feet.z + d * cz;
      return (
        walk.canMove(x, z) &&
        walk.canMove(x + side * cz, z + side * sx) &&
        walk.canMove(x - side * cz, z - side * sx)
      );
    }
    let back = 0;
    while (back < 0.66 && clear(back + 0.04)) back += 0.04;
    for (let d = 0.02; d >= 0.005; d /= 2) if (clear(back + d)) back += d;
    back = max(side - 0.005, back);
    if (!walker.clearance || back < walker.clearance || reduced.matches)
      walker.clearance = back;
    else {
      walker.clearance += (back - walker.clearance) * (1 - Math.exp(-dt * 9));
      if (back - walker.clearance > 0.002) requestDraw();
      else walker.clearance = back;
    }
    back = walker.clearance;
    const tight = smoothstep(camera.aspect, 0.5, 1.4);
    const elevation = clamp(1.81 - pitch * 0.91, 1.2, 2.41);
    const distance = min(
      2.01 + 0.15 * tight,
      max(1.5, back * (1 + elevation / 0.48)),
    );
    const margin = min(
      0.49,
      ((elevation - 0.02) * (back - 0.01)) / (distance - back),
    );
    const span = min(3.03 - 0.16 * tight, 2.56 + margin);
    const center = span / 2 - margin;
    camera.position.set(
      feet.x - distance * sx,
      elevation,
      feet.z + distance * cz,
    );
    camera.rotation.set(0, -yaw, 0, "YXZ");
    camera.fov = (2 * Math.atan((span * 0.5) / distance)) / rad;
    camera.near = distance - back;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = (2 * (center - elevation)) / span;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }
  const target = new THREE.Vector3();
  const wallRay = new THREE.Ray();
  const corner = new THREE.Vector3();
  const walls = new THREE.Box3();
  function travelLimit(angle) {
    const dx = sin(angle),
      dz = -cos(angle);
    wallRay.origin.copy(target);
    wallRay.direction.set(dx, 0, dz);
    let length = 2.5;
    for (const [box, loose] of flat.blockers) {
      if (walk.hiddenObstacle(loose, box) || (loose && box.max.y < 1.22))
        continue;
      walls.copy(box);
      walls.min.y = 0;
      walls.max.y = 3;
      if (!walls.containsPoint(target) && wallRay.intersectBox(walls, corner)) {
        length = min(length, target.distanceTo(corner) - 0.105);
      }
    }
    return max(0.08, length);
  }
  let orbit;
  function followRest(seat, yaw, pitch) {
    const root = walker.model.root;
    const bed = isBed(seat),
      h = seat.heading,
      k = walker.height / 170;
    target.copy(root.position);
    target.y += k * (bed ? 0.05 + 0.3 * sin(seat.backAngle || 0) : 0.22);
    if (!bed) {
      target.x += sin(h) * k * 0.13;
      target.z -= cos(h) * k * 0.13;
    }
    if (!orbit) {
      let best = -Infinity;
      // Choose an unobstructed side without crossing into another room.
      for (const side of [-1, 1])
        for (const degrees of bed ? [52, 28, 75] : [52, 80, 27]) {
          const a = h + side * degrees * rad;
          const score = min(1.95, travelLimit(a)) - 0.007 * abs(degrees - 52);
          if (score > best) {
            best = score;
            orbit = {
              angle: a - yaw,
              elevation: (bed ? 35 : 24) * rad + pitch,
            };
          }
        }
    }
    const a = orbit.angle + yaw,
      el = clamp(orbit.elevation - pitch, 0.18, 1.43);
    const limit = travelLimit(a);
    const distance = bed ? 2.24 : 2;
    const rise = min(
      2.39 - target.y,
      max(
        distance * sin(el),
        Math.sqrt(max(0, distance ** 2 - limit ** 2)) * 0.73,
      ),
    );
    const run = max(0.08, min(distance * cos(el), limit));
    camera.position.set(
      target.x + sin(a) * run,
      target.y + rise,
      target.z - cos(a) * run,
    );
    camera.lookAt(target);
    const height = bed ? max(1.64, 1.75 * k) : max(1.42, 0.89 + 1.12 * k);
    const width = bed
      ? max(1.43, 1.71 * k * (0.5 + 0.5 * abs(sin(a - h))) + 0.58)
      : max(0.84, 0.84 * k + 0.24);
    frameRestingModel(
      root,
      max(height, width / camera.aspect) / camera.position.distanceTo(target),
      bed,
    );
  }
  let activeSeat = null,
    start = 0,
    last = 0;
  function frame(t, yaw, pitch, seat) {
    if (!walker.enabled || inVR) {
      if (walker.model?.root.visible) leave();
      return;
    }
    if (!walker.model.root.visible) {
      canvas.setAttribute(
        "aria-label",
        "Third-person walkthrough. Use WASD to walk, drag to orbit, V to switch view and Escape to exit.",
      );
      walker.model.root.visible = true;
    }
    const dt = clamp((t - last) / 1000, 0.001, 0.1);
    last = t;
    if (seat !== activeSeat) {
      activeSeat = seat;
      orbit = null;
      start = t;
      walker.snap = true;
    }
    if (seat) {
      const progress = reduced.matches ? 1 : smoothstep(t - start, 0, 420);
      const place = walk.seats.get(seat.key) || seat;
      walker.model.rest({ seat: place, scale: walker.height / 170, progress });
      followRest(place, yaw, pitch);
      restAction.hidden = true;
      if (progress < 1) requestDraw();
    } else {
      stride(dt, yaw);
      follow(dt, yaw, pitch);
      suggestRest(yaw);
    }
  }
  function leave() {
    setSizePanel(false);
    restAction.hidden = true;
    if (walker.model) walker.model.root.visible = false;
    walker.snap = true;
    walker.clearance = 0;
    orbit = activeSeat = null;
    if (camera?.isPerspectiveCamera) {
      camera.near = 0.025;
      camera.updateProjectionMatrix();
    }
  }
  changeCharacter(saved?.style);
  changeHeight(Number.isFinite(saved?.height) ? saved.height : 170);
  switchPerson(saved?.enabled === true);
  return {
    frame,
    leave,
    configure(enabled, height, style) {
      if (style) changeCharacter(style);
      if (height) changeHeight(+height);
      switchPerson(enabled);
    },
    save: () => ({
      enabled: walker.enabled,
      style: walker.style,
      height: walker.height,
    }),
  };
}
