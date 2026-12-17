// Give each item its own paintable materials before static meshes are batched.
// A single finish can then change without recolouring every use of the same oak.
function preparePalette(fittings, plan) {
  const catalogue = new Map();
  const groups = [
    ...fittings.children,
    ...fittings.userData.fixed.children,
    ...fittings.userData.upper.children,
  ];
  for (const parent of groups) {
    const info = parent.userData.paint;
    if (!info) continue;
    const { room, name, initial, thumb } = info;
    const id = room + " / " + name;
    if (!catalogue.has(id))
      catalogue.set(id, { id, ...info, clones: new Map() });
    const item = catalogue.get(id);
    parent.traverse((part) => {
      if (!part.isMesh || part.material.vertexColors) return;
      const source = part.material;
      if (!item.clones.has(source)) {
        const material = source.clone();
        material.userData.paintId = id;
        const sourceHex = "#" + source.color.getHexString();
        const mapped =
          initial === "#c69367" && source.map && sourceHex === "#ffffff";
        const main = sourceHex === initial || mapped;
        // Tint textures relative to their original colour. The wood grain and
        // the fabric weave stay visible even when changing to pale swatches.
        if (main) {
          material.userData.paintBase = new THREE.Color(initial);
          material.userData.paintColor = source.color.clone();
        }
        item.clones.set(source, material);
      }
      part.material = item.clones.get(source);
    });
  }
  fittings.userData.catalogue = Array.from(
    catalogue.values(),
    ({ clones, ...item }) => item,
  );
}

// Draw the reference viewer's cream silhouette around the selected item.
// Use an isolated layer so the rest of the model stays in the main pass.
function furnitureOutline() {
  const mask = new THREE.WebGLRenderTarget(1, 1);
  const solid = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });
  const overlay = new THREE.Scene(),
    ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const edge = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tex: { value: mask.texture },
      unit: { value: new THREE.Vector2() },
      boost: { value: 0 },
    },
    vertexShader:
      "varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D tex;uniform vec2 unit;uniform float boost;varying vec2 uv0;
    void main(){
      float base=texture2D(tex,uv0).r;
      float rim=0.,bloom=0.;
      for(int i=0;i<12;i++){
        float a=float(i)*.523599;
        vec2 d=vec2(cos(a),sin(a))*unit;
        rim+=texture2D(tex,uv0+d*2.).r;
        bloom+=texture2D(tex,uv0+d*5.).r;
      }
      float alpha=(1.-base)*(smoothstep(.2,4.,rim)*.95+bloom*.028)+base*boost*.10;
      gl_FragColor=vec4(1.,.985,.82,min(1.,alpha));
    }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edge);
  overlay.add(quad);
  const size = new THREE.Vector2();
  // Restrict the 25-tap edge shader to a small rectangle around the piece.
  const bounds = new THREE.Box3(),
    pieceBounds = new THREE.Box3(),
    clip = new THREE.Matrix4();
  const oldScissor = new THREE.Vector4();
  return function (renderer, scene, camera, items, hovered) {
    if (!items?.length) return;
    renderer.getDrawingBufferSize(size);
    if (!size.x || !size.y) return;
    const px = renderer.getPixelRatio();
    const width = size.x / px,
      height = size.y / px;
    bounds.makeEmpty();
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    for (const mesh of items) {
      if (mesh.visible) bounds.union(pieceBounds.setFromObject(mesh));
    }
    if (bounds.isEmpty()) return;
    bounds.applyMatrix4(clip);
    const x = Math.max(0, Math.floor((bounds.min.x + 1) * width * 0.5) - 7);
    const y = Math.max(0, Math.floor((bounds.min.y + 1) * height * 0.5) - 7);
    const right = Math.min(
      width,
      Math.ceil((bounds.max.x + 1) * width * 0.5) + 7,
    );
    const top = Math.min(
      height,
      Math.ceil((bounds.max.y + 1) * height * 0.5) + 7,
    );
    if (right <= x || top <= y) return;
    mask.setSize(size.x, size.y);
    const layers = camera.layers.mask,
      material = scene.overrideMaterial,
      background = scene.background,
      autoClear = renderer.autoClear,
      target = renderer.getRenderTarget(),
      clearColor = renderer.getClearColor(new THREE.Color()),
      alpha = renderer.getClearAlpha();
    const bit = 29;
    for (const mesh of items) mesh.layers.enable(bit);
    camera.layers.set(bit);
    scene.background = null;
    scene.overrideMaterial = solid;
    renderer.autoClear = true;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(mask);
    renderer.render(scene, camera);
    renderer.setRenderTarget(target);
    renderer.setClearColor(clearColor, alpha);
    for (const mesh of items) mesh.layers.disable(bit);
    scene.overrideMaterial = material;
    scene.background = background;
    camera.layers.mask = layers;
    renderer.autoClear = false;
    edge.uniforms.boost.value = hovered ? 1 : 0;
    edge.uniforms.unit.value.set(1 / width, 1 / height);
    const wasScissored = renderer.getScissorTest();
    renderer.getScissor(oldScissor);
    renderer.setScissor(x, y, right - x, top - y);
    renderer.setScissorTest(true);
    renderer.render(overlay, ortho);
    renderer.setScissor(oldScissor);
    renderer.setScissorTest(wasScissored);
    renderer.autoClear = autoClear;
  };
}

function buildPalette(flat, plan) {
  const container = $("palette");
  const pieces = new Map(
    flat.fittings.userData.catalogue.map((item) => [
      item.id,
      { ...item, color: item.initial, meshes: [], materials: new Set() },
    ]),
  );
  for (const group of [
    flat.fittings,
    flat.fittings.userData.fixed,
    flat.fittings.userData.upper,
  ])
    group.traverse((mesh) => {
      const item = pieces.get(mesh.material?.userData.paintId);
      if (!item) return;
      item.meshes.push(mesh);
      if (mesh.material.userData.paintBase) item.materials.add(mesh.material);
    });
  const rooms = {
    "Living room": "sofa",
    "Dining area": "utensils",
    Kitchen: "cooking-pot",
    Yard: "washing-machine",
    "Main bedroom": "bed-double",
    "Bedroom 2": "bed-double",
    "Bedroom 3": "bed-double",
    "Main bath": "bath",
    "Bath 2": "bath",
  };
  const presets = {
    Linen: "#eee1ce",
    Oak: "#d3a275",
    Walnut: "#9f6845",
    Charcoal: "#504748",
    Sage: "#92b59b",
    Sky: "#8faebe",
    Rose: "#e59d91",
    Honey: "#f3c473",
  };
  const thumbnails = [
    "sofa",
    "armchair",
    "rug",
    "coffee",
    "side",
    "console",
    "dining",
    "chair",
    "stool",
    "cabinet",
    "fridge",
    "sink",
    "hob",
    "washer",
    "bed",
    "wardrobe",
    "vanity",
    "toilet",
  ];
  container.innerHTML = `
    <div id="list" aria-label="Furniture by room"></div>
    <footer id="footer">
      <div class="line"><h3 id="colorName" aria-live="polite"></h3><button id="reset" title="Reset all furniture colours">${icon("rotate-ccw")}Reset all</button></div>
      <div id="sofaOptions" class="piece-options" role="group" aria-label="Sofa shape" hidden>
        <button data-chaise="no">Straight</button><button data-chaise="yes">L-shaped</button>
      </div>
      <div id="wardrobeOptions" class="piece-options" role="group" aria-label="Sliding wardrobe doors" hidden>
        <button data-open="left" aria-label="Open left side">Left</button><button data-open="closed">Closed</button><button data-open="right" aria-label="Open right side">Right</button>
      </div>
      <div id="swatches" role="group" aria-label="Colour presets"></div>
      <label id="custom"><span id="spectrum">${icon("pipette")}</span><b>Custom color</b><span id="hex"></span><i id="chip"></i><input type="color" id="picker" aria-label="Custom color"></label>
    </footer>`;
  const list = $("list");
  let chosen, over;
  function element(tag, parent, cls, html) {
    const node = document.createElement(tag);
    node.className = cls;
    if (html) node.innerHTML = html;
    parent.append(node);
    return node;
  }
  function reveal(node) {
    const view = list.getBoundingClientRect(),
      rect = node.getBoundingClientRect();
    if (rect.top < view.top) list.scrollTop += rect.top - view.top - 5;
    else if (rect.bottom > view.bottom)
      list.scrollTop += rect.bottom - view.bottom + 5;
  }
  function setHover(item) {
    if (over !== item) {
      over = item;
      requestDraw();
    }
    return item?.name || null;
  }
  const firstInRoom = new Map(),
    sections = [];
  for (const [room, logo] of Object.entries(rooms)) {
    const objects = Array.from(pieces.values())
      .filter((item) => item.room === room && item.materials.size)
      .sort(
        (a, b) => thumbnails.indexOf(a.thumb) - thumbnails.indexOf(b.thumb),
      );
    if (!objects.length) continue;
    firstInRoom.set(room, objects[0]);
    const section = element("section", list, "");
    const heading = element(
      "button",
      section,
      "room",
      icon(logo) +
        room +
        "<small>" +
        objects.length +
        "</small>" +
        icon("chevron-down"),
    );
    const items = element("div", section, "items");
    function expand(open) {
      items.hidden = !open;
      heading.setAttribute("aria-expanded", open);
    }
    heading.onclick = () => {
      const open = items.hidden;
      expand(open);
      if (open) showRoom(room);
      reveal(heading);
    };
    expand(room === "Living room");
    sections.push({ room, section, heading, objects });
    for (const item of objects) {
      const row = element("button", items, "piece");
      const thumb = element("span", row, "item-preview");
      thumb.setAttribute("aria-hidden", "true");
      thumb.style.backgroundPosition =
        "0 " +
        (100 * thumbnails.indexOf(item.thumb)) / (thumbnails.length - 1) +
        "%";
      element("span", row, "", item.name);
      const dot = element("i", row, "");
      dot.style.background = item.initial;
      Object.assign(item, { row, dot, expand });
      row.setAttribute("aria-pressed", "false");
      row.onclick = () => {
        if (!item.fixed && !flat.fittings.visible) toggleFurniture(true);
        select(item, true);
      };
      row.onpointerenter = (e) => {
        if (e.pointerType === "mouse") setHover(item);
      };
      row.onpointerleave = () => setHover(null);
    }
  }
  const swatches = Object.entries(presets).map(([name, hex]) => {
    const button = element("button", $("swatches"), "");
    button.title = name;
    button.setAttribute("aria-label", name);
    button.style.background = hex;
    button.onclick = () => paint(chosen, hex);
    return { button, hex };
  });
  const { chaise } = flat.fittings.userData;
  const wardrobes = new Map();
  for (const group of flat.fittings.children) {
    const info = group.userData.interaction;
    if (info?.type !== "wardrobe") continue;
    wardrobes.set(info.room, {
      group,
      doors: info.doors,
      width: info.width,
      open: "closed",
    });
  }
  function syncOptions() {
    $("sofaOptions").hidden = chosen?.thumb !== "sofa";
    $("wardrobeOptions").hidden = chosen?.thumb !== "wardrobe";
    for (const button of $("sofaOptions").children)
      button.setAttribute(
        "aria-pressed",
        chaise.visible === (button.dataset.chaise === "yes"),
      );
    for (const button of $("wardrobeOptions").children)
      button.setAttribute(
        "aria-pressed",
        button.dataset.open === wardrobes.get(chosen?.room)?.open,
      );
  }
  function refresh() {
    const furnished = flat.fittings.visible;
    over = null;
    for (const { room, section, heading, objects } of sections) {
      const visible = objects.filter((item) => furnished || item.fixed);
      for (const item of objects) item.row.hidden = !furnished && !item.fixed;
      heading.querySelector("small").textContent = visible.length;
      section.hidden = visible.length === 0;
      firstInRoom.set(room, visible[0]);
    }
    const room = $("focusName")?.textContent;
    const preferred = room && !$("back").hidden ? firstInRoom.get(room) : null;
    select(preferred || firstInRoom.get(furnished ? "Living room" : "Kitchen"));
  }
  function toggleChaise(show) {
    chaise.visible = show;
    plan.viewer?.sync?.();
    syncOptions();
    refreshLighting();
  }
  for (const button of $("sofaOptions").children)
    button.onclick = () => toggleChaise(button.dataset.chaise === "yes");
  // A left opening slides the front leaf behind its neighbour. The
  // cabinet's footprint stays fixed as both panels run on interior rails.
  function openWardrobe(unit, side, instant = false) {
    if (!unit) return;
    if (!["left", "right"].includes(side)) side = "closed";
    unit.open = side;
    syncOptions();
    cancelAnimationFrame(unit.frame);
    const start = performance.now(),
      from = unit.doors.map((o) => o.position.x);
    const distance = unit.width / 2 - 3.5;
    const to = [
      side === "left" ? distance : 0,
      side === "right" ? -distance : 0,
    ];
    function slide(now) {
      const t =
        instant || reduced.matches
          ? 1
          : THREE.MathUtils.smoothstep(now - start, 0, 460);
      unit.doors.forEach(
        (door, i) =>
          (door.position.x = THREE.MathUtils.lerp(from[i], to[i], t)),
      );
      if (t === 1) {
        if (!instant) refreshLighting();
      } else {
        renderer.shadowMap.needsUpdate = true;
        requestDraw();
        unit.frame = requestAnimationFrame(slide);
      }
    }
    slide(start);
  }
  for (const button of $("wardrobeOptions").children)
    button.onclick = () =>
      openWardrobe(wardrobes.get(chosen.room), button.dataset.open);
  function interact(hit) {
    const item = hitItem(hit);
    if (!flat.fittings.visible || item?.thumb !== "wardrobe") return null;
    const unit = wardrobes.get(item.room);
    if (!unit) return null;
    const left = unit.group.worldToLocal(hit.point.clone()).x < unit.width / 2;
    const side = unit.open === "closed" ? (left ? "left" : "right") : "closed";
    return {
      label: side === "closed" ? "Close wardrobe" : "Open wardrobe",
      run() {
        if (mode === "cube") {
          openTab("furniture");
          select(item, true);
        }
        openWardrobe(unit, side);
      },
    };
  }
  function saveFeatures() {
    return {
      chaise: chaise.visible,
      wardrobes: Object.fromEntries(
        Array.from(wardrobes, ([room, unit]) => [room, unit.open]),
      ),
    };
  }
  function restoreFeatures(state = {}) {
    chaise.visible = !!state.chaise;
    for (const [room, unit] of wardrobes)
      openWardrobe(unit, state.wardrobes?.[room], true);
    syncOptions();
  }

  function update() {
    syncOptions();
    $("colorName").textContent = chosen.name;
    $("hex").textContent = chosen.color.toUpperCase();
    $("chip").style.background = chosen.color;
    $("picker").value = chosen.color;
    for (const { button, hex } of swatches) {
      const match = chosen.color === hex;
      button.setAttribute("aria-pressed", match);
      button.innerHTML = match ? icon("check") : "";
    }
  }
  function select(item, followFocus = false) {
    if (!item?.row) return null;
    if (
      followFocus &&
      $("back") &&
      !$("back").hidden &&
      $("focusName").textContent !== item.room
    )
      showRoom(item.room);
    chosen?.row.setAttribute("aria-pressed", "false");
    chosen = item;
    chosen.row.setAttribute("aria-pressed", "true");
    item.expand(true);
    if (container.getClientRects().length) reveal(item.row);
    else requestAnimationFrame(() => reveal(item.row));
    update();
    requestDraw();
    return item.name;
  }
  const animations = new Map();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function animate(time) {
    for (const [material, state] of animations) {
      const t = THREE.MathUtils.clamp((time - state.start) / 340, 0, 1);
      material.color.lerpColors(state.from, state.to, t * t * (3 - 2 * t));
      if (t === 1) animations.delete(material);
    }
    requestDraw();
    if (animations.size) requestAnimationFrame(animate);
  }
  function paint(item, hex, instant = false) {
    if (!item || !/^#[a-f0-9]{6}$/i.test(hex)) return;
    item.color = hex.toLowerCase();
    const target = new THREE.Color(hex);
    for (const material of item.materials) {
      const { paintBase, paintColor } = material.userData;
      const goal = paintColor.clone().multiply(target);
      goal.r /= paintBase.r;
      goal.g /= paintBase.g;
      goal.b /= paintBase.b;
      if (instant || reduced.matches) {
        animations.delete(material);
        material.color.copy(goal);
      } else {
        if (!animations.size) requestAnimationFrame(animate);
        animations.set(material, {
          from: material.color.clone(),
          to: goal,
          start: performance.now(),
        });
      }
    }
    if (item.dot) item.dot.style.background = hex;
    if (chosen === item) update();
    if (instant || reduced.matches) requestDraw();
  }
  function reset() {
    restoreFeatures();
    pieces.forEach((item) => {
      if (item.color !== item.initial) paint(item, item.initial);
    });
  }
  $("reset").onclick = () => {
    reset();
    if (typeof message === "function") message("Furniture colours reset");
  };
  $("picker").oninput = (e) => paint(chosen, e.target.value, true);
  refresh();
  const drawOutline = furnitureOutline();
  const hitItem = (hit) => pieces.get(hit?.object?.material?.userData.paintId);
  return {
    refresh,
    interact,
    saveFeatures,
    restoreFeatures,
    pick: (hit) => select(hitItem(hit), true),
    hover: (hit) => setHover(hitItem(hit)),
    selectRoom: (room) => select(firstInRoom.get(room)),
    reset,
    save: () =>
      Object.fromEntries(
        [...pieces.values()].map((item) => [item.id, item.color]),
      ),
    restore: (colors) => {
      for (const [key, hex] of Object.entries(colors || {}))
        paint(pieces.get(key), hex, true);
    },
    selected: () => (over || chosen)?.meshes || [],
    hovered: () => !!over,
    outline(renderer, scene, camera) {
      if (!container.getClientRects().length || plan.viewer?.real) return;
      const item = over || chosen;
      if (!item || (!item.fixed && !flat.fittings.visible)) return;
      drawOutline(renderer, scene, camera, item.meshes, !!over);
    },
  };
}
