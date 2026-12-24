# Configurator wizard: design

Date: 2026-12-22. Historical record: approved (Andrei, 2026-12-22). `ROADMAP.md` has what shipped.
Mockup: `files/configurator-wizard/wizard.html`, made by `files/configurator-wizard/make-wizard.mjs`.

## Intent

A user must be able to describe a NAS without help. Today six dropdowns stand in one column. The PCIe slot field stays
hidden until a card is chosen, so users do not find how to add a card. Only one storage card and one KVM fit in a layout.
SATA drives have a tray but no connection.

## Goals

- One question per step, on desktop and on a 375 px phone.
- Several cards, one per PCIe slot.
- Each drive has a place. A SATA or SAS drive can also have a cable to a port.
- Saved layouts and drive assignments stay valid.

Not included: power and PCIe lane-sharing rules, cables drawn as lines, double-width cards that cover a second slot,
memory modules per slot, USB devices per port. The GPU temperature line stays in step 2 of the Dashboard work.

## Flow (decided)

1. **Case.** Search and list. The drawing shows the trays. "My case is not in the list" gives the plain case.
2. **Motherboard.** The board that TrueNAS reports is selected when the match is exact. The user checks it. The step lists
   the processor socket, memory slots, PCIe slots, M.2 sockets, SATA ports and rear USB ports. A selected line is marked
   in the drawing. A line without data in the profile is left out.
3. **Cards.** One row per PCIe slot, each with "Add card". A card that needs more lanes than the slot has is disabled and
   says why. Remove asks for confirmation when drives are assigned to the card.
4. **Drives.** Select a drive, then its place, in the drawing or in a list. NVMe: one M.2 socket, on the board or on a card.
   SATA and SAS: a tray, and optionally the port at the other end of the cable. This step appears only on the NAS.
   The website cannot see drives.
5. **Check.** A summary with "Change" per part, then "Save layout". Drives without a place do not block the save.

A user can go back to each step. "Edit hardware" opens the Check step of a saved layout. Import and download stay.
On a phone the drawing is above the list and the Back/Next bar stays visible at the bottom.

## Cards (decided: general types and exact models)

General types: graphics card (x16), HBA with 8 ports (x8), network card (x4), other card (x1, own name). They get a plain
drawing. Exact models today: ASUS Hyper M.2 X16 V2 and Sipeed NanoKVM PCIe. One KVM at most, as today.

The slot size is the physical size (`lanes` in the profile). An own name is plain text, at most 60 characters, and is
part of the downloaded file.

## Data

**Layout version 2:** `{version:2, chassis, board, cards:[{slot, id, name?}], occupied}`. A slot occurs once.

**Socket names:** a socket on a card becomes `<slot>/<socket>`, for example `PCIEX16_2/M2_1`, because two cards can have
the same socket names. `KVM`, trays, board sockets and USB ports keep their names.

**Reading version 1:** `carrier`/`connector` and `kvm`/`kvmSlot` become entries in `cards`. Socket names in `occupied` and
in the assignments are converted. This happens in memory. Bayview writes version 2 only when the user saves.

**Assignments:** the storage key uses the case and the board only. Today it also contains the card and its slot, so a card
change hides the assignments. When no record exists under the new key, Bayview reads the old key and converts it.
The old record is not deleted.

**Cables:** a second private record with the same key parts, `{port: serial}`. Ports are `SATA-1`… on the board and
`<slot>/Port-1`… on an HBA. The same checks apply as for assignments. A backup with serials includes the cables.

**Going back to an older script:** it cannot read version 2. It then shows "Saved layout unavailable" and changes nothing.

**New optional profile fields:** board `socket` (text), `memorySlots` (`{count,type}`) and `sata` (`{count, area?}`), card
`ports` (count). A board without `sata` offers "Motherboard" as one choice without a port number.

## Approaches

1. **Wizard in `web/`, shared by the NAS dialog and the website (chosen).** One code path, as today. The mount function
   keeps its interface.
2. Keep the dropdowns and only show the hidden fields. Small, but it gives no list of slots and no second card.
3. Wizard on the NAS only. The website would keep a second configurator with another layout format.

## Order (decided)

The parts catalog (`feat/parts-catalog`) merges first. The wizard branch then starts from `origin/main`. The boards of the
catalog have no SATA, memory or processor-socket data. The wizard fills these fields for the Gigabyte board only. Other
boards show what they have.

## Failure cases to hold

- A version 1 layout with a card and assignments opens with each drive in the same place.
- A case or board change keeps assignments of the old hardware in storage.
- Removing a card removes its drives and cables from the layout only after confirmation.
- A serial has one place and one cable at most.
- A damaged saved layout is never overwritten without confirmation.
- A layout file from the website contains no serials.

## Left to the builder

File split inside `web/`, exact copy, drawing of general cards, how search ranks results.
