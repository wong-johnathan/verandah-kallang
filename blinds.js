// The same blind is used in dollhouse and walkthrough modes. Keep the tray
// and saved percentage in sync when users click a window directly.
function buildBlinds(flat) {
  const controls = flat.blinds;
  const view = $("view") || $("stage").parentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const button = document.createElement("button");
  button.id = "blindsButton";
  button.className = "pill";
  button.title = "Adjust window blinds";
  button.setAttribute("aria-controls", "blindTray");
  button.innerHTML = icon("blinds") + "Blinds";
  const tray = document.createElement("section");
  tray.id = "blindTray";
  tray.tabIndex = -1;
  tray.setAttribute("aria-label", "Window blinds");
  tray.innerHTML = `<div class="line"><h3>Window blinds</h3><button id="closeBlinds" aria-label="Close blind controls">${icon("x")}</button></div>
    <div id="blindPresets"><button id="raiseAll">${icon("arrow-up")}Raise all</button><button id="lowerAll">${icon("arrow-down")}Lower all</button></div>
    <div id="blindRows"></div><p>Tap a window to raise or lower its blind.</p>`;
  view.append(button, tray);
  function show(open) {
    tray.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (open) {
      if ($("cameraTray") && !$("cameraTray").hidden) $("closeCamera")?.click();
      tray.focus({ preventScroll: true });
    }
  }
  show(false);
  button.onclick = () => show(tray.hidden);
  $("closeBlinds").onclick = () => {
    show(false);
    button.focus({ preventScroll: true });
  };
  document.addEventListener("pointerdown", (e) => {
    if (!tray.hidden && !tray.contains(e.target) && !button.contains(e.target))
      show(false);
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (tray.hidden) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        $("closeBlinds").click();
      } else if (tray.contains(e.target)) e.stopPropagation();
    },
    true,
  );

  // Find an unobstructed standing point looking at the middle of the window.
  function visit(b) {
    show(false);
    const room = walkZones(plan.id).find((r) => r[0] === b.name);
    let best = Infinity,
      x = room?.[5] ?? b.x,
      z = room?.[6] ?? b.z + 2 * k;
    for (let dz = 0.7; dz <= 2.75; dz += 0.09)
      for (let dx = -1.1; dx <= 1.1; dx += 0.09) {
        const px = b.x / k + dx,
          pz = b.z / k + dz;
        const cost = Math.abs(dx) + Math.abs(dz - 1.95) * 0.65;
        if (cost >= best) continue;
        if (walk.roomAt(px * k, pz * k) !== b.name || !walk.canMove(px, pz))
          continue;
        x = px * k;
        z = pz * k;
        best = cost;
      }
    setMode("walk");
    walk.teleport(x / k, z / k, Math.atan2(x - b.x, z - b.z));
    requestDraw();
  }

  let frame = 0;
  function animate(now) {
    let running = false;
    for (const b of controls) {
      if (b.value === b.goal) continue;
      const progress = THREE.MathUtils.smoothstep(
        now - b.started,
        0,
        280 + 460 * Math.abs(b.from - b.goal),
      );
      b.value =
        progress >= 1 ? b.goal : THREE.MathUtils.lerp(b.from, b.goal, progress);
      b.update(b.value);
      running = running || progress < 1;
    }
    if (running) {
      requestDraw();
      frame = requestAnimationFrame(animate);
    } else {
      frame = 0;
      refreshLighting();
    }
  }
  function set(b, drop, instant = false) {
    b.goal = Number.isFinite(drop) ? Math.min(1, Math.max(drop, 0)) : 0;
    b.from = b.value;
    b.started = performance.now();
    const level = Math.round(b.goal * 100);
    b.slider.value = level;
    b.output.textContent =
      level === 0 ? "Raised" : level === 100 ? "Lowered" : level + "%";
    b.slider.setAttribute(
      "aria-valuetext",
      level === 0 ? "Raised" : level === 100 ? "Lowered" : level + "% lowered",
    );
    if (instant || reduced.matches) {
      b.value = b.goal;
      b.update(b.value);
    }
    if (!frame) frame = requestAnimationFrame(animate);
  }
  controls.forEach((b, i) => {
    const row = document.createElement("div");
    row.className = "blindRow";
    row.innerHTML = `<div class="line"><label for="blind-${i}">${b.name}</label><output for="blind-${i}">Raised</output><button aria-label="Look out of the ${b.name.toLowerCase()} window">${icon("eye")}View</button></div><input type="range" min="0" max="100" value="0" id="blind-${i}" aria-valuetext="Raised">`;
    if (plan.id < 3) $("blindRows").append(row);
    else $("blindRows").prepend(row);
    b.slider = row.querySelector("input");
    b.output = row.querySelector("output");
    b.value = b.goal = 0;
    row.querySelector("button").onclick = () => visit(b);
    b.slider.oninput = () => set(b, +b.slider.value / 100, true);
  });
  $("raiseAll").onclick = () => controls.forEach((b) => set(b, 0));
  $("lowerAll").onclick = () => controls.forEach((b) => set(b, 1));
  return {
    pick(hit) {
      const b =
        controls[
          hit?.object?.userData?.blindId ??
            hit?.userData?.blindId ??
            hit?.blindId ??
            hit
        ];
      if (!b) return false;
      set(b, b.goal >= 0.5 ? 0 : 1);
      return true;
    },
    save: () => controls.map((b) => b.goal),
    restore(state) {
      controls.forEach((b, i) => set(b, state?.[i], true));
    },
    close: () => show(false),
  };
}
