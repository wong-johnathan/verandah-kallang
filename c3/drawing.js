// Trace in the supplied sheet's pixels. This transform maps both axes to the
// same space as the 3D model, minimap and lighting overlays.
function drawPlan(
  furnished = false,
  patio = false,
  compact = false,
  chaise = false,
) {
  const pxPerMetre = c3Scale.unitsPerMetre / 2;
  const metres = (distance) => (distance / pxPerMetre).toFixed(1);
  const wood = "#b48661",
    kit = "#657e77",
    wall = "#564d44",
    ink = "#29483e";
  const paper = "#fffcf5",
    china = "#fffefb",
    grout = "#97a99d";
  const svg = [];
  function box(x, y, w, h, fill, stroke = "none", r = 0, sw = 0.7) {
    svg.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`,
    );
  }
  function path(d, stroke, sw = 0.7, fill = "none", dash = "") {
    svg.push(
      `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ' stroke-dasharray="' + dash + '"' : ""}/>`,
    );
  }
  function dot(x, y, r, fill, stroke = "none") {
    svg.push(
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width=".6"/>`,
    );
  }
  function text(
    x,
    y,
    value,
    size = 8,
    fill = ink,
    weight = 700,
    anchor = "middle",
  ) {
    svg.push(
      `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${value}</text>`,
    );
  }
  function bay(x, y, width, segments, rotation = 0) {
    svg.push(`<g transform="translate(${x} ${y}) rotate(${rotation})">`);
    box(0, -1.8, width, 3.6, "#d2edf0", "#466268", 0.15, 0.8);
    path(`M0 0H${width}`, "#86b6be", 0.55);
    for (let i = 0; i <= segments; i++)
      box((i * width) / segments - 0.7, -2.1, 1.4, 4.2, "#577174");
    svg.push("</g>");
  }
  function door(x, y, w, angle, invert = 1) {
    svg.push(
      `<g transform="translate(${x} ${y}) rotate(${angle}) scale(1 ${invert})">`,
    );
    path(`M${w} 0A${w} ${w} 0 0 1 0 ${w}`, "#a58364", 0.7, "none", "2 1.4");
    box(-0.85, 0, 1.7, w, "#ead1ab", "#885f40", 0.25, 0.6);
    dot(1.8, w - 3.2, 0.95, "#8e653e");
    svg.push("</g>");
  }
  function duct(x, y, w, h) {
    box(x, y, w, h, "#ebe6db", wall, 0, 1.2);
    path(
      `M${x + 1} ${y + 1}l${w - 2} ${h - 2}M${x + w - 1} ${y + 1}l${2 - w} ${h - 2}`,
      "#a19c8e",
    );
  }
  function sink(x, y, w, h, angle = 0) {
    svg.push(`<g transform="translate(${x} ${y}) rotate(${angle})">`);
    box(0, 0, w, h, "#dfd5c2", kit);
    box(w * 0.17, 2, w * 0.66, h - 4, china, grout, 2);
    dot(w / 2, h * 0.62, 0.85, grout);
    path(`M${w / 2} 1v3.5`, kit, 1.5);
    svg.push("</g>");
  }
  function toilet(x, y, a) {
    svg.push(`<g transform="translate(${x} ${y}) rotate(${a})">`);
    box(-6, 2, 12, 18, china, kit, 6);
    box(-4, 7, 8, 10, "#e3eded", grout, 4);
    box(-7.25, 0, 14.5, 5, china, kit, 1);
    dot(0, 2.5, 0.9, grout);
    svg.push("</g>");
  }
  function shower(x, y, w, h) {
    box(x, y, w, h, "#c9dfdb", grout, 0.5);
    path(`M${x + w - 1} ${y}v${h * 0.62}`, "#77999d", 1.3);
    path(`M${x + w * 0.5} ${y}v6`, kit, 1.15);
    dot(x + w * 0.5, y + 7.5, 3, china, kit);
    dot(x + 4, y + h - 4, 1.25, kit);
  }
  function bed(x, y, w, h, tone, east = false) {
    svg.push(
      `<g transform="translate(${x + (east ? w : 0)} ${y}) scale(${east ? -1 : 1} 1)">`,
    );
    box(1, 1, w, h, "#a2846244", "none", 2);
    box(0, 0, w, h, "#fffbf3", wood, 2);
    box(0, 0, 4, h, "#bc9369", wood, 1);
    for (let i = 0; i < 2; i++)
      box(6, (i * h) / 2 + 3, 10, h / 2 - 6, china, "#d2c1ab", 2.4);
    box(17, 1, w - 18, h - 2, "#e2d8ca", "#c7b49e", 1.8);
    box(17, 1, 5, h - 2, "#fbf2e4", "#d3c0a6", 1.25);
    box(w - 16, 1, 10, h - 2, tone, wood, 0.75);
    svg.push("</g>");
  }
  function wardrobe(x, y) {
    box(x, y, 58, 23, "#e4bf94", wood, 1);
    path(`M${x + 29} ${y}v23M${x + 1} ${y + 19}h56`, wood, 0.7);
    for (const u of [x + 26, x + 32]) dot(u, y + 15, 0.9, "#865e41");
  }
  function label(x, y, name, w = 0, h = 0, size = 8.7) {
    const dims = w && h;
    text(x, y + (dims ? -1.2 : 2.7), name, size);
    if (dims)
      text(x, y + 8.3, `${metres(w)} × ${metres(h)} m`, 7, "#5e5549", 500);
  }
  function ledgeLabel(x, y, ac = false) {
    text(x, y - 0.4, ac ? "A/C ledge" : "RC ledge", 7, "#695f54");
    text(x, y + 7, "Non-strata", 6.7, "#695f54", 500);
  }

  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 926 850" font-family="Arial, Helvetica, sans-serif" stroke-linejoin="round" stroke-linecap="round">
    <title>Type ${patio ? "C3(p)" : "C3"} · 85 m² · 3 bedrooms and study</title>
    <desc>${furnished ? "Furnished" : "Unfurnished"} floor plan with ${patio ? "private enclosed patio" : "balcony"}. The five-metre scale uses the supplied drawing. All dimensions are approximate.</desc>
    <defs>
      <pattern id="parquet" width="58" height="16" patternUnits="userSpaceOnUse">
        <rect width="58" height="16" fill="#f4e6cf"/>
        <path d="M0 0H58M0 8H58M13 0V8M43 8V16" stroke="#e8d4b8" stroke-width=".48" fill="none"/>
      </pattern>
      <pattern id="tiles" width="13" height="13" patternUnits="userSpaceOnUse">
        <rect width="13" height="13" fill="#dfe9e2"/>
        <path d="M0 13V0H13" stroke="#f9fcf7" stroke-width="1.25" fill="none"/>
      </pattern>
      <pattern id="ledge" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="4" height="4" fill="#f0ebe2"/>
        <path d="M0 0V4" stroke="#e2dacd" stroke-width="1.3"/>
      </pattern>
      <style>.annotations {paint-order:stroke;stroke:${paper};stroke-width:2.2px}
      @media(max-width:250px){.annotations,.measurements{display:none}}</style>
    </defs>
    <g transform="matrix(2 0 0 2 ${c3Scale.x(0)} ${c3Scale.z(0)})">`);

  // The exterior ledges sit beyond the glass line and do not add floor area.
  path(
    "M319 303V260H468V206H509V280H466V314H444V300H397V303Z",
    wall,
    0.85,
    "url(#ledge)",
  );
  if (!patio)
    path(
      "M290 510H397V530H601V554H394V534H290Z",
      "#918b7d",
      0.9,
      "url(#ledge)",
    );
  path(
    "M292 304H397V300H444V314H508V206H634V300H723V356H719V388H709V508H601V530H397V510H292Z",
    wall,
    0.9,
    "url(#parquet)",
  );
  path(
    "M292 305H397V375H292Z M469 314H536V375H469Z M509 206H578V300H601V375H536V314H509Z M578 206H634V300H578Z",
    "none",
    0,
    "url(#tiles)",
  );
  box(601, 508, 108, 74, "url(#tiles)");

  // Fixed kitchen and bathroom fittings.
  box(512, 234, 23, 77, "#f7f3e9", kit, 0.75);
  box(516, 240, 15, 18, "#dae4e3", kit, 1.3);
  dot(524, 249, 1.2, grout);
  path("M513 249h5", kit, 1.7);
  box(516, 276, 15, 29, "#777a72", "#5a675e", 0.7);
  for (const cy of [283.5, 297]) dot(523.5, cy, 4.8, "#555954", "#d8d5c6");
  shower(296, 330, 33, 43);
  shower(474, 315, 24, 27);
  toilet(347, 315, 0);
  toilet(524, 328, 90);
  sink(364, 315, 27, 14);
  sink(524, 346, 25, 14, 90);

  // Doors are indicated by their open leaf and a dashed swing.
  door(713, 302, 36, 180, -1);
  door(390, 375, 31, 180);
  door(466, 375, 34, 180);
  door(474, 375, 32, 0, -1);
  door(397, 414, 36, -90, -1);
  door(494, 417, 34, 180, -1);
  door(503, 417, 34, 0);
  door(578, 275, 31, -90);
  if (patio) door(608, 582, 35, 0, -1);

  // Reuse the solid masonry footprints from the 3D scene.
  for (const [x, z, u, v] of c3Walls) box(x, z, u - x, v - z, wall);
  box(467, 282, 39, 30, "url(#ledge)");
  path("M467 260V205H508", wall, 1.15);
  if (!patio)
    for (const [x, z, h] of [
      [289, 510, 24],
      [393, 530, 24],
      [495, 530, 24],
      [597, 530, 24],
    ])
      box(x, z, 7, h, wall);
  duct(296.5, 306.5, 32, 22);
  duct(446, 281, 19, 32);
  duct(576, 349, 22, 22);
  duct(604, 509, 9, 22);
  box(705, 358, 14, 28, "#e4d9c7", wall, 0.45);
  path("M704 357V386M707 371H717", wall, 0.55);
  if (!compact) {
    text(712, 367.5, "DB", 5.9, wall);
    text(712, 380.5, "ST", 5.9, wall);
  }
  bay(292.5, 347, 26, 1, 90);
  bay(405, 300, 35, 2);
  bay(508, 212, 64, 2, 90);
  bay(296, 510, 98, 3);
  bay(401, 530, 94, 3);
  bay(503, 530, 94, 3);
  // Sliding panes stack on the left, allowing passage onto the terrace.
  path("M614 507H705M614 509H705", "#788e8a", 0.65);
  box(614, 505.8, 32, 4.4, "#d2edf0", "#466268");
  path("M614 508H646M705 506V510", "#597675", 0.95);
  path(
    patio ? "M601 532V582H608M643 582H709V566" : "M601 532V582H709V566",
    wall,
    1.5,
  );
  path(
    patio ? "M604 532V579H608M643 579H706V566" : "M604 532V579H706V566",
    "#79888a",
    0.7,
  );

  if (furnished) {
    for (const [, x, z] of c3Furniture.wardrobes) wardrobe(x, z);
    const length = c3Furniture.bedLength / 2;
    for (const [, x, z, width, direction, tone] of c3Furniture.beds) {
      bed(
        direction === 1 ? x : x - length,
        z,
        length,
        width,
        tone,
        direction < 0,
      );
    }
    box(569, 313.5, 27, 26.5, "#c1cfc9", kit, 1.5);
    path("M573 315V338M570.7 321V329", kit, 1.1);
    box(543.5, 211, 21.5, 22, china, kit, 0.85);
    dot(554.25, 222, 7.1, "#b4c8ca", kit);
    for (const [col, row] of c3Furniture.dining) {
      box(col - 7.5, row - 7, 15, 14, "#c59c71", "#906b4e", 2);
      box(col - 6, row + (row < 360 ? -4 : -6), 12, 10, "#e6cdb0", "none", 1.5);
    }
    box(605, 348.5, 64, 28.5, "#d7a575", wood, 2);
    box(607, 350.5, 60, 24.5, "#e5bc90", wood, 0.9, 0.35);
    const { x, z, width, depth } = c3Furniture.sofa;
    if (chaise) box(x - depth / 2 - 22, z, 23, 23, "#a8c4ae", "#648770", 2);
    box(x - depth / 2, z, depth / 2, width / 2, "#7e9e88", "#567560", 2.5);
    for (let i = 0; i < 3; i++) {
      box(
        x - depth / 2 + 0.5,
        z + 4 + i * 23,
        18,
        22.5,
        "#a8c4ae",
        "#648770",
        1.9,
      );
      box(x - 6.5, z + 4 + i * 23, 5, 22.5, "#96b29d", "#648770", 1.5);
    }
    box(641.5, 446.5, 16, 29, "#deb78d", wood, 2);
  }

  if (!compact) {
    svg.push('<g class="annotations">');
    label(350, 343.5, "Main bath", 0, 0, 7.8);
    label(490, 365, "Bath 2", 0, 0, 7.3);
    label(432, 331, "Study", 65, 70);
    label(555, 348, "Kitchen", 0, 0, 7.7);
    label(553, 251, "Yard");
    label(606, 230, "Shelter");
    label(637, 362, "Dining");
    label(645, 415, "Living room");
    label(furnished ? 334 : 344.5, 458, "Main bedroom", 97, 131);
    label(furnished ? 438 : 448, 481, "Bedroom 2", 94, 109);
    label(furnished ? 560 : 550, 481, "Bedroom 3", 94, 109);
    label(655, patio ? 539 : 546, patio ? "Patio · PES" : "Balcony", 102, 69);
    ledgeLabel(382, 278, true);
    if (!patio) {
      ledgeLabel(344.5, 521);
      ledgeLabel(448, 542);
      ledgeLabel(550, 542);
    }
    svg.push('</g><g class="measurements">');
    text(289, 217, patio ? "Type C3(p)" : "Type C3", 15, ink, 700, "start");
    text(289, 232, "3 bedrooms + study · 85 m²", 8.6, "#705a46", 600, "start");
    text(695, 276, "Entry", 8.4);
    path("M695 281V294M690 289L695 294L700 289", "#45816b", 1.6);
    // Five blocks × 36.4 source pixels. This stays proportional under zoom.
    for (let i = 0; i < 5; i++)
      box(
        295 + i * pxPerMetre,
        580,
        pxPerMetre,
        3.1,
        i % 2 ? paper : ink,
        ink,
        0,
        0.58,
      );
    for (let i = 0; i <= 5; i++)
      text(295 + i * pxPerMetre, 576, i === 5 ? "5 m" : i, 7.1);
    text(540, 579, "Approximate dimensions", 7.5, "#725f50", 500);
    path(
      "M289 596V606M727 596V606M289 601H482M534 601H727M289 601l4 -1.9M289 601l4 1.9M727 601l-4 -1.9M727 601l-4 1.9",
      "#997f68",
      0.6,
    );
    text(508, 604, metres(727 - 289) + " m", 8.5);
    svg.push('<g transform="translate(736 392) rotate(-90)">');
    path(
      "M-191 -5V5M190 -5V5M-191 0H-26M26 0H190M-191 0l4 -1.9M-191 0l4 1.9M190 0l-4 -1.9M190 0l-4 1.9",
      "#997f68",
      0.6,
    );
    text(0, 2.8, metres(583 - 202) + " m", 8.5);
    svg.push("</g></g>");
  }
  svg.push("</g></svg>");
  return svg.join("");
}
