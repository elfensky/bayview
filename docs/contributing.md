# Hardware library

[Back to the summary](../README.md)

The configurator lists every part. [The catalog](../hardware/index.json) has the same list with the ID of each part, and each part has a folder under [hardware](../hardware).

- **Desktop cases**: Fractal Design, NZXT, Corsair, Lian Li, Cooler Master, Phanteks, Antec, be quiet!, ASUS and Thermaltake
- **NAS chassis**: Jonsbo N2 to N6, SilverStone DS380 and CS38x, U-NAS, 45HomeLab, and the complete systems of UGREEN, TerraMaster, QNAP, ASUSTOR, AOOSTAR and ZimaCube
- **Rack cases and servers**: Supermicro, Rosewill, Norco, Inter-Tech, Sliger, Dell PowerEdge, HPE ProLiant, Lenovo System x, and the NetApp DS4246 and Dell MD1200 shelves
- **Small and used systems**: Intel NUC, Raspberry Pi, ROCK 5B+, ODROID-H4, ZimaBoard, Protectli, Minisforum, Dell OptiPlex, HP EliteDesk, HPE MicroServer and Lenovo ThinkCentre
- **Motherboards**: consumer boards of ASUS, ASRock, Gigabyte and MSI, and server boards of Supermicro, ASRock Rack and Gigabyte
- **Fans** — [Noctua 120 mm illustrations](../hardware/fans/README.md). Keep them separate from case drawings.
- **Cards**: a general graphics card, HBA, network card and other card, [ASUS Hyper M.2 X16 V2](../hardware/asus-hyper-m2-x16-v2) and [Sipeed NanoKVM PCIe](../hardware/sipeed-nanokvm-pcie)
- **Sockets**: CPU, memory, PCIe and M.2. They are drawings for reference. The configurator does not show them.

[The plan](../.planning/parts-catalog/PLAN.md) tells how the parts were selected and what is missing.

The diagrams are approximate. Confirm physical labels and drive serials before removing hardware. A profile describes possible positions. It cannot determine which socket holds a particular drive.

## Contribute a part

1. Copy a folder of the same kind under [hardware](../hardware). Use a unique lowercase ID with hyphens.
2. Draw an original SVG with the origin at the top left. Follow the drawing rules below. Use the SVG viewBox coordinates in the profile.
3. Add the ID, kind and display name to [the catalog](../hardware/index.json). Keep socket IDs stable across revisions. A case can list drive trays as sockets. For a part with sockets, set `drive` to the width and height of one drive in SVG units. Set `turned` to true for a tower side view with the rear on the left. A `kvm` part has one socket with the ID `KVM`. Set `installed` to its width and length in the PCIe slot, in mm. A board can have `cpu`, one rectangle, and `memory`, a list of rectangles, each as `[x, y, width, height]` in SVG units. The Dashboard marks these places. A board can also have `socket`, the name of its processor socket, `memorySlots` with a `count` and an optional `type`, and `sata` with a `count` and an optional `area`. The configurator lists them. A test compares `socket` and `memorySlots` with the drawing. A `card` part has `lanes`, a `short` name and, for an HBA, the number of `ports`. It has no sockets for drives.

   Use one SVG unit per mm for a board and for a case that shows its board. Set `mount` to the place of the board in the case. Leave `mount` out if the drawing shows the front of the case. Then the board has its own view. A socket can have its own `drive` if its size differs.

   A complete system is a `case` without `mount`. Set `formFactors` to `["built-in"]` if all its drives are in the case drawing. Otherwise add a board with the ID `<system>-board`, and use the ID of the system as the form factor of both. The app then selects this board. A part of the kind `socket` is a drawing for reference.

   Name a socket after the label on the hardware, such as `M2_1` on a board. For drive bays, use `Tray-1` for a numbered bay, `R1C1` for a row and column, `SSD-1` for a 2.5 inch place and `Rear-1` for a bay at the rear.

   The build uses the outlined drive rectangles for display, including the microSD position on a KVM. Keep each socket centre within eight units of exactly one rectangle. Draw each memory slot as one rectangle with two clips in the **Memory slots** group. Preserve their order because it identifies saved modules.

   A board or case can have a `panel` with USB ports. Draw it in `panel.svg` with three units per mm. Set `side` to `Rear` for a board or `Front` for a case. Start each socket ID with `Rear-USB-` or `Front-USB-`. Set `along` to the place of the port in the main view: `x`, or `y` for the front of a turned case. Set `upright` to true for vertical ports. Draw the full front at the same scale. Set `panel.crop` to the USB detail rectangle as `[x,y,width,height]`. Align a tower by height and a rack case by width.
4. Run `node rules.mjs hardware/<id>` to check the drawing rules. Run `node build.mjs` and `npm test` with Node 26. Include the regenerated userscript and web catalog.
5. Open a pull request with the model, revision and references. Include only artwork and data you have the right to publish.

Exclude hostnames, serial numbers, WWNs, user configurations, credentials and live telemetry. Keep SVGs self-contained. Do not include scripts, links, event handlers or embedded HTML. Remove the XML declaration, comments and entities such as `&amp;`, because the website refuses them.

### Drawing rules

1. Draw a flat, true top or side view, and a true front or rear view for a panel. Use a front view for a case if its drives are behind the front panel. If drives are on two sides, draw two true views next to each other and name each view. Show only what is visible from that side. One exception: storage behind the board gets a dashed outline.
2. Take each position, size and count from an official drawing or a measured photo. Name the source in the pull request and in [the source list](../.planning/parts-catalog/sources.json). If there is no source, leave the object out.
3. Keep a detail only if it answers "what is this?" or "which way round?" and no label already does.
4. Give each object one detail and repeat it on identical objects. Examples are fan blades, memory clips and the slots in a cable bar.
5. Each drawing may have one flourish that fails rule 3, such as four plain corner screws on a case.
6. Make marks and the gaps between them at least 3 units wide. Make text at least 8 units high.
7. Use flat greys without gradients or mesh. Inside the outline, only text and drive positions are brighter than `#6d7579`. Use muted gold only for the edge connector of a card.
8. Use fill `#3d4a51` with outline `#93a1a8` only for drive positions. Show the socket end and the screw end of an M.2 position, and the handles of a tray.

Check the drawing in the configurator at phone width. The [design review](../.planning/2026-12-22-drawing-guidelines-council.md) gives the reasons.

## Sources

[The source list](../.planning/parts-catalog/sources.json) names the official drawing or photo for each part, except the first five. The project contains no copy of these files. The first five drawings use the [Sliger case dimensions](https://www.sliger.com/products/rackmount/4u/cx4150a/) and the top view in its user guide, the [Antec P100 dimensions](https://antec.com/product/case/p100) with its [interior layout](https://www.techpowerup.com/review/antec-p100/4.html), and [Gigabyte manual, page 7](https://download.gigabyte.com/FileList/Manual/mb_manual_x399-aorus-pro_1001_e.pdf). The rear ports use page 21 of that manual. The front ports use the [Sliger user guide](https://sliger-part-documents.s3.amazonaws.com/document-batches/1247b65a-b0e1-4eaa-9f9c-c899539e5bc4/30/CX4150a-en-v1.2.pdf) and an [Antec product photo](https://antec.com/images/product-gallery-p110-8.jpg). The NanoKVM drawing uses the [Sipeed size table](https://wiki.sipeed.com/hardware/en/kvm/NanoKVM_PCIe/introduction.html), its [front photo](https://wiki.sipeed.com/hardware/assets/NanoKVM/unbox/PCIe_new_interface.jpg) and a product photo of the rear side. Product names identify the hardware. This project is independent of the manufacturers and TrueNAS.

Bayview is source-available under [MIT + NO CLAUDE (MITNC-1.0)](../LICENSE). The licence excludes Anthropic and related parties as defined in the text.
