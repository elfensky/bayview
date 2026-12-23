# Bayview roadmap

This file gives the order of the work and the reason for it. The [issues](https://github.com/elfensky/bayview/issues)
hold the details. An entry without a note can start today. Verification for each item: `npm test`.

## Decisions needed first

- The order of the open releases below is **proposed**. Andrei has not confirmed it.
- Can 0.13 be the first version for other people? The answer decides if [#24](https://github.com/elfensky/bayview/issues/24)
  comes before new features.

## Releases

- ✅ **0.6 Drive health on the Storage page** — Each socket shows the state of its drive. (shipped 2026-12-22)
- ✅ **0.8 KVM cards and USB sticks** — The disk of a KVM card and each USB stick have a place. (shipped 2026-12-22)
- ✅ **0.9 The whole system on the Dashboard** — One tile shows the case, the board, the cards and the drives. (shipped 2026-12-22)
- ✅ **0.10 The parts catalog** — About 260 cases, boards, systems and sockets have a drawing. (shipped 2026-12-23)
- ✅ **0.11 Setup in five steps** — A wizard records several cards and the cable of each drive. (shipped 2026-12-23)
- ✅ **0.12 Drives that fit their sockets** — Drives fill their real place, and memory slots have a record. (shipped 2026-12-23)
- 📋 **0.13 Checked on a real NAS** — Each main function has a result on a real server with Violentmonkey.

### Why this order

- The tests use simulated TrueNAS pages. A fault on a real NAS can point to the wrong drive.

## Checked on a real NAS

- [ ] [#24](https://github.com/elfensky/bayview/issues/24) — installation, updates and real drives have no check yet. Needs access to a NAS.

## Not planned

The [parts catalog plan](parts-catalog/PLAN.md) lists the known limits of the drawings, such as missing USB views and
missing M.2 places. No issue exists for them. A contributor can add a part at any time.
