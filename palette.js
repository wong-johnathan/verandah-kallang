// Give each item its own paintable materials before static meshes are batched.
// A single finish can then change without recolouring every use of the same oak.
function preparePalette(fittings, plan) {
  const catalogue = new Map();
  const wood = "#c69367",
    ceramic = "#fffbf4";
  const living = "Living room",
    dining = "Dining area",
    kitchen = plan.id === 5 ? "Kitchen / utility" : "Kitchen";
  function classify([type, x, z, w, d, a, n], part, root) {
    const bedroom =
      plan.id < 5
        ? z > 400
          ? "Extra bed"
          : "Bedroom"
        : x < 250
          ? "Main bedroom"
          : plan.id === 5 || x < 600
            ? "Bedroom 2"
            : "Bedroom 3";
    const bath =
      plan.id < 5
        ? "Bath"
        : x < (plan.id === 5 ? 220 : 337)
          ? "Main bath"
          : "Common bath";
    switch (type) {
      case "sofa":
        return n === 1
          ? [living, "Armchair", "armchair", "#ce8f70"]
          : [living, "Sofa", "sofa", "#879f8b"];
      case "rug":
        return [living, "Rug", "rug", "#eadabf"];
      case "media":
      case "block":
        return [living, "TV console", "console", wood];
      case "bed":
        return [
          bedroom,
          "Bedding",
          "bed",
          a === "#abb69d" ? "#829783" : a === "#a6b9ba" ? "#7a9da4" : "#c98567",
        ];
      case "dining":
      case "smalltable": {
        // Chair meshes are one local transform deeper than the tabletop.
        const tableGroup = type === "smalltable" ? fittings : root;
        if (part.parent !== tableGroup)
          return [dining, "Dining chairs", "chair", wood];
        return [dining, "Dining table", "dining", wood];
      }
      case "chair":
        return ["Dry kitchen", "Stools", "stool", wood];
      case "machine":
        return [
          plan.id > 5 ? "Service yard" : kitchen,
          "Washer",
          "washer",
          "#e9e9e4",
        ];
      case "toilet":
        return [bath, "Toilet", "toilet", ceramic];
      case "basin":
        return x === 400
          ? [kitchen, "Sink", "sink", ceramic]
          : [bath, "Vanity", "vanity", "#b7c5bb"];
      case "cabinet":
        if ([330, 331, 405, 260, 411, 313].includes(z))
          return [bedroom, "Wardrobe", "wardrobe", "#e1d0b8"];
        if (z === 377) return [living, "Side table", "side", wood];
        if (d < 40)
          return w > 60
            ? [living, "TV console", "console", wood]
            : [bedroom, "Bedside table", "side", wood];
        return [
          z === 406 ? "Dry kitchen" : kitchen,
          "Cabinets",
          "cabinet",
          "#b7c5bb",
        ];
      case "rect":
        if (a === "url(#oak)") return [living, "Coffee table", "coffee", wood];
        if (w >= 53 && w <= 60) return [kitchen, "Fridge", "fridge", "#c5cfcb"];
        if (a === "#ced2c7") return [kitchen, "Hob", "hob", "#31363b"];
        return [kitchen, "Cabinets", "cabinet", "#b7c5bb"];
      case "kitchen":
        return [kitchen, "Cabinets", "cabinet", "#b7c5bb"];
    }
  }
  for (const parent of fittings.children) {
    const object = parent.userData.planObject;
    if (!object) continue;
    parent.traverse((part) => {
      if (!part.isMesh || part.material.vertexColors) return;
      const info = classify(object, part, parent);
      if (!info) return;
      const [room, name, thumb, initial] = info;
      const id = room + " / " + name;
      if (!catalogue.has(id))
        catalogue.set(id, {
          id,
          room,
          name,
          thumb,
          initial,
          clones: new Map(),
        });
      const item = catalogue.get(id),
        source = part.material;
      if (!item.clones.has(source)) {
        const material = source.clone();
        material.userData.paintId = id;
        const sourceHex = "#" + source.color.getHexString();
        const mapped =
          source.map &&
          sourceHex === "#ffffff" &&
          (initial === wood ||
            ["rug", "wardrobe", "cabinet", "vanity"].includes(thumb));
        const main = sourceHex === initial || mapped;
        // Tint textures relative to their original colour. The wood grain and
        // rug border stay visible even when changing from oak to a pale swatch.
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
  flat.fittings.traverse((mesh) => {
    const item = pieces.get(mesh.material?.userData.paintId);
    if (!item) return;
    item.meshes.push(mesh);
    if (mesh.material.userData.paintBase) item.materials.add(mesh.material);
  });
  const rooms = {
    "Living room": "sofa",
    "Dining area": "utensils",
    Kitchen: "cooking-pot",
    "Dry kitchen": "cooking-pot",
    "Kitchen / utility": "cooking-pot",
    "Main bedroom": "bed-double",
    Bedroom: "bed-double",
    "Bedroom 2": "bed-double",
    "Bedroom 3": "bed-double",
    "Extra bed": "bed-double",
    Bath: "bath",
    "Main bath": "bath",
    "Common bath": "bath",
    "Service yard": "washing-machine",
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
  const firstInRoom = new Map();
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
        if (!flat.fittings.visible) toggleFurniture(true);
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
  function update() {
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
    pieces.forEach((item) => {
      if (item.color !== item.initial) paint(item, item.initial);
    });
  }
  $("reset").onclick = () => {
    reset();
    if (typeof message === "function") message("Furniture colours reset");
  };
  $("picker").oninput = (e) => paint(chosen, e.target.value, true);
  select(firstInRoom.get("Living room"));
  const drawOutline = furnitureOutline();
  const hitItem = (hit) => pieces.get(hit?.object?.material?.userData.paintId);
  return {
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
      if (!flat.fittings.visible || !container.getClientRects().length) return;
      if (!over && document.body.classList.contains("real")) return;
      drawOutline(renderer, scene, camera, (over || chosen)?.meshes, !!over);
    },
  };
}
