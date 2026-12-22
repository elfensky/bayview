# Bayview

[![Install userscript with Tampermonkey](docs/install.svg)](https://raw.githubusercontent.com/elfensky/bayview/main/truenas-enclosure-map.user.js)

Add a **Bayview** button to the TrueNAS SCALE web interface. Select hardware, mark occupied M.2 sockets and keep one layout per NAS. This is a manual map. It does not read drive health, serials or activity.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) and enable userscripts in your browser.
2. [Install Bayview](https://raw.githubusercontent.com/elfensky/bayview/main/truenas-enclosure-map.user.js) and confirm in Tampermonkey.
3. Reload your TrueNAS HTTPS page under `/ui/`. Select **Bayview** in the lower right.

The script targets the TrueNAS 25.10 web UI. The release has been tested with a simulated page, not a live appliance. The URL pattern covers HTTPS hosts under `/ui/` because NAS names vary. Restrict it to your NAS in Tampermonkey if desired. The launcher checks for TrueNAS page elements. Tampermonkey handles updates.

Select **Case**, **Board** or **Card**. Blue markers indicate manually selected positions. **Focus** dims the drawing. **Download JSON** exports the selected parts, PCIe slot and occupied socket IDs. **Import JSON** replaces this browser's map for the current origin. The default card and slot are examples. Verify card clearance and PCIe bifurcation separately.

## Host the configurator

Serve [web/](web/) as a static HTTPS site with JavaScript MIME types. No build or API key is required. Only the standalone configurator requests GitHub's public API and raw files. It resolves the current main commit once and retrieves the catalog, profiles and SVGs at that revision. GitHub receives the network requests. Selections stay in the browser. Download the JSON and import it on the NAS page.

The userscript bundles its own library and makes no network requests. If an import needs newer hardware, update the script. It does not use a TrueNAS session token or request NAS credentials.

If you installed version 0.1.0, export your layout before updating. If Tampermonkey lists both names, disable the old script and import the layout into Bayview.

## How it works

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
4. Run `node build.mjs` and `npm test` with Node 26. Include the regenerated userscript.
5. Open a pull request with the model, revision and references. Include only artwork and data you have the right to publish.

Exclude hostnames, serial numbers, WWNs, user configurations, credentials and live telemetry. Keep SVGs self-contained. Do not include scripts, links, event handlers or embedded HTML.

## Sources and licence

The original drawings use the [Sliger case dimensions](https://www.sliger.com/products/rackmount/4u/cx4150a/) and [Gigabyte manual, page 7](https://download.gigabyte.com/FileList/Manual/mb_manual_x399-aorus-pro_1001_e.pdf). Product names identify the hardware. This project is independent of the manufacturers and TrueNAS.

Bayview is source-available under [MIT + NO CLAUDE (MITNC-1.0)](LICENSE). The licence excludes Anthropic and related parties as defined in the text.
