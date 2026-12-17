// Shared viewer chrome. The seven pages supply only their own plan data.
const $ = (id) => document.getElementById(id);
const collection = [
  ["2-room Flexi · Type 1", "Without floor finishes"],
  ["2-room Flexi · Type 1", "With floor finishes"],
  ["2-room Flexi · Type 2", "Without floor finishes"],
  ["2-room Flexi · Type 2", "With floor finishes"],
  ["3-room HDB", "Dry kitchen"],
  ["4-room HDB · A", "Shelter by entrance"],
  ["4-room HDB · B", "Central shelter"],
];
const brochure =
  "https://assets.hdb.gov.sg/residential/buying-a-flat/finding-a-flat/sales-brochure/23OCTBTO_pdf_selection/verandah_@_kallang.pdf#page=" +
  (plan.page <= 12 ? 7 : 8);
const selected = plan.viewer ? [plan.title, plan.sub] : collection[plan.id - 1];
const bundled = window.snapshot || null;
const sourceFor = (i) =>
  plan.viewer?.drawing() || bundled?.drawings?.[i - 1] || "plans/" + i + ".svg";
const entryMarkup = `
<main id="view">
 <div id="stage"><img id="drawing" alt="Dimensioned floor plan of ${selected[0]}" hidden src="${sourceFor(plan.id)}"></div>
 <div id="labels"></div>
 <header><svg class="house" viewBox="0 0 80 80" stroke="#805137" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
<path d="M52 25V10H63V32" fill="#ef9168"/><path d="M50 9h15v5H50z" fill="#ffd096"/>
<path d="M12 34L38 12 68 34V64Q68 68 63 68H17Q12 68 12 64Z" fill="#ffdd9b"/>
<path d="M15 40L39 21 65 42" fill="none" stroke="#e7ad65" stroke-width="5"/>
<path d="M6 32L33 9Q39 4 45 9L73 33Q77 37 72 41Q69 43 65 40L39 18 13 40Q8 44 5 39Q2 35 6 32Z" fill="#f08961"/>
<path d="M11 33L35 13" fill="none" stroke="#ffbf91" stroke-width="3"/>
<path d="M23 67V50a9 9 0 0 1 18 0V67" fill="#83baa1"/><path d="M48 43h13v13H48z" fill="#bfe7e2"/><path d="M54.5 44v11m-6-6h12" stroke-width="2"/><circle cx="35" cy="55" r="1" fill="#805137"/>
<path d="M41 34q-3 2-6-2c-5-5 1-9 4-5 4-4 10 0 4 5z" fill="#ff9072" stroke-width="1.6"/>
<path d="M7 68c-7-1-6-11 0-12 1-9 14-7 13 3 7 0 6 9 0 9zM58 68c-8 0-7-10 0-10 1-9 14-9 14 1 7 1 6 9 0 9z" fill="#90c77d"/>
</svg>
 <div><h1>Verandah @ Kallang</h1><p><span class="longName">${selected[0]}</span><span class="shortName">${plan.id < 5 ? "2-room · " + plan.sub : selected[0]}</span> <i></i> ${plan.inside} m²<span class="interior">interior</span> <button id="info" title="Dimensions and source" aria-label="Dimensions and source" data-icon="info"></button></p></div>
 </header><div id="tools">
<button class="pill" id="vrButton" aria-haspopup="dialog" title="Explore in VR" aria-label="Explore in VR"><svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M2 10q0-4 4-4h12q4 0 4 4v5q0 3-3 3h-3.5c-1.7 0-2-2.3-3.5-2.3S10.2 18 8.5 18H5q-3 0-3-3Z M6.8 10.8v2.4M12 10v2.4M17.2 10.8v2.4"/></svg><span>VR</span></button>
<button class="pill" id="walk" data-icon="footprints" title="Walk in first or third person" aria-label="Start walkthrough"><span>Walkthrough</span></button>
<button class="pill walkOnly" id="walkAir" data-icon="wind" title="Aircon and kitchen airflow" aria-label="Airflow controls" aria-pressed="false"></button>
<button class="pill walkOnly" id="walkLights" data-icon="lightbulb" title="Lighting controls" aria-label="Lighting controls" aria-pressed="false"></button>
<button class="pill walkOnly" id="expandView" data-icon="panel-right" title="Toggle floor map and layouts" aria-label="Toggle walk panel" aria-pressed="true"></button>
<button class="pill" id="night" data-icon="moon" title="Switch to evening" aria-label="Evening lighting" aria-pressed="false"></button><button class="pill" id="tags" data-icon="tags" aria-label="Room labels" title="Toggle room labels" aria-pressed="true"><span>Labels</span></button>
<button class="pill" id="fans" data-icon="fan" aria-label="Ceiling fixtures" title="Show ceiling fans and pendant light" aria-pressed="false"><span>Ceiling</span></button><button class="pill" id="save" data-icon="download" title="Download this layout as HTML" aria-label="Download this layout as HTML"></button></div>
<button id="back" class="pill" hidden data-icon="arrow-left" aria-label="Return to full flat">All rooms <i></i><b id="focusName"></b></button>
<nav class="pill" aria-label="View controls">
<button id="left" title="Rotate left 90°" aria-label="Rotate left 90°" data-icon="rotate-ccw"></button><span>Rotate</span>
<button id="right" title="Rotate right 90°" aria-label="Rotate right 90°" data-icon="rotate-cw"></button><i></i>
<button id="out" title="Zoom out" aria-label="Zoom out" data-icon="minus"></button><span id="zoom">100%</span>
<button id="in" title="Zoom in" aria-label="Zoom in" data-icon="plus"></button><i></i><button id="fit" title="Fit to view" aria-label="Fit to view" data-icon="scan"></button></nav>
<button class="pill" id="cameraButton" data-icon="camera" aria-label="Save this view as a PNG" aria-controls="cameraTray" aria-expanded="false" title="Save this view as a PNG"></button>
<div id="cameraTray" hidden role="region" aria-label="Save this view">
 <div class="line"><h3>Save this view</h3><button id="closeCamera" data-icon="x" aria-label="Close image settings"></button></div>
 <label for="exposure">Exposure<output id="evValue">0.0 EV</output></label>
 <div class="line"><input id="exposure" type="range" min="-1.5" max="1.5" step=".1" value="0"><button id="normalLight" data-icon="rotate-ccw" title="Reset exposure" aria-label="Reset exposure"></button></div>
 <label>Longest edge<select id="renderPixels"><option value="1280">1280 px</option><option value="2048" selected>2048 px</option><option value="2560">2560 px</option></select></label>
 <button id="savePNG" data-icon="download">Save PNG</button>
</div>
 <div id="quick">
 <button class="pill" id="switchLayout" title="Choose from seven layouts" data-icon="layout-grid">Layout 0${plan.id} / 07</button>
 <button class="pill" id="settings" data-icon="sliders-horizontal" title="Controls and sensitivity" aria-label="Controls and sensitivity"></button>
 </div>
 <button class="pill" id="cube" hidden data-icon="box">3D view</button>
 <div id="toast" role="status" hidden></div>
</main>
<aside>
<div id="walkPanel" class="walkOnly"></div>
<div class="top" role="group" aria-label="Explore the flat">
<button aria-pressed="true" id="furnitureTab"><svg width="31" height="31" viewBox="0 0 34 34" stroke="#784e37" stroke-linejoin="round" stroke-width="1.7">
<path d="M20 31C7 34-2 21 4 10 9 0 24-1 30 9c7 13-11 6-9 14 1 4 4 7-1 8Z" fill="#ffcf8b"/>
<circle cx="10" cy="13" r="3" fill="#f78674"/><circle cx="18.5" cy="8.5" r="3" fill="#9bcb98"/><circle cx="26" cy="12" r="2.5" fill="#9dcbea"/><circle cx="9.5" cy="21.5" r="2.6" fill="#bb9cde"/><circle cx="16" cy="25.5" r="2.4" fill="#fffdf6"/>
</svg>Furniture</button>
<button id="lightingTab" data-icon="lightbulb" aria-pressed="false">Lighting</button>
<button id="airTab" data-icon="wind" aria-pressed="false">Airflow</button>
<button id="layoutsTab" data-icon="images" aria-pressed="false" title="Seven HDB layouts and floor plans">Layouts</button>
</div>
<div id="palette"></div>
<section id="lightingPanel" hidden></section>
<section id="airPanel" hidden></section>
<section id="layouts" hidden>
 <div class="line"><h3 data-icon="images">Layout ideas</h3><span>0${plan.id} / 07</span></div>
 <div class="switchView"><button id="sceneView" data-icon="box" aria-pressed="true">3D view</button><button id="plan" data-icon="map" aria-pressed="false">Floor plan</button></div>
 <div class="choices">${(plan.viewer ? [] : collection).map(([type, label], i) => `<a href="${bundled ? "https://verandah.johnathanwwh.com/" : ""}layout${i + 1}.html" ${i + 1 === plan.id ? 'aria-current="page"' : ""}><img alt="" src="${sourceFor(i + 1)}"><span>${type}<small>${label}</small></span><b>0${i + 1}</b></a>`).join("")}</div>
 <a class="source" target="_blank" rel="noopener" href="${brochure}">HDB sales brochure ${icon("external-link")}</a>
</section>
</aside>
<dialog id="details" aria-labelledby="aboutTitle">
 <div class="line"><h2 id="aboutTitle">${selected[0]}</h2><button id="close" data-icon="x" aria-label="Close details"></button></div>
 <p>Layout 0${plan.id} · ${selected[1]}</p>
 <table><tr><td>Internal area</td><td>${plan.inside} m²</td></tr><tr><td>Including A/C ledge</td><td>${plan.area} m²</td></tr></table>
 <p>${plan.description}</p><p>${plan.note}</p>
 <p>Based on <a href="${brochure}" target="_blank" rel="noopener">HDB’s October 2023 brochure, page ${plan.page}</a>. Dimensions are estimated from the block plans. Heights, colours, lighting and airflow are illustrative. The riverside scenery is an imagined view. Verify measurements on site.</p>
 <button data-icon="map" id="seePlan" class="action">View floor plan</button>
</dialog>
<dialog id="controls" aria-labelledby="controlTitle">
 <div class="line"><h2 id="controlTitle">View controls</h2><button id="closeSettings" data-icon="x" aria-label="Close controls"></button></div>
 <p>Tap a label to see a room or a piece of furniture to change its colour. Pinch or scroll to zoom. Drag to pan when zoomed in.</p>
 <p>In Walkthrough, drag to look around. Use the arrows or WASD to move, Q and E to turn, or tap the map to jump. Choose Third person (V) and tap the height to change your character. Select a chair, sofa or bed to sit or lie down.</p>
 ${[
   ["look", "Look sensitivity"],
   ["speed", "Walking speed"],
   ["wheel", "Zoom sensitivity"],
 ]
   .map(
     ([key, name]) =>
       `<label for="${key}">${name}<output id="${key}Value"></output></label><input id="${key}" type="range" min="0.4" max="2" step=".05">`,
   )
   .join("")}
 <div class="line"><button id="resetSettings" data-icon="rotate-ccw">Reset controls</button><button id="sofa" data-icon="sofa" aria-pressed="true">Furniture</button></div>
</dialog>
<div id="tip" role="tooltip" hidden></div>`;
document.body.insertAdjacentHTML("afterbegin", entryMarkup);
plan.viewer?.mount();
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
const settings = { look: 1, speed: 1, wheel: 1 };
for (const key of Object.keys(settings)) {
  const sync = () => {
    settings[key] = Number($(key).value);
    $(key + "Value").value = Math.round(settings[key] * 100) + "%";
    try {
      localStorage.setItem("vk-" + key, settings[key]);
    } catch {}
  };
  $(key).value = 1;
  try {
    $(key).value = localStorage.getItem("vk-" + key) || 1;
  } catch {}
  $(key).oninput = sync;
  sync();
}
$("resetSettings").onclick = () => {
  for (const key in settings) {
    $(key).value = 1;
    $(key).oninput();
  }
};
$("settings").onclick = () => $("controls").showModal();
$("closeSettings").onclick = () => $("controls").close();
$("info").onclick = () => $("details").showModal();
$("close").onclick = () => $("details").close();
$("seePlan").onclick = () => {
  $("details").close();
  $("plan").click();
};
for (const dialog of [$("details"), $("controls")])
  dialog.onclick = (e) => {
    const b = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.x < b.left || e.x > b.right || e.y < b.top || e.y > b.bottom)
    )
      dialog.close();
  };
let toastTimer;
function message(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2400);
}
// Give mouse and keyboard users the same explanation for each icon.
const tip = $("tip");
let tipDelay, tipTarget;
function clearTip() {
  clearTimeout(tipDelay);
  tip.hidden = true;
  tipTarget = null;
}
function showTip(label, x, y) {
  if (!label) {
    clearTip();
    return;
  }
  tip.textContent = label;
  tip.hidden = false;
  const w = tip.offsetWidth,
    h = tip.offsetHeight;
  tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, x - w / 2)) + "px";
  tip.style.top = (y + h + 12 < innerHeight ? y + 10 : y - h - 52) + "px";
}
function explain(e) {
  if (
    e.pointerType === "touch" ||
    (e.type === "focusin" && !e.target.matches(":focus-visible"))
  )
    return;
  const target = e.target.closest("button,a");
  if (!target || target === tipTarget) return;
  clearTip();
  const label =
    target.title ||
    target.dataset.tooltip ||
    (!target.innerText.trim() && target.getAttribute("aria-label"));
  if (!label) return;
  if (target.title) {
    target.dataset.tooltip = target.title;
    target.removeAttribute("title");
  }
  tipTarget = target;
  tipDelay = setTimeout(() => {
    const b = target.getBoundingClientRect();
    showTip(label, b.left + b.width / 2, b.bottom);
  }, 400);
}
document.addEventListener("pointerover", explain);
document.addEventListener("focusin", explain);
document.addEventListener("pointerout", (e) => {
  if (tipTarget && !tipTarget.contains(e.relatedTarget)) clearTip();
});
for (const event of ["focusout", "pointerdown", "wheel"])
  document.addEventListener(event, clearTip, { passive: true });
