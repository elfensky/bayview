# Configurator wizard: implementation plan

Historical record of 2026-12-23. `ROADMAP.md` has what shipped.

> For agentic workers: REQUIRED SUB-SKILL: `executing-plans`. Build in one session, one final review with fresh eyes.

**Goal:** a five-step configurator with several PCIe cards, drive places and cables, on desktop and phone.
**Spec:** `2026-12-22-configurator-wizard-design.md` (approved). **Branch:** `feat/configurator-wizard` from `origin/main` (`37c659c`, with the parts catalog).
**Stack:** plain JavaScript, Node 26, `node --test`, no dependency.

## Global constraints

- All files go into one IIFE. Top-level names must be unique over `web/map.js`, `web/wizard.js` and `src/*.js`.
- No new call to the NAS. The wizard uses `watchDrives(answer, machine)` from `src/storage.js`.
- Text from the NAS or from the user is set with `textContent` or a property, never as HTML.
- Old records are read and never deleted. Version 2 is written only when the user saves.
- `npm run build` and `npm test` pass at each commit. The version becomes 0.11.0.

## Rulings made while planning

- **A place is not limited by the connection type.** The design says: NVMe in M.2, SATA in trays. The catalog has cases with
  U.2 and M.2 trays, and M.2 also takes SATA drives. So a drive can go in each free position, as on the Storage page.
  USB disks go only in USB ports and the KVM.
- **Cables are stored as `{serial: port}`**, not `{port: serial}`. A board without SATA data has one port name, `Board`,
  and several drives can have it.
- **The old assignment form in the dialog goes away.** The Drives step replaces it.
- **General cards fit in each slot.** The catalog has the electrical lanes of a slot, not its length. A long slot with 4
  lanes is common, and an HBA works there. The wizard gives a note. Exact models keep the lane check.
- **Manual marks** for used positions stay. The Check step sets them.
- **Board suggestion:** `system.info` gives `system_product`. A part is suggested when its name is equal to this text or ends with it.

## Task 1: layout version 2, general cards, storage, panels

Files: `web/map.js`, `src/monitor.js`, `src/userscript.js`, `src/panel.js`, `src/dashboard.js`, `src/storage.js`,
`src/overview.js`, `build.mjs`, `rules.mjs`, `hardware/{graphics-card,hba-8-port,network-card,other-card}/`, `test.mjs`.

Produces, in `web/map.js`:
- `upgrade(library, input)`: version 1 to version 2, also `occupied` and `assignments`. Other input is returned as it is.
- `configuration(library, input)`: valid version 2 `{version,chassis,board,cards:[{slot,id,name?}],occupied}`, cards in slot order.
- `hardware(library, config)`: `{chassis,board,cards}`. A card is its profile plus `slot`, `title`, `short` and sockets named `<slot>/<id>`.
- `ports(board, cards)`: `SATA-1`… or `Board`, and `<slot>/Port-1`….
- `socketName(id)`: `M2_1 (PCIEX16_2)`.
- `marks(chassis, board, cards)`: card keys are `card:<slot>`.

In `src/monitor.js`: `checkedCables(cables, ports)`.
In the script storage: `assignments(config, slots)`, `assign(...)`, `cables(config, ports)`, `save(config, {drives, cables})`,
`restore(config, {drives, cables})`.

Tests first:
- [ ] a version 1 layout opens as version 2 with the same positions; a wrong slot, a repeated slot, two KVMs, a long name are refused
- [ ] two M.2 cards have different socket names, and each position is unique in every case with every board
- [ ] version 1 assignments are read under the new names, the old record stays, and a card change keeps the other drives
- [ ] a drive has one place, also when its old place is on a card that is gone
- [ ] cables: one drive per numbered port, several on `Board`, unknown port refused
- [ ] the Dashboard shows two cards with their own tabs, and a graphics card without a drawing of drives

## Task 2: the wizard

Files: create `web/wizard.js` (`mount(root, library, storage, watch)`, returns `{changed, stop}`), remove the old configurator
from `web/map.js`, `src/userscript.js` (dialog, no old form), `web/web.js`, `build.mjs`, `test.mjs`.

Tests first, with a small DOM in the test file:
- [ ] case, board, two cards, save: the stored layout is a valid version 2 layout
- [ ] a complete system selects its board; a card that does not fit is disabled with its reason
- [ ] a drive gets a place and a cable; removing its card asks first and then removes both
- [ ] a saved version 1 layout opens in the Check step and is not written before Save
- [ ] a damaged layout is not overwritten without a confirmation
- [ ] the website has four steps and its file has no serials

## Task 3: texts and checks

- [ ] `README.md`, version 0.11.0
- [ ] look at each step at 1100, 820 and 375 px, light and dark scheme of the browser, long lists, keyboard only
- [ ] fresh review of the branch, fix what is important, then the pull request

## Review focus

- A layout with assignments from 0.10.0 after the update, before and after the first save.
- Import of a version 1 backup with serials.
- A drive that is not connected now keeps its place after a save.
- A change of case or board, then back again, before the save.
- Closing the dialog with unsaved changes.

## Rulings after the review (2026-12-23)

- A save keeps the drives on cards that are not in the layout. They come back with the card. This replaces the earlier ruling that such drives are dropped. A card that the user removes after the question still loses its drives.
- The record of the version 1 layout in use counts first. Else the wizard takes the nearest version 1 record of the same case and board.
- After a case or board change, current places win. Older drives get only free places.
- A cable needs a place in the case. A drive that leaves its tray also loses its cable.
- The socket name and the number of memory slots of 60+ boards come from their checked drawings. SATA ports are not counted in the drawings, so other boards than the Gigabyte offer "Any port".
