# Hardware on the Dashboard and Apps pages

Facts behind `2026-12-22-dashboard-and-apps-design.md`. Council: `files/drive-map/2026-12-22-council.md`.
This work reuses its drawing, colours and data connection. Mockup: `files/drive-map/apps-dashboard.html`, made by
`make-apps-dashboard.mjs`, with invented data.

## Facts from the TrueNAS source, tag TS-25.10.10 (read 2026-12-22, not run on the NAS)

### Memory
- `reporting.realtime` (event) gives total memory, available memory and the ZFS cache size.
- `app.stats` (event) gives memory and CPU per app.
- Error counts per memory module exist only in the private method `hardware.memory.error_info`. The source plans to
  block private calls over the web connection, and each call logs a warning. The memory error alert is limited to
  Enterprise systems. Result: no health colour for memory.

### GPU
- `device.get_info` gives name, vendor, PCI address and `available_to_host`. `app.gpu_choices` adds an `error` text.
- No report graph and no `app.stats` field gives GPU load, temperature or memory.
- `app.query` with `retrieve_config` gives the GPU choice of each app. That config can hold passwords. Use `select`
  so that TrueNAS returns only the name and the GPU part. Not tested, custom apps included.
- The PCI address does not name the printed slot. The user must choose the slot, as for the M.2 card.

### Connection (from the Storage build, 2026-12-22)
- Never open a second WebSocket with the page's token: the next reload then signs the user out. Reuse `shareConnection`
  and `ask` from `src/storage.js` on `main`.
- `ask` handles one call and one answer. It has no event support. Memory in use, ZFS cache and app stats are events.
- Calls are enough for: total memory and CPU (`system.info`), GPU (`device.get_info`), GPU per app (`app.query`).
  So the Dashboard shows installed memory, and leaves memory in use to TrueNAS's own widget.

### Pages and links
- The app list already shows CPU, RAM, Block I/O and Network per app. No page part shows which apps have the GPU.
- Dashboard: widgets are 540 x 400 px in a drag-and-drop grid. A panel before the grid stays out of its sorting.
- Apps: `ix-installed-apps` has a page header, then a list with a details pane.
- Report pages: `/ui/reportsdashboard/disk?disks=<device>`, `/memory`, `/cpu`. No GPU report exists.

## Facts for the Storage work
- `alert.list` returns `args`. SMART and temperature alerts carry `args.serial`. Match on that, not on the text.
- SMART alerts are not limited to Enterprise, except the spare block and erase count checks.
- For NVMe, the SMART alert covers only a failed self-test. Media errors, low spare and wear raise nothing. "No alert"
  is not "SMART is good" for NVMe.
- The SMART source skips a drive when its read fails or its type is unknown. The skip raises no alert.
- `DiskTemperatureTooHot` is a CRITICAL alert and needs a limit from the drive.
- A disk report link is `/ui/reportsdashboard/disk?disks=<device>`, for example `disks=sda`. TrueNAS uses it itself.
- Storage page: `ix-page-header`, then a `div` with `ix-unused-resources` and one `ix-dashboard-pool` per pool. Its
  children are replaced when pools load.
- TrueNAS theme variables include `--green`, `--orange`, `--red`, `--blue`, `--bg1`, `--bg2`, `--fg1`. Light themes exist.
