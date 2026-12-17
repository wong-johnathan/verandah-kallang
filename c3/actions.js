// Hardware belongs to the model, so a drawer opened from the plan stays open
// when walking into the kitchen. Positions use the same units as the trace.
function buildActions(flat) {
  const k = plan.unitsPerMetre;
  const blinds = [],
    drawers = [],
    beds = [],
    legs = [],
    moving = new Set();
  const targets = new WeakMap();
  const makePart = (apply) => ({ apply, value: 0, goal: 0 });
  const unit = (v) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
  const instant = matchMedia("(prefers-reduced-motion: reduce)");

  function set(part, value, snap = false) {
    part.from = part.value;
    part.goal = unit(value);
    if (snap || instant.matches || part.goal === part.value) {
      moving.delete(part);
      part.apply((part.value = part.goal));
      renderer.shadowMap.needsUpdate = true;
    } else {
      part.started = performance.now();
      moving.add(part);
    }
    part.sync?.();
    requestDraw();
  }

  // The shade runs in the space between the frame and the sheers. Its back
  // is also visible from outside the cutaway, in front of the panorama.
  const linen = new THREE.MeshStandardMaterial({
    color: 0xf5e7d2,
    roughness: 1,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0xe2cfb2,
    roughness: 0.5,
  });
  const seam = new THREE.MeshStandardMaterial({ color: 0x99795c });
  function shade({ bay, name, x, z }) {
    const { width, sill, top } = bay.userData.blind;
    function rail(w, h, d, y, mat) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      bar.position.set(width / 2, y, -5.4);
      bar.receiveShadow = true;
      bay.add(bar);
      return bar;
    }
    rail(width + 1, 0.083 * k, 5.2, (top + 0.04) * k, trim);
    const cloth = rail(width - 1, 1, 0.52, top * k, linen);
    const reverse = rail(width - 1, 1, 0.12, top * k, linen);
    reverse.position.z = 1.82;
    const hem = rail(width - 0.5, 2.2, 2, 0, trim);
    const cord = rail(width - 0.5, 0.55, 2.1, 0, seam);
    const part = makePart((drop) => {
      const span = (top - sill - 0.035) * k * drop;
      cloth.visible = drop > 0;
      cloth.position.y = top * k - span / 2;
      cloth.scale.y = Math.max(0.01, span);
      reverse.visible = cloth.visible;
      reverse.position.y = cloth.position.y;
      reverse.scale.y = cloth.scale.y;
      hem.position.y = top * k - span - 1.1;
      cord.position.y = hem.position.y - 0.77;
    });
    part.room = name || walk.roomAt(x, z - k * 0.25);
    part.apply(0);
    targets.set(bay, () => ({
      label:
        (part.goal > 0.5 ? "Raise " : "Lower ") +
        part.room.toLowerCase() +
        " blind",
      run: () => set(part, part.goal > 0.5 ? 0 : 1),
    }));
    blinds.push(part);
  }
  for (const entry of flat.bays) if (entry.bay.userData.blind) shade(entry);

  // Dimension the swept box in world space so the check works on either
  // side of the galley. Reserve the opening throughout the animation.
  function addDrawer(drawer) {
    const start = drawer.position.z;
    const part = makePart((t) => {
      drawer.position.z = start + 33 * t;
    });
    part.name = drawer.name || "Drawer " + (drawers.length + 1);
    drawer.updateWorldMatrix(true, true);
    const closed = new THREE.Box3().setFromObject(drawer);
    const travel = new THREE.Vector3(0, 0, 33)
      .applyMatrix4(drawer.parent.matrixWorld)
      .sub(
        new THREE.Vector3().setFromMatrixPosition(drawer.parent.matrixWorld),
      );
    const moved = closed.clone().translate(travel);
    const box = closed.union(moved);
    part.box = [box.min.x * k, box.min.z * k, box.max.x * k, box.max.z * k];
    part.centre = moved.getCenter(new THREE.Vector3());
    part.blocks = (x, z) => {
      const [l, t, r, b] = part.box;
      return (
        Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - z, 0, z - b)) <
        0.12 * k
      );
    };
    part.toggle = () => {
      if (
        !part.goal &&
        mode === "walk" &&
        part.blocks(position.x * k, position.z * k)
      ) {
        message("Step back to leave room for the drawer.");
        return;
      }
      set(part, 1 - part.goal);
    };
    targets.set(drawer, () => ({
      label:
        (part.goal ? "Close " : "Open ") + part.name.toLowerCase() + " drawer",
      run: part.toggle,
    }));
    drawers.push(part);
  }

  const maxTilt = 0.68,
    maxLeg = 0.4;
  function addBed({ room, head, knee, ankle }) {
    const part = makePart((t) => {
      head.rotation.z = -maxTilt * t;
    });
    // The ankle hinge is a child of the knee hinge, so it pivots back
    // farther than the thigh rises and the lower leg slopes down gently.
    part.legs = makePart((t) => {
      knee.rotation.z = maxLeg * t;
      ankle.rotation.z = -1.42 * maxLeg * t;
    });
    legs.push(part.legs);
    part.room = room;
    const match = [...walk.seats].find(
      ([, s]) => s.room === room && s.kind === "bed",
    );
    if (match) {
      const [key, seat] = match;
      part.key = key;
      seat.hinge = head.position.x / k;
      seat.kneeHinge = knee.position.x / k;
      seat.shinLength = ankle.position.x / k;
      seat.pillowOffset = 17.5 / k;
      Object.defineProperties(seat, {
        backAngle: { get: () => part.value * maxTilt, enumerable: true },
        legAngle: { get: () => part.legs.value * maxLeg, enumerable: true },
        shinAngle: {
          get: () => knee.rotation.z + ankle.rotation.z,
          enumerable: true,
        },
      });
    }
    beds.push(part);
  }
  flat.root.traverse((group) => {
    const data = group.userData.interaction;
    if (data?.type === "kitchen") data.drawers.forEach(addDrawer);
    if (data?.type === "bed") addBed(data);
  });

  // Use the existing side panel, leaving the full scene available for looking
  // around, including on a phone while the bed is being adjusted.
  const launcher = document.createElement("button");
  launcher.id = "adjustButton";
  launcher.type = "button";
  launcher.setAttribute("aria-expanded", "false");
  launcher.setAttribute("aria-controls", "fittingControls");
  launcher.title = "Adjust window blinds, kitchen drawers and beds";
  launcher.innerHTML = icon("hand") + "Adjust";
  $("actionPanel").append(launcher);
  const overlay = document.createElement("div");
  overlay.id = "adjustOverlay";
  overlay.hidden = true;
  const sections = [
    ["shades", "Blinds", "columns-2"],
    ["kitchen", "Kitchen", "cooking-pot"],
    ["beds", "Beds", "bed-double"],
  ];
  overlay.innerHTML = `
    <section id="fittingControls" aria-label="Adjust fittings">
      <div class="adjustHead">
       <h2>Adjust</h2>
       <button aria-label="Close adjustments" id="closeAdjust">${icon("x")}</button>
      </div>
      <div class="adjustSwitch" role="group" aria-label="Choose fittings">
        ${sections.map(([id, label, ic]) => `<button data-adjust="${id}" aria-controls="adjust-${id}">${icon(ic)}${label}</button>`).join("")}
      </div>
      <section id="adjust-shades" aria-label="Bedroom blinds">
        <div class="adjustPair">
          <button id="allUp">${icon("arrow-up")}Raise all</button>
          <button id="allDown">${icon("arrow-down")}Lower all</button>
        </div>
        ${blinds
          .map(
            ({ room }, i) => `<div class="adjustBlind">
          <label for="shade${i}">${room}</label>
          <output for="shade${i}"></output>
          <button data-window="${i}" aria-label="View ${room.toLowerCase()} window">${icon("eye")}</button>
          <input id="shade${i}" type="range" min="0" max="100" value="0">
        </div>`,
          )
          .join("")}
      </section>
      <section id="adjust-kitchen" hidden aria-label="Kitchen drawers">
        ${drawers.map((d, i) => `<button class="adjustDrawer" data-drawer="${i}">${d.name}<strong></strong></button>`).join("")}
        <div class="adjustPair">
          <button id="shutDrawers">Close all</button>
          <button id="visitKitchen">${icon("eye")}View</button>
        </div>
      </section>
      <section id="adjust-beds" hidden aria-label="Adjustable beds">
        <button id="revealBeds">${icon("bed-double")}Show furniture to adjust beds</button>
        <div id="bedSettings">
          <select id="bedRoom" aria-label="Choose a bedroom">${beds.map(({ room }, i) => `<option value="${i}">${room}</option>`).join("")}</select>
          <div class="adjustPair" id="bedPoses">
           ${[
             ["Flat", 0, 0],
             ["Read", 1, 0.15],
             ["Zero G", 0.5, 0.85],
           ]
             .map(
               ([label, value, foot]) =>
                 `<button data-bed="${value}" data-foot="${foot}"><svg aria-hidden="true" viewBox="0 0 52 29"><path d="M4 8v17m44-7v7M4 22h44"/><path d="M${6 + 4 * value} ${16 - 12 * value}L23 16H27L36 ${16 - 7 * foot}L46 ${16 - 2 * foot}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>${label}</button>`,
             )
             .join("")}
          </div>
          <div class="adjustBed"><label for="bedTilt">Backrest</label><input type="range" min="0" max="100" value="0" id="bedTilt"><output for="bedTilt" id="bedDegrees"></output></div>
          <div class="adjustBed"><label for="bedLegs">Leg rest</label><input type="range" min="0" max="100" value="0" id="bedLegs"><output for="bedLegs" id="legDegrees"></output></div>
          <div class="adjustPair">
            <button id="visitBed">${icon("eye")}View</button>
            <button id="useBed">${icon("bed-single")}Lie down</button>
          </div>
        </div>
      </section>
    </section>`;
  document.querySelector("aside").append(overlay);
  let openMode;
  function select(name) {
    for (const [id] of sections) {
      $("adjust-" + id).hidden = id !== name;
      overlay
        .querySelector(`[data-adjust="${id}"]`)
        .setAttribute("aria-pressed", String(id === name));
    }
    $("fittingControls").scrollTop = 0;
    syncBed();
  }
  function close(focus = false) {
    overlay.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    if (focus) launcher.focus({ preventScroll: true });
  }
  launcher.onclick = () => {
    const here =
      mode === "walk"
        ? walk.roomAt(position.x * k, position.z * k)
        : currentRoom;
    const index = beds.findIndex((b) => b.room === here);
    if (index >= 0) $("bedRoom").value = index;
    openMode = mode;
    overlay.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    select(
      here === "Kitchen"
        ? "kitchen"
        : index >= 0 && flat.fittings.visible
          ? "beds"
          : "shades",
    );
    $("closeAdjust").focus({ preventScroll: true });
  };
  overlay.onclick = (e) => {
    if (e.target === overlay) close(true);
  };
  $("closeAdjust").onclick = () => close(true);
  for (const button of overlay.querySelectorAll("[data-adjust]"))
    button.onclick = () => select(button.dataset.adjust);
  document.addEventListener(
    "keydown",
    (e) => {
      if (
        overlay.hidden ||
        e.key !== "Escape" ||
        document.querySelector("dialog[open]")
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      close(true);
    },
    true,
  );

  function visit(name) {
    if (mode !== "walk") setMode("walk");
    openMode = mode;
    walk.goTo(name);
    requestDraw();
  }
  blinds.forEach((part, i) => {
    const slider = $("shade" + i),
      row = slider.parentElement;
    slider.oninput = () => set(part, slider.valueAsNumber / 100, true);
    row.querySelector("button").onclick = () => {
      const option = [...$("jump").options].find(
        (o) => o.text === part.room + " window",
      );
      visit(option?.value || part.room);
    };
    part.sync = () => {
      const n = Math.round(100 * part.goal);
      slider.value = n;
      slider.setAttribute("aria-valuetext", n + "% lowered");
      row.querySelector("output").textContent =
        n === 0 ? "Raised" : n === 100 ? "Lowered" : n + "%";
    };
  });
  $("allUp").onclick = () => blinds.forEach((part) => set(part, 0));
  $("allDown").onclick = () => blinds.forEach((part) => set(part, 1));
  drawers.forEach((part, i) => {
    const button = overlay.querySelector(`[data-drawer="${i}"]`);
    button.onclick = part.toggle;
    part.sync = () => {
      button.setAttribute("aria-pressed", String(!!part.goal));
      button.querySelector("strong").textContent = part.goal
        ? "Open"
        : "Closed";
    };
  });
  $("shutDrawers").onclick = () => drawers.forEach((d) => set(d, 0));
  $("visitKitchen").onclick = () => {
    visit("Kitchen");
    const centre = drawers[Math.floor(drawers.length / 2)]?.centre;
    if (centre) walk.aimAt(centre.x, centre.y, centre.z);
  };
  const bed = () => beds[Number($("bedRoom").value)];
  function syncBed() {
    const visible = flat.fittings.visible;
    $("bedSettings").hidden = !visible;
    $("revealBeds").hidden = visible;
    if (!bed()) return;
    for (const [part, range, output, limit] of [
      [bed(), "bedTilt", "bedDegrees", maxTilt],
      [bed().legs, "bedLegs", "legDegrees", maxLeg],
    ]) {
      $(range).value = Math.round(100 * part.goal);
      const degrees =
        Math.round(THREE.MathUtils.radToDeg(part.goal * limit)) + "°";
      $(range).setAttribute("aria-valuetext", degrees);
      $(output).textContent = degrees;
    }
    for (const b of $("bedPoses").children)
      b.setAttribute(
        "aria-pressed",
        String(
          +b.dataset.bed === bed().goal && +b.dataset.foot === bed().legs.goal,
        ),
      );
    $("useBed").disabled = !bed().key;
  }
  for (const b of [...beds, ...legs]) b.sync = syncBed;
  $("bedRoom").onchange = () => {
    syncBed();
    visit(bed().room);
  };
  $("visitBed").onclick = () => visit(bed().room);
  $("useBed").onclick = () => visit(bed().key);
  $("revealBeds").onclick = () => {
    toggleFurniture(true);
    syncBed();
  };
  $("bedTilt").oninput = () =>
    set(bed(), $("bedTilt").valueAsNumber / 100, true);
  $("bedLegs").oninput = () =>
    set(bed().legs, $("bedLegs").valueAsNumber / 100, true);
  for (const b of $("bedPoses").children)
    b.onclick = () => {
      set(bed(), +b.dataset.bed);
      set(bed().legs, +b.dataset.foot);
    };

  function frame(t) {
    if (
      !overlay.hidden &&
      (mode !== openMode || inVR || document.body.classList.contains("wide"))
    )
      close();
    if (!overlay.hidden && $("bedSettings").hidden === flat.fittings.visible)
      syncBed();
    if (!moving.size) return;
    for (const part of moving) {
      const progress = THREE.MathUtils.smoothstep(
        t - part.started,
        0,
        280 + 340 * Math.abs(part.goal - part.from),
      );
      part.apply(
        (part.value = THREE.MathUtils.lerp(part.from, part.goal, progress)),
      );
      if (progress === 1) moving.delete(part);
    }
    renderer.shadowMap.needsUpdate = true;
    if (moving.size) requestDraw();
  }
  const parts = { blinds, drawers, beds, legs };
  function restore(state) {
    for (const [name, items] of Object.entries(parts))
      items.forEach((part, i) => set(part, state?.[name]?.[i] ?? 0, true));
  }
  restore();
  return {
    frame,
    restore,
    save: () =>
      Object.fromEntries(
        Object.entries(parts).map(([name, items]) => [
          name,
          items.map((p) => p.goal),
        ]),
      ),
    at(hit) {
      for (let obj = hit?.object; obj; obj = obj.parent) {
        const action = targets.get(obj);
        if (!action) continue;
        // The window group also contains the wall below its sill.
        if (obj.userData.blind && hit.point) {
          const { sill, top } = obj.userData.blind;
          const y = obj.worldToLocal(hit.point.clone()).y / k;
          if (y < sill || y > top + 0.09) return null;
        }
        return action();
      }
      return null;
    },
    blocks: (x, z) =>
      drawers.some((d) => (d.value || d.goal) && d.blocks(x, z)),
    drawMap(context) {
      context.fillStyle = "#ae8056";
      for (const part of drawers) {
        if (!part.value && !part.goal) continue;
        const [x, z, r, b] = part.box;
        context.fillRect(x, z, r - x, b - z);
      }
    },
    restPose(seat) {
      const spot = seat && walk.seats.get(seat.key);
      if (!spot?.backAngle) return null;
      const a = spot.backAngle,
        toHip = spot.hinge - spot.pillowOffset,
        eye = spot.height - 0.52;
      const forward = toHip * (1 - Math.cos(a)) + eye * Math.sin(a);
      return {
        x: spot.p / k + Math.sin(spot.heading) * forward,
        z: spot.q / k - Math.cos(spot.heading) * forward,
        y: 0.52 + toHip * Math.sin(a) + eye * Math.cos(a),
        pitch: -0.45 * a,
      };
    },
  };
}
