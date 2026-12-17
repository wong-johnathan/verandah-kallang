// C3 was printed on an 824 × 1280 sheet. Its 0–5 m line runs from
// x = 337 to 519. Keep the trace in the source sheet's coordinates, then
// apply one uniform scale to all room bounds, cameras and geometry.
const c3Scale = {
  x: (pixel) => 2 * (pixel - 280),
  z: (pixel) => 2 * (pixel - 190),
  unitsPerMetre: (2 * (519 - 337)) / 5,
};

const plan = {
  id: 8,
  assets: "../",
  title: "Type C3",
  sub: "3-Bedroom Premium + Study",
  area: 85,
  inside: 85,
  unitsPerMetre: c3Scale.unitsPerMetre,
  patio:
    window.snapshot?.patio ??
    new URLSearchParams(location.search).get("patio") === "1",
  zones: c3Zones,
  entry: [c3Scale.x(693), c3Scale.z(327)],
  get rooms() {
    return c3Zones()
      .filter(([name]) => name !== "Hallway")
      .map(([name, x, z, x1, z1]) => [(x + x1) / 2, (z + z1) / 2, name]);
  },
  objects: [],
};

// Each rectangle is followed by the eye point and look-at point. All are
// converted to the same drawing units as the floor and collision geometry.
function c3Zones() {
  const { x, z } = c3Scale;
  return [
    ["Entry", 673, 300, 723, 357, 693, 327, 647, 478],
    ["Living room", 601, 392, 709, 508, 631, 414, 681, 477],
    ["Dining area", 601, 300, 709, 392, 685, 377, 626, 350],
    ["Main bedroom", 292, 375, 397, 510, 376, 409, 317, 468],
    ["Bedroom 2", 397, 417, 499, 531, 482, 439, 426, 489],
    ["Bedroom 3", 499, 417, 601, 531, 515, 439, 571, 489],
    ["Main bath", 292, 303, 397, 375, 373, 358, 323, 329],
    ["Bath 2", 469, 314, 536, 375, 486, 359, 521, 331],
    ["Study", 397, 300, 469, 375, 449, 357, 417, 320],
    ["Shelter", 578, 206, 634, 300, 594, 264, 617, 223],
    ["Kitchen", 509, 272, 601, 375, 555, 356, 534, 262],
    ["Yard", 509, 206, 578, 272, 550, 259, 526, 222],
    [plan.patio ? "Patio" : "Balcony", 601, 508, 709, 582, 659, 529, 655, 585],
    ["Hallway", 397, 375, 601, 417, 582, 395, 412, 395],
  ].map(([name, x0, z0, x1, z1, px, pz, tx, tz]) => [
    name,
    x(x0),
    z(z0),
    x(x1),
    z(z1),
    x(px),
    z(pz),
    x(tx),
    z(tz),
  ]);
}

// Wall and service shaft extents in sheet pixels. Shared by plan and model.
const c3Walls = [
  // West external wall, main suite and wet service riser.
  [289, 302, 296, 347],
  [289, 373, 296, 512],
  [296, 302, 397, 306],
  [296, 306, 329, 329],
  [296, 373, 359, 377],
  [390, 373, 397, 377],
  [393, 298, 401, 378],
  [393, 414, 401, 532],
  // Study, common bathroom, A/C recess and service shafts.
  [401, 298, 405, 303],
  [440, 298, 446, 303],
  [444, 279, 467, 315],
  [466, 279, 510, 282],
  [466, 312, 510, 316],
  [466, 314, 473, 378],
  [473, 373, 474, 377],
  [506, 373, 538, 377],
  [401, 373, 432, 377],
  [465, 373, 469, 377],
  [508, 312, 538, 316],
  [533, 314, 538, 377],
  // Kitchen, utility yard, shelter enclosure and open doorway to hall.
  [506, 202, 512, 212],
  [506, 276, 512, 315],
  [506, 202, 638, 211],
  [573, 210, 583, 244],
  [573, 275, 583, 303],
  [629, 209, 638, 303],
  [573, 295, 638, 304],
  [597, 303, 604, 346],
  [573, 346, 604, 377],
  // Entrance and the distribution board beside the front door.
  [638, 296, 677, 304],
  [714, 296, 727, 304],
  [714, 304, 727, 356],
  [705, 355, 722, 389],
  [705, 389, 713, 569],
  // Cross walls between bedrooms. Keep both 34-pixel openings clear.
  [401, 414, 460, 419],
  [494, 414, 503, 419],
  [537, 414, 603, 419],
  [495, 417, 503, 533],
  [597, 414, 605, 532],
  [604, 506, 614, 532],
  [597, 506, 614, 509],
];
