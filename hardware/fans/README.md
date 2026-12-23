# Fan drawings

[Back to the hardware library](../../docs/contributing.md)

Original drawings of a 120 mm Noctua fan, seen from the front. One SVG unit is one mm.

| File | Finish |
|---|---|
| [noctua-120-chromax-pads.svg](noctua-120-chromax-pads.svg) | Chromax black with coloured corner pads |
| [noctua-120-black.svg](noctua-120-black.svg) | All black |
| [noctua-120-classic.svg](noctua-120-classic.svg) | Classic beige frame with brown blades and pads |

- The drawings are standalone art. They are not in [the catalog](../index.json), and no case or profile uses them. They do not show that a fan is installed.
- They are illustrations, not measured drawings of one model. They give no speed, airflow or model number.
- The pad colour is an example. To change it, edit `fill` and `stroke` on the `Corner pads` group, and `stroke` on the `Screw holes` group.
- The drawings follow the [drawing rules](../../docs/contributing.md#drawing-rules), with one exception. The coloured pads and the classic finish use colours outside the grey palette, because the colour identifies the finish. `rules.mjs` rejects these two files if they are added to the catalog without a change to the palette.
- The app does not support links between SVG files. Embed a full drawing as an image, or copy its groups.
