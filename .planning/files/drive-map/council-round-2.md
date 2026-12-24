# Council round 2

Read `council-brief.md` first. Its rules still apply.

## Corrected and new facts (TrueNAS code, tag TS-25.10.10, read after round 1)
- The TrueNAS app list already has the columns CPU, RAM, Block I/O and Network for each app, with live values. The
  mockup left these out. So memory per app on a Bayview strip would repeat what is already on that page.
- The installed-app details pane has no GPU field. The page shows no total memory, no ZFS cache size and no GPU.
- The Dashboard already has a TrueNAS memory widget and a CPU widget that the user can add.

## Your task
1. Criticise each other seat's round-1 answer, at most three lines each. Skip your own.
2. Give your final verdict for each of the three decisions, in the output format of the brief. Change your mind where
   the new facts or another seat's reason is better. Say what changed it.
3. Give the final `Look:` list, at most three changes.

At most 600 words.

# Round 1 answers

## Claude Opus 5.6

**1. Dashboard**

Verdict: **A**, the wide panel above the widgets, reusing the Storage panel with every part lit.

- A node before the grid stays out of TrueNAS's sorting. A node inside it may disturb the sorting.
- B saves little if it also sits before the grid, because it would probably take a row of its own (a guess). Inside the grid, it takes on the sorting risk.
- A names the failed drive, its socket and the effect on the pool without a click. It is also closest to the owner's "show everything".

Main risk: the panel pushes the widgets down every day, even when nothing is wrong. Detect it by measuring its height at the owner's normal window size. If the first widget row is no longer visible, show the drive list only for a fault or a selected part.

Missing fact: whether a foreign tile inside the grid survives reordering and redraws. If it does, B becomes a real alternative.

Score: 8/10

**2. Apps**

Verdict: **C**, nothing on Apps for now. If it is added later, use A's strip without the "Show hardware" button.

- The drawing answers "where is this part?". The Apps page raises "which app uses it?", and a drawing does not help with that.
- The Dashboard panel already shows memory in use and the GPU.
- The GPU part depends on an untested query, on configs that can hold passwords. That should not block the first release.

Main risk: the owner suggested this page, so C may feel like a dropped idea. Detect it by asking after two weeks of Dashboard use whether they still open Apps to check memory or GPU use.

Missing fact: whether the GPU-only query works on the real server and returns no other config. If it does, and the owner wants the app names, the strip is worth building.

Score: 7/10

**3. Metrics**

Verdict: **A**, the TrueNAS report pages, for disks, memory and CPU. The GPU gets no link, only the text "TrueNAS has no GPU report".

- The pages exist now, and one disk can be preselected by URL.
- No metrics system is assumed, so B is a separate project that would delay a simple link.
- A keeps the script talking only to the NAS.

Main risk: a TrueNAS update changes a report URL, and the link opens the wrong page. Detect it by opening each link type after every update.

Missing fact: whether the owner specifically needs GPU history or longer retention than TrueNAS keeps. Either would justify B later.

Score: 9/10

**Look** (judged from the picture only)

1. **Stop painting the whole card red.** One of its four drives failed, but the drawing suggests that all four did. Draw four segments, with only M2_2 red and marked with a cross.
2. **Make blue quieter, and mark it.** The GPU, CPU and memory are the largest bright shapes, so they compete with the fault. Use a dark fill, a thin blue outline and the dash icon from the list. In B, replace "The other parts have no known problem", because it makes unread parts sound healthy.
3. **Remove the repetition in A.** The fault appears in the drawing, drive list, summary and bottom bar. Put the reason and report link inside the failed drive's row, then remove the bottom bar. This also makes the panel shorter.

## GPT Sol 6.2

## Dashboard

Verdict: Choose A, a wide hardware panel above the widgets.

- The full drawing shows all parts and identifies the physical socket of an affected drive.
- The panel sits outside TrueNAS’s sortable grid, so it avoids changes to widget sorting.
- **Main risk.** The panel can push the first widget below the fold. Check where that widget appears at the owner’s usual window size and zoom.
- **Missing fact.** If the collapsed panel still hides a widget the owner checks on every visit, I would choose a compact tile outside the grid.

Score: 9/10

## Apps

Verdict: Choose A, a thin strip that expands to show the memory and GPU drawing.

- Total and available memory fit in the strip. Per-app memory and ZFS cache can appear in the expanded view.
- The strip keeps the app list near the top and leaves room for the details pane.
- **Main risk.** GPU configuration can look like live usage. Compare a running app and a stopped app that both have GPU access. Both should read “Configured for GPU.”
- **Missing fact.** If the GPU-only query returns any unrelated app configuration on the target NAS, I would ship a memory-only strip.

Score: 8/10

## Metrics

Verdict: Choose A, with direct links to native TrueNAS reports for drives, memory, and CPU.

- The links reuse the existing NAS sign-in and require no extra service.
- A drive link can select that drive. The GPU can show “No GPU report.”
- **Main risk.** A drive link could open the wrong report. Test it with two different drives and confirm each report selects the drive named in Bayview.
- **Missing fact.** If the owner already has NAS-hosted telemetry with stable links for individual parts, I would use those links where they provide more detail.

Score: 9/10

## Look:

1. Label the failed drive at its socket on the drawing. Keep one alert row for the consequence and report link.
2. Give the chassis more room. Move the four-drive socket list into the existing card detail view.
3. Replace the Apps memory breakdown with separate rows for available memory, ZFS cache, and per-app usage. Use a single bar only if the values are confirmed to form a complete breakdown.

## Mistral 5 Flash

**1. Dashboard**
Verdict: A — a wide panel above the widgets.
Reasons: (1) The owner wants the dashboard to "show everything"; a tile hides most parts behind a click. (2) A node before the grid stays out of TrueNAS's drag-and-drop sorting, while a node inside it may disturb that sorting — A is the safer insertion point. (3) The wide panel can state the reason for a problem at once (socket, pool impact, report link), which is what "highlight issues" means.
Main risk: a SCALE update redraws the dashboard and the panel breaks the page or fails noisily. Detect: re-test after every update; the script checks its anchor nodes and removes itself quietly when they are gone. Also ask the owner after a week whether the permanent row annoys him.
Missing fact: whether he wants the drawing always visible or only when something is wrong — if only on problems, a collapsed-by-default variant of A wins.
Score: 8/10

**2. Apps**
Verdict: A — a thin strip that opens the drawing.
Reasons: (1) No honest health colour exists for memory (error counts are private, alert Enterprise-only) or GPU (no load, temperature or memory), so an always-open panel would permanently show "no reading" states that must never look healthy; a strip limits that surface. (2) The app list is the page's real job; A keeps it at the top, B pushes it down. (3) Smallest useful version: the strip reuses the Storage panel's drawing and data connection.
Main risk: the per-app GPU query is untested and app configs can hold passwords. Detect: run the query once on the real NAS, scoped to the GPU field, and inspect the response for extra keys; if it cannot be scoped, drop the per-app GPU line.
Missing fact: whether the GPU-per-app query can truly be limited to the GPU part — if not, the strip thins out and C becomes attractive.
Score: 7/10

**3. Metrics**
Verdict: A — the TrueNAS report pages, with no link for parts that have none (GPU).
Reasons: (1) No OpenTelemetry or Grafana exists and Netdata is only an idea; B means building a metrics system first, against "no new dependency" and the owner's decision that health data comes from TrueNAS directly. (2) Disk report pages accept a preselected disk by URL — exactly the click-through he imagined, with zero new infrastructure. (3) Memory and CPU report pages exist too, so most parts get a real destination.
Main risk: report URLs change between SCALE versions, or a link is drawn for the GPU, which has no report page. Detect: verify each URL after every update; render a grey "no report" note for the GPU instead of a guessed link.
Missing fact: whether the owner will ever install Netdata or similar — if he does, B becomes viable, especially for the GPU.
Score: 9/10

**Look** (most important first):
1. Put the words "no health reading" inside the blue Memory and GPU rows of the Dashboard A panel, not only in the footer; the dash icon alone can be misread as "ok", and colour must never be the only signal.
2. Replace the empty grey widget placeholders under both Dashboard options with realistic TrueNAS widgets, so the owner can judge the space cost and how the panel sits above the real grid.
3. In Apps B, do not dim the drives by darkening them — dark reads as offline or failed. Grey them out with a "drives live on the Storage page" note so quiet stays distinct from bad.

## Gemini 4 Neon

**1. Dashboard**
Verdict: Option A — a wide panel above the widget grid.
- Reasons: Mounting before the Angular drag-and-drop grid avoids breaking widget sorting and fails quietly on updates; gives one view of every part and fault; reuses the Storage panel's layout, drawing, and data link.
- Risk and detection: On smaller screens, a top row pushes native widgets down (a guess: he mostly uses a wide monitor). Detect by checking fit at his normal window size; add a collapse toggle if needed.
- Missing fact: Whether his screen size makes a top row push key widgets off-screen.
Score: 9/10

**2. Apps**
Verdict: Option A — a thin strip above the app list that opens the hardware panel on demand.
- Reasons: Keeps the app list at the top while showing live per-app memory, ZFS cache, and GPU use; avoids spending permanent space (Option B) on RAM/GPU art with no honest health status; still works with memory and host GPU presence if the untested GPU query fails.
- Risk and detection: The untested filtered app-config query could leak passwords. Detect by checking the raw response for an app with a known secret before shipping; if extra fields appear, drop per-app GPU names.
- Missing fact: Whether TrueNAS's Apps details pane already shows per-app memory and GPU clearly enough to make the strip redundant (favouring Option C).
Score: 8/10

**3. Metrics**
Verdict: Option A — link to TrueNAS's disk (preselected by URL), memory, and CPU reports, with no GPU link.
- Reasons: Ships now with existing sign-in, zero dependencies, and no off-NAS requests; no OpenTelemetry, Grafana, or Netdata exists today, so Option B stalls on separate setup; omitting a GPU link avoids a dead destination.
- Risk and detection: TrueNAS updates may silently change report URLs or disk query parameters. Detect by clicking the disk, memory, and CPU links after each upgrade.
- Missing fact: Whether the owner is actively deploying Netdata or Grafana now with stable per-part URLs he prefers.
Score: 9/10

Look:
1. **Fix conflicting status cues and healthy-sounding copy.** Dashboard A draws RAM/GPU/CPU blue ("found, no health reading") but lists them with grey dashes ("no reading"), while Dashboard B says "no known problem." Use one matching blue info icon and label in both places, and remove "no known problem."
2. **Cut repetition in Dashboard A and show all drives.** `nvme1n1 is offline` repeats four times, and "1 of 6" drives only lists four. Merge into two columns (board left; summary plus active-fault details and report link right) and account for all six drives.
3. **Split the Apps memory bar and refine the diagram.** Separate ZFS cache from app/system memory on the Apps A bar so 94/128 GB does not look like memory pressure. Mute static unmonitored parts like the PSU and enlarge the tiny drive icons so the board fits TrueNAS's dark UI instead of a wireframe.
