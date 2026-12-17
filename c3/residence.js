// The C3 viewer uses its own plan and controls alongside the shared walkthrough.
plan.seats = c3Seats;
plan.viewer = (() => {
  const params = new URLSearchParams(location.search);
  const name = plan.patio ? "Type C3 (p)" : "Type C3";
  const outdoor = plan.patio ? "Patio" : "Balcony";
  const furnished =
    window.snapshot?.furniture ?? params.get("furnished") === "1";
  const url =
    !window.snapshot && /^https?:$/.test(location.protocol)
      ? new URL("./", location.href)
      : new URL("https://verandah.johnathanwwh.com/c3/");
  const drawings = new Map();
  let real = false,
    measuring = false,
    points = [],
    lastDrawing = "";
  const sizes = { width: 926, height: 850 };
  function imageURL(show = furnished, chaise = false, compact = false) {
    const key = String(show) + String(chaise) + String(compact);
    if (!drawings.has(key)) {
      const svg = drawPlan(show, plan.patio, compact, chaise);
      drawings.set(
        key,
        "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
      );
    }
    return drawings.get(key);
  }
  function link(
    terrace = plan.patio,
    show = flat?.fittings.visible ?? furnished,
  ) {
    const destination = new URL(url);
    if (terrace) destination.searchParams.set("patio", "1");
    if (show) destination.searchParams.set("furnished", "1");
    return destination.href;
  }
  function mount() {
    document.body.classList.add("residence");
    document.title = name + " · 3-Bedroom Premium + Study · 85 m²";
    const header = document.querySelector("header");
    header.querySelector("h1").textContent = name;
    header.querySelector(".longName").textContent = "3-bedroom premium + study";
    header.querySelector(".shortName").textContent = "3-bed + study";
    header.querySelector(".interior").remove();
    $("expandView").title = "Toggle floor map and controls";
    $("switchLayout").dataset.icon = "map";
    $("switchLayout").title = "Open floor plan";
    $("switchLayout").setAttribute("aria-label", "Open floor plan");
    $("switchLayout").textContent = "Floor plan";
    $("drawing").alt =
      name + ", scaled floor plan with " + outdoor.toLowerCase();
    $("stage").insertAdjacentHTML(
      "beforeend",
      '<svg id="measureLayer" aria-hidden="true" viewBox="0 0 926 850" hidden></svg>',
    );
    $("layoutsTab").dataset.icon = "house";
    $("layoutsTab").title = "Home overview and floor plan";
    $("layoutsTab").textContent = "Home";
    document.querySelector(".top").prepend($("layoutsTab"));
    $("layouts").innerHTML = `
      <div id="spaceChoice" role="group" aria-label="Furniture visibility">
        <button id="empty" data-icon="box">Unfurnished</button>
        <button id="furnished" data-icon="sofa">Furnished</button>
      </div>
      <div id="residenceContent">
        <section id="planCard">
          <div class="line"><h3>Floor plan</h3><button id="planInfo" title="Measurements and scale" aria-label="Measurements and scale" data-icon="info">85 m²</button></div>
          <button id="previewPlan" aria-label="Enlarge floor plan" title="Enlarge floor plan"><img alt="" src="${imageURL()}"><span data-icon="expand"></span></button>
          <div id="scalePanel">
            <button id="measure" data-icon="ruler" aria-pressed="false">Measure</button>
            <output id="readout" for="measure" aria-live="polite">Select two points on the plan to estimate a distance.</output>
            <button id="clearLine" data-icon="rotate-ccw" hidden>Clear</button>
          </div>
          <div class="switchView"><button id="sceneView" data-icon="box" aria-pressed="true">3D view</button><button id="plan" data-icon="map" aria-pressed="false">Floor plan</button></div>
        </section>
        <div id="arrangement">
          <h3>Unit type</h3>
          <div class="unitLinks">
            <a id="balconyLink" href="${link(false, furnished)}" aria-current="${!plan.patio}"><span>Type C3</span>Balcony</a>
            <a id="patioLink" href="${link(true, furnished)}" aria-current="${plan.patio}"><span>Type C3 (p)</span>Ground-floor patio</a>
          </div>
        </div>
        <div id="actionPanel"><button id="styleButton" data-icon="sparkles" title="Use realistic lighting" aria-pressed="false">Realistic</button></div>
        <div id="visitRooms">
          <div class="line"><h3>Explore rooms</h3><span>Tap to visit</span></div>
          <div id="roomLinks"></div>
        </div>
        <button id="enterHome" class="action" data-icon="footprints">Start walkthrough</button>
      </div>`;
    $("details").innerHTML = `
      <div class="line"><h2 id="aboutTitle">${name}</h2><button id="close" data-icon="x" aria-label="Close details"></button></div>
      <p>3-bedroom premium + study</p>
      <table><tr><td>Floor area including ${outdoor.toLowerCase()}</td><td>85 m²</td></tr><tr><td>Bedrooms / bathrooms</td><td>3 / 2</td></tr><tr><td>Source scale</td><td>182 pixels = 5 m</td></tr></table>
      <p>The layout follows the supplied floor plan. The area excludes the A/C and RC ledges. Measurements from the drawing are approximate. Confirm them on site before buying furniture.</p>
      <p>Heights, finishes, lighting, airflow and scenery are illustrative. This view uses the orientation shown on the main plan.</p>
      <button data-icon="map" id="seePlan" class="action">View floor plan</button>`;
  }
  function setReal(on) {
    real = !!on;
    document.body.classList.toggle("real", real);
    $("styleButton").setAttribute("aria-pressed", real);
    $("styleButton").title = real
      ? "Use illustrated lighting"
      : "Use realistic lighting";
    sun.shadow.radius = real ? 5 : 2.7;
    renderer.toneMapping = real ? THREE.AgXToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.32;
    renderer.shadowMap.needsUpdate = true;
    light();
  }
  function init() {
    $("previewPlan").onclick = () => $("plan").click();
    $("planInfo").onclick = () => $("info").click();
    $("clearLine").onclick = () => clearLine(true);
    $("measure").onclick = () => clearLine(!measuring);
    $("enterHome").onclick = () => $("walk").click();
    $("styleButton").onclick = () => setReal(!real);
    $("empty").onclick = () => setFurniture(false);
    $("furnished").onclick = () => setFurniture(true);
    if (!flat) return;
    const roomTypes = {
      Entry: "door-open",
      "Living room": "sofa",
      "Dining area": "utensils",
      "Main bedroom": "bed-double",
      "Bedroom 2": "bed",
      "Bedroom 3": "bed",
      "Main bath": "bath",
      "Bath 2": "bath",
      Study: "book-open",
      Kitchen: "cooking-pot",
      Yard: "washing-machine",
      Shelter: "warehouse",
      Balcony: "sun",
      Patio: "sun",
    };
    for (const { name: room } of roomData) {
      const button = document.createElement("button");
      button.dataset.room = room;
      button.innerHTML = icon(roomTypes[room]) + room;
      button.onclick = () => walk.goTo(room);
      $("roomLinks").append(button);
    }
    setReal(window.snapshot?.real);
    toggleFurniture(furnished);
  }
  function setFurniture(visible) {
    if (flat) toggleFurniture(visible);
    else updateDrawing(visible);
  }
  function updateDrawing(show) {
    const chaise = !!(show && flat?.fittings.userData.chaise?.visible);
    const src = imageURL(
      show,
      chaise,
      mode === "plan" && (activeTab === "air" || activeTab === "lighting"),
    );
    if (lastDrawing === src) return;
    lastDrawing = src;
    $("drawing").src = src;
    $("previewPlan").querySelector("img").src = imageURL(show, chaise);
    $("empty").setAttribute("aria-pressed", !show);
    $("furnished").setAttribute("aria-pressed", show);
    $("balconyLink").href = link(false, show);
    $("patioLink").href = link(true, show);
  }
  function sync() {
    if (!$("spaceChoice")) return;
    const panel = $(activeTab === "furniture" ? "palette" : "layouts");
    if ($("spaceChoice").parentElement !== panel)
      panel.prepend($("spaceChoice"));
    updateDrawing(flat?.fittings.visible ?? furnished);
    if (activeTab !== "layouts" || mode !== "plan") clearLine(false);
  }
  // Direct links use the same room and furniture names as the map.
  function visit() {
    if (inVR) return false;
    let route = location.hash.toLowerCase();
    if (/^#realistic(?:\/|$)/.test(route)) {
      setReal(true);
      route = route.replace(/^#realistic(?:\/|$)/, "#");
      if (route === "#") {
        setMode("cube");
        openTab("layouts");
        return true;
      }
    }
    if (utilities.visitLink(route)) return true;
    if (route === "#plan") {
      $("plan").click();
      return true;
    }
    const slug = (value) => value.toLowerCase().replaceAll(" ", "-");
    const rooms = plan.zones().map(([name]) => name);
    const destinations = new Map(rooms.map((room) => [slug(room), room]));
    for (const [i, room] of rooms.entries())
      destinations.set(String(i + 1), room);
    destinations.set("living-wall", "Living room");
    for (const option of $("jump").options) {
      if (!option.value.startsWith("window/")) continue;
      const room = option.textContent.replace(/ window$/, "");
      const key =
        room === "Main bedroom"
          ? "main"
          : room === "Living room"
            ? "living"
            : slug(room);
      destinations.set("window/" + key, option.value);
    }
    let dining = 0;
    for (const [id, place] of walk.seats) {
      const key =
        place.kind === "bed"
          ? place.room === "Main bedroom"
            ? "main-bed"
            : slug(place.room) + "-bed"
          : place.kind === "chair"
            ? "dining-" + ++dining
            : "sofa";
      destinations.set(key, id);
    }
    const third =
      /^#(?:walkthrough\/)?third-person(?:\/(1\d\d|20\d|210))?(?:\/(female|male))?(?:\/([a-z0-9-]+))?$/.exec(
        route,
      );
    const first = /^#walkthrough(?:\/(.+))?$/.exec(route);
    if (!third && !first) return false;
    const key = third ? third[3] : first[1];
    const target = destinations.get(key || "entry");
    if (!target) return false;
    if (walk.seats.has(target) && !flat.fittings.visible) setFurniture(true);
    if (mode !== "walk") setMode("walk");
    else if (activeTab !== "layouts") openTab("layouts");
    walk.avatar.configure(!!third, third?.[1], third?.[2]);
    walk.goTo(target);
    return true;
  }
  function start() {
    openTab("layouts");
    addEventListener("hashchange", visit);
    if (!visit() && location.hash !== "#vr" && params.get("walk") === "1")
      setMode("walk");
  }

  // SVG coordinates stay in drawing units at any zoom. Use the inverse
  // screen transform so device pixel ratio and letterboxing do not affect scale.
  function clearLine(on) {
    points = [];
    measuring = on;
    $("measure").setAttribute("aria-pressed", on);
    $("measure").lastChild.textContent = on ? "Done" : "Measure";
    $("readout").textContent = on
      ? "Tap the first point on the plan."
      : "Select two points on the plan to estimate a distance.";
    $("clearLine").hidden = true;
    $("measureLayer").replaceChildren();
    $("measureLayer").toggleAttribute("hidden", !on);
    $("stage").classList.toggle("measuring", on);
    if (on) draw();
  }
  function draw() {
    if (measuring)
      $("measureLayer").style.transform = $("drawing").style.transform;
  }
  function mark(e) {
    if (!measuring) return;
    const svg = $("measureLayer");
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    );
    if (p.x < 0 || p.y < 0 || p.x > sizes.width || p.y > sizes.height) return;
    if (points.length === 2) points = [];
    points.push(p);
    const [a, b] = points;
    const length = b
      ? Math.hypot(a.x - b.x, a.y - b.y) / plan.unitsPerMetre
      : 0;
    const shape = b
      ? `<line x1="${a.x}" x2="${b.x}" y1="${a.y}" y2="${b.y}" stroke="#ffffff" stroke-width="8"/><line x1="${a.x}" x2="${b.x}" y1="${a.y}" y2="${b.y}" stroke="#286446" stroke-width="4"/>`
      : "";
    svg.innerHTML =
      shape +
      points
        .map(
          (t) =>
            `<circle cx="${t.x}" cy="${t.y}" r="8" fill="#286446" stroke="white" stroke-width="3"/>`,
        )
        .join("");
    $("readout").textContent = b
      ? "Approx. " + length.toFixed(2) + " m"
      : "Tap the second point.";
    $("clearLine").hidden = false;
  }
  return {
    path: "c3/",
    assets: "../",
    filename: plan.patio ? "Type-C3-p" : "Type-C3",
    link,
    mount,
    init,
    sync,
    start,
    draw,
    mark,
    drawing: imageURL,
    get real() {
      return real;
    },
    actions: buildActions,
    save: () => ({ patio: plan.patio, real }),
  };
})();
