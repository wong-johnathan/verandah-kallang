# Verandah @ Kallang

Seven interactive interpretations of the suggested furniture arrangements in [HDB’s October 2023 sales brochure](https://assets.hdb.gov.sg/residential/buying-a-flat/finding-a-flat/sales-brochure/23OCTBTO_pdf_selection/verandah_@_kallang.pdf#page=7). The first layout opens at [index.html](index.html).

| Page | Flat | Internal area | Arrangement | Brochure page |
| --- | --- | --- | --- | --- |
| [01](layout1.html) | 2-Room Flexi Type 1 | 36 m² | Without living, dining and bedroom floor finishes | 11 |
| [02](layout2.html) | 2-Room Flexi Type 1 | 36 m² | With floor finishes | 11 |
| [03](layout3.html) | 2-Room Flexi Type 2 | 46 m² | Dining nook, without living, dining and bedroom floor finishes | 12 |
| [04](layout4.html) | 2-Room Flexi Type 2 | 46 m² | Extra bed, with floor finishes | 12 |
| [05](layout5.html) | 3-Room | 66 m² | Dry kitchen | 13 |
| [06](layout6.html) | 4-Room | 90 m² | Shelter beside the entrance | 14 |
| [07](layout7.html) | 4-Room | 90 m² | Shelter beside the common bathroom | 14 |

## Explore the flats

[Open the viewer](https://verandah.johnathanwwh.com/). Choose **Layouts** to switch flats or see a dimensioned floor plan. Each layout has its own URL.

- **Dollhouse** — Select a room label to focus. Use the rotation buttons or left and right arrows for a quarter turn. Scroll or pinch to zoom, then drag to pan. Press **0** to reset the view.
- **Furniture** — Select an item in the model or sidebar. Choose a swatch or a custom colour. Changes stay in the current view until you download a copy.
- **Walkthrough** — Drag to look, use WASD to move and Q or E to turn. Tap the map to move directly, or select a room, window view or seat under **Jump to**. Press **R** to recenter and **Escape** to leave.
- **Third person** — Press **V** or use the camera switch in Walkthrough. Tap the height to choose a male or female character and adjust height from 100 to 210 cm. Select a sofa, chair or bed to sit or lie down. Select **Stand up** or start moving to resume walking.
- **Controls** — Open the sliders button to adjust look sensitivity, walking speed and zoom. The browser remembers these settings.
- **Lighting and airflow** — Try day and evening presets, fixture controls and illustrative airflow directions. The arrows are conceptual. They do not represent measured ventilation.
- **Save** — Download the current flat as a standalone HTML file with its colours, lighting and both outdoor scenes. Use the camera button to save a PNG.
- **VR** — A compatible WebXR browser and headset are required to enter immersive mode.

For local testing, run `python3 -m http.server 8000` in the repository and open http://localhost:8000/. The viewer uses local scripts, fonts and drawing assets. WebGL 2 enables 3D. Browsers without it open the 2D plans. The standalone HTML download uses HTTP to gather its assets.

## Scale and scope

The 2D drawings and 3D models share plan coordinates. Horizontal scale is inferred from the 10 m bars on HDB’s block plans and matching exterior spans. Each file in `plans/` records its drawing units per metre. The viewer fits each plan separately to the screen. Use the scale bar when comparing sizes.

Room boundaries and furniture footprints are estimates. Heights, colours, finishes, lighting and accessories are illustrative. The riverside scene is an imagined Singapore landscape. Actual views vary by unit and floor. Wall heights are reduced in the dollhouse for visibility. Interior doors are shown open for the walkthrough. The optional folding partition in layout 04 is shown dashed on the plan. Confirm all measurements on site before renovation or purchase.

## Files

- `plans/1.js` through `plans/7.js` hold layout data. Corresponding SVG files provide the floor plan views.
- `model.js`, `shell.js`, `furniture.js` and `finishes.js` build the architecture, furniture and materials.
- `viewer.js` and `ui.js` handle the cameras and controls. Walkthrough, VR, furniture colours and utilities each have dedicated scripts and stylesheets.
- `vendor/` contains Three.js r160 and its RoundedBoxGeometry helper (MIT), Fredoka and Nunito (SIL OFL) and licence notices for the Lucide icons used in `icons.js`.

Independent visualisation based on HDB’s published layouts.
