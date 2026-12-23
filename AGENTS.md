# AGENTS.md — Bayview

A userscript that shows each drive of a TrueNAS SCALE server in its physical socket, and a static web page to plan the
same layout. Browsers install and update the script from `main` on GitHub. This public repo deploys nothing else.

Shared standards: the developer handbook, `~/vault/knowledge/developer/developer.md` (layout 1.2.0).
This file holds only what is true of this repo. Personal project: commits as `elfensky` with its GitHub noreply address,
`gh` user `elfensky` (identity per project: `~/vault/meta/registry.md`).

## Stack

| Layer | Choice | Notes |
|---|---|---|
| Language | Plain JavaScript, ES modules | No dependencies. `build.mjs` joins `web/map.js`, `web/wizard.js` and `src/` into one script |
| Runtime | Node 26 via `.node-version` | Only for the build and the tests |
| Browser | Violentmonkey 2.19.1 or later | Needs `GM_getValue`, `GM_setValue`, `GM_setValues` and `unsafeWindow` |
| Release | `truenas-enclosure-map.user.js` on `main` | The generated script is committed: the raw file is the download |

## Commands

| Command | Purpose |
|---|---|
| `npm run build` | Writes `truenas-enclosure-map.user.js` and `web/catalog.json`. Commit both |
| `npm test` | **Verification gate**: the generated files are current, then all tests. Run it before calling work done |
| `node rules.mjs hardware/<id>` | Checks one part against the drawing rules |

## Branches

`main` integrates and releases. There is no `develop`: a merge into `main` is a release when it changes the script.
Merge a PR with `gh pr merge --rebase`. Delete no branch by hand after a merge.
On 2026-12-23, GitHub does not delete merged branches here, and no ruleset protects `main`.

## This repo's own rules

- Each change of the userscript raises the version in the header in `build.mjs`. Managers ignore a changed script with
  the same version (2026-12-23). `npm test` compares with `origin/main`: fetch first. Rebase and test again directly
  before a merge, because two branches can take the same number.
- `.planning/ROADMAP.md` is the one roadmap, although this repo does not use GSD: the project site reads only that
  file (Andrei, 2026-12-23).

## Architecture invariants

- The userscript contacts no server except the NAS. It sends only the read calls in `src/storage.js`, over the
  connection that TrueNAS has open.
- Never use the session token (2026-12-22). TrueNAS destroys it when a second connection closes, and the next reload
  signs the user out.
- Keep the script free of account data. Never copy a private machine snapshot into a profile.
- Saved layouts and exported files of older versions stay readable. Write a new layout format only on **Save layout** or
  after a confirmed import with serials: both replace the version 1 layout. A drive that gets a place on the Storage page
  is saved at once. Never change or delete the drive assignments that version 1 saved, because an older script reads them.
- Socket IDs in `hardware/` stay stable, because saved layouts use them.

## Docs

| Code path | Doc path | What drifts |
|---|---|---|
| `src/storage.js` | `docs/hosting.md`, this file | The read calls and all network use |
| `src/panel.js`, `src/dashboard.js`, `web/wizard.js` | `docs/guide.md`, `docs/images/` | Labels, colours, steps and screenshots |
| `build.mjs`, the script header | `README.md`, `docs/guide.md` | Supported managers, installation and updates |
| `hardware/`, `rules.mjs` | `docs/contributing.md`, `README.md`, `.planning/parts-catalog/` | Profile fields, drawing rules, sources and part counts |
| `web/web.js` | `docs/hosting.md` | How the website gets its catalog |

## Life cockpit

Tracked in the life-cockpit vault under `#personal` (tracker: `elfensky/bayview`). The cockpit is the
control plane (what to work on); this repo is where the work happens. Report progress by
opening/closing issues and PRs as usual — the cockpit pulls from the tracker on its next
04:00 sync (Delling). Nothing to update in the vault; don't mirror cockpit state (milestones, due dates) here.
Roadmap: this repo owns its roadmap. `.planning/ROADMAP.md` is the one roadmap file here; no second
roadmap file lives in this repo.
Pages: /handbook-align-pages in this repo updates the architecture notes and publishes the roadmap and architecture pages (~/vault/knowledge/developer/stack/page-kit.md).

Display: <https://projects.lav.ren/bayview/roadmap/> and <https://projects.lav.ren/bayview/architecture/>. The first
pass of the handbook-align-pages skill makes them. Republish only on request, through that skill.
