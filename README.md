# Bayview

[![Install userscript with Violentmonkey](docs/install.svg)](https://raw.githubusercontent.com/elfensky/bayview/main/truenas-enclosure-map.user.js)

See each drive in its physical socket on the TrueNAS SCALE **Storage** page. A healthy drive is green. A drive with an alert is orange. A failed drive is red and pulses. The **Dashboard** shows the case and its cards beside the TrueNAS widgets. Open **Bayview** from the sidebar for the full system.

## Install

1. Install [Violentmonkey](https://violentmonkey.github.io/get-it/), an open-source userscript manager. If Chrome or Edge asks, allow user scripts in the details of the extension.
2. [Install Bayview](https://raw.githubusercontent.com/elfensky/bayview/main/truenas-enclosure-map.user.js) and confirm in Violentmonkey.
3. Reload your TrueNAS HTTPS page under `/ui/`. Select **Bayview** below **Storage** in the sidebar.

**Moving from Tampermonkey:** the layout does not move with the script. In the configurator, select **Include serials** and download the JSON. Disable the script in Tampermonkey and install it in Violentmonkey. Reload the NAS page, open the configurator, then select **Import JSON**. Do this for each NAS address.

The collapsed sidebar shows a server icon. Hover over it to see **Bayview**. If the sidebar is hidden, use the button in the lower right.

## See drive health on the Storage page

Open **Storage**. The Bayview panel is below the page title. It shows each part that holds drives.

| Colour | Meaning |
| --- | --- |
| Green | The pool reports the drive as online, a spare or in use, without errors |
| Orange | TrueNAS lists an alert for this drive, also after you dismiss it, such as a SMART or temperature alert |
| Red | The drive is degraded, faulted, offline, removed or missing, or it has read, write or checksum errors |
| Blue | The drive is not in a pool |
| Grey | There is no current reading, or a USB stick or the virtual disk of a KVM is not connected |

1. Select **Set up hardware** if you have no saved layout.
2. Select an empty socket. Select the serial from the drive label.
3. Select a drive for its pool, temperature, errors, cable, model and serial. **Open disk report** shows its TrueNAS report.

A drive without a socket stays below the drawing and keeps its colour. USB disks have their own group there. The panel uses the same assignments as the configurator. It reads new values about every ten seconds while the Storage page is open.

A drive is orange only if TrueNAS raises an alert with its serial. Bayview does not run SMART tests. If your account cannot read alerts, the panel says so.

### KVM card

A KVM such as the NanoKVM PCIe can share its memory card with the NAS as a USB disk. TrueNAS shows it as a normal disk, for example `sda` with the model `USB_Mass_Storage`.

1. Select **Edit hardware** or **Set up hardware**. In the step **Cards**, add the KVM to its PCIe slot.
2. Select the KVM in the drawing. The whole card is one position.
3. Select the USB disk that disappears when you turn off the virtual disk in the KVM.

Do not add this disk to a pool. If you turn it off in the KVM, its position becomes grey and does not count as a problem. A NanoKVM can report the general serial `0123456789ABCDEF`. If two disks have the same serial, Bayview cannot tell them apart and does not assign them.

TrueNAS does not tell which disk belongs to a KVM, so Bayview does not guess. Some USB enclosures report another connection type. Their drives then stay in the group for normal drives.

### USB sticks

A listed motherboard has a view of its rear ports. A listed case has a view of its front ports.

1. Select **Rear USB** or **Front USB** in the drawing. The ports have numbers.
2. Select the port with the stick. Select the USB disk. Compare the model and size.

The stick then shows at the edge of the case. Select it to open the view with its port. In the main drawing, sticks in ports above each other stand side by side. The port view shows the exact port.

If you pull out a stick, its position becomes grey and does not count as a problem. A stick in a pool becomes red if the pool misses it. TrueNAS does not tell the port. If you move a stick, change its position in Bayview. Unlisted cases and motherboards have no USB ports.

## See the whole system on the Dashboard

Open **Dashboard**. Bayview is the first tile between the TrueNAS widgets and has their size. It shows the case with the board, the cards and the drives in their sockets. TrueNAS keeps its own widget list, so you cannot move this tile or remove it with **Configure**.

Select **Case**, **Board**, **Card** or **KVM** for another drawing. Two cards of the same type have their slot in the name. **Board** is there only if the case drawing shows the front. Drives have the same colours as on the Storage page.

- Blue memory and CPU marks mean "found". TrueNAS gives no health reading for them, so they are never green.
- The memory size is the size that the system can use. It is a little less than the installed modules.
- The outline of a card has the colour of its worst drive. Select the card to see its side view.
- A card without drives, such as a graphics card or an HBA, has a grey outline. Bayview has no reading for it.
- The strip of a card shows the slot, not the real size of the card.

If a drive has a problem, the tile names it and opens the drawing with the worst one. If you selected another drawing, that one stays open and ⚠ marks the button of the drawing with the problem. The list also names drives without a socket. Select a part for its details and its TrueNAS report. **Back to overview** closes the details. The drawing also has signs: ⚠ for a problem or a warning, ? for no reading, and – for a drive outside a pool or a USB device that is not connected.

A USB disk outside a pool, such as an installer stick or the virtual disk of a KVM, does not count in the title. To place a drive, use the Storage page or the configurator.

## View your system

Bayview opens a read-only page in the TrueNAS content area. Select a hardware item for socket counts. Select a socket or drive for its identity, capacity, pool and available statistics. Only exact serial matches connect a report or selected VDEV to a drive. The report list also shows charts without usable serials.

Select **Configurator** to set up hardware, assign drives or import a backup. Close the configurator to see your changes. Select **Back to TrueNAS**, press **Esc** or choose another sidebar destination to leave Bayview. The page uses the current TrueNAS URL and keeps the original page in place.

The launcher and page readers were tested on TrueNAS SCALE 25.10.8, and the Storage and Dashboard panels on 25.10.10, with temporary in-memory storage. The configurator was tested on 25.10.10 in the same way. Violentmonkey installation and persistence across browser restarts remain unverified. The URL pattern covers HTTPS hosts under `/ui/` because NAS names vary. Restrict it to your NAS in Violentmonkey if desired. The launcher checks for TrueNAS page elements. Violentmonkey handles updates.

## Configure hardware

The configurator has five steps. It works on a desktop and on a phone. The drawing follows each choice.

1. **Case.** Search for your case and select it. Select **Unlisted case** if it is not in the list.
2. **Motherboard.** The list has only the boards that fit in the case. Select your board to see its processor socket, memory slots, PCIe slots, M.2 sockets, SATA ports and USB ports. Select a line to see it in the drawing. The list shows only what the catalog knows. A complete system, such as a NUC or a NAS with a fixed board, selects its own board.
3. **Cards.** Select **Add card** at a PCIe slot, or select the slot in the drawing. Select a graphics card, an HBA, a network card, a card with M.2 sockets, a KVM or another card. You can give another card a name of your own.
4. **Drives.** Select a drive, then its place in the drawing or in the list. A drive goes in a tray, an M.2 socket on the board or an M.2 socket on a card. A USB disk goes in a USB port or in the KVM. For a drive in the case, you can also select the port at the other end of its cable: a SATA port of the motherboard or a port of an HBA. This step is only on the NAS.
5. **Check.** Compare the parts with your machine. Select **Change** to go back to a part. Select **Save layout**.

Bayview suggests the case and the board if TrueNAS reports a name that is in the catalog. Compare the suggestion with your hardware. The website cannot see your NAS, so it suggests nothing.

The numbers of lanes are electrical. A long slot can have few lanes, so a general card fits in each slot and shows a note. An exact model needs the number of lanes in its profile. Verify card clearance and PCIe bifurcation separately.

Choose the unlisted motherboard with the size of your board to map only the drive trays of a listed case. With **Unlisted case**, you can also select a board with up to eight numbered positions. Assign your own numbers and keep them consistent for that NAS.

In the step **Check**, select a free position in the drawing to mark it as used if you do not know its drive.

If you change the case, the drives on the board keep their places. If you change the board, the drives in the case keep theirs. If you remove a card, its drives lose their places and cables. Bayview asks first. Nothing changes on the NAS or in the saved layout until you select **Save layout**.

Bayview opens your saved layout first. The website stores one layout per browser origin. The NAS script keeps its own layout for each NAS origin. Use **Import JSON** to transfer a layout. Version 0.11.0 reads older layouts, assignments and files. It saves them in a new format that older versions cannot read.

## Back up and restore

In the step **Check**, select **Download JSON** for one file with the case, the board, the cards with their slots and the positions that you marked as used. **Include serials** is off by default. It resets after each download.

To back up the drives, select **Include serials** before downloading. The same file then has the place and the cable of each drive. Keep this file private. The serials are plain text. Reports, temperatures and drives without a place stay out of both exports.

Select **Import JSON** on the destination NAS. For a file without serials, Bayview shows the layout. Select **Save layout** to keep it. The drives that Bayview already knows for this case and board keep their places. For a file with serials, confirm the replacement of all places and cables for the imported hardware. Cancel to leave everything unchanged. Verify the physical labels before servicing any drive.

Use Violentmonkey 2.19.1 or later. The public configurator accepts only files without serials.

## Monitor drives

The Bayview page collects its readings from the TrueNAS pages you visit. The panels on the Storage page and the Dashboard do not need these steps.

1. Visit **Storage → Disks**. Show Name, Serial, Disk Size and Pool. Model is optional. Clear filters and expand the list.
2. Visit **Storage** for pool health and aggregate temperatures. Expand **View VDEVs** for device status and ZFS errors. Select a device for details. Bayview shows excerpts in page order.
3. Visit **Reporting → Disk** for interval statistics. Read Max, Mean and Min with the displayed range and units. These values describe the interval. They do not measure current activity.

The script checks rendered TrueNAS pages every two seconds. Bayview pauses collection while the overview covers the source. Each source shows the latest visible subset in this tab. Selected VDEV error counts remain available per serial. The timestamp records when the observation changed. Unchanged observations become stale after five minutes. Reloading or signing out clears observations. Revisit the source to collect them again.

A filter, pagination, a collapsed row or an unsupported page can hide data. Absence does not indicate drive loss or failure. A new device name with the same serial retains the assignment. A different serial requires manual verification. Bayview never matches reports to sockets by device name.

Violentmonkey stores assignments separately for each HTTPS origin, case and motherboard. Use a distinct origin for each NAS. Accounts in the same browser profile share these local settings. Manual occupancy remains independent. The public configurator has no monitor.

The readers target English TrueNAS SCALE 25.10 pages. Hidden columns, different labels or custom chart markup can leave readings unavailable. Verify the source page and physical drive label before servicing hardware.

## Host the configurator

Serve [web/](web/) as a static HTTPS site with JavaScript MIME types. Serve JSON as application/json. Use a current browser with JSON module support. No API key is required. Only the standalone configurator requests GitHub's public API and raw files. It resolves the current main commit once and retrieves one versioned [catalog](web/catalog.json) with all profiles and drawings at that revision. If GitHub is unavailable or validation fails, the page uses its bundled catalog. The site itself must be available. GitHub receives the network requests. Selections stay in the browser. The website requests the same files for every machine. Download the JSON and import it on the NAS page.

The userscript bundles its own library and contacts no other server. If an import needs newer hardware, update the script.

On the Storage page, on the Dashboard and in the configurator, the script sends five read calls over the connection that TrueNAS already has open: `disk.query`, `pool.query`, `boot.get_state`, `disk.temperatures` and `alert.list`. The Dashboard and the configurator also read `system.info` for memory, CPU and the name of the board, until they have one answer. The script opens no connection of its own, changes nothing on the NAS and does not store the answers. It does not use the TrueNAS session token or request NAS credentials. For this, it needs the userscript permission `unsafeWindow`.

If you installed version 0.1.0, export your layout before updating. If your userscript manager lists both names, disable the old script and import the layout into Bayview.

## How it works

Build a physical map of a PC or NAS from reusable case, motherboard and expansion card drawings. Each part has a JSON profile and an SVG view. The catalog contains no machine inventory.

![Four M.2 positions on the Hyper card](hardware/asus-hyper-m2-x16-v2/view.svg)

## Hardware library

The configurator lists every part. [The catalog](hardware/index.json) has the same list with the ID of each part, and each part has a folder under [hardware](hardware).

- **Desktop cases**: Fractal Design, NZXT, Corsair, Lian Li, Cooler Master, Phanteks, Antec, be quiet!, ASUS and Thermaltake
- **NAS chassis**: Jonsbo N2 to N6, SilverStone DS380 and CS38x, U-NAS, 45HomeLab, and the complete systems of UGREEN, TerraMaster, QNAP, ASUSTOR, AOOSTAR and ZimaCube
- **Rack cases and servers**: Supermicro, Rosewill, Norco, Inter-Tech, Sliger, Dell PowerEdge, HPE ProLiant, Lenovo System x, and the NetApp DS4246 and Dell MD1200 shelves
- **Small and used systems**: Intel NUC, Raspberry Pi, ROCK 5B+, ODROID-H4, ZimaBoard, Protectli, Minisforum, Dell OptiPlex, HP EliteDesk, HPE MicroServer and Lenovo ThinkCentre
- **Motherboards**: consumer boards of ASUS, ASRock, Gigabyte and MSI, and server boards of Supermicro, ASRock Rack and Gigabyte
- **Cards**: a general graphics card, HBA, network card and other card, [ASUS Hyper M.2 X16 V2](hardware/asus-hyper-m2-x16-v2) and [Sipeed NanoKVM PCIe](hardware/sipeed-nanokvm-pcie)
- **Sockets**: CPU, memory, PCIe and M.2. They are drawings for reference. The configurator does not show them.

[The plan](.planning/parts-catalog/PLAN.md) tells how the parts were selected and what is missing.

The diagrams are approximate. Confirm physical labels and drive serials before removing hardware. A profile describes possible positions. It cannot determine which socket holds a particular drive.

## Contribute a part

1. Copy a folder of the same kind under [hardware](hardware). Use a unique lowercase ID with hyphens.
2. Draw an original SVG with the origin at the top left. Follow the drawing rules below. Use the SVG viewBox coordinates in the profile.
3. Add the ID, kind and display name to [the catalog](hardware/index.json). Keep socket IDs stable across revisions. A case can list drive trays as sockets. For a part with sockets, set `drive` to the width and height of one drive in SVG units. Set `turned` to true for a tower side view with the rear on the left. A `kvm` part has one socket with the ID `KVM`. Set `installed` to its width and length in the PCIe slot, in mm. A board can have `cpu`, one rectangle, and `memory`, a list of rectangles, each as `[x, y, width, height]` in SVG units. The Dashboard marks these places. A board can also have `socket`, the name of its processor socket, `memorySlots` with a `count` and an optional `type`, and `sata` with a `count` and an optional `area`. The configurator lists them. A test compares `socket` and `memorySlots` with the drawing. A `card` part has `lanes`, a `short` name and, for an HBA, the number of `ports`. It has no sockets for drives.

   Use one SVG unit per mm for a board and for a case that shows its board. Set `mount` to the place of the board in the case. Leave `mount` out if the drawing shows the front of the case. Then the board has its own view. A socket can have its own `drive` if its size differs.

   A complete system is a `case` without `mount`. Set `formFactors` to `["built-in"]` if all its drives are in the case drawing. Otherwise add a board with the ID `<system>-board`, and use the ID of the system as the form factor of both. The app then selects this board. A part of the kind `socket` is a drawing for reference.

   Name a socket after the label on the hardware, such as `M2_1` on a board. For drive bays, use `Tray-1` for a numbered bay, `R1C1` for a row and column, `SSD-1` for a 2.5 inch place and `Rear-1` for a bay at the rear.

   A board or case can have a `panel` with USB ports. Draw it in `panel.svg` with three units per mm. Set `side` to `Rear` for a board or `Front` for a case. Start each socket ID with `Rear-USB-` or `Front-USB-`. Set `along` to the place of the port in the main view: `x`, or `y` for the front of a turned case. Set `upright` to true for vertical ports.
4. Run `node rules.mjs hardware/<id>` to check the drawing rules. Run `node build.mjs` and `npm test` with Node 26. Include the regenerated userscript and web catalog.
5. Open a pull request with the model, revision and references. Include only artwork and data you have the right to publish.

Exclude hostnames, serial numbers, WWNs, user configurations, credentials and live telemetry. Keep SVGs self-contained. Do not include scripts, links, event handlers or embedded HTML.

### Drawing rules

1. Draw a flat, true top or side view, and a true front or rear view for a panel. Use a front view for a case if its drives are behind the front panel. If drives are on two sides, draw two true views next to each other and name each view. Show only what is visible from that side. One exception: storage behind the board gets a dashed outline.
2. Take each position, size and count from an official drawing or a measured photo. Name the source in the pull request and in [the source list](.planning/parts-catalog/sources.json). If there is no source, leave the object out.
3. Keep a detail only if it answers "what is this?" or "which way round?" and no label already does.
4. Give each object one detail and repeat it on identical objects. Examples are fan blades, memory clips and the slots in a cable bar.
5. Each drawing may have one flourish that fails rule 3, such as four plain corner screws on a case.
6. Make marks and the gaps between them at least 3 units wide. Make text at least 8 units high.
7. Use flat greys without gradients or mesh. Inside the outline, only text and drive positions are brighter than `#6d7579`. Use muted gold only for the edge connector of a card.
8. Use fill `#3d4a51` with outline `#93a1a8` only for drive positions. Show the socket end and the screw end of an M.2 position, and the handles of a tray.

Check the drawing in the configurator at phone width. The [design review](.planning/2026-12-22-drawing-guidelines-council.md) gives the reasons.

## Sources and licence

[The source list](.planning/parts-catalog/sources.json) names the official drawing or photo for each part, except the first five. The project contains no copy of these files. The first five drawings use the [Sliger case dimensions](https://www.sliger.com/products/rackmount/4u/cx4150a/) and the top view in its user guide, the [Antec P100 dimensions](https://antec.com/product/case/p100) with its [interior layout](https://www.techpowerup.com/review/antec-p100/4.html), and [Gigabyte manual, page 7](https://download.gigabyte.com/FileList/Manual/mb_manual_x399-aorus-pro_1001_e.pdf). The rear ports use page 21 of that manual. The front ports use the [Sliger user guide](https://sliger-part-documents.s3.amazonaws.com/document-batches/1247b65a-b0e1-4eaa-9f9c-c899539e5bc4/30/CX4150a-en-v1.2.pdf) and an [Antec product photo](https://antec.com/images/product-gallery-p110-8.jpg). The NanoKVM drawing uses the [Sipeed size table](https://wiki.sipeed.com/hardware/en/kvm/NanoKVM_PCIe/introduction.html), its [front photo](https://wiki.sipeed.com/hardware/assets/NanoKVM/unbox/PCIe_new_interface.jpg) and a product photo of the rear side. Product names identify the hardware. This project is independent of the manufacturers and TrueNAS.

Bayview is source-available under [MIT + NO CLAUDE (MITNC-1.0)](LICENSE). The licence excludes Anthropic and related parties as defined in the text.
