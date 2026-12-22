# Parts catalog

Goal: cover the hardware that homelabs use, so that a user finds the case, the board and the drive positions without `Unlisted`.

## Decisions (Andrei, 2026-12-22)

1. A front view is allowed when the drives sit behind the front panel.
2. A part without a flat source for its drive positions is replaced by a runner-up. Nothing is drawn from memory.
3. Cases with a front view and complete machines are selectable in the app. Sockets are a reference library only.

## Ranking

- Desktop cases and consumer boards: number of ratings on PCPartPicker, summed per model over the six top-rated pages, read on 2026-12-22. Ratings favour cases and boards that people build with, not only storage builds.
- Server cases, server boards, NAS chassis and mini systems: judged from forum threads, reviews and used-market availability. No count exists. The order is a judgement.
- Reddit blocks automated reading. No claim here rests on a Reddit thread.

### Desktop cases (ratings)

Meshify C 597 · 4000D Airflow 495 · S340 427 · Define R4 346 · H510 309 · H440 305 · O11 Dynamic 257 · Eclipse P400 family 365 · Carbide 200R 193 · NR200 family 196 · Q300L 186 · Phantom 410 182 · Define R5 157 · Obsidian 750D 155 · Air 540 153 · Core V1 152 · N200 140 · Lancool II Mesh 138 · Fractal North 133 · Core V21 129 · Pure Base 500DX 125 · Vengeance C70 109 · AP201 107 · Montech XR 104 · O11 Dynamic EVO 102.

Added for storage: Define 7 XL, Define 7, Define R6, Meshify 2, Enthoo Pro, Antec P280.

### Consumer boards (ratings)

TUF X570-Plus 244 · B450 Tomahawk MAX 230 · Strix B450-F 156 · Z77 Extreme4 150 · MAG B650 Tomahawk 149 · M5A97 R2.0 149 · B550M PRO-VDH WiFi 148 · MAG B550 Tomahawk 136 · B450M Pro4 136 · GA-990FXA-UD3 133 · Z87-G45 Gaming 128 · B550-A PRO 121 · Strix B550-F 182 · Z170-A 110 · Maximus VI Hero 107 · Z97-Gaming 5 105 · Z97-A 102 · Maximus VII Hero 99 · MAG X570 Tomahawk 97 · B650 Aorus Elite AX 97 · B450 Gaming Pro Carbon 96 · MPG X570 Gaming Edge 95 · B550I Aorus Pro AX 94 · MPG B550 Gaming Plus 92 · Strix B350-F 89.

## Result

130 cases and complete systems, 76 motherboards, one carrier card, one KVM and 67 sockets, with the unlisted placeholders.

| Planned | Drawn | Reason |
| --- | --- | --- |
| Montech XR | Phanteks Enthoo Primo | No flat source |
| Jonsbo N1 | SilverStone CS381 | No flat source |
| SilverStone RM41-506 | Rosewill RSV-L4412U | No flat source |
| Beelink ME mini | UGREEN DXP2800 | No flat source |
| NUC7i5BNH | NUC 11 Pro | No flat source |
| HP Z2 Mini G4 | Lenovo ThinkCentre M710q | No flat source |
| Lenovo M720s | Lenovo ThinkCentre M75q Gen 2 | No flat source |
| Fractal Node 202, OptiPlex 9020 MT | None | No flat source |
| AMD socket SP7 | None | No proof of a release |

## Limits

- One view per part. Drives on two faces get two true views in one drawing.
- Tray levels that a 5.25 inch bay blocks are left out in the Define 7, Define 7 XL and Define R6.
- The M.2 places of the TerraMaster, ZimaCube, QNAP, AOOSTAR and DXP2800 are not drawn.
- The rear M.2 of the B550I Aorus Pro AX is beside its true place, with the label BACK.
- The depth of Tray-3 and Tray-4 in the TS140 and the place of M.2 slot 0 in the MS-01 are inferred.
- An E-ATX board can cover some trays in the case view.
- The new parts have no view of their USB ports.
- The research files list what was found at the start. `sources.json` lists what each drawing uses.
