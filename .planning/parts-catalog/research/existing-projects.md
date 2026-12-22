# Existing projects and data sets for Bayview

Date of research: 2026-12-22. Licences were read from the LICENSE file of each repo (GitHub API, raw file), not from the repo badge.
Bayview licence: MITNC-1.0 (MIT plus exclusion of Anthropic and related parties, with flow-down in section 1).

## Compatibility rule used here

- CC0 and MIT: copying is compatible. Keep the notice of MIT files.
- CC-BY 3.0/4.0: copying needs attribution. The extra exclusion clause of MITNC may conflict with "no further restrictions". Copy facts only.
- CC-BY-SA, CC-BY-NC-SA, GPL: copying is **not** compatible. MITNC adds a restriction, and these licences forbid that. NC also forbids sale, which MITNC allows. Copy facts only (a dimension, a count), never the file, the drawing or the record set.
- No licence file: all rights reserved. Do not copy.
- A measured number is a fact. We take the number from the reference, then draw our own SVG.

## Table

| # | Project | Holds | Licence (file read) | Parts relevant to us | View and quality | Bay position, size, order? | Copy OK? | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 | [NetBox devicetype-library](https://github.com/netbox-community/devicetype-library) | YAML per device (ports, power, module bays), front/rear elevation photos | CC0-1.0 (`LICENSE.txt`) | 2,244 device YAML in the tree; 3,150 or so elevation images (about 2,656 PNG, 455 JPG, 40 JPEG, 2 WebP). Only 21 of the Dell, HPE, Supermicro, Synology and QNAP files name drive bays (Disk N / Bay N). | Raster front and rear photos. Not a drawing. | No. `module-bays` has name and label only: no x/y, no size, no grid. u_height only. Synology DS1522+ lists LAN, eSATA, PCIe slot, no drive bays. | YAML: yes (CC0). Images: CC0 label, but image origin is unclear (vendor photos). Do not copy. | Use as a measuring reference (front photo straight-on) and as a model-name list. |
| 2 | [Nautobot devicetype-library](https://github.com/nautobot/devicetype-library) | Fork of the NetBox library, same format | CC0-1.0 (`LICENSE.txt`) | 3,149 device-types entries, 522 elevation-images entries | Same as 1 | Same as 1 | YAML yes | Nothing new. Use NetBox. |
| 3 | [Rackula](https://github.com/RackulaLives/Rackula) | Rack layout designer. Uses the NetBox library. Starter library of 68 generic devices (1U-4U server). | MIT (`LICENSE`) | Generic 1U-4U only. 25 brand packs (Dell, HPE, Lenovo, Apple, ...) in `src/lib/data/brandPacks/*.ts` | Rack elevation only. No chassis interior. | No drive bays | Code: yes (MIT). Device images come from vastoholic/draw-io (see 5). | Inspiration for the rack view. Nothing for drive positions. |
| 4 | [TrueNAS webui](https://github.com/truenas/webui) | SVG chassis drawings of iXsystems hardware: 38 files in `src/assets/images/new-hardware/` (MINI-3E, MINI-3X, MINI-XL+, MINI-R, R10/R20/R20A/R20B/R30/R40/R50*/R60, M, F, H, V, X series, ES12/ES24*/ES60*/ES102*). Each drive slot is a group `DRIVE_CAGE_<n>`, numbered from 1. Rear numbers continue after the front. Rule in `ADDING_NEW_MODELS.md`. | GPL-3.0 (`LICENSE`). Product art is iXsystems trademark and design. | 38 SVG. MINI-3E (4 cages), MINI-XL+ (9 cages), MINI-R (12), R20 (12), R10 (16). Other MINI (MINI-X, X+) not in this folder. | Front view, flat vector. Rear and top for some. Scale is artwork units (`viewBox`), not mm. | **Yes, best find.** MINI-3E: 4 horizontal trays stacked, numbered 1-4 top to bottom, each 286.06 x 72.72 units. MINI-XL+: 9 cages, 1 is small (217.3 x 33.8), 2-5 and 6-9 are 286.1 x 72.7 in two groups with a gap between 5 and 6. | **No.** GPL-3.0 and trademark art. Copy no path or file. | Use as a measuring reference (counts, order, ratio, grouping). Redraw from the product manual. Files saved in `node_modules/.refs/_libraries/truenas-webui/`. |
| 5 | [vastoholic/draw-io](https://github.com/vastoholic/draw-io) | draw.io shape libraries and SVG of Unifi, AC Infinity, Apple XServe, Time Capsule | **No licence file.** README says "freely shareable to anyone who wishes to use them in any project". | Network and PDU gear. No NAS, no PC. | 1U front faces, `1745 x 172 pt` per 1U | No | Unclear. README is a statement, not a licence. Unifi art is a trademark. | Nothing for us. |
| 6 | [draw.io (jgraph)](https://github.com/jgraph/drawio) | Rack shape palette in `Sidebar-Rack.js`: 32 `mxgraph.rack.dell.*` shapes, 10 general, 3 HPE Aruba | Apache-2.0 for the code. Shape art not separately licensed (not verified). | Dell: PowerEdge 1U/2U/4U, 630, C4140 and others, as generic fronts | 1U front outlines, rack ratio | No | Not verified. | Inspiration only. |
| 7 | Visio stencils: Dell, HPE, Lenovo, Supermicro | VSSX files. Dell and HPE point to third party VisioCafe. Lenovo: [LP1599](https://lenovopress.lenovo.com/lp1599-visio-stencils), updated 2026-04-03, ThinkSystem rack/tower/storage. Supermicro: no public download found (partner portal claimed in a blog, unverified). | No licence text on the Lenovo page (only a trademark line). Dell and HPE: no terms found. | Many fronts, mostly 1U-2U servers | Front, 2D, rack ratio | Not documented | **No.** Vendor art, no licence. | Nothing (do not copy). Maybe look at one stencil to measure a front. |
| 8 | [RackTables](https://github.com/RackTables/racktables) | PHP rack inventory. 114 UI images (GIF/PNG), no hardware drawings | GPL-2.0 | 0 | UI icons | No | No | Nothing. |
| 9 | [olehj/disklocation](https://github.com/olehj/disklocation) (Unraid "Disk Location") | Unraid plugin. A tray map made of groups. Each group has grid columns, grid rows, flow direction and tray direction (`page_layout.php`). | GPL-3.0 (`COPYING`) | A layout model, no hardware data | CSS grid of trays | Model only: rows, columns, flow, direction. No chassis data. | No (GPL) | Inspiration: the group + grid + direction model. Bayview already goes further (real geometry). |
| 10 | [joshmans/unraid-baywatch](https://github.com/joshmans/unraid-baywatch) | Same idea, rewritten in TypeScript. A chassis is a list of physical groups (front cage, rear cage, PCIe carrier). SVG tray skins and quad-NVMe carriers. | MIT (`LICENSE`) | Tray skins as SVG (unofficial recreations of Supermicro, Dell, HP, NetApp trays). 3 stars. | Flat SVG trays | Groups only. No real sizes. | MIT, yes. Skins are "unofficial recreations": design rights unclear. | Inspiration. Closest in purpose to Bayview. Read its `ROADMAP.md` for API gaps. |
| 11 | [theone11/serverlayout_plugin](https://github.com/theone11/serverlayout_plugin), [zziyad/ServerLayout](https://github.com/zziyad/ServerLayout) | Older Unraid 6 plugin (last push 2018-03-09). No licence on the repo. zziyad: unrelated, MIT. | none / MIT | none | none | none | No | Nothing. |
| 12 | [45Drives cockpit-hardware](https://github.com/45Drives/cockpit-hardware) | Cockpit modules: disks, motherboard, fan controller. `45drives-disks/public/img/chassis/*.png` (45 raster chassis photos). `45drives-motherboard/public/img/motherboard/<board>/<board>.json`: 30 boards with hotspots (CPU, DIMM, PCIe, SATA) in pixel x0/y0/width/height over a board photo. The repo `45Drives/cockpit-45drives-hardware` does not exist (404). | GPL-3.0 (`LICENSE`) | 30 boards (Supermicro H11SSL-i, H12SSL-i, ASRock EPC621D8A, Gigabyte B550I and others), 45 chassis | Raster photos. Pixel hotspots, no mm scale. | Boards: yes, slot positions in pixels. Chassis: photos only. I did not find a slot-map file for the drive bays. | No (GPL) | Use as a measuring reference for the 30 boards. Inspiration for hotspot-over-picture. |
| 13 | [cockpit-project/cockpit](https://github.com/cockpit-project/cockpit) | Server admin UI. No chassis or board drawings. | `LICENSES` folder, mixed. Not read per file. | 0 | none | No | n/a | Nothing. |
| 14 | [AnalogJ/scrutiny](https://github.com/AnalogJ/scrutiny) | SMART dashboard. Tree has no chassis, bay or slot files (0 matches). | MIT (`LICENSE`) | 0 | none | No | n/a | Nothing for drawings. Possible data source for health only. |
| 15 | [docyx/pc-part-dataset](https://github.com/docyx/pc-part-dataset) | Scrape of PCPartPicker, 66,778 parts, snapshot 2025-07-23. CSV/JSON. | MIT (`LICENSE`, 2021-2025 Doc Oliver). The scrape source is not his to license. | 6,626 cases, 4,973 motherboards, 1,413 CPUs, plus memory and storage files. Case fields: name, price, type, color, psu, side_panel, external_volume, `internal_35_bays`. Board fields: socket, form_factor, max_memory, memory_slots. | Table, no geometry | Count of 3.5" bays only. No 2.5", no layout. Antec P100 = 7, Node 304 = 6 (matches our hardware). | **No for the rows.** PCPartPicker terms were not readable (HTTP 403 on `/user/termsofservice/`), so scraping rights are unverified. The repo's own existence of a scrape does not give us a licence. | Use as a ranking aid only (what is common). Do not copy rows. Facts we check in a manual are ours. |
| 16 | PCPartPicker | The site itself | Terms page returned 403. Not read. | Largest build catalog | n/a | n/a | Unknown. Assume no. | Ranking evidence only. |
| 17 | [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db) | JSON per part by UUID. 3,859 PCCase, 3,706 Motherboard, 4,894 RAM, 3,508 Storage, 3,336 PSU, 792 CPU. Case fields: `internal_3_5_bays`, `internal_2_5_bays`, `dimensions_mm` (depth, width, height), `max_video_card_length`, `expansion_slots`. Board fields: `ports.items[]` (dimm-1.., type, DDR gen), `pcie_slots` (gen, qty, lanes), `m2_slots` (size 2242/2260/2280, key, interface), `storage_devices.sata_6_gb_s`. | **CC BY-NC-SA 4.0** (`LICENSE.txt`, `NOTICE.md`) | Same counts | Table, no geometry | Counts and types, no positions or order | **No.** NC and SA clash with MITNC. Bayview may be sold, and SA forbids the extra exclusion. | Use as a lookup (is the count right, which board has 3 M.2). Copy no record. Do not store a set of its records. |
| 18 | [GetTechAPI/TechAPI](https://github.com/GetTechAPI/TechAPI) | CPU, GPU, chipset, socket specs with source URLs | `LICENSE` = MIT (code). `data/LICENSE.md` = **CC BY-SA 4.0** (data). 86 sockets, 141 standards claimed. | 6,947 CPU files, 733 chipset files. No socket or standard folder found in the `data/` tree of branch `develop`. | JSON, no geometry (14900K record: socket LGA1700 only) | No | Data: no (SA) | Nothing for drawings. |
| 19 | KiCad [footprints](https://gitlab.com/kicad/libraries/kicad-footprints) and [3D](https://gitlab.com/kicad/libraries/kicad-packages3D) | Footprint files (15,539 in tree). GitHub mirrors are archived (2021). The live repo is on GitLab. Connector_PCBEdge has the card-edge outline of PCIe x1/x4/x8/x16, PCIe Mini, M.2 (many sizes and keys), SODIMM-200, SODIMM-260 socket. | CC-BY-SA 4.0 with an exception for designs that use the data (`LICENSE.md`). The exception does not apply to redistributing a collection. | PCIe 4, M.2 about 20, SO-DIMM 3. **No** DDR3/DDR4/DDR5 full-size DIMM. **No** PCIe female slot. **No** CPU sockets (only LGA chip packages). 3D library: no DIMM, PCIe or M.2 model. | Top outline in mm, from the footprint's Edge.Cuts, F.Fab and F.CrtYd | Pad pitch and edge outline, measured | Numbers: yes (facts from standards). Files: no (SA). | **Use as a measuring reference.** Files saved in `node_modules/.refs/_libraries/kicad-footprints/`. |
| 20 | [FreeCAD-library](https://github.com/FreeCAD/FreeCAD-library) | 11,154 tree entries. `Computing/Storage/HDD`: two drives (STEP, STL, FCStd). Raspberry Pi 4B STEP. No DIMM, PCIe, M.2 or motherboard. | CC-BY-3.0 for all content (`LICENSE-Assets`). Code is separate (`LICENSE-Code`). | 2 drives, 1 SBC | 3D, any view | Drive size only | Attribution needed. Use numbers only. | Use as a measuring reference. Bounding boxes in the next section. Files in `node_modules/.refs/_libraries/freecad-library/`. |
| 21 | GrabCAD | Not opened (login and terms wall). Models are under the GrabCAD licence, per model. | not read | Unknown | 3D | Unknown | Assume no | Not checked. |
| 22 | Home Assistant / Grafana hardware panels | Found [42bios/ha-rack-display](https://github.com/42bios/ha-rack-display) (GPL-3.0, 1 star, rack view). No Grafana panel found that draws drive bays. | GPL-3.0 | 0 | Rack elevation | No | No | Inspiration at most. |
| 23 | Other GitHub finds | [Rackarr](https://github.com/Rackarr/Rackarr) (MIT, 306 stars, rack designer). [itAlex240/rack-architect-mcp](https://github.com/itAlex240/rack-architect-mcp) (MIT, 10-inch rack parts "in millimeter precision"). [aiden0rchad/homelab-atlas](https://github.com/aiden0rchad/homelab-atlas) (MIT). [kisst/stackable-disk-bay](https://github.com/kisst/stackable-disk-bay) (MIT, OpenSCAD 3.5" bay, 1 star). [danieltucker/BayWatch](https://github.com/danieltucker/BayWatch) (no licence). Searches `topic:pc-builder`, `topic:homelab`, `topic:server-rack`, `topic:drive-bay` gave nothing with chassis geometry. | MIT / none | 0 geometry | n/a | No | MIT ones yes, but empty of data | Inspiration only. |

## What the sources could not give

- No project gives a drive-bay position in mm for a PC case, a NAS or a rack server.
- No project gives DDR3/DDR4/DDR5 DIMM slot or module outlines, PCIe slot bodies or CPU socket bodies as measured drawings.
- Only counts exist (NetBox: few; BuildCores and PCPartPicker: counts per type). Positions come from manuals, as in the brief.

## Numbers for the drawing step

### KiCad Connector_PCBEdge (mm, from Edge.Cuts unless noted)

These are **card-edge** outlines (the module side). They are not the female slot on a board.

| Item | Width (along edge) x depth | Pad pitch / count | Source file |
|---|---|---|---|
| PCIe x1 edge | 20.30 x 8.40 | 1.00 mm between pad columns, 36 pads | `BUS_PCIexpress_x1` |
| PCIe x4 edge | 34.30 x 8.40 | 64 pads | `BUS_PCIexpress_x4` |
| PCIe x8 edge | 51.30 x 8.40 | 98 pads | `BUS_PCIexpress_x8` |
| PCIe x16 edge | 84.30 x 8.40 | 164 pads | `BUS_PCIexpress_x16` |
| Mini PCIe full / half (F.Fab) | 32.60 x 57.05 / 32.60 x 32.90 | 56 pads, 29.30 mm pad span | `BUS_PCI_Express_Mini_Full/Half` |
| M.2 2230, key M/E | 22.00 x 30.00 | 67 pads, x +/-9.25 | `M.2_2230-xx-M/E` |
| M.2 2242 key M | 22.00 x 42.00 | same | `M.2_2242-xx-M` |
| M.2 2260 key M | 22.00 x 60.00 | same | `M.2_2260-xx-M` |
| M.2 2280 key M and B | 22.00 x 80.00 | same | `M.2_2280-xx-M/B` |
| M.2 22110 key M | 22.00 x 110.00 | same | `M.2_22110-xx-M` |
| SO-DIMM 200 (DDR/DDR2, 1.8 V) | 67.60 x 36.30 incl. edge area (outline -2.15..65.45 along the edge) | 200 pads, 63.30 mm span | `SODIMM-200_1.8V_Card_edge` |
| SO-DIMM 260 DDR4 socket (F.Fab) | 36.50 x 79.00 | 264 pads | `SODIMM-260_DDR4_H4.0-5.2_OrientationStd_Socket` |

Cross-check: the PCIe widths 20.3 / 34.3 / 51.3 / 84.3 mm equal the "board connector total" in [Wikipedia, PCI Express](https://en.wikipedia.org/wiki/PCI_Express). The same page gives the **slot** totals: x1 25 mm, x4 39 mm, x8 56 mm, x16 89 mm. It gives card heights: full height 111.15 mm, low profile 68.90 mm, full length 312.00 mm. A secondary source: confirm against the PCI-SIG CEM spec before use.

### Memory modules ([Wikipedia, DIMM](https://en.wikipedia.org/wiki/DIMM), secondary source; JEDEC not read)

| Module | Length | Height nominal / max | Pins |
|---|---|---|---|
| DDR3 DIMM | 133.35 | 30.00 / 30.50 | 240 |
| DDR4 DIMM | 133.35 | 31.25 / 31.40 | 288 |
| DDR5 DIMM | 133.35 | 31.25 / 31.40 | 288 |
| DDR4 SO-DIMM | 67.6 | 30.00 +/- 0.15 | 260 |
| DDR5 SO-DIMM | 67.6 | 30.00 +/- 0.15 | 262 |
| DDR3 SO-DIMM | 67.6 | not given | 204 |
| VLP DDR3/DDR4 DIMM | 133.35 | 18.75 / 18.90 | n/a |

Notch positions: not found in mm. Take them from a JEDEC drawing or from a measured photo of the board slot. The slot itself (length, latch size) is not given by any source above. Measure it on the board manual page.

### CPU sockets ([Wikipedia](https://en.wikipedia.org/wiki/LGA_1700) pages for each socket, secondary source)

| Socket | Package (mm) | Contacts | Cooler holes (mm) |
|---|---|---|---|
| LGA 1700 | 37.5 x 45 | 1700 | 78 x 78 |
| LGA 1151 | 37.5 x 37.5 | 1151 | 75 x 75 |
| AM4 | 40 x 40 | 1331 | 54 x 90 (older sockets 48 x 96) |
| AM5 | 40 x 40 | 1718 | 54 x 90 |

These are package and hole sizes. The socket body (retention frame, lever) is not given. Measure it from the board manual photo. No KiCad file draws an LGA or AM socket body.

### Drives (FreeCAD-library STL bounding boxes, mm)

| Drive | X x Y x Z |
|---|---|
| 3.5" SATA HDD | 102.0 x 147.0 x 26.1 |
| 2.5" 7 mm SATA | 100.45 x 69.85 x 7.0 |

### TrueNAS drive-cage layout (artwork units, not mm)

| Model | viewBox | Cages | Cage size | Order |
|---|---|---|---|---|
| MINI-3E | 595.53 x 680.56 | 4 | 286.06 x 72.72 | 1-4 top to bottom, pitch about 80 units |
| MINI-XL+ | 609.8 x 1074.6 | 9 | cage 1: 217.3 x 33.8; cages 2-9: 286.1 x 72.7 | 1 on top, 2-5 in a group, gap, 6-9 in a group; pitch about 78.7 units |
| MINI-R | 1424.54 x 259.59 | 12 | not measured | not measured |
| R20 | 1366.9 x 250.4 | 12 | not measured | not measured |

Do not copy these as mm. Use them for "how many, in which order, which grouping" and check against the iXsystems manual.

## Downloaded files (gitignored, `node_modules/.refs/_libraries/`)

- `truenas-webui/`: `mini-3e-front.svg`, `mini-3xl-plus-front.svg`, `mini-r-front.svg`, `r10-front.svg`, `r20-front.svg`, `LICENSE` (GPL-3.0). Measure only.
- `kicad-footprints/`: 15 `.kicad_mod` files (listed in the table) and `LICENSE.md`. Taken from kicad-footprints commit `316c06e03897e987a76d308cdf97ebc3860f3bf6`.
- `freecad-library/`: two STL drives and `LICENSE-Assets` (CC-BY-3.0).

## Sources I could not read

- PCPartPicker terms of service: HTTP 403.
- Dell, HPE, Supermicro Visio stencil downloads: search results only. No stencil file opened. Terms not read.
- GrabCAD: not opened.
- JEDEC and PCI-SIG standards: not opened (paywall or login). Wikipedia numbers are secondary.
- Cockpit per-file licences: not read.
- Reddit, STH, forums: not needed for this task.

## Sources

- NetBox library: https://github.com/netbox-community/devicetype-library (LICENSE.txt, README.md, tree)
- Nautobot library: https://github.com/nautobot/devicetype-library
- Rackula: https://github.com/RackulaLives/Rackula (LICENSE, ACKNOWLEDGEMENTS.md)
- vastoholic draw-io: https://github.com/vastoholic/draw-io (README.md)
- draw.io: https://github.com/jgraph/drawio (`src/main/webapp/js/diagramly/sidebar/Sidebar-Rack.js`)
- TrueNAS webui: https://github.com/truenas/webui (`src/assets/images/new-hardware/`, `ADDING_NEW_MODELS.md`)
- 45Drives: https://github.com/45Drives/cockpit-hardware
- Disk Location: https://github.com/olehj/disklocation
- Bay Watch: https://github.com/joshmans/unraid-baywatch
- Server Layout: https://github.com/theone11/serverlayout_plugin
- RackTables: https://github.com/RackTables/racktables
- Scrutiny: https://github.com/AnalogJ/scrutiny
- docyx dataset: https://github.com/docyx/pc-part-dataset (`API.md`, `data/csv/case.csv`)
- BuildCores OpenDB: https://github.com/buildcores/buildcores-open-db (`LICENSE.txt`, `NOTICE.md`, `open-db/PCCase`, `open-db/Motherboard`)
- TechAPI: https://github.com/GetTechAPI/TechAPI (`data/LICENSE.md`)
- KiCad: https://gitlab.com/kicad/libraries/kicad-footprints, https://gitlab.com/kicad/libraries/kicad-packages3D
- FreeCAD library: https://github.com/FreeCAD/FreeCAD-library
- Lenovo stencils: https://lenovopress.lenovo.com/lp1599-visio-stencils
- Wikipedia: [DIMM](https://en.wikipedia.org/wiki/DIMM), [PCI Express](https://en.wikipedia.org/wiki/PCI_Express), [LGA 1700](https://en.wikipedia.org/wiki/LGA_1700), [LGA 1151](https://en.wikipedia.org/wiki/LGA_1151), [Socket AM4](https://en.wikipedia.org/wiki/Socket_AM4), [Socket AM5](https://en.wikipedia.org/wiki/Socket_AM5)
