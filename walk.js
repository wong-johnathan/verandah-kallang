// Positions in this table share the brochure drawing's x,z units. Each rectangle
// identifies a room on the map. The last four entries give an eye and target
// for the room selector. Irregular spaces use several rectangles.
const walkZones = plan.zones || verandahZones;
function verandahZones(id) {
  if (id <= 2)
    return [
      ["Entry", 181, 390, 320, 742, 240, 650, 225, 235],
      ["Living room", 42, 100, 294, 264, 171, 245, 229, 134],
      ["Dining area", 42, 264, 294, 394, 240, 320, 98, 335],
      ["Bedroom", 294, 100, 551, 395, 321, 323, 449, 194],
      ["Kitchen", 320, 574, 552, 809, 357, 695, 465, 628],
      ["Bath", 293, 395, 468, 574, 333, 446, 423, 496],
      ["Shelter", 42, 394, 181, 525, 151, 460, 62, 460],
    ];
  if (id <= 4)
    return [
      ["Entry", 348, 530, 516, 717, 407, 657, 343, 218],
      ["Living room", 298, 73, 516, id === 4 ? 362 : 390, 337, 342, 386, 152],
      [
        "Dining area",
        id === 4 ? 298 : 53,
        id === 4 ? 362 : 390,
        516,
        538,
        id === 4 ? 330 : 372,
        497,
        id === 4 ? 410 : 189,
        427,
      ],
      ["Bedroom", 53, 73, 298, 390, 276, 343, 139, 198],
      ...(id === 4
        ? [["Extra bed", 53, 390, 298, 538, 279, 454, 109, 480]]
        : []),
      ["Kitchen", 516, 183, 716, 529, 541, 280, 660, 415],
      ["Bath", 136, 538, 348, 717, 295, 579, 215, 669],
      ["Shelter", 516, 529, 716, 662, 543, 596, 705, 600],
    ];
  if (id === 5)
    return [
      ["Entry", 542, 486, 690, 633, 614, 572, 684, 241],
      ["Living room", 542, 156, 827, 352, 614, 341, 728, 220],
      ["Dining area", 542, 352, 827, 486, 570, 444, 736, 412],
      ["Main bedroom", 46, 71, 290, 410, 227, 361, 117, 174],
      ["Bedroom 2", 290, 71, 542, 311, 329, 277, 446, 159],
      ["Main bath", 46, 410, 223, 558, 178, 440, 83, 501],
      ["Common bath", 223, 410, 392, 558, 342, 442, 263, 491],
      ["Dry kitchen", 392, 410, 542, 553, 504, 522, 432, 416],
      ["Kitchen / utility", 282, 553, 542, 774, 361, 585, 449, 733],
      ["Shelter", 690, 486, 827, 633, 717, 534, 804, 578],
      ["Hallway", 273, 311, 542, 410, 332, 349, 645, 368],
    ];
  return [
    [
      "Entry",
      id === 6 ? 750 : 814,
      570,
      id === 6 ? 915 : 1034,
      id === 6 ? 718 : 682,
      ...(id === 6 ? [826, 643, 883, 246] : [941, 608, 858, 251]),
    ],
    ["Living room", 760, 171, 1034, 456, 804, 411, 923, 259],
    [
      "Dining area",
      id === 6 ? 507 : 685,
      456,
      id === 6 ? 915 : 1034,
      id === 6 ? 598 : 609,
      ...(id === 6 ? [813, 557, 689, 499] : [915, 548, 762, 517]),
    ],
    ["Main bedroom", 40, 91, 288, 464, 248, 398, 131, 187],
    ["Main bedroom", 288, 365, 376, 464],
    ["Bedroom 2", 288, 91, 523, 365, 480, 335, 374, 195],
    ["Bedroom 3", 523, 91, 760, 365, 559, 335, 659, 195],
    ["Main bath", 134, 464, 337, 612, 215, 507, 303, 539],
    ["Common bath", 337, 464, 507, 612, 455, 497, 385, 550],
    [
      "Kitchen",
      501,
      id === 6 ? 598 : 609,
      id === 6 ? 750 : 814,
      810,
      ...(id === 6 ? [655, 632, 597, 770] : [766, 699, 554, 739]),
    ],
    ["Service yard", 383, 612, 501, 810, 462, 653, 409, 757],
    id === 6
      ? ["Shelter", 915, 514, 1034, 718, 947, 596, 1004, 648]
      : ["Shelter", 507, 470, 685, 608, 569, 498, 633, 572],
    ["Hallway", 376, 365, 760, 464, 473, 416, 764, 418],
  ];
}

function buildWalk() {
  const k = plan.unitsPerMetre,
    zones = walkZones(plan.id),
    outline = flat.floors[0];
  const shapes = flat.blockers.map(([box, loose]) => [
    box.min.x * k,
    box.min.z * k,
    box.max.x * k,
    box.max.z * k,
    loose,
    box,
  ]);
  function hiddenObstacle(loose, box) {
    return (
      loose &&
      (!flat.fittings.visible ||
        (box === flat.fittings.userData.chaiseBox &&
          !flat.fittings.userData.chaise.visible))
    );
  }
  const roomAt = (x, z) =>
    zones.find(([, a, b, c, d]) => x >= a && z >= b && x < c && z < d)?.[0] ||
    "Hallway";
  const keys = new Set(),
    rad = Math.PI / 180;
  let yaw = 0,
    pitch = 0,
    lens = 66,
    look = null,
    lastTick = 0,
    here = "",
    seat = null,
    resetTarget = "Entry";
  const control = (key, ic, title) =>
    '<button data-walk="' +
    key +
    '" aria-label="' +
    title +
    '" title="' +
    title +
    '">' +
    icon(ic) +
    "</button>";
  $("view").insertAdjacentHTML(
    "beforeend",
    `
    <div id="walkHead" class="walkOnly">
      <button id="leave" class="pill" title="Back to the dollhouse (Esc)">${icon("arrow-left")}Dollhouse</button>
      <span id="roomNow">${icon("map-pin")}<span id="roomName"></span></span>
    </div>
    <div id="walkingPad" class="walkOnly" role="group" aria-label="Movement">
      ${control("KeyW", "arrow-up", "Move forward (W)")}
      ${control("KeyA", "arrow-left", "Move left (A)")}
      ${control("KeyS", "arrow-down", "Move back (S)")}
      ${control("KeyD", "arrow-right", "Move right (D)")}
    </div>
    <button class="walkOnly" id="walkStand" hidden>${icon("footprints")}Stand up</button>
    <div id="walkHint" class="walkOnly">
      <span><kbd>W A S D</kbd> move</span><span>${icon("move")}Drag to look</span><span><kbd>Esc</kbd> exit</span>
    </div>
    <div id="walkTurn" class="walkOnly" role="group" aria-label="Turn">
      ${control("ArrowLeft", "rotate-ccw", "Turn left (Q)")}
      ${control("ArrowRight", "rotate-cw", "Turn right (E)")}
    </div>`,
  );
  $("walkPanel").innerHTML = `<section id="guide">
    <div class="line"><h3>${icon("map")}Floor map</h3><button id="resetWalk" title="Return to the selected view (R)">${icon("locate-fixed")}Recenter</button></div>
    <canvas id="miniMap" width="620" height="420" aria-label="Tap open floor to move there, or choose a room below" title="Click a room to move there"></canvas>
    <select id="jump" aria-label="Jump to a room, window or seat"><option value="">Jump to…</option></select>
  </section>`;
  const map = $("miniMap"),
    mc = map.getContext("2d");
  const xs = outline.map(([x]) => x),
    zs = outline.map(([, z]) => z);
  const xMin = Math.min(...xs),
    zMin = Math.min(...zs),
    width = Math.max(...xs) - xMin,
    depth = Math.max(...zs) - zMin;
  let mapScale = 1;
  function drawMap() {
    const w = Math.round(map.clientWidth * 2),
      h = Math.round(map.clientHeight * 2);
    if (!w || !h) return;
    if (map.width !== w || map.height !== h) {
      map.width = w;
      map.height = h;
    }
    mc.resetTransform();
    mc.clearRect(0, 0, w, h);
    mapScale = Math.min((w - 12) / width, (h - 12) / depth);
    mc.translate(w / 2, h / 2);
    mc.scale(mapScale, mapScale);
    mc.translate(-xMin - width / 2, -zMin - depth / 2);
    mc.beginPath();
    for (const [x, z] of outline) mc.lineTo(x, z);
    mc.closePath();
    mc.fillStyle = "#fffdf6";
    mc.fill();
    mc.lineJoin = "round";
    mc.lineWidth = 7;
    mc.strokeStyle = "#c0a987";
    mc.stroke();
    mc.save();
    mc.clip();
    mc.fillStyle = "#d9eee0";
    for (const [room, x, z, u, v] of zones)
      if (room === here) mc.fillRect(x, z, u - x, v - z);
    for (const [x, z, u, v, loose, box] of shapes) {
      if (hiddenObstacle(loose, box)) continue;
      mc.fillStyle = loose ? "#dfc6a8" : "#947a61";
      mc.fillRect(x, z, u - x, v - z);
    }
    actions?.drawMap?.(mc);
    mc.restore();
    mc.translate(position.x * k, position.z * k);
    mc.rotate(yaw);
    mc.beginPath();
    mc.moveTo(0, 0);
    mc.arc(0, 0, 1.54 * k, -2.27, -0.87);
    mc.closePath();
    const grad = mc.createRadialGradient(0, 0, 2, 0, 0, 1.54 * k);
    grad.addColorStop(0, "#148a72dd");
    grad.addColorStop(1, "#38aa840a");
    mc.fillStyle = grad;
    mc.fill();
    mc.beginPath();
    mc.arc(0, 0, Math.max(6 / mapScale, 0.19 * k), 0, Math.PI * 2);
    mc.fillStyle = "#23775e";
    mc.fill();
    mc.strokeStyle = "#fffaf1";
    mc.lineWidth = Math.max(2.5 / mapScale, 0.06 * k);
    mc.stroke();
  }
  function inside(x, z) {
    let hit = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [a, b] = outline[i],
        [c, d] = outline[j];
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit;
    }
    return hit;
  }
  // Use the same 12 cm circular clearance on straight walks and map jumps.
  function free(x, z) {
    if (!inside(x, z) || actions?.blocks?.(x, z)) return false;
    for (const [a, b, c, d, loose, box] of shapes) {
      if (hiddenObstacle(loose, box)) continue;
      const u = Math.max(a - x, 0, x - c),
        v = Math.max(b - z, 0, z - d);
      if (u * u + v * v < (0.12 * k) ** 2) return false;
    }
    return true;
  }
  function nearest(x, z, room) {
    if (free(x, z)) return [x, z];
    for (let r = 0.045 * k; r < 1.35 * k; r += 0.045 * k)
      for (let i = 0; i < 32; i++) {
        const u = x + r * Math.cos((i * Math.PI) / 16),
          v = z + r * Math.sin((i * Math.PI) / 16);
        if (free(u, v) && roomAt(u, v) === room) return [u, v];
      }
    return null;
  }
  function clear() {
    keys.clear();
    look = null;
    lastTick = 0;
    document
      .querySelectorAll("[data-walk].down")
      .forEach((b) => b.classList.remove("down"));
  }
  function leaveSeat() {
    seat = null;
    $("walkStand").hidden = true;
  }
  function teleport(x, z, heading) {
    if (!inside(x * k, z * k)) return false;
    const at = nearest(x * k, z * k, roomAt(x * k, z * k));
    if (!at) return false;
    clear();
    leaveSeat();
    position.set(at[0] / k, 1.45, at[1] / k);
    resetTarget = roomAt(at[0], at[1]);
    if (Number.isFinite(heading)) yaw = -heading;
    pitch = -0.09;
    requestDraw();
    return true;
  }
  const outlooks = new Map();
  // Keep a clear view of the window even when a sofa or bed blocks the
  // preferred standing point. All positions use the same walkable floor.
  function lookOut(id) {
    const { x, z, room, sign } = outlooks.get(id);
    let best = Infinity,
      point;
    for (let dz = 0.75; dz <= 2.7; dz += 0.1)
      for (let dx = -1.1; dx <= 1.1; dx += 0.1) {
        const px = x + k * dx,
          pz = z + sign * k * dz;
        const score = Math.abs(dx + 0.15) + Math.abs(dz - 2.2) * 0.65;
        if (score < best && roomAt(px, pz) === room && free(px, pz)) {
          best = score;
          point = [px, pz];
        }
      }
    if (!point) return goTo(room);
    const [px, pz] = point;
    if (!teleport(px / k, pz / k, Math.atan2(px - x, pz - z))) return false;
    resetTarget = id;
    pitch = -0.025;
    lens = 61;
    return true;
  }
  function goTo(name) {
    if (outlooks.has(name)) return lookOut(name);
    if (seats.has(name)) return sit(name);
    const room = zones.find((r) => r[0] === name);
    if (!room) return false;
    const [, , , , , x, z, tx, tz] = room;
    const at = nearest(x, z, name);
    if (!at) return false;
    clear();
    leaveSeat();
    resetTarget = name;
    position.set(at[0] / k, 1.44, at[1] / k);
    yaw = Math.atan2(tx - at[0], at[1] - tz);
    pitch = (name === "Entry" ? -8 : name === "Living room" ? -13 : -19) * rad;
    lens = name === "Entry" ? 75 : 73;
    requestDraw();
    return true;
  }
  // Seat poses are relative to the actual HDB furniture placements.
  const seats = plan.seats?.() || new Map();
  let stools = 0;
  for (const [kind, x, z, w, angle] of plan.objects) {
    const seatAt = (label, u, v, tx, tz, height, tilt) => {
      const a =
        kind === "smalltable" ? 0 : (kind === "chair" ? w : angle) * rad;
      const p = x + u * Math.cos(a) - v * Math.sin(a),
        q = z + u * Math.sin(a) + v * Math.cos(a);
      seats.set("seat/" + seats.size, {
        label,
        p,
        q,
        room: kind === "chair" ? "Dry kitchen" : roomAt(p, q),
        paintId:
          kind === "chair"
            ? "Dry kitchen / Stools"
            : kind === "bed"
              ? roomAt(p, q) + " / Bedding"
              : kind === "sofa"
                ? "Living room / " + (w > 100 ? "Sofa" : "Armchair")
                : "Dining area / Dining chairs",
        height,
        tilt,
        heading: Math.atan2(tx, -tz) + a,
      });
    };
    if (kind === "sofa")
      seatAt(
        w > 100 ? "Sit · Sofa" : "Sit · Armchair",
        w / 2,
        35,
        0,
        1,
        1.12,
        -8,
      );
    if (kind === "bed") {
      const direction = angle === 180 ? -1 : 1;
      const room = roomAt(x + 25 * direction, z + w * 0.5 * direction);
      seatAt("Lie down · " + room, 39, w / 2, 1, 0, 0.84, 8);
    }
    if (kind === "dining" || kind === "smalltable") {
      // The full-sized tables have two opposing rows. The third chair at
      // a compact table, if present, faces in from the end of the table.
      const small = kind === "smalltable",
        rows = small ? 1 : w / 2;
      for (let row = 0; row < rows; row++)
        for (const side of [-1, 1]) {
          const id = 2 * row + (side < 0 ? 1 : 2);
          seatAt(
            "Sit · Dining chair " + id,
            side * (small ? 37 : 39),
            36 * (row - (rows - 1) / 2),
            -side,
            0,
            1.16,
            -14,
          );
        }
      if (small && w) seatAt("Sit · Dining chair 3", 0, 37, 0, -1, 1.16, -14);
    }
    if (kind === "chair")
      seatAt("Sit · Stool " + ++stools, 0, 0, 0, -1, 1.3, -16);
  }
  function sit(key) {
    if (!flat.fittings.visible) return false;
    const next = seats.get(key);
    const from =
      seat?.room === next.room
        ? seat.from
        : !seat && roomAt(position.x * k, position.z * k) === next.room
          ? { point: position.clone(), yaw, pitch, lens, resetTarget }
          : null;
    clear();
    seat = { ...next, key, from };
    resetTarget = key;
    $("walkStand").hidden = false;
    position.set(next.p / k, next.height, next.q / k);
    yaw = next.heading;
    pitch = next.tilt * rad;
    lens = 72;
    requestDraw();
    return true;
  }
  function stand() {
    if (!seat) return;
    const { from, room } = seat;
    if (from && free(from.point.x * k, from.point.z * k)) {
      clear();
      leaveSeat();
      ({ yaw, pitch, lens, resetTarget } = from);
      position.copy(from.point);
      requestDraw();
    } else if (!goTo(room)) goTo("Entry");
  }
  $("jump").append(
    ...[...new Set(zones.map((r) => r[0]))].map(
      (name) => new Option(name, name),
    ),
  );
  const windows = document.createElement("optgroup");
  windows.label = "Window views";
  for (const { main, x, z, sign = 1, name } of flat.bays) {
    if (!main) continue;
    const room = name || roomAt(x, z + sign * k * 0.25);
    const id = "window/" + outlooks.size;
    outlooks.set(id, { x, z, room, sign });
    windows.append(new Option(room + " window", id));
  }
  $("jump").append(windows);
  const seatGroup = document.createElement("optgroup");
  seatGroup.label = "Sit or lie down";
  for (const [id, spot] of seats) seatGroup.append(new Option(spot.label, id));
  $("jump").append(seatGroup);
  $("jump").onchange = (e) => {
    goTo(e.target.value);
    e.target.value = "";
    e.target.blur();
  };
  map.onclick = (e) => {
    teleport(
      ((e.offsetX * 2 - map.width / 2) / mapScale + xMin + width / 2) / k,
      ((e.offsetY * 2 - map.height / 2) / mapScale + zMin + depth / 2) / k,
    );
  };
  function recenter() {
    if (!goTo(resetTarget)) goTo("Entry");
  }
  $("resetWalk").onclick = recenter;
  $("walkStand").onclick = stand;
  $("leave").onclick = () => setMode("cube");
  function setWide(wide) {
    document.body.classList.toggle("wide", wide);
    $("expandView").setAttribute("aria-pressed", !wide);
    $("expandView").title = wide ? "Show floor map" : "Hide floor map";
    requestDraw();
  }
  $("expandView").onclick = () =>
    setWide(!document.body.classList.contains("wide"));
  function advance(dt) {
    const held = (...codes) => Number(codes.some((c) => keys.has(c)));
    const strafe = held("KeyD") - held("KeyA"),
      forward = held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown");
    yaw +=
      dt *
      1.87 *
      settings.look *
      (held("ArrowRight", "KeyE") - held("ArrowLeft", "KeyQ"));
    if (!strafe && !forward) return;
    if (seat) {
      stand();
      return;
    }
    const speed = (1.25 * settings.speed * dt) / Math.hypot(strafe, forward);
    const dx = speed * (Math.sin(yaw) * forward + Math.cos(yaw) * strafe),
      dz = speed * (-Math.cos(yaw) * forward + Math.sin(yaw) * strafe);
    const steps = Math.ceil(speed / 0.04);
    for (let i = 0; i < steps; i++) {
      if (free((position.x + dx / steps) * k, position.z * k))
        position.x += dx / steps;
      if (free(position.x * k, (position.z + dz / steps) * k))
        position.z += dz / steps;
    }
    position.y += (1.45 - position.y) * Math.min(1, dt * 2);
  }
  function start(code) {
    if (keys.has(code)) return;
    if (!keys.size) {
      clearAction();
      lastTick = performance.now();
      keys.add(code);
      advance(0.036);
    } else keys.add(code);
    requestDraw();
  }
  const arrows = [
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "KeyQ",
    "KeyE",
    "ArrowLeft",
    "ArrowRight",
    "ArrowDown",
    "ArrowUp",
  ];
  window.addEventListener("keydown", (e) => {
    if (
      mode !== "walk" ||
      (typeof inVR !== "undefined" && inVR) ||
      document.querySelector("dialog[open]") ||
      e.target.matches?.("select,input,textarea") ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey
    )
      return;
    if (e.code === "Escape") {
      if (!$("cameraTray").hidden) $("closeCamera").click();
      else if (seat) stand();
      else setMode("cube");
      return;
    }
    if (e.code === "KeyR" && !e.repeat) recenter();
    if (arrows.includes(e.code)) {
      e.preventDefault();
      start(e.code);
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", clear);
  for (const el of document.querySelectorAll("[data-walk]")) {
    el.onpointerdown = (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add("down");
      start(el.dataset.walk);
    };
    el.onlostpointercapture = () => {
      el.classList.remove("down");
      keys.delete(el.dataset.walk);
    };
    el.onclick = (e) => {
      if (!e.detail) {
        start(el.dataset.walk);
        keys.delete(el.dataset.walk);
      }
    };
  }
  // Use the closest *visible* mesh. A chair behind a wall must never win
  // over the wall itself. Several chairs can share one batched mesh.
  function actionAt(e) {
    const hit = pick(e);
    if (!hit) return null;
    const interact = modelAction(hit);
    if (interact) return interact;
    const id = hit.object.material.userData.paintId;
    if (!flat.fittings.visible || !id) return null;
    let nearest = Infinity,
      match;
    for (const [key, s] of seats) {
      if (s.paintId !== id) continue;
      const distance = Math.hypot(s.p - hit.point.x * k, s.q - hit.point.z * k);
      if (distance < nearest) {
        nearest = distance;
        match = key;
      }
    }
    if (!match) return null;
    return seat?.key === match
      ? { label: "Stand up", run: stand }
      : { label: seats.get(match).label, run: () => sit(match) };
  }
  let hoverFrame;
  function clearAction() {
    cancelAnimationFrame(hoverFrame);
    stage.classList.remove("canSit");
    clearTip();
  }
  stage.addEventListener("pointerleave", clearAction);
  stage.addEventListener("pointerdown", (e) => {
    if (mode !== "walk" || look || e.button !== 0) return;
    clearAction();
    stage.setPointerCapture(e.pointerId);
    look = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
  });
  stage.addEventListener("pointermove", (e) => {
    if (mode !== "walk") return;
    if (!look && e.pointerType === "mouse") {
      cancelAnimationFrame(hoverFrame);
      hoverFrame = requestAnimationFrame(() => {
        if (mode !== "walk" || look || keys.size) return;
        const action = actionAt(e);
        stage.classList.toggle("canSit", !!action);
        showTip(action?.label, e.clientX, e.clientY + 6);
      });
      return;
    }
    if (!look || e.pointerId !== look.id) return;
    if (Math.hypot(e.clientX - look.x, e.clientY - look.y) > 4)
      look.dragged = true;
    const sensitivity =
      (2.2 * settings.look) /
      Math.max(350, Math.min(stage.clientWidth, stage.clientHeight));
    yaw = look.yaw - (e.clientX - look.x) * sensitivity;
    pitch = THREE.MathUtils.clamp(
      look.pitch + (e.clientY - look.y) * sensitivity,
      -1.33,
      1.33,
    );
    requestDraw();
  });
  stage.addEventListener("pointerup", (e) => {
    if (mode === "walk" && e.pointerId === look?.id && !look.dragged)
      actionAt(e)?.run();
  });
  stage.addEventListener("lostpointercapture", (e) => {
    if (e.pointerId === look?.id) look = null;
  });
  function aimAt(x, y, z) {
    const dx = x - position.x,
      dz = z - position.z;
    yaw = Math.atan2(dx, -dz);
    pitch = Math.atan2(y - position.y, Math.hypot(dx, dz));
    requestDraw();
  }
  const avatar = buildAvatar();
  function frame(t) {
    if (seatGroup.hidden === flat.fittings.visible) {
      seatGroup.hidden = !flat.fittings.visible;
      if (seatGroup.hidden) stand();
      else if (
        !seat &&
        !free(position.x * k, position.z * k) &&
        !teleport(position.x, position.z)
      )
        recenter();
    }
    if (keys.size) {
      if (document.querySelector("dialog[open]")) clear();
      else {
        advance(THREE.MathUtils.clamp((t - lastTick) / 1000, 0, 0.095));
        lastTick = t;
        requestDraw();
      }
    }
    camera.aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
    camera.fov = THREE.MathUtils.clamp(
      (2 *
        Math.atan(
          Math.tan((lens * rad) / 2) * Math.pow(4 / 3 / camera.aspect, 0.56),
        )) /
        rad,
      46,
      99,
    );
    camera.updateProjectionMatrix();
    camera.rotation.set(pitch, -yaw, 0, "YXZ");
    camera.position.copy(position);
    const rest = actions?.restPose?.(seat);
    if (rest) {
      camera.position.set(rest.x, rest.y, rest.z);
      camera.rotation.x += rest.pitch;
    }
    avatar.frame(t, yaw, pitch, seat);
    const room = roomAt(position.x * k, position.z * k);
    if (room !== here) {
      $("roomName").textContent = here = room;
      for (const link of document.querySelectorAll("#roomLinks button")) {
        link.setAttribute("aria-current", String(link.dataset.room === room));
      }
    }
    drawMap();
  }
  const model = stage.querySelector("canvas");
  const modelLabel = model?.getAttribute("aria-label");
  function enter(name) {
    seatGroup.hidden = !flat.fittings.visible;
    setWide(innerHeight <= 500 && innerWidth <= 710);
    model?.setAttribute(
      "aria-label",
      "First-person view. Use WASD to move. Drag to look around. Escape returns to the dollhouse.",
    );
    model?.focus({ preventScroll: true });
    if (!goTo(name)) goTo("Entry");
  }
  function leave() {
    avatar.leave();
    clear();
    clearAction();
    leaveSeat();
    if (modelLabel) model.setAttribute("aria-label", modelLabel);
    document.body.classList.remove("wide");
  }
  new ResizeObserver(() => {
    if (mode === "walk") drawMap();
  }).observe(map);
  return {
    enter,
    avatar,
    aimAt,
    leave,
    frame,
    seats,
    pose: () => ({ yaw: -yaw, pitch }),
    resize: drawMap,
    goTo,
    teleport,
    roomAt,
    hiddenObstacle,
    recenter,
    canMove: (x, z) => free(x * k, z * k),
  };
}
