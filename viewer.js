const k = plan.unitsPerMetre,
  stage = $("stage"),
  drawing = $("drawing");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const position = new THREE.Vector3(),
  pan = new THREE.Vector2();
const defaultAngle = -Math.PI * 0.17,
  halfTurn = Math.PI / 2;
let angle = defaultAngle,
  targetAngle = defaultAngle,
  zoom = 1,
  targetZoom = 1,
  transition,
  travel;
let mode = "cube",
  currentRoom = null,
  activeTab = "furniture",
  previousTab = "furniture",
  night = false,
  inVR = false;
let scene,
  camera,
  renderer,
  flat,
  sky,
  sun,
  fill,
  walk,
  palette,
  utilities,
  actions,
  framePending = false,
  labelsOn = true;
const pointer = new THREE.Vector2(),
  ray = new THREE.Raycaster(),
  fingers = new Map();
const areaRects = walkZones(plan.id);
const roomData = areaRects
  .filter((zone) => zone.length >= 9 && zone[0] !== "Hallway")
  .map(([name, x1, z1, x2, z2]) => {
    const center =
      name === "Dining area"
        ? plan.objects.find((o) => o[0] === "dining" || o[0] === "smalltable")
        : null;
    return {
      name,
      x: center?.[1] ?? (x1 + x2) / 2,
      z: center?.[2] ?? (z1 + z2) / 2,
      bounds: [x1, z1, x2, z2],
      label: name === "Dining area" ? "Dining" : name,
    };
  });
function rooms() {
  for (const room of roomData) {
    if (plan.id === 6 && room.name === "Kitchen") room.bounds[1] = 455;
    const b = document.createElement("button");
    b.className = "tag";
    b.textContent = room.label;
    b.title = "View " + room.name;
    b.onclick = () => showRoom(room.name);
    $("labels").append(b);
    room.button = b;
  }
}
function showRoom(name) {
  endHover();
  const room = roomData.find((r) => r.name === name);
  if (!flat) return;
  if (mode === "walk") {
    if (room) walk.goTo(name);
    return;
  }
  if (mode === "plan") setMode("cube");
  currentRoom = room?.name || null;
  flat.isolate(room);
  if (room) {
    palette.selectRoom(name);
    $("focusName").textContent = name;
  }
  $("back").hidden = !room;
  resetView();
  refreshLighting();
}
function updateLabels(w, h, top, bottom) {
  $("labels").hidden =
    !labelsOn ||
    !!currentRoom ||
    mode !== "cube" ||
    ["air", "lighting"].includes(activeTab);
  if ($("labels").hidden) return;
  const taken = [];
  for (const r of roomData) {
    const p = new THREE.Vector3(
      r.x / k,
      /bedroom/i.test(r.name) ? 1.33 : r.name === "Living room" ? 1.24 : 0.87,
      r.z / k,
    ).project(camera);
    const b = r.button,
      half = b.offsetWidth / 2 + 3,
      height = b.offsetHeight + 6;
    let x = THREE.MathUtils.clamp(((p.x + 1) * w) / 2, half, w - half);
    let y = ((1 - p.y) * h) / 2;
    b.style.visibility =
      Math.abs(p.x) > 1.06 || y < top - 10 || y > h - bottom + 25
        ? "hidden"
        : "visible";
    // Place labels as close as possible to their own room, trying either
    // side before taking a second vertical step on crowded mobile views.
    const x0 = x,
      y0 = Math.max(top + 9, y);
    let best = Infinity;
    for (const row of [0, -1, 1, -2, 2, -3, 3]) {
      const cy = y0 + row * height;
      if (cy < top - 8 || cy > h - bottom + 15) continue;
      const nearby = taken.filter((q) => Math.abs(cy - q.y) < height - 0.1);
      const candidates = [
        x0,
        ...nearby.flatMap((q) => [q.x - q.half - half, q.x + q.half + half]),
      ];
      for (const cx of candidates) {
        const score = Math.hypot(cx - x0, (cy - y0) * 0.91);
        if (
          score >= best ||
          cx < half ||
          cx > w - half ||
          nearby.some((q) => Math.abs(cx - q.x) < q.half + half - 0.1)
        )
          continue;
        x = cx;
        y = cy;
        best = score;
      }
    }
    if (!isFinite(best)) b.style.visibility = "hidden";
    if (b.style.visibility !== "hidden") taken.push({ x, y, half });
    b.style.left = x + "px";
    b.style.top = y + "px";
  }
}
function requestDraw() {
  if (!framePending && !inVR) {
    framePending = true;
    requestAnimationFrame(draw);
  }
}
function refreshLighting() {
  if (!flat) return;
  flat.refreshShade();
  renderer.shadowMap.needsUpdate = true;
  requestDraw();
}
function light() {
  const ev = 2 ** Number($("exposure").value);
  sky.color.set(night ? 0xafb6ff : 0xfffcf7);
  sky.groundColor.set(night ? 0xf59974 : 0xffdfc6);
  sky.intensity = ev * (night ? 0.63 : plan.viewer?.real ? 1.38 : 1.88);
  sun.intensity = ev * (night ? 0.32 : plan.viewer?.real ? 2.1 : 1.55);
  sun.color.set(night ? 0xcbd4ff : 0xfff5eb);
  fill.color.set(night ? 0xffae70 : 0xfff8ef);
  fill.intensity = ev * 0.42;
  flat.skyMaterial.setLight(night);
  scene.background =
    mode === "walk" ? new THREE.Color(night ? 0x393450 : 0xdde7ee) : null;
  requestDraw();
}
function setNight(value) {
  night = !!value;
  document.body.classList.toggle("night", night);
  $("night").setAttribute("aria-pressed", night);
  $("night").innerHTML = icon(night ? "sun" : "moon");
  $("night").title = night ? "Switch to day" : "Switch to evening";
  if (flat) {
    light();
    utilities?.setNight(night);
  }
}
function openTab(tab) {
  if (!flat) tab = "layouts";
  $("tags").hidden = tab === "air" || tab === "lighting";
  if (currentRoom && mode === "cube" && (tab === "air" || tab === "lighting"))
    showRoom(null);
  activeTab = tab;
  for (const [name, id] of Object.entries({
    furniture: "palette",
    layouts: "layouts",
    lighting: "lightingPanel",
    air: "airPanel",
  })) {
    $(id).hidden = name !== tab;
    $(name + "Tab").setAttribute("aria-pressed", name === tab);
  }
  if (tab === "furniture" && mode === "plan") setMode("cube");
  if (tab === "layouts" && !plan.viewer)
    requestAnimationFrame(() => {
      const cur = document.querySelector(".choices a[aria-current]"),
        list = cur.parentElement;
      if (cur.offsetTop + cur.offsetHeight > list.offsetTop + list.clientHeight)
        list.scrollTop =
          cur.offsetTop -
          list.offsetTop -
          list.clientHeight / 2 +
          cur.offsetHeight / 2;
    });
  utilities?.setTab(tab);
  plan.viewer?.sync();
  requestDraw();
}
function init() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) {
    fallback();
    return;
  }
  renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
    alpha: true,
  });
  canvas.id = "model";
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "3D flat. Select a room label to focus, or furniture to change its colour.",
  );
  stage.append(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene = new THREE.Scene();
  flat = buildFlat(scene, plan);
  flat.rooms = roomData;
  const bounds = new THREE.Box3().setFromObject(flat.shell);
  const center = bounds.getCenter(new THREE.Vector3());
  flat.skyMaterial.uniforms.centre.value.set(center.x, 1.45, center.z);
  sky = new THREE.HemisphereLight();
  sun = new THREE.DirectionalLight();
  fill = new THREE.DirectionalLight();
  sun.position.copy(center).add(new THREE.Vector3(-6, 11, -4));
  sun.target.position.copy(center);
  fill.position.copy(center).add(new THREE.Vector3(4, 3, 8));
  fill.target.position.copy(center);
  sun.castShadow = true;
  const edge = plan.id <= 4 ? 6.4 : 9.4;
  Object.assign(sun.shadow.camera, {
    left: -edge,
    right: edge,
    top: edge,
    bottom: -edge,
    near: 0.1,
    far: 30,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 2.7;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.012;
  scene.add(sky, sun, sun.target, fill, fill.target);
  rooms();
  palette = buildPalette(flat, plan);
  walk = buildWalk();
  utilities = buildUtilities(flat, plan);
  actions = plan.viewer?.actions(flat);
  plan.viewer?.init();
  $("reset").onclick = () => {
    palette.reset();
    utilities.restore({ mood: night ? 1 : 0 });
    actions?.restore({});
    toggleFurniture(plan.viewer ? flat.fittings.visible : true);
    message("Furniture and fixtures reset");
  };
  $("reset").title = "Reset furniture and fixtures";
  setMode("cube");
  setNight(!!bundled?.night);
  if (bundled) {
    palette.restore(bundled.colors);
    palette.restoreFeatures?.(bundled.features);
    actions?.restore(bundled.actions || {});
    utilities.restore(bundled.utilities);
    toggleFurniture(bundled.furniture !== false);
    toggleLabels(bundled.labels !== false);
  }
  buildVR();
  plan.viewer?.start();
  renderer.debug.onShaderError = (gl, p, vs, fs) => {
    console.error(
      "Material shader",
      gl.getShaderInfoLog(vs),
      gl.getShaderInfoLog(fs),
    );
  };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    setMode("plan");
    openTab("layouts");
    message("Graphics paused. Showing the floor plan.");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    refreshLighting();
    setMode("cube");
  });
}
function fallback() {
  plan.viewer?.init();
  document.body.classList.add("noGL");
  flat = null;
  setMode("plan");
  openTab("layouts");
  $("sofa").hidden = true;
  message("3D needs WebGL 2. Showing the floor plan.");
}
function resize() {
  if (inVR) return;
  if (renderer && mode !== "plan") {
    const ratio =
      mode === "walk"
        ? Math.min(1.35, devicePixelRatio)
        : Math.min(2, Math.max(1.3, devicePixelRatio));
    renderer.setDrawingBufferSize(
      Math.max(1, stage.clientWidth),
      Math.max(1, stage.clientHeight),
      ratio,
    );
  }
  requestDraw();
}
function setMode(next) {
  endHover();
  const wasWalk = mode === "walk";
  if (next === "walk" && !wasWalk) previousTab = activeTab;
  if (wasWalk && next !== "walk") walk.leave();
  mode = next;
  const walking = next === "walk",
    flatView = next === "plan";
  document.body.classList.toggle("walking", walking);
  document.body.classList.toggle("flat", flatView);
  drawing.hidden = !flatView;
  $("cube").hidden = !flatView;
  $("sceneView").setAttribute("aria-pressed", !flatView);
  $("plan").setAttribute("aria-pressed", flatView);
  $("closeCamera").click();
  plan.viewer?.sync();
  if (renderer) renderer.domElement.hidden = flatView;
  if (!walking && !wasWalk) {
    resetView();
    currentRoom = null;
    $("back").hidden = true;
  }
  if (!flatView && flat) {
    renderer.clippingPlanes = [];
    flat.isolate(!walking && roomData.find((r) => r.name === currentRoom));
    flat.shell.scale.y = walking ? 1 : 0.395;
    flat.ceiling.visible = walking;
    flat.leaves.forEach((leaf) => (leaf.visible = !walking));
    camera = walking
      ? new THREE.PerspectiveCamera(72, 1, 0.025, 65)
      : new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
    if (walking) {
      openTab("layouts");
      walk.enter(currentRoom);
    } else if (wasWalk) openTab(previousTab);
    light();
    refreshLighting();
  }
  resize();
}
function resetView() {
  zoom = targetZoom = 1;
  pan.set(0, 0);
  angle = targetAngle = defaultAngle;
  travel = transition = null;
  requestDraw();
}
function rotate(step) {
  targetAngle += step * halfTurn;
  travel = { old: angle, start: performance.now(), pan: pan.clone() };
  requestDraw();
}
function magnify(amount) {
  targetZoom = THREE.MathUtils.clamp(targetZoom + amount, 0.75, 3);
  transition = { old: zoom, start: performance.now() };
  if (targetZoom <= 1) pan.set(0, 0);
  requestDraw();
}
function pose(w, h) {
  const r = roomData.find((room) => room.name === currentRoom);
  const el = THREE.MathUtils.degToRad(r ? 42 : 39);
  camera.position
    .set(
      Math.sin(angle) * Math.cos(el),
      Math.sin(el),
      Math.cos(angle) * Math.cos(el),
    )
    .multiplyScalar(32);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const bounds = new THREE.Box3(),
    v = new THREE.Vector3();
  let corners = flat.rim || flat.floors[0];
  if (r) {
    const [a, b, c, d] = r.bounds;
    corners = [
      [a, b],
      [c, b],
      [a, d],
      [c, d],
    ];
    renderer.clippingPlanes = [
      new THREE.Plane(new THREE.Vector3(1, 0, 0), -(a - 16) / k),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), (c + 16) / k),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), -(b - 16) / k),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), (d + 16) / k),
    ];
  } else renderer.clippingPlanes = [];
  for (const [x, z] of corners)
    for (const y of [-0.35, r ? 1.93 : 1.22])
      bounds.expandByPoint(
        v.set(x / k, y, z / k).applyMatrix4(camera.matrixWorldInverse),
      );
  const size = bounds.getSize(v),
    center = bounds.getCenter(new THREE.Vector3());
  const mobile = matchMedia(
    "(max-width:800px) and (orientation:portrait),(max-width:710px)",
  ).matches;
  const top =
      (mobile
        ? Math.min(88, h * 0.18)
        : Math.min(100, Math.max(54, h * 0.116))) + (r ? 36 : 0),
    bottom = mobile ? 58 : Math.min(108, h * 0.125);
  const scale =
    Math.min(
      (w - Math.min(68, w * 0.084)) / size.x,
      (h - top - bottom) / size.y,
    ) * zoom;
  const x = center.x - pan.x / scale,
    y = center.y + ((top - bottom) / 2 + pan.y) / scale;
  Object.assign(camera, {
    left: x - w / 2 / scale,
    right: x + w / 2 / scale,
    bottom: y - h / 2 / scale,
    top: y + h / 2 / scale,
  });
  camera.updateProjectionMatrix();
  updateLabels(w, h, top, bottom);
}
function draw(t) {
  framePending = false;
  if (inVR) return;
  if (travel) {
    const u = reduced.matches
        ? 1
        : Math.min(1, Math.max(0, t - travel.start) / 540),
      s = u * u * (3 - 2 * u);
    angle = travel.old + (targetAngle - travel.old) * s;
    pan.copy(travel.pan).multiplyScalar(1 - s);
    if (u === 1) travel = null;
    else requestDraw();
  }
  if (transition) {
    const u = reduced.matches
      ? 1
      : Math.min(1, Math.max(0, t - transition.start) / 240);
    zoom = targetZoom + (transition.old - targetZoom) * (1 - u) ** 3;
    if (u >= 1) transition = null;
    else requestDraw();
  }
  $("zoom").textContent = Math.round(100 * zoom) + "%";
  actions?.frame(t);
  if (mode === "plan") {
    drawing.style.transform =
      "translate(" +
      pan.x +
      "px," +
      pan.y +
      "px) rotate(" +
      (angle - defaultAngle) +
      "rad) scale(" +
      zoom +
      ")";
    plan.viewer?.draw();
    utilities?.frame(t);
    return;
  }
  if (!camera) return;
  if (mode === "walk") {
    renderer.clippingPlanes = [];
    walk.frame(t);
  } else pose(stage.clientWidth, stage.clientHeight);
  utilities.frame(t);
  renderer.render(scene, camera);
  if (mode === "cube") palette.outline(renderer, scene, camera);
}
function toggleLabels(on) {
  labelsOn = on;
  $("tags").setAttribute("aria-pressed", on);
  requestDraw();
}
function toggleFurniture(on) {
  flat.fittings.visible = on;
  $("sofa").setAttribute("aria-pressed", on);
  palette?.refresh?.();
  plan.viewer?.sync();
  refreshLighting();
}
for (const tab of ["layouts", "air", "lighting", "furniture"])
  $(tab + "Tab").onclick = () => openTab(tab);
$("switchLayout").onclick = () =>
  plan.viewer
    ? $("plan").click()
    : openTab(
        activeTab === "layouts" && mode === "cube" ? "furniture" : "layouts",
      );
$("cube").onclick = $("sceneView").onclick = () => setMode("cube");
$("plan").onclick = () => {
  openTab("layouts");
  setMode("plan");
};
$("walk").onclick = () => setMode("walk");
$("left").onclick = () => rotate(-1);
$("right").onclick = () => rotate(1);
$("out").onclick = () => magnify(-0.25);
$("in").onclick = () => magnify(0.25);
$("fit").onclick = resetView;
$("back").onclick = () => showRoom(null);
$("sofa").onclick = () => toggleFurniture(!flat.fittings.visible);
$("night").onclick = () => setNight(!night);
$("tags").onclick = () => toggleLabels(!labelsOn);
$("cameraButton").onclick = () => {
  $("cameraTray").hidden = !$("cameraTray").hidden;
  $("cameraButton").setAttribute("aria-expanded", !$("cameraTray").hidden);
};
$("closeCamera").onclick = () => {
  $("cameraTray").hidden = true;
  $("cameraButton").setAttribute("aria-expanded", false);
};
$("exposure").oninput = () => {
  $("evValue").value = Number($("exposure").value).toFixed(1) + " EV";
  light();
};
$("normalLight").onclick = () => {
  $("exposure").value = 0;
  $("exposure").oninput();
};
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#cameraTray,#cameraButton")) $("closeCamera").click();
});
function saveFile(blob, name) {
  const a = document.createElement("a");
  a.download = (plan.viewer?.filename || "Verandah-Kallang-0" + plan.id) + name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
$("savePNG").onclick = () => {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  const ratio = Number($("renderPixels").value) / Math.max(w, h);
  const old = scene.background;
  try {
    scene.background = old || new THREE.Color(night ? 0x352a40 : 0xf7efe3);
    renderer.setDrawingBufferSize(w, h, ratio);
    renderer.render(scene, camera);
    renderer.domElement.toBlob((blob) => {
      if (blob) saveFile(blob, ".png");
      else message("Image export failed. Try a smaller size.");
    });
  } finally {
    scene.background = old;
    resize();
  }
};
// Package a single flat with its copy of the runtime, fonts and drawing so
// that a saved view can be shared and reopened without a server.

async function resource(url, asData = false) {
  const response = await fetch(url);
  if (!response.ok) throw Error(url);
  if (!asData) return response.text();
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
$("save").onclick = async () => {
  $("save").disabled = true;
  try {
    const state = {
      night,
      colors: palette.save(),
      avatar: walk.avatar.save(),
      features: palette.saveFeatures?.(),
      actions: actions?.save(),
      ...plan.viewer?.save(),
      utilities: utilities.save(),
      furniture: flat.fittings.visible,
      labels: labelsOn,
    };
    const base =
      location.protocol === "file:"
        ? "https://verandah.johnathanwwh.com/" + (plan.viewer?.path || "")
        : "";
    const scripts = [...document.querySelectorAll("script[src]")],
      css = [...document.querySelectorAll("link[rel=stylesheet]")];
    const resources =
      bundled?.resources ||
      (await Promise.all(
        scripts.map((el) => resource(base + el.getAttribute("src"))),
      ));
    const drawings =
      bundled?.drawings ||
      (plan.viewer && []) ||
      (await Promise.all(
        collection.map((_, i) =>
          resource(base + "plans/" + (i + 1) + ".svg", true),
        ),
      ));
    const views =
      bundled?.views ||
      (await Promise.all(
        windowViews.map((name) => resource(base + name, true)),
      ));
    let styles = bundled?.styles;
    if (!styles) {
      styles = (
        await Promise.all(
          css.map((e) => resource(base + e.getAttribute("href"))),
        )
      ).join("\n");
      for (const font of ["Fredoka", "Nunito"]) {
        const uri = "vendor/" + font + ".woff2";
        styles = styles.replaceAll(
          uri,
          await resource(base + (plan.viewer?.assets || "") + uri, true),
        );
      }
    }
    // The same script tags are reused on subsequent saves rather than nested.
    const data = JSON.stringify({ ...state, drawings, views }).replaceAll(
      "<",
      "\\u003c",
    );
    const html =
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
      document.title +
      "</title><style>" +
      styles +
      "</style><body><script>window.snapshot=" +
      data +
      ';window.snapshot.styles=document.querySelector("style").textContent;window.snapshot.resources=Array.from(document.querySelectorAll("script[data-app]"),s=>s.textContent);</script>' +
      resources
        .map(
          (code) =>
            "<script data-app>" +
            code.replace(/<\/script/gi, "<\\/script") +
            "</script>",
        )
        .join("\n") +
      "</body></html>";
    saveFile(new Blob([html], { type: "text/html" }), ".html");
  } catch (err) {
    console.error(err);
    message("Could not package this layout. Check your connection.");
  } finally {
    $("save").disabled = false;
  }
};
if (bundled)
  bundled.resources = [...document.querySelectorAll("script[data-app]")].map(
    (s) => s.textContent,
  );
function modelAction(hit) {
  if (!hit) return null;
  return (
    actions?.at(hit) || palette?.interact?.(hit) || utilities?.actionAt?.(hit)
  );
}
function pick(e) {
  if (mode === "plan" || !flat) return;
  const b = stage.getBoundingClientRect();
  pointer.set(
    ((e.clientX - b.left) / b.width) * 2 - 1,
    1 - ((e.clientY - b.top) / b.height) * 2,
  );
  ray.setFromCamera(pointer, camera);
  const hits = ray.intersectObject(flat.root, true);
  return hits.find((hit) => {
    for (let o = hit.object; o; o = o.parent)
      if (!o.visible || o.userData.ignoreFit) return false;
    return renderer.clippingPlanes.every(
      (p) => p.distanceToPoint(hit.point) >= 0,
    );
  });
}
let dragged = false,
  startPointer,
  lastHover,
  hoverTask;
function endHover() {
  palette?.hover(null);
  cancelAnimationFrame(hoverTask);
  lastHover = null;
  clearTip();
}
stage.addEventListener("pointerleave", endHover);
stage.addEventListener("pointerdown", (e) => {
  if (mode === "walk" || e.button !== 0) return;
  endHover();
  stage.setPointerCapture(e.pointerId);
  if (!fingers.size) {
    startPointer = e;
    dragged = false;
  }
  fingers.set(e.pointerId, e);
});
stage.addEventListener("lostpointercapture", (e) =>
  fingers.delete(e.pointerId),
);
stage.addEventListener("pointermove", (e) => {
  if (mode === "walk") return;
  const prev = fingers.get(e.pointerId);
  if (!prev) {
    if (e.pointerType === "mouse" && mode === "cube" && !fingers.size) {
      lastHover = e;
      cancelAnimationFrame(hoverTask);
      hoverTask = requestAnimationFrame(() => {
        if (!lastHover || mode !== "cube") return;
        const hit = pick(lastHover);
        const name = palette.hover(hit);
        const text = modelAction(hit)?.label || name;
        stage.style.cursor = text ? "pointer" : zoom > 1 ? "grab" : "default";
        showTip(text, lastHover.clientX, lastHover.clientY + 6);
      });
    }
    return;
  }
  fingers.set(e.pointerId, e);
  let x = e.x - prev.x,
    y = e.y - prev.y;
  if (fingers.size === 2) {
    dragged = true;
    const other = [...fingers.values()].find(
      (p) => p.pointerId !== e.pointerId,
    );
    const dist = Math.hypot(prev.x - other.x, prev.y - other.y);
    if (dist > 12) {
      zoom = targetZoom = THREE.MathUtils.clamp(
        zoom *
          (Math.hypot(e.x - other.x, e.y - other.y) / dist) ** settings.wheel,
        0.75,
        3,
      );
      transition = null;
      requestDraw();
    }
    x /= 2;
    y /= 2;
  }
  if (Math.hypot(e.x - startPointer.x, e.y - startPointer.y) > 4)
    dragged = true;
  if (dragged && zoom > 1) {
    pan.x = THREE.MathUtils.clamp(
      pan.x + x,
      -stage.clientWidth * zoom * 0.45,
      stage.clientWidth * zoom * 0.45,
    );
    pan.y = THREE.MathUtils.clamp(
      pan.y + y,
      -stage.clientHeight * zoom * 0.45,
      stage.clientHeight * zoom * 0.45,
    );
    stage.style.cursor = "grabbing";
    requestDraw();
  } else if (zoom <= 1) pan.set(0, 0);
});
stage.addEventListener("pointerup", (e) => {
  if (!fingers.has(e.pointerId)) return;
  fingers.delete(e.pointerId);
  stage.style.cursor = zoom > 1 ? "grab" : "default";
  if (dragged) return;
  if (mode === "plan") return plan.viewer?.mark(e);
  if (mode !== "cube") return;
  const hit = pick(e);
  const action = modelAction(hit);
  if (action) action.run();
  else if (hit && palette.pick(hit)) openTab("furniture");
});
stage.onwheel = (e) => {
  if (mode === "walk") return;
  e.preventDefault();
  endHover();
  const pixels =
    e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
  magnify(-THREE.MathUtils.clamp(pixels * 0.001, -0.1, 0.1) * settings.wheel);
};
window.addEventListener("keydown", (e) => {
  if (
    inVR ||
    mode === "walk" ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target.matches("input,select,textarea") ||
    document.querySelector("dialog[open]")
  )
    return;
  if (e.key === "Escape") {
    if (!$("cameraTray").hidden) $("closeCamera").click();
    else if (mode === "plan" && flat) setMode("cube");
    else if (currentRoom) showRoom(null);
  }
  if (mode === "cube" && e.key === "ArrowLeft") rotate(-1);
  if (mode === "cube" && e.key === "ArrowRight") rotate(1);
  if (e.key === "+" || e.key === "=") magnify(0.25);
  if (e.key === "-") magnify(-0.25);
  if (e.key === "0") resetView();
});
init();
new ResizeObserver(resize).observe(stage);
document.fonts.ready.then(requestDraw);
