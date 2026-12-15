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

## Open the viewer

Download and extract the repository, then open index.html in a modern browser. All runtime assets are included. For local HTTP testing, run `python3 -m http.server 8000` in this directory and open http://localhost:8000/.

- Drag to orbit the dollhouse. Scroll or pinch to zoom. Shift-drag to pan.
- Choose **Floor plan** for the scaled drawing with room labels and a 3 m scale bar.
- Choose **Walkthrough** in 3D view. Drag to look around and use WASD, arrow keys or the movement buttons. Press Escape to return.
- WebGL 2 is needed for 3D. The floor plans remain available without it.

## Scale and scope

The 2D drawings and 3D models share plan coordinates. Horizontal scale is inferred from the 10 m bars on HDB’s block plans and matching exterior spans. Each file in `plans/` records its drawing units per metre. The viewer fits each plan separately to the screen. Use the scale bar when comparing sizes.

Room boundaries and furniture footprints are estimates. Heights, colours, finishes, lighting and accessories are illustrative. Wall heights are reduced in the dollhouse for visibility. Door leaves are hidden in walkthrough mode to allow passage. The optional folding partition in layout 04 is shown dashed on the plan. Confirm all measurements on site before renovation or purchase.

## Files

- `plans/1.js` through `plans/7.js` hold layout data. Corresponding SVG files provide the floor plan views.
- `model.js` builds the scene, and `viewer.js` controls navigation and cameras.
- `vendor/` contains Three.js r160 and its RoundedBoxGeometry helper (MIT) and Fredoka (SIL OFL). License files are included.

Independent visualisation based on HDB’s published layouts.
