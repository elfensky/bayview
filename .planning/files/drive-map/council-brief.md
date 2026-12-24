# Council brief: Bayview hardware on the Dashboard and Apps pages

## 1. Decision
Bayview is a Tampermonkey userscript for one home user of TrueNAS SCALE 25.10. It draws the inside of the server and
marks where each drive is. Decide three things that come after the Storage page:

1. **Dashboard:** how should the hardware appear there?
2. **Apps:** what should the Apps page show about memory and GPU?
3. **Metrics:** what should open when the user follows the metrics link of a part?

## 2. What the owner said
- "Potentially maybe you should integrate it into the existing pages instead of having it as a sidebar. Eg on storage
  it could focus/highlight all the storage media, and its stats + highlight issues (green if all ok, orange if smart
  issues, red if bad/offline/..). Then the apps page could highlight/focus on the ram/gpu. The homepage (the dashboard
  view) could show everything. clicking would link to the opentelemetry metrics of that item? Could that be a an idea?"
- He leans towards one view of all parts. He called an earlier mockup "functional but ugly".
- He decided: health data comes from TrueNAS directly, with the existing sign-in. Storage is built first, elsewhere.

## 3. Facts
Source: TrueNAS code, tag TS-25.10.10, read 2026-12-22. "Not tested" means not run on the real server.

- Memory: a live event gives total, available and ZFS cache memory. Another gives memory and CPU per app.
- Memory modules: error counts exist only in a private method. TrueNAS plans to block it for web clients, and each call
  logs a warning. The memory error alert is limited to Enterprise systems. So no honest health colour is possible.
- GPU: TrueNAS gives the name, the PCI address and whether the host can use it. It gives no load, temperature or memory.
- GPU per app: each app's config holds its GPU choice. The config can also hold passwords. The query can ask for the GPU
  part only. Not tested.
- The PCI address does not name the printed slot. The user must choose the slot once.
- Report pages exist for disk (one disk can be preselected by URL), memory and CPU. None exists for the GPU.
- No external metrics system, such as OpenTelemetry or Grafana, is assumed.
- Dashboard: TrueNAS widgets are 540 x 400 px in an Angular drag-and-drop grid that the user can reorder. A node before
  the grid stays out of its sorting. A node inside it may disturb the sorting.
- Apps: a page header, then an app list with a details pane beside it.
- TrueNAS can redraw a page or change it in an update. The script must then fail quietly.

## 4. Constraints
- Smallest useful version. One maintainer. No new dependency. The script makes no request except to the NAS itself.
- Grey or "no reading" must never look healthy. Colour is never the only signal. Motion respects reduced motion.
- Reuse the Storage panel's drawing, colours and data connection.
- Red means failed or missing, orange a warning, green healthy, blue "found, no health reading", grey "no reading".

## 5. Options
Mockup, all data invented: `apps-dashboard.html` and its picture `apps-dashboard.png`, in the folder of this brief.

1. Dashboard. **A:** a wide panel above the widgets. **B:** one tile, the size of a TrueNAS widget.
2. Apps. **A:** a thin strip that opens the drawing. **B:** a full panel, always open. **C:** nothing on Apps for now.
3. Metrics. **A:** the TrueNAS report pages. **B:** set up a separate metrics system first and link to it.

You may propose a new option for any of the three. Judge the look of the mockup too.

## 6. Rules
- Read only the files in this folder that the task names. Run no commands. Use no web search.
- Do not edit, create or delete files, commit, push, post comments or start delegates.
- Do not present a guess as a fact. Name it as a guess.

## 7. Output, at most 500 words
For each of the three decisions:
- `Verdict:` one option, or a new option in one sentence.
- The strongest reasons, at most three.
- The main risk and how to detect it.
- The one missing fact that would change the verdict.
- `Score: N/10`, your confidence.

Then `Look:` at most three concrete changes to the mockup, most important first.
