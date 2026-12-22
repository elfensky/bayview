# Bayframe

Build a physical map of a PC or NAS from reusable case, motherboard and expansion card drawings. Each part has a JSON profile and an SVG view. The catalog contains no machine inventory.

![Four M.2 positions on the Hyper card](hardware/asus-hyper-m2-x16-v2/view.svg)

## Hardware library

- [Sliger CX4150a](hardware/sliger-cx4150a) · top view and ATX mounting area
- [Gigabyte X399 AORUS PRO](hardware/gigabyte-x399-aorus-pro) · five PCIe connectors and three M.2 sockets
- [ASUS Hyper M.2 X16 V2](hardware/asus-hyper-m2-x16-v2) · four M.2 positions

The diagrams are approximate. Confirm physical labels and drive serials before removing hardware. A profile describes possible positions. It cannot determine which socket holds a particular drive.

## Contribute a part

1. Copy a folder of the same kind under [hardware](hardware). Use a unique lowercase ID with hyphens.
2. Draw an original SVG with the origin at the top left. Use the SVG viewBox coordinates in the profile.
3. Add the ID, kind and display name to [the catalog](hardware/index.json). Keep socket IDs stable across revisions.
4. Open a pull request with the model, revision and references. Include only artwork and data you have the right to publish.

Exclude hostnames, serial numbers, WWNs, user configurations, credentials and live telemetry. Keep SVGs self-contained. Do not include scripts, links, event handlers or embedded HTML.

## Sources and licence

The original drawings use the [Sliger case dimensions](https://www.sliger.com/products/rackmount/4u/cx4150a/) and [Gigabyte manual, page 7](https://download.gigabyte.com/FileList/Manual/mb_manual_x399-aorus-pro_1001_e.pdf). Product names identify the hardware. This project is independent of the manufacturers and TrueNAS.

Bayframe is source-available under [MIT + NO CLAUDE (MITNC-1.0)](LICENSE). The licence excludes Anthropic and related parties as defined in the text.
