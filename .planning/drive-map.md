# Hardware view with live health

Historical record of the brainstorm of 2026-12-22. `ROADMAP.md` has what shipped.

## Asked for
- A real view of the components and drives, not only thumbnails (Andrei, 2026-12-22).
- Errors in red, possibly flashing. Normal in green or blue.
- Later idea, open: put the view in the existing TrueNAS pages instead of a separate sidebar page. Storage shows
  the drives and their issues (green ok, orange SMART, red bad or offline). Apps shows RAM and GPU. The dashboard
  shows everything. A click opens the metrics of that item, possibly OpenTelemetry.

## Decided (Andrei, 2026-12-22)
- Read health from TrueNAS directly with the existing sign-in. The Storage panel does this without the session token (see below), so that README promise stays.
- "Leaning towards one view" of all parts. The first mockup is "functional but ugly".

## Mockup
`files/drive-map/mockup.html`, made by `make-mockup.mjs`. Layout A is one view, layout B is tabs. Only a first draft.

## Tested on TrueNAS 25.10.10, read calls only
- Do not open a second WebSocket with the page's token. The login works, but the next page reload signs the user out:
  `TokenSessionManagerCredentials.logout` in the middleware destroys the token when that connection closes.
- Send read calls over the connection that TrueNAS has open. `shareConnection` in `src/storage.js` (branch
  `feat/storage-map`) wraps `WebSocket.prototype.send` to find it. Use own ids, one call at a time. A reload then
  keeps the sign-in. The page sends 43 calls right after load, so the connection is found at once.
- `pool.query` gives each drive's status and read, write and checksum errors. `boot.get_state` gives the same for boot drives.
- `disk.query` gives name, serial, model and type. Its `pool` field was null, so take the pool from `pool.query`.
- `disk.temperatures` gives current temperatures. USB gave null.
- `alert.list` works and was empty. `core.get_methods` lists no `smart.*` method.
- `system.info` gives CPU, RAM total, ECC and the motherboard name. `device.get_info` with type GPU gives the graphics card.
- `reporting.get_data`, `reporting.graph` and `reporting.exporters.query` exist. They were not called.

## Not tested
- A long session, a non-admin account, Tampermonkey's sandbox, and a real failed drive.
- Whether the drawing survives a redraw of a TrueNAS page by Angular.
- RAM slot data. Current hardware profiles hold drive sockets and PCIe slots, not RAM or GPU positions.

## Orange for SMART
TrueNAS source (`alert/source/smart.py`, 25.10.8) raises SMART alerts every 90 minutes: uncorrected errors, failed
self-test, low spare blocks, high erase count. The text holds the drive name and serial, so an alert can be matched to
a drive. Not checked: whether this covers consumer NVMe drives and hardware not made by iXsystems.

## Metrics target
No external metrics system is assumed.
TrueNAS has its own reports pages for disk, CPU and memory.
