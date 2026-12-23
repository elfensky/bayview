# Use Bayview

[Back to the summary](../README.md)

## Find Bayview

Select **Bayview** below **Storage** in the sidebar. The collapsed sidebar shows a server icon. Hover over it to see **Bayview**. If the sidebar is hidden, use the button in the lower right. The page must be an HTTPS page under `/ui/`.

## Userscript managers

Use Violentmonkey 2.19.1 or later. It is open source. Tampermonkey has the same functions, but it is proprietary. Each manager opens its own install page for the install button. If you have more than one, enable Bayview in only one of them.

Greasemonkey 4 does not have the functions with which Bayview stores a layout (`GM_getValue`, `GM_setValue` and `GM_setValues`), so Bayview does not start there.

### Move from Tampermonkey

The layout does not move with the script. Do these steps for each NAS address.

1. In the configurator, select **Include serials** and download the JSON.
2. Disable the script in Tampermonkey. Install it in Violentmonkey.
3. Reload the NAS page. Open the configurator and select **Import JSON**.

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

The public configurator accepts only files without serials.

## View your system

Bayview opens a read-only page in the TrueNAS content area. Select a hardware item for socket counts. Select a socket or drive for its identity, capacity, pool and available statistics. Only exact serial matches connect a report or selected VDEV to a drive. The report list also shows charts without usable serials.

Select **Configurator** to set up hardware, assign drives or import a backup. Close the configurator to see your changes. Select **Back to TrueNAS**, press **Esc** or choose another sidebar destination to leave Bayview. The page uses the current TrueNAS URL and keeps the original page in place.

The launcher and page readers were tested on TrueNAS SCALE 25.10.8, and the Storage and Dashboard panels on 25.10.10, with temporary in-memory storage. The configurator was tested on 25.10.10 in the same way. Installation in a userscript manager and persistence across browser restarts remain unverified. The URL pattern covers HTTPS hosts under `/ui/` because NAS names vary. Restrict it to your NAS in your userscript manager if desired. The launcher checks for TrueNAS page elements. The userscript manager handles updates.

## Monitor drives

The Bayview page collects its readings from the TrueNAS pages you visit. The panels on the Storage page and the Dashboard do not need these steps.

1. Visit **Storage → Disks**. Show Name, Serial, Disk Size and Pool. Model is optional. Clear filters and expand the list.
2. Visit **Storage** for pool health and aggregate temperatures. Expand **View VDEVs** for device status and ZFS errors. Select a device for details. Bayview shows excerpts in page order.
3. Visit **Reporting → Disk** for interval statistics. Read Max, Mean and Min with the displayed range and units. These values describe the interval. They do not measure current activity.

The script checks rendered TrueNAS pages every two seconds. Bayview pauses collection while the overview covers the source. Each source shows the latest visible subset in this tab. Selected VDEV error counts remain available per serial. The timestamp records when the observation changed. Unchanged observations become stale after five minutes. Reloading or signing out clears observations. Revisit the source to collect them again.

A filter, pagination, a collapsed row or an unsupported page can hide data. Absence does not indicate drive loss or failure. A new device name with the same serial retains the assignment. A different serial requires manual verification. Bayview never matches reports to sockets by device name.

The userscript manager stores assignments separately for each HTTPS origin, case and motherboard. Use a distinct origin for each NAS. Accounts in the same browser profile share these local settings. Manual occupancy remains independent. The public configurator has no monitor.

The readers target English TrueNAS SCALE 25.10 pages. Hidden columns, different labels or custom chart markup can leave readings unavailable. Verify the source page and physical drive label before servicing hardware.
