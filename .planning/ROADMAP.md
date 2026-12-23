# Bayview roadmap

This file gives the order of the work and the reason for it. The [issues](https://github.com/elfensky/bayview/issues)
hold the details. An entry without a note can start today. Verification for a code change:
`npm test`. An issue can name its own check.

## Decisions needed first

- The order of the open releases below is **proposed**. Andrei has not confirmed it.
- Can 0.13 be the first version for other people? The answer decides if [#24](https://github.com/elfensky/bayview/issues/24)
  comes before new features.

## Releases

- ✅ **0.6 Drive health on the Storage page** — Each socket shows the state of its drive. (shipped 2026-12-22)
- ✅ **0.7 KVM cards** — The disk of a KVM card has a place. (shipped 2026-12-22)
- ✅ **0.8 USB sticks** — Each USB stick has a place in a rear or front port. (shipped 2026-12-22)
- ✅ **0.9 The whole system on the Dashboard** — One tile shows the case, the board, the cards and the drives. (shipped 2026-12-22)
- ✅ **0.10 The parts catalog** — About 270 cases, boards, systems and sockets have a drawing. (shipped 2026-12-23)
- ✅ **0.11 Setup in five steps** — A wizard records several cards and the cable of each drive in the case. (shipped 2026-12-23)
- ✅ **0.12 Drives that fit their sockets** — Drives fill their real place, and memory slots have a record. (shipped 2026-12-23)
- 📋 **0.13 Checked on a real NAS** — Each main function has a result on a real server with Violentmonkey.

### Eras

- **0.1–0.5 · A page of its own.** Bayview mapped the hardware and read the drives from the TrueNAS pages that the user opened.

### Why this order

- The tests use simulated TrueNAS pages. A fault on a real NAS can point to the wrong drive.

## Checked on a real NAS

- [ ] [#24](https://github.com/elfensky/bayview/issues/24) — the installation and updates in Violentmonkey, a layout from 0.10.0, version
  0.12.0 with real drives, a SATA cable and the light theme have no check on a real NAS. Needs access to a NAS.

## Not planned

The [parts catalog plan](parts-catalog/PLAN.md) lists the known limits of the drawings, such as missing USB views and
missing M.2 places. No issue exists for them. A contributor can add a part at any time.
