# NanoKVM PCIe card and USB disks (2026-12-22)

State: **built**, released in 0.7.0 on 2026-12-22. The owner approved step 1 the same day. Since 0.12.0, the position is the microSD card and not the whole card.

## Design

**Why.** TrueNAS lists the virtual disk of a NanoKVM as a normal disk (`USB_Mass_Storage`, 21.5 GiB). Bayview showed it as a drive that still needs a socket. The owner wants to see the KVM in the drawing and assign its disk to it.

**Goals**
- A NanoKVM PCIe card sits in its PCIe slot, next to an expansion card with drives.
- The whole card is one position, `KVM`. A USB disk is assigned to it by serial.
- USB disks without a position have their own group. Bayview does not ask for their drive socket.
- Saved layouts, assignments and backups stay valid.

**Not in this step.** Positions for the rear USB ports (step 2). PCIe slots on an unlisted board. Automatic recognition of a KVM: `disk.query` gives no vendor, and the model text is generic.

### Approaches

| Option | Trade-off | Result |
|---|---|---|
| A. USB group below the drawing | Works on each NAS, but shows no place | Used for USB disks without a position |
| B. On the drawing | Clear, but needs a listed board and a measured card | **Chosen by the owner** |
| Second general expansion card | More general, but the first card is part of the assignment key. A NAS without a card would lose its assignments when the KVM is added | Rejected |

### Decisions
- The layout gets two optional fields, `kvm` and `kvmSlot`. Without a KVM, both are absent, so the format does not change.
- The KVM is not part of the assignment key. If the KVM is removed, its old assignment is ignored and the others stay.
- The KVM and the expansion card cannot use the same slot.
- A KVM disk that is not detected is grey, "Not connected". The virtual disk can be turned off in the KVM, so this is not a problem.
- A pool error on a USB disk stays red.
- USB comes from `bus` in `disk.query`. TrueNAS 25.10 copies it from udev `ID_BUS`. A USB enclosure that passes ATA commands through may report `ATA`.

### Sources for the drawing
- Size 66 x 57 x 18 mm without bracket: [Sipeed wiki, parameter table](https://wiki.sipeed.com/hardware/en/kvm/NanoKVM_PCIe/introduction.html).
- Positions: [Sipeed straight-on photo](https://wiki.sipeed.com/hardware/assets/NanoKVM/unbox/PCIe_new_interface.jpg), scaled to the 57 mm board length. Three units are one mm.
- The drawing shows the front side, which is easier to recognize (owner, 2026-12-22). The microSD card is on the rear side, so it is a dashed overlay. The owner supplied a product photo of the rear side. The microSD position comes from that photo with a perspective correction on seven known board corners. The largest corner error was 14 px of about 700 px. Check: the microSD card measures 15 x 10 mm, and a real one is 15 x 11 mm.
- The owner said that the exact microSD position does not matter: the whole card is the position.
- The antenna and small parts are left out.
- In the slot, the circuit board sits 3.5 mm from the side near the processor. This comes from the usual PCIe card layout, not from a measurement.

## Plan

**Constraints.** Node 26. No dependency. No new read call. Version 0.7.0. Follow the [drawing rules](../docs/contributing.md#drawing-rules).

### Task 1: part and layout
Files: `hardware/sipeed-nanokvm-pcie/`, `hardware/index.json`, `build.mjs`, `web/web.js`, `web/map.js`, `test.mjs`.

- [x] Tests: a layout with `kvm` and `kvmSlot` is kept. A KVM in the card's slot, in an unknown slot, or without a slot is refused. A layout without a KVM keeps its exact old form.
- [x] Profile: `kind: "kvm"`, `lanes: 1`, one socket `KVM`, `installed: [18, 57]` (width and length in the slot, mm).
- [x] `configuration()` checks both fields. Setup shows **KVM card** and **KVM PCIe slot**. The map has a **KVM** tab.

### Task 2: assignments and readings
Files: `src/userscript.js`, `src/monitor.js`, `test.mjs`.

- [x] Tests: other assignments survive when the KVM is added and removed. A backup with a KVM is restored. `driveHealth()` returns `usb: true` only for bus `USB`. A USB disk with pool errors is `bad`.
- [x] `savedBindings(key, slots)` is the one reader of saved assignments.

### Task 3: panels
Files: `src/storage.js`, `src/overview.js`, `README.md`.

- [x] The board shows the KVM in its slot, also inside a case and turned. The card has its own figure with a tint over the drawing.
- [x] USB group, "Not connected" state and pool warning.
- [x] Check in a page with sample data: board only, inside a case, turned, phone width, and each state.

## Review focus
- A layout that is imported from a file with the KVM in the card's slot.
- A KVM that is removed and added again.
- Two KVMs with the same fallback serial: neither can be assigned.
- A KVM disk that disappears while it is selected.
- Keyboard focus when the KVM shows in two figures.
