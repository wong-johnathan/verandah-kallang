// Uses the same launch panel as the original viewer. Session content comes
// from the active layout and its walkthrough rather than a duplicate model.
function buildVR() {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<dialog id="vrLaunch" aria-labelledby="vrHeading" aria-describedby="vrSafety vrStatus">
  <button type="button" id="closeVR" aria-label="Close VR setup">
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
  </button>
  <div class="vrTop">
    <svg class="vrArt" viewBox="0 0 216 112" width="180" height="94" fill="none" aria-hidden="true">
      <path d="M20 69C18 44 47 47 64 25S119 1 149 22s46 16 47 44-23 32-51 30c-36-3-47 14-82 5S22 93 20 69Z" fill="#dcf0d9"/>
      <g stroke="#bb803d" stroke-width="1.6" stroke-linejoin="round" fill="#ffd585">
        <path d="m43 15 2.5 7.5L53 25l-7.5 2.5L43 35l-2.5-7.5L33 25l7.5-2.5Z"/>
        <path d="m176 12 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
      </g>
      <path d="M18 42h8m-4-4v8m169-10h8m-4-4v8" stroke="#64916d" stroke-width="2.8" stroke-linecap="round"/>
      <ellipse cx="109" cy="93" rx="61" ry="6" fill="#bbd6b6"/>
      <g stroke="#614e40" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M52 64c0-28 15-46 56-46s56 18 56 46h-12c0-22-9-34-44-34S64 42 64 64Z" fill="#f9f3e6"/>
        <path d="M64 57c2-18 12-30 44-30s42 12 44 30Z" fill="#536661"/>
        <path d="M94 43q0-29 7-29h14q7 0 7 29" fill="#fffcf3"/>
        <path d="M99 38q.5-12 2-16" stroke="#d5cebf" stroke-width="2"/>
        <rect x="45" y="49" width="126" height="24" rx="8" fill="#d8d5c9"/>
        <path d="M60 55q0-12 14-15h68q14 3 14 15v17q0 15-15 15h-17q-6 0-10-6-6-8-12 0-4 6-10 6H75q-15 0-15-15Z" fill="#51605f"/>
        <path d="M55 57q0-14 14-17a228 228 0 0 1 78 0q14 3 14 17v11q0 14-15 14h-19q-6 0-11-5-8-7-16 0-5 5-11 5H70q-15 0-15-14Z" fill="#fffdf7"/>
        <path d="M58 65q5 10 17 10h15q5 0 10-4 8-6 16 0 5 4 11 4h15q12 0 16-10v4q0 10-12 10h-19q-6 0-10-5-9-7-18 0-5 5-10 5H70q-12 0-12-10Z" fill="#e8e1d3" stroke="none"/>
        <path d="M76 44q30-5 64 0" stroke="#e7ded1" stroke-width="2"/>
        <g stroke="#3d4445" stroke-width="2" fill="#414949">
          <rect x="77" y="50" width="8" height="19" rx="4" transform="rotate(9 81 59)"/>
          <rect x="104" y="49" width="8" height="17" rx="4"/>
          <rect x="131" y="50" width="8" height="19" rx="4" transform="rotate(-9 135 59)"/>
        </g>
        <path d="M81.7 54h.1m26.2-.5h.1m26.2.5h.1" stroke="#aad3cd" stroke-width="3.6"/>
        <g id="vrHandset" transform="rotate(-23 37 76)">
          <path d="M27 72q2 4 3 17t7 13q9 0 9-13l1-15" fill="#efe9d9"/>
          <path d="M36 86v7" stroke="#fffdf6" stroke-width="4"/>
          <path d="M21 64q0-16 16-16t16 16q0 15-16 15T21 64Z" fill="#fffdf6"/>
          <ellipse cx="37" cy="61.5" rx="12.1" ry="10.6" fill="#45544f" stroke-width="1.9"/>
          <circle cx="33.5" cy="59" r="4.3" fill="#c6e5c9" stroke="#343d39" stroke-width="1.7"/>
          <path d="M43 61h.1M39 66h.1" stroke="#ffc991" stroke-width="3.3"/>
        </g>
        <use href="#vrHandset" transform="translate(216) scale(-1 1)"/>
      </g>
    </svg>
    <h2 id="vrHeading">Explore in VR</h2>
  </div>
  <div class="vrRoom">
    <label for="vrStart">Starting room</label>
    <div class="vrPicker">
      <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>
      <select id="vrStart"></select>
      <svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>
    </div>
  <fieldset id="vrQuality">
    <legend>Rendering</legend>
    <label><input type="radio" name="vrQuality" id="vrReal" checked><span>Realistic</span></label>
    <label><input type="radio" name="vrQuality" id="vrFast"><span>Performance</span></label>
  </fieldset>
  </div>
  <dl class="vrGuide" aria-label="Controller guide">
    <dt>Left stick</dt><dd>Walk</dd>
    <dt>Right stick</dt><dd>Snap turn</dd>
    <dt>Point + trigger</dt><dd>Sit, lie down, adjust blinds or teleport</dd>
    <dt><kbd>A</kbd> or <kbd>X</kbd></dt><dd>Stand up</dd>
    <dt><kbd>B</kbd> or <kbd>Y</kbd></dt><dd>Open the menu to switch rooms or exit VR</dd>
  </dl>
  <div class="vrActions">
    <p id="vrStatus" role="status" aria-live="polite"></p>
    <a id="vrSecure" target="_blank" rel="noopener noreferrer" hidden>Open secure page
      <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M15 4h5v5m0-5L9 15m1-10H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg>
    </a>
    <button type="button" id="enterVR">Enter VR</button>
    <button type="button" id="copyVR" hidden><svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-width="2" fill="none" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/></svg><span>Copy Quest link</span></button>
    <p id="vrSafety">
      <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M12 2 4 5v6c0 6 5 9 8 11 3-2 8-5 8-11V5Z"/><path d="m9 11.5 2.2 2.2 4-4.3"/></svg>
      Stay clear of real furniture. Sitting and lying down are virtual.
    </p>
  </div>
</dialog>`,
  );
  const launch = $("vrLaunch"),
    start = $("vrStart"),
    enter = $("enterVR"),
    copy = $("copyVR"),
    status = $("vrStatus"),
    secure = $("vrSecure");
  const rooms = [
    ...new Set(["Entry", ...flat.rooms.map((r) => r.name), "Hallway"]),
  ].filter(
    (name) => name !== "A/C ledge" && (name !== "Hallway" || plan.id >= 5),
  );
  const slots = walk.seats;
  let active = null;

  // Share this example's standalone public URL, including the chosen room.
  function questLink() {
    const url = new URL(
      "https://verandah.johnathanwwh.com/layout" + plan.id + ".html",
    );
    const startRoom =
      start.value === "current"
        ? walk.roomAt(
            position.x * plan.unitsPerMetre,
            position.z * plan.unitsPerMetre,
          )
        : start.value;
    if (startRoom !== "Entry") url.searchParams.set("room", startRoom);
    if ($("vrFast").checked) url.searchParams.set("performance", "1");
    url.hash = "vr";
    return url.href;
  }
  function updateLink() {
    secure.href = questLink();
    if (!copy.hidden) {
      status.textContent =
        "Open this layout in Meta Quest Browser on your headset.";
      copy.querySelector("span").textContent = "Copy Quest link";
    }
  }
  async function open() {
    if (active || launch.open) return;
    const params = new URL(location.href).searchParams;
    start.replaceChildren();
    if (mode === "walk") start.add(new Option("Current position", "current"));
    for (const name of rooms) start.add(new Option(name, name));
    start.value =
      mode === "walk"
        ? "current"
        : rooms.includes(currentRoom)
          ? currentRoom
          : rooms.includes(params.get("room"))
            ? params.get("room")
            : "Entry";
    if (params.get("performance") === "1") $("vrFast").checked = true;
    enter.disabled = true;
    enter.textContent = "Enter VR";
    enter.hidden = copy.hidden = secure.hidden = true;
    launch.showModal();
    if (!window.isSecureContext) {
      secure.hidden = false;
      updateLink();
      status.textContent =
        "VR needs HTTPS. Open the secure page in your headset.";
      return;
    }
    status.textContent = "Checking for a headset…";
    let supported = false;
    try {
      supported = await navigator.xr?.isSessionSupported("immersive-vr");
    } catch {}
    if (!launch.open) return;
    status.textContent = "";
    enter.hidden = enter.disabled = !supported;
    copy.hidden = Boolean(supported);
    if (!supported && start.options[0]?.value === "current")
      start.options[0].text = "Current room";
    updateLink();
  }
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(questLink());
      copy.querySelector("span").textContent = "Link copied";
    } catch {
      status.textContent = questLink();
      const range = document.createRange();
      range.selectNodeContents(status);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.querySelector("span").textContent = "Copy the selected link";
    }
  };
  start.onchange = $("vrQuality").onchange = updateLink;
  $("vrButton").onclick = open;
  $("closeVR").onclick = () => launch.close();
  launch.addEventListener("click", (e) => {
    if (e.target !== launch) return;
    const rect = launch.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      launch.close();
  });

  // The scene and the headset both use metres. Translate the camera's parent
  // to place the player, leaving WebXR in control of both eye transforms.
  const Vec = THREE.Vector3,
    up = new Vec(0, 1, 0);
  function step(v, dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.035));
    for (let i = 0; i < steps; i++) {
      if (walk.canMove(v.feet.x + dx / steps, v.feet.z)) v.feet.x += dx / steps;
      if (walk.canMove(v.feet.x, v.feet.z + dz / steps)) v.feet.z += dz / steps;
    }
  }
  function jump(v, name) {
    if (name !== "current" && !walk.goTo(name)) return;
    v.seat = slots.has(name) ? name : null;
    if (name === "current" && flat.fittings.visible) {
      for (const [key, s] of slots)
        if (
          Math.hypot(
            position.x - s.p / plan.unitsPerMetre,
            position.z - s.q / plan.unitsPerMetre,
          ) < 0.03 &&
          Math.abs(position.y - s.height) < 0.04
        )
          v.seat = key;
    }
    v.feet.copy(position);
    v.yaw = walk.pose().yaw;
    v.align = true;
    if (v.board) v.board.visible = false;
  }
  function stand(v) {
    if (!v.seat) return;
    const room = walk.roomAt(
      v.feet.x * plan.unitsPerMetre,
      v.feet.z * plan.unitsPerMetre,
    );
    jump(v, rooms.includes(room) ? room : "Entry");
  }
  function track(v, pose, inputs, dt) {
    const { head, rotation, forward, delta, rig, feet } = v;
    rotation.copy(pose.transform.orientation);
    forward.set(0, 0, -1).applyQuaternion(rotation);
    const heading = Math.atan2(-forward.x, -forward.z);
    if (v.align) {
      v.turn = v.yaw - heading;
      v.align = false;
      head.copy(pose.transform.position);
      v.origin.copy(head);
    }
    delta.copy(pose.transform.position).sub(head).applyAxisAngle(up, v.turn);
    if (!v.seat && delta.lengthSq() < 0.64) step(v, delta.x, delta.z);
    head.copy(pose.transform.position);
    let x = 0,
      z = 0,
      turn = 0;
    for (const input of inputs) {
      const axes = input.gamepad?.axes;
      if (!axes || axes.length < 2) continue;
      const i = axes.length >= 4 ? 2 : 0;
      if (input.handedness === "right") turn = axes[i];
      if (input.handedness === "left") {
        x = axes[i];
        z = axes[i + 1];
      }
    }
    if (Math.abs(turn) < 0.3) v.snapped = false;
    if (!v.board.visible && Math.abs(turn) > 0.7 && !v.snapped) {
      v.turn -= (Math.sign(turn) * Math.PI) / 6;
      v.snapped = true;
    }
    v.yaw = v.turn + heading;
    const mag = Math.hypot(x, z);
    if (!v.seat && !v.board.visible && mag > 0.19) {
      const speed =
        (1.25 * settings.speed * dt * Math.min(1, (mag - 0.19) / 0.81)) / mag;
      delta.set(x, 0, z).applyAxisAngle(up, v.yaw).multiplyScalar(speed);
      step(v, delta.x, delta.z);
    }
    rig.rotation.set(0, v.turn, 0);
    rig.position
      .copy(v.seat ? v.origin : head)
      .applyQuaternion(rig.quaternion)
      .negate();
    rig.position.x += feet.x;
    rig.position.y += v.seat ? feet.y : head.y;
    rig.position.z += feet.z;
    rig.updateMatrixWorld();
    v.viewer.copy(head).applyMatrix4(rig.matrixWorld);
  }

  // A tracked pointer, menu and floor marker replace the 2D overlay in VR.
  function controls(v) {
    const keep = (o) => {
      v.resources.add(o);
      return o;
    };
    function texture(w, h) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const t = keep(new THREE.CanvasTexture(c));
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    function panel(map, w, h) {
      const m = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(w, h)),
        keep(
          new THREE.MeshBasicMaterial({
            map,
            transparent: true,
            depthWrite: false,
            depthTest: false,
          }),
        ),
      );
      m.renderOrder = 100;
      m.visible = false;
      v.ui.add(m);
      return m;
    }
    const menu = texture(1152, 928),
      board = (v.board = panel(menu, 1.26, 1.015));
    const buttons = [];
    let page = 0,
      oldHover = -1;
    function drawMenu(hover = -1) {
      const c = menu.image.getContext("2d");
      const rect = (x, y, w, h, r, color) => {
        c.fillStyle = color;
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        c.fill();
      };
      function label(s, x, y, size, color, width) {
        c.font = "850 " + size + "px Nunito, sans-serif";
        c.fillStyle = color;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(s, x, y, width);
      }
      function button(x, y, w, h, name, action, theme = 0) {
        const hot = buttons.length === hover;
        rect(
          x,
          y,
          w,
          h,
          21,
          hot ? "#fac480" : ["#f3e9d9", "#dceede", "#397459", "#f7dcd1"][theme],
        );
        label(
          name,
          x + w / 2,
          y + h / 2 + 2,
          35,
          theme === 2 && !hot ? "#ffffff" : "#48372e",
          w - 26,
        );
        buttons.push({ x, y, w, h, action });
      }
      c.clearRect(0, 0, 1152, 928);
      rect(0, 0, 1152, 928, 56, "#fffaf0");
      label("Verandah @ Kallang", 576, 54, 46, "#3d614f", 1100);
      buttons.length = 0;
      ["Rooms", "Sit or lie down"].forEach((name, i) =>
        button(
          46 + i * 537,
          96,
          523,
          69,
          name,
          () => {
            page = i;
            drawMenu();
          },
          page === i ? 2 : 0,
        ),
      );
      const choices = page
        ? flat.fittings.visible
          ? [...slots].map(([id, s]) => [id, s.label])
          : []
        : rooms.map((name) => [name, name]);
      const current =
        v.seat ||
        walk.roomAt(
          v.feet.x * plan.unitsPerMetre,
          v.feet.z * plan.unitsPerMetre,
        );
      if (!choices.length)
        label(
          "Furniture is hidden in this view.",
          576,
          344,
          34,
          "#685248",
          880,
        );
      choices.forEach(([id, name], i) =>
        button(
          46 + (i % 3) * 358,
          184 + Math.floor(i / 3) * 109,
          344,
          95,
          name,
          () => jump(v, id),
          current === id ? 1 : 0,
        ),
      );
      button(
        46,
        641,
        523,
        89,
        night ? "Switch to day" : "Switch to evening",
        () => {
          setNight(!night);
          drawMenu();
        },
        1,
      );
      button(
        583,
        641,
        523,
        89,
        v.seat ? "Stand up" : "Recenter",
        () => {
          if (v.seat) stand(v);
          else {
            v.align = true;
            board.visible = false;
          }
        },
        1,
      );
      button(46, 759, 523, 95, "Resume", () => (board.visible = false), 2);
      button(583, 759, 523, 95, "Exit VR", () => end(v), 3);
      label(
        "B or Y  ·  Menu      /      Trigger  ·  Select",
        576,
        890,
        28,
        "#815f4e",
        1100,
      );
      menu.needsUpdate = true;
    }
    function toggle() {
      board.visible = !board.visible;
      if (!board.visible) return;
      page = 0;
      board.quaternion.copy(v.rig.quaternion).multiply(v.rotation);
      board.position
        .set(0, -0.08, -1.38)
        .applyQuaternion(board.quaternion)
        .add(v.viewer);
      board.updateMatrixWorld();
      drawMenu();
    }
    function pointer() {
      const group = new THREE.Group();
      const beam = new THREE.Mesh(
        keep(
          new THREE.CylinderGeometry(0.00165, 0.001, 1, 6).rotateX(Math.PI / 2),
        ),
        keep(
          new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
            depthTest: false,
          }),
        ),
      );
      const dot = new THREE.Mesh(
        keep(new THREE.SphereGeometry(0.009, 12, 8)),
        keep(
          new THREE.MeshBasicMaterial({
            color: 0xffc787,
            transparent: true,
            depthTest: false,
            depthWrite: false,
          }),
        ),
      );
      const pad = new THREE.Mesh(
        keep(new THREE.RingGeometry(0.108, 0.132, 36)),
        keep(
          new THREE.MeshBasicMaterial({
            color: 0x50ffd7,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
          }),
        ),
      );
      const text = texture(512, 100),
        tag = panel(text, 0.32, 0.064);
      v.ui.add(group, pad);
      group.add(beam, dot);
      beam.renderOrder = 101;
      dot.renderOrder = 102;
      pad.rotation.x = -Math.PI / 2;
      return { group, beam, dot, pad, text, tag };
    }
    function caption(p, title, d) {
      if (!title) return;
      p.tag.visible = true;
      if (p.last !== title) {
        p.last = title;
        const c = p.text.image.getContext("2d");
        c.clearRect(0, 0, 512, 100);
        c.beginPath();
        c.roundRect(0, 0, 512, 100, 48);
        c.fillStyle = "#214a3ef5";
        c.fill();
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "900 44px Nunito, sans-serif";
        c.fillStyle = "#fffdf5";
        c.fillText(title, 256, 53, 460);
        p.text.needsUpdate = true;
      }
      d = Math.min(1.35, d);
      ray.ray.at(d, p.tag.position);
      p.tag.position.y += 0.085;
      p.tag.lookAt(v.viewer);
      p.tag.scale.setScalar(Math.max(0.62, d));
    }
    const pointers = [pointer(), pointer()],
      ray = new THREE.Raycaster(),
      contact = new Vec();
    // Raycast the same metric bounds as the walking collision model. This
    // avoids checking all textile triangles twice per headset frame.
    const targets = flat.blockers
      .filter(([, loose]) => !loose || flat.fittings.visible)
      .map(([box, loose]) => ({ box: box.clone(), loose }));
    if (flat.fittings.visible)
      for (const [key, s] of slots) {
        const x = s.p / plan.unitsPerMetre,
          z = s.q / plan.unitsPerMetre;
        const seat = targets.find(
          (t) =>
            t.loose &&
            t.box.min.x <= x &&
            x <= t.box.max.x &&
            t.box.min.z <= z &&
            z <= t.box.max.z,
        );
        if (seat) {
          seat.box.max.y = s.height < 1 ? 0.65 : 0.85;
          seat.seat = key;
        }
      }
    for (const blind of flat.blinds || []) {
      targets.push({
        blind,
        box: new THREE.Box3(
          new Vec(
            blind.x - blind.width / 2,
            0.85 * plan.unitsPerMetre,
            blind.z - 3,
          ),
          new Vec(
            blind.x + blind.width / 2,
            2.42 * plan.unitsPerMetre,
            blind.z + 4,
          ),
        ).applyMatrix4(flat.root.matrixWorld),
      });
    }
    function aim() {
      if (board.visible) {
        const hit = ray.intersectObject(board, false)[0];
        if (!hit) return { distance: 0.4 };
        const x = hit.uv.x * 1152,
          y = (1 - hit.uv.y) * 928;
        const idx = buttons.findIndex(
          (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
        );
        return { distance: hit.distance, idx, action: buttons[idx]?.action };
      }
      const r = ray.ray,
        floor = r.direction.y < -0.001 ? -r.origin.y / r.direction.y : Infinity;
      let distance = Math.min(6.4, floor),
        target;
      for (const t of targets) {
        if (t.seat === v.seat && v.seat) continue;
        if (!r.intersectBox(t.box, contact)) continue;
        const d = contact.distanceTo(r.origin);
        if (d < distance) {
          distance = d;
          target = t;
        }
      }
      if (target?.seat)
        return {
          distance,
          title: slots.get(target.seat).label,
          action: () => jump(v, target.seat),
        };
      if (target?.blind)
        return {
          distance,
          title: "Adjust blind",
          action: () => blinds.pick({ object: target.blind.group }),
        };
      if (!target && floor > 0 && floor < 6.4) {
        const { x, z } = r.at(floor, contact);
        if (walk.canMove(x, z))
          return {
            distance: floor,
            x,
            z,
            action: () => {
              v.feet.set(x, 0, z);
              v.seat = null;
              v.align = true;
            },
          };
      }
      return { distance: Math.min(0.52, distance) };
    }
    let menuHeld = false,
      standHeld = false;
    return (frame, space, inputs) => {
      for (const p of pointers)
        p.group.visible = p.pad.visible = p.tag.visible = false;
      const up = inputs.some((s) => s.gamepad?.buttons[4]?.pressed),
        menuDown = inputs.some((s) => s.gamepad?.buttons[5]?.pressed);
      if (up && !standHeld) stand(v);
      if ((menuDown && !menuHeld) || v.menuRequested) {
        toggle();
        v.menuRequested = false;
      }
      standHeld = up;
      menuHeld = menuDown;
      let hover = -1,
        used = 0;
      for (const input of inputs) {
        if (!input.targetRaySpace || used >= pointers.length) continue;
        const pose = frame.getPose(input.targetRaySpace, space);
        if (!pose) continue;
        const p = pointers[used++];
        p.group.visible = true;
        p.group.position
          .copy(pose.transform.position)
          .applyMatrix4(v.rig.matrixWorld);
        p.group.quaternion
          .copy(pose.transform.orientation)
          .premultiply(v.rig.quaternion);
        ray.ray.origin.copy(p.group.position);
        ray.ray.direction.set(0, 0, -1).applyQuaternion(p.group.quaternion);
        const hit = aim(),
          d = Math.max(0.02, hit.distance - 0.008);
        if (hit.idx >= 0) hover = hit.idx;
        p.beam.scale.z = d;
        p.beam.position.z = -d / 2;
        p.beam.material.color.set(hit.action ? 0x95f8c8 : 0xfffbec);
        p.dot.visible = !!hit.action;
        p.dot.position.z = -d;
        if (hit.x != null) {
          p.pad.visible = true;
          p.pad.position.set(hit.x, 0.019, hit.z);
        }
        caption(p, hit.title, d);
        if (v.pressed === input && hit.action) {
          hit.action();
          break;
        }
      }
      v.pressed = null;
      if (board.visible && hover !== oldHover) drawMenu(hover);
      oldHover = hover;
    };
  }
  function finish(v) {
    if (active !== v) return;
    renderer.setAnimationLoop(null);
    renderer.xr.enabled = false;
    renderer.shadowMap.enabled = v.shadows;
    renderer.shadowMap.needsUpdate = true;
    v.rig.removeFromParent();
    v.ui.removeFromParent();
    for (const resource of v.resources) resource.dispose();
    active = null;
    inVR = false;
    if (v.previous !== "walk") setMode(v.previous);
    else if (!v.seat) walk.teleport(v.feet.x, v.feet.z, v.yaw);
    requestDraw();
    enter.disabled = false;
    enter.textContent = "Enter VR";
    if (v.error) {
      launch.showModal();
      status.textContent = v.error;
      enter.textContent = "Try again";
    }
  }
  function end(v, message) {
    if (v.ending) return;
    v.ending = true;
    v.error = message;
    v.session.end().then(
      () => finish(v),
      () => finish(v),
    );
  }
  function frame(t, frame) {
    const v = active;
    if (!v || !frame || v.ending || frame.session !== v.session) return;
    try {
      const space = renderer.xr.getReferenceSpace(),
        pose = frame.getViewerPose(space);
      if (!pose || v.session.visibilityState === "hidden") {
        v.last = 0;
        return;
      }
      const dt = v.last
        ? THREE.MathUtils.clamp((t - v.last) * 0.001, 0, 0.06)
        : 0;
      v.last = t;
      const inputs =
        v.session.visibilityState === "visible-blurred"
          ? []
          : Array.from(v.session.inputSources);
      track(v, pose, inputs, dt);
      v.update(frame, space, inputs);
      if (v.ending || v !== active) return;
      if (v.align) track(v, pose, [], 0);
      renderer.render(scene, v.eye);
    } catch (error) {
      console.error("VR frame failed", error);
      end(
        v,
        "VR stopped. Try Performance mode or restart the headset browser.",
      );
    }
  }
  async function begin() {
    if (active || enter.disabled || !navigator.xr) return;
    enter.disabled = true;
    enter.textContent = "Starting…";
    status.textContent = "";
    let session;
    try {
      // An immersive session must be requested directly from the button gesture.
      session = await navigator.xr.requestSession("immersive-vr", {
        requiredFeatures: ["local-floor"],
      });
      const v = (active = {
        session,
        previous: mode,
        shadows: renderer.shadowMap.enabled,
        resources: new Set(),
        rig: new THREE.Group(),
        ui: new THREE.Group(),
        eye: new THREE.PerspectiveCamera(80, 1, 0.035, 60),
        feet: new Vec(),
        head: new Vec(),
        delta: new Vec(),
        origin: new Vec(),
        viewer: new Vec(),
        forward: new Vec(),
        rotation: new THREE.Quaternion(),
        yaw: 0,
        turn: 0,
        align: true,
      });
      launch.close();
      if (mode !== "walk") setMode("walk");
      inVR = true;
      renderer.clippingPlanes = [];
      scene.add(v.rig, v.ui);
      v.rig.add(v.eye);
      scene.updateMatrixWorld(true);
      jump(v, start.value);
      v.update = controls(v);
      const high = $("vrReal").checked;
      renderer.shadowMap.enabled = high && v.shadows;
      renderer.xr.enabled = true;
      renderer.xr.setReferenceSpaceType("local-floor");
      renderer.xr.setFramebufferScaleFactor(high ? 0.93 : 0.75);
      renderer.xr.setFoveation(high ? 0.45 : 0.68);
      session.addEventListener("select", (e) => {
        v.pressed = e.inputSource;
      });
      session.addEventListener("squeezestart", () => {
        v.menuRequested = true;
      });
      renderer.setAnimationLoop(frame);
      await renderer.xr.setSession(session);
      if (v === active)
        renderer.xr.getReferenceSpace()?.addEventListener("reset", () => {
          v.align = true;
        });
    } catch (error) {
      const message =
        error.name === "NotAllowedError" || error.name === "SecurityError"
          ? "VR permission was declined. Allow immersive VR in your browser to try again."
          : "Could not start VR. Open this page directly in Meta Quest Browser and try again.";
      if (session) {
        try {
          await session.end();
        } catch {}
        if (active?.session === session) finish(active);
      }
      if (!launch.open) launch.showModal();
      status.textContent = message;
      enter.disabled = false;
      enter.textContent = "Try again";
    }
  }
  renderer.xr.addEventListener("sessionend", () => {
    if (active) finish(active);
  });
  enter.onclick = begin;
  function route() {
    if (location.hash === "#vr") open();
  }
  window.addEventListener("hashchange", route);
  route();
}
