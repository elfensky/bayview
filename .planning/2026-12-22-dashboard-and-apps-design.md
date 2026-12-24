# Design: hardware on the Dashboard, GPU line on Apps

Historical record: approved by the owner on 2026-12-22. `ROADMAP.md` has what shipped. Builds on the Storage panel in Bayview 0.6.0 (`main`, `src/storage.js`).
Mockup: `files/drive-map/apps-dashboard-2.html` (invented data). Reasons and votes:
`files/drive-map/2026-12-22-council.md`. Source facts: `apps-and-dashboard.md`.

## Why
The owner wants to see the hardware where they already look, not on a separate page. A problem must stand out at once
and name the part that needs attention. A healthy part must look calm.

## Goals
1. The Dashboard shows every known part of the machine in one drawing, with live drive health.
2. The Apps page says which TrueNAS apps have a GPU selected.
3. Each part with a TrueNAS report links to it.

## Not included
- GPU load, temperature or memory. TrueNAS does not provide them.
- A health colour for memory, CPU or GPU. No honest source exists.
- Memory in use and ZFS cache. TrueNAS has its own widget, and the values are events, which `ask` does not read.
- Placing drives on the Dashboard. Storage and the Configurator do that.
- A metrics system, more than one placed GPU, and apps that TrueNAS does not manage.

## Failure even if it works
- A grey or blue part looks healthy. A fault is hidden behind a click. A TrueNAS page breaks or the user is signed out.

## Decided by the owner, 2026-12-22
- Dashboard: a wide panel above the widgets, short on a normal day, open on a fault.
- Apps: one GPU line, for users who install apps through TrueNAS. A second TrueNAS machine of the owner is the test
  machine. Test apps may be installed there, and the owner can add an NVIDIA card for the test.
- Links: the TrueNAS report pages.

## Approaches
| Part | Chosen | Not chosen |
|---|---|---|
| Dashboard | Wide panel before the widget grid. Shows the fault without a click. Cost: widgets start lower | A tile in the grid. Smaller, but it sits inside TrueNAS's drag-and-drop sorting and hides the card's drives |
| Apps | One text line. Adds only what the page lacks | Strip or panel with the drawing: the app list already shows CPU and RAM per app |
| Links | TrueNAS reports | A separate metrics system: a project of its own |

## Dashboard panel

### Place
On `/ui/dashboard`, after the `ix-page-header` that is a direct child of `ix-dashboard`. The panel is outside the widget
grid. It uses the same mount and remove rules as `storagePanel`: checked at each scan, removed when its page is gone.

### Drawing
- The case with the board in it, for every case, also a case without drive trays. Storage leaves such a case out.
- Drives use the positions, sizes, colours and labels of the Storage panel. They lie above all other marks.
- CPU and memory are marks over the drawing. The memory mark covers a bank of slots, because TrueNAS does not say which
  slots are filled.
- The M.2 card and the GPU are strips on their PCIe slot, from the rear edge of the board to its front edge. The card
  strip is one slot wide, the GPU strip two. The README says that these strips show the slot, not the real size.
- The card strip has the worst state of its drives, as an outline with a sign, not as a red fill. Its four sockets lie
  above each other in this view, so the strip never points to one socket.

### Normal day
The drawing, and beside it four facts:
| Fact | Text | State |
|---|---|---|
| Drives | "6 of 6 online, no errors", plus "2 not placed" when true | worst drive state |
| Memory | "128 GB installed", "ECC" when true, "No health reading" | blue |
| GPU | name, "No health reading". One line per GPU | see below |
| CPU | model and cores, "No health reading" | blue |

### Fault
A list beside the drawing names every faulty part with its reason, red before orange. So a second fault is never hidden.
A missing GPU is in this list as red.
One part is selected and shows its details:
- Until the user selects a part, the worst fault is selected, also when it appears later.
- After the user selects a part, the selection stays. A new fault still shows in the list, the title and the drawing.

Details of a drive on the card: the side view of the card opens beside the case, with the reason and the link. Details of
another drive: beside the drawing. A drive that TrueNAS no longer lists has no device name, so it has no report link.

A click on any part selects it. A click on the card strip opens the side view. An empty socket offers "Open Storage to
place a drive". Without a saved layout, the panel shows the facts, the fault list and the button "Set up hardware".

### States of the GPU
| Situation | State |
|---|---|
| TrueNAS lists a GPU | blue, "No health reading" |
| TrueNAS reserves it for a virtual machine | blue, "Reserved for a virtual machine" |
| The layout has a GPU, and TrueNAS lists none | red, "Not detected" |
| No answer from TrueNAS | grey, "No reading" |
| Neither the layout nor TrueNAS has a GPU | not shown |

The mark says only "GPU". TrueNAS gives a PCI address, not the printed slot, so the mark never claims which GPU is in the
slot. With more than one GPU, its details list all of them. The layout file therefore holds only the slot.

Known limit: a server with a built-in graphics chip still lists one GPU when the real card fails. The panel then shows
no fault.

### Links
Disk: the Storage link. Memory: `/ui/reportsdashboard/memory`. CPU: `/ui/reportsdashboard/cpu`. GPU: the text "No GPU
report". All links use the in-page navigation of the Storage link.

## Apps line

### Place
On `/ui/apps/installed` and `/ui/apps/installed/<train>/<app>`, after the `ix-page-header` in `ix-installed-apps`.

### Text
- "GPU selected for immich and jellyfin." It never says "uses", because TrueNAS knows the setting, not the use.
- "No catalogue app has a GPU selected." when a GPU exists and no app selected it.
- A catalogue app without a GPU setting counts as not selected, without a remark.
- A custom app has no such setting. The line then adds "Not checked: 1 custom app."
- No line when TrueNAS lists no GPU or no app, or has not answered.

### Data and privacy
`app.query` with `retrieve_config` and a `select` for only the name, the custom flag and `config.resources.gpus`.
App settings can hold passwords. TrueNAS must remove the rest before it answers. An app counts as selected when
`use_all_gpus` is true or a listed NVIDIA GPU has `use_gpu` true. The answer is not stored or logged.
**Gate:** if the test shows any other setting in the answer, the line is not built and the owner is told.

## Shared changes
- **Reads:** the Dashboard uses the five drive reads every ten seconds, as Storage does. `system.info` and
  `device.get_info` run when the panel opens, every two seconds until each has an answer, then not again. Apps does the
  same with `device.get_info` and `app.query`. The retry matters: after a reload, `ask` has no connection at first. All use `ask`, one at a time. No new connection, no token.
- **Board profile:** optional `cpu` as one rectangle and `memory` as a list of rectangles, in SVG units, checked in
  `build.mjs`. A board without them has no mark, only the fact.
- **Layout file:** optional `gpu`, the id of a PCIe connector of the board, not the connector of the M.2 card. Version
  stays 1. Old files stay valid. It does not change the key of the saved drive positions. The Configurator gets a "GPU
  slot" field with "No GPU" as the default. A board without connectors has no such field.
- **Texts:** README lists the new read calls and pages. `AGENTS.md` changes only if the calls move to another file.

## Sidebar page
Approved by the owner, 2026-12-22, as the last step: the sidebar entry opens the Configurator. The overview page
goes away, because Storage and the Dashboard then show the same data live. The "Visible TrueNAS data" section of the
Configurator goes with it, and so do the readers for reports, storage text and VDEVs. The reader of the Disks page stays,
because drive assignment in the Configurator needs it. The interval statistics are lost. The report link replaces them.

## Order
Each step is one pull request.
1. Dashboard panel: drives, card, CPU and memory.
2. GPU: slot in the Configurator, mark and fact on the Dashboard.
3. Apps line. Owner task first: put the NVIDIA card in the test machine, turn on its driver in TrueNAS, and sign in. The
   builder then installs the test apps and runs the gate test: one catalogue app with a GPU, one without, one custom
   app, one stopped app. The builder removes them after it. If the machine is not ready, step 4 goes first.
4. Sidebar page.

## Checks
- Unit tests: GPU states including no answer, app GPU selection from sample answers, `gpu` validation, old layout
  files, and the choice of the selected fault.
- On a real TrueNAS, read calls only, except for the test apps of step 3: the panel appears once after navigation away and back, the widgets still sort in
  edit mode, a reload keeps the sign-in, and each link opens the right report. Two different disks are tried.
- By eye: light and dark theme, phone width, keyboard only, reduced motion, a rack case and a tower case.
- The first widget row at the owner's normal window size. If it is out of view, the owner decides about a closed state.

## Left to the builder
File split, names, exact spacing, how the Storage and Dashboard panels share their drawing code, and short wording.
Storage must look and work as before.

## Change of 2026-12-22: a tile of its own

Andrei chose a tile between the TrueNAS widgets, in place of the wide panel above them. This replaces "Placement" and "Fault" for step 1.

- The tile is the first child of `ix-dashboard > .groups`. The TrueNAS grid sets its size: 540 x 400 px, narrower on a phone.
- One drawing at a time: Case, Card or KVM. ⚠ marks the button of a drawing with a fault.
- The list beside the drawing names every fault. A fault opens its drawing, and a click opens the details.
- Limit: TrueNAS does not know the tile, so a user cannot drag it or remove it with Configure.
- Checked on TrueNAS 25.10.10: sorting of the other widgets works, a drop on the tile changes nothing, and Cancel restores the order.
