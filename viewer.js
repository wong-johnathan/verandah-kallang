const $ = (id) => document.getElementById(id),
  stage = $("stage"),
  drawing = $("drawing");
const k = plan.unitsPerMetre,
  keys = new Set();
let mode = "cube",
  zoom = 1,
  yaw = -0.38,
  pitch = 1.01,
  look = 0,
  tilt = 0,
  camera,
  renderer,
  scene,
  flat,
  center,
  corners;
const position = new THREE.Vector3(),
  offset = new THREE.Vector2();
$("details").innerHTML =
  "<p>" +
  plan.tag +
  " · " +
  plan.area +
  " m² including the A/C ledge</p><p>" +
  plan.description +
  "</p><p>" +
  plan.note +
  "</p><small>Based on HDB’s October 2023 brochure, page " +
  plan.page +
  ". Plan distances are estimated from the block drawings. Heights, furniture and colours are illustrative. Verify dimensions on site.</small>";
$("info").onclick = () => document.querySelector("dialog").showModal();
$("close").onclick = () => document.querySelector("dialog").close();
function scrollSelection() {
  const active = document.querySelector("[aria-current]");
  active.parentElement.scrollLeft =
    active.offsetLeft - active.parentElement.offsetLeft - 10;
  if (
    active.parentElement.clientHeight >
    document.querySelector("aside").clientHeight
  )
    active.scrollIntoView({ block: "nearest" });
}
document.fonts.ready.then(scrollSelection);
window.addEventListener("resize", scrollSelection);
function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.append(renderer.domElement);
  scene = new THREE.Scene();
  flat = buildFlat(scene, plan);
  const bounds = new THREE.Box3().setFromObject(flat.shell);
  center = bounds.getCenter(new THREE.Vector3());
  center.y = 0.45;
  corners = [];
  for (const x of [bounds.min.x, bounds.max.x])
    for (const z of [bounds.min.z, bounds.max.z])
      for (const y of [0, 1.85]) corners.push(new THREE.Vector3(x, y, z));
  scene.add(new THREE.HemisphereLight(0xfff9ee, 0xffe3cd, 1.88));
  const sun = new THREE.DirectionalLight(0xfff5e2, 2.05);
  sun.position.copy(center).add(new THREE.Vector3(-5, 10, 4));
  sun.target.position.copy(center);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.2,
    far: 30,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00022;
  sun.shadow.normalBias = 0.013;
  scene.add(sun, sun.target);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.15, color: 0x633619 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.166;
  ground.receiveShadow = true;
  scene.add(ground);
}
function draw() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  $("zoom").textContent = Math.round(100 * zoom) + "%";
  if (mode === "plan") {
    drawing.style.transform =
      "translate(" + offset.x + "px," + offset.y + "px) scale(" + zoom + ")";
    return;
  }
  if (mode === "walk") {
    camera.aspect = w / h;
    camera.position.copy(position);
    camera.rotation.set(tilt, look, 0, "YXZ");
  } else {
    camera.position
      .set(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      )
      .multiplyScalar(30)
      .add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    const pts = corners.map((v) =>
      v.clone().applyMatrix4(camera.matrixWorldInverse),
    );
    const s =
      (1.015 *
        Math.max(
          ...pts.map((v) => Math.max((Math.abs(v.x) * h) / w, Math.abs(v.y))),
        )) /
      zoom;
    const dx = (-2 * s * offset.x) / h,
      dy = (2 * s * offset.y) / h;
    Object.assign(camera, {
      left: dx - (s * w) / h,
      right: dx + (s * w) / h,
      top: dy + s,
      bottom: dy - s,
    });
  }
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
function resize() {
  renderer?.setSize(stage.clientWidth, stage.clientHeight, false);
  draw();
}
function setMode(next) {
  mode = next;
  zoom = 1;
  offset.set(0, 0);
  keys.clear();
  const walk = mode === "walk",
    isPlan = mode === "plan";
  document.body.classList.toggle("walking", walk);
  document.body.classList.toggle("flat", isPlan);
  $("walk").lastChild.textContent = walk ? "Dollhouse" : "Walkthrough";
  $("hint").textContent = walk
    ? "Drag to look · WASD or arrows to walk"
    : isPlan
      ? "Scroll to zoom · Drag to move"
      : "Drag to rotate · Scroll to zoom";
  for (const id of ["plan", "cube"])
    $(id).setAttribute("aria-pressed", mode === id);
  drawing.hidden = !isPlan;
  if (renderer) renderer.domElement.hidden = isPlan;
  if (!isPlan) {
    flat.shell.scale.y = walk ? 1 : 0.31;
    flat.ceiling.visible = walk;
    flat.leaves.forEach((door) => (door.visible = !walk));
    scene.background = walk ? new THREE.Color(0xdbe9ea) : null;
    camera = walk
      ? new THREE.PerspectiveCamera(72, 1, 0.025, 60)
      : new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 90);
    if (walk) {
      position.set(plan.entry[0] / k, 1.56, plan.entry[1] / k);
      look = 0;
      tilt = -0.12;
    }
  }
  resize();
}
function zoomBy(factor) {
  if (mode === "walk") return;
  zoom = THREE.MathUtils.clamp(zoom * factor, 0.65, 4);
  if (zoom <= 1) offset.set(0, 0);
  draw();
}
$("left").onclick = () => {
  yaw -= Math.PI / 2;
  draw();
};
$("right").onclick = () => {
  yaw += Math.PI / 2;
  draw();
};
$("fit").onclick = () => {
  pitch = 1.01;
  yaw = -0.38;
  setMode(mode);
};
$("plus").onclick = () => zoomBy(1.2);
$("minus").onclick = () => zoomBy(1 / 1.2);
$("walk").onclick = () => setMode(mode === "walk" ? "cube" : "walk");
$("plan").onclick = () => setMode("plan");
$("cube").onclick = () => setMode("cube");
$("sofa").setAttribute("aria-pressed", "true");
$("sofa").onclick = () => {
  $("sofa").setAttribute(
    "aria-pressed",
    (flat.fittings.visible = !flat.fittings.visible),
  );
  draw();
};
stage.onwheel = (e) => {
  e.preventDefault();
  zoomBy(Math.exp(-e.deltaY * 0.0015));
};
const fingers = new Map();
function distance() {
  const [a, b] = fingers.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
}
stage.onpointerdown = (e) => {
  stage.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, e);
};
stage.onlostpointercapture = (e) => fingers.delete(e.pointerId);
stage.onpointermove = (e) => {
  const prev = fingers.get(e.pointerId);
  if (!prev) return;
  const dx = e.x - prev.x,
    dy = e.y - prev.y,
    dist = fingers.size === 2 ? distance() : 0;
  fingers.set(e.pointerId, e);
  if (dist) {
    zoomBy(distance() / dist);
    return;
  }
  if (mode === "walk") {
    look -= dx * 0.006;
    tilt = THREE.MathUtils.clamp(tilt - dy * 0.006, -1.45, 1.45);
  } else if (mode === "plan" || e.shiftKey || e.buttons === 2) {
    offset.x = THREE.MathUtils.clamp(
      offset.x + dx,
      -stage.clientWidth * zoom * 0.5,
      stage.clientWidth * zoom * 0.5,
    );
    offset.y = THREE.MathUtils.clamp(
      offset.y + dy,
      -stage.clientHeight * zoom * 0.5,
      stage.clientHeight * zoom * 0.5,
    );
  } else {
    yaw -= dx * 0.007;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.006, 0.18, 1.568);
  }
  draw();
};
stage.oncontextmenu = (e) => e.preventDefault();
function canMove(x, z) {
  const within = flat.floors.some((poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [a, b] = poly[i],
        [c, d] = poly[j];
      if (
        b > z * k !== d > z * k &&
        x * k < ((c - a) * (z * k - b)) / (d - b) + a
      )
        inside = !inside;
    }
    return inside;
  });
  return (
    within &&
    !flat.blockers.some(
      ([{ min, max }, loose]) =>
        (!loose || flat.fittings.visible) &&
        x >= min.x - 0.115 &&
        x <= max.x + 0.115 &&
        z >= min.z - 0.115 &&
        z <= max.z + 0.115,
    )
  );
}
const key = (e) =>
  ({ ArrowUp: "w", ArrowDown: "s", ArrowLeft: "a", ArrowRight: "d" })[e.key] ||
  e.key.toLowerCase();
window.onkeydown = (e) => {
  if (mode !== "walk" || document.querySelector("dialog").open) return;
  if (e.key === "Escape") setMode("cube");
  if (["w", "a", "s", "d"].includes(key(e))) {
    e.preventDefault();
    keys.add(key(e));
  }
};
window.onkeyup = (e) => keys.delete(key(e));
window.onblur = () => keys.clear();
document.querySelectorAll("#pad button").forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.key);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key);
});
let last = 0;
function tick(t) {
  const step = Math.min(0.05, (t - last) / 1000) * 1.65;
  last = t;
  if (mode === "walk" && keys.size) {
    const dir = new THREE.Vector3(
      keys.has("d") - keys.has("a"),
      0,
      keys.has("s") - keys.has("w"),
    )
      .normalize()
      .multiplyScalar(step)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), look);
    if (canMove(position.x + dir.x, position.z)) position.x += dir.x;
    if (canMove(position.x, position.z + dir.z)) position.z += dir.z;
    draw();
  }
  requestAnimationFrame(tick);
}
if (document.createElement("canvas").getContext("webgl2")) {
  init();
  setMode("cube");
  requestAnimationFrame(tick);
} else {
  $("cube").disabled = true;
  setMode("plan");
  $("hint").textContent = "3D requires WebGL 2 · Showing floor plan";
}
new ResizeObserver(resize).observe(stage);
