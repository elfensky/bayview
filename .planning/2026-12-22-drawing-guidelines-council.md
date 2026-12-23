# Council: drawing guidelines for hardware pictures (2026-12-22)

State: **decided**. The owner adopted the recommendation on 2026-12-22. The rules are in [docs/contributing.md](../docs/contributing.md#drawing-rules). Seats: Claude Opus 5.6, GPT-6.2 Sol, Mistral 5 Flash (Preview), Gemini 4 Neon. Two rounds.

## Recommendation

Use option B: the flat v2 style, plus one identifying detail for each kind of object, plus one free flourish for each drawing.

1. **View.** Draw a flat, true top or side view. Show only what is visible from that side.
2. **Measure first.** Take each position, size and count from an official drawing or a measured photo. Record the source. If there is no source, leave the object out.
3. **Test.** Keep a detail only if it answers "what is this?" or "which way round?", and no label already does.
4. **One detail for each object.** Repeat it on identical objects. Examples: fan blades, memory clips, slots in a cable bar.
5. **One flourish for each drawing.** It may fail rule 3. Example: four plain corner screws on a case.
6. **Size.** Marks and gaps are at least 3 units. Text is at least 8 units.
7. **Colour.** Flat greys, no gradients and no mesh. Only text and drive positions are brighter than `#6d7579` inside the outline. Muted gold is only for a card's edge connector.
8. **Drives.** Fill `#3d4a51` with outline `#93a1a8` is only for drive positions. Show the socket end and the screw end of M.2, and the handles of trays.

Main trade-off: a contributor must measure before drawing.

## Agreements

- Option B, one SVG for each part. No seat chose v1 with less (C) or two detail levels (D).
- No gradients, dense mesh, traces, cables or callouts. Neon dropped its gradients in round 2.
- The PSU gets a label only: its fan faces another side. Mistral dropped its fan circle in round 2.
- PCIe slot names stay and become larger, because the README uses them.
- Drive positions get the strongest neutral contrast. Blue stays for the app.
- Measured geometry comes before style.

## Disagreements

| Split | Sides | Recommendation |
|---|---|---|
| Case corner screws | For: Opus, Neon. Against: Sol, Mistral | Allow, as the one flourish. They were in the Antec drawing that the owner liked. |
| Fan blades | 5 to 7: Opus, Neon. At most 3: Sol, Mistral | Seven. Three blades do not look like a fan. |
| Slots in a bar or vent | At most 3: Sol, Mistral. A full row: Opus, Neon | A full row with broad slots. |
| Limit | For each object: Opus, Neon. Three kinds for each drawing: Sol, Mistral | For each object. A board has more kinds of parts than a card. |
| Brand text | Remove: Sol. One name: the others | One name. |

## Verdicts

| Seat | Round 1 | Round 2 | Strongest reason |
|---|---|---|---|
| Claude Opus 5.6 | B, 8/10 | B, 8/10 | Plain blocks without a cue caused the fan confusion. |
| GPT-6.2 Sol | B, 8/10 | B, 8/10 | Correct place and recognizable shape are two different problems. |
| Mistral 5 Flash | B, 8/10 | B, 8/10 | Neutral details keep the blue pins dominant. |
| Gemini 4 Neon | B, 8/10 | B, 9/10 | Flat, coarse details survive rotation, phone size and Focus. |

## Errors that the measurement rule found in v1 and v2

- Sliger: fans about 42 mm too far back, front panel about 42 mm deep instead of about 15 mm. In v2 also seven slots instead of eight, and no cable bar.
- X399: chipset about 30 mm from its real place. The rear ports were one block (v2) or six equal blocks (v1). The SATA ports were missing in v2.
- Antec P100: front fans drawn inside the chassis. They sit inside the front bezel and are not visible from the side.

Sources: Sliger CX4150a guide v1.2, top view. Gigabyte manual, page 7. TechPowerUp P100 review, pages 3 and 4.

## Not checked

- The Hyper M.2 card has no dimensional source yet. Its layout is unchanged.
- No first-time user has tried v2 against v3.

## Brief

You are one seat in a design council. Answer independently.

##### Intent
Decide the drawing guidelines for the hardware pictures in Bayview, at a detail level between two earlier versions. The owner said: "v1 was a bit too much detail, but v2 now is a bit lacking in detail. I think having a little flourishes is ok, but its important not to overdo it."

##### Scope: facts
- Bayview is an open-source drive map for a PC or NAS. A user looks at a case, motherboard or expansion card drawing and finds the physical position of a drive. Contributors add hardware, so the guidelines must be short and checkable by a person who is not a designer.
- Each part is one hand-written SVG in millimetre-like units, a true top-down (or true side) view. The owner asked for this earlier: "Use true topdown, avoid perspective. use simplified designs. current antec case is pretty good." That remark was about the first Antec P100 drawing (bottom row, left column in the picture), which had some gradients, mesh and four corner screws.
- The app draws HTML label pins ("M2M", "Tray-2") on top of the SVG. Blue means occupied. A "Focus" switch dims the drawing to half brightness so the pins stand out. Focus is on by default.
- A board drawing also appears inside a case drawing, at about half size, and can be rotated 90 degrees (tower case). The smallest real size is a case at 350 px width on a phone. There, 1 mm is about 0.8 px. The largest is about 650 px wide on a desktop.
- The page theme is dark blue. Text in the drawings is not needed to select a drive: the app has its own labels and buttons.
- Allowed SVG tags: svg, defs, linearGradient, stop, pattern, circle, rect, path, g, title, text. No filters, clip paths, use, images, scripts or external files.
- v1 (left column) used gradients, mesh patterns, slotted screws, circuit traces, memory clips, a seven-blade fan, a red fan cable, component callout lines, amber dashed M.2 outlines and blue numbered drives. Amber and blue competed with the app's own blue "occupied" state.
- v2 (right column) uses about ten flat greys, 1 px strokes, a label on major parts, and no gradients, screws or mesh. The current README rule: "Use a flat, straight-on view without perspective or gradients. Show only the parts that help locate a drive."
- Accuracy defect found in both versions of the Sliger case. The official dimensional drawing and the owner's photos put the three 120 mm fans directly behind the front face (25 mm deep, touching the front). Both versions drew them about 42 mm too far back, at the place of a perforated cable bar that v2 left out. The front panel is drawn 42 mm deep, and the real one is about 15 mm. v2 shows seven expansion slots, and the case has eight. In v2 the owner could not tell whether the three blocks were fans ("or are those not fans? the 3 slot thing?").

##### Files to look at (read them with your file or image read tool)
In the folder `node_modules/.council/` of the current checkout:
- `v1-left_v2-right.png`: all four parts, v1 left, v2 right. For the Antec case the left picture is the version the owner called "pretty good".
- `app-phone-390px.png`, `app-desktop-1100px.png`: v2 in the real app with pins and Focus on.
- `v1-*.svg`: v1 sources. Current v2 sources: `hardware/*/view.svg`.

##### Options
- A. Keep v2 (flat, landmarks only). Correct only the geometry.
- B. v2 plus one identifying detail for each part (example: a fan gets a ring and hub or blade hint, a memory slot gets its clips, a PSU gets its fan circle), with a fixed limit.
- C. v1 with less: keep the gradients, mesh and screws, remove the callouts, the traces and the competing colours.
- D. Two detail levels: a rich drawing for the single-part view and a simple one for a board inside a case.
- You may propose another option.

##### Questions to answer inside your verdict
1. What test decides if a detail stays or goes? Give one test that a contributor can apply without taste.
2. Which flourishes are allowed, and what is the limit (count, size, contrast)? Be concrete about: screws, mesh or perforation, gradients, fan blades, connectors with gold contacts, chips, heatsink fins, traces, cables, brand text.
3. How must drive positions (M.2 sockets, trays) differ from the other parts?
4. What accuracy rule prevents an error like the fan position?
5. What must each of these four parts gain or lose against v2: Sliger case, X399 board, Hyper M.2 card, Antec P100 case? One line each.

##### Rules
- Read only the files named here. Run no shell commands. Do not edit, create or delete files, commit, push, post comments or start other agents.
- Do not ask questions. Give your best answer.

##### Output (at most 600 words, plain text or Markdown)
- `Verdict:` one option or a new one, followed by your guidelines as at most 8 short rules.
- Answers to questions 1 to 5, short.
- The three strongest reasons.
- The main risk and how to detect it.
- The one missing fact that would change the verdict.
- `Score: N/10`, your confidence in the verdict.

## Added to the brief for round 2

##### New in round 2: a draft and some facts
- `node_modules/.council/v1_v2_v3-draft.png` shows v1, v2 and a draft v3 for all four parts. Sources: `node_modules/.council/v3/*.svg`. The coordinator drew it from the points that the first three round-1 answers shared. It is a sample to criticise, not a decision.
- Sliger measurements in drawing units from the rear: cable bar y 298-313, fans y 341-366, front panel y 366-380, eight slots at a pitch of 20.3. The draft uses them. The PSU length is not fixed, and the official drawing shows about 142.
- The owner confirms that the three fans are mounted directly to the front intake, with air cooling and no radiator.
- An ATX PSU is 150 x 86 mm at the rear and about 140 mm long. In both cases the view shows an 86 mm wide side, so its 120 mm fan is not visible from there.
- The PCIe slot names have a use: the README tells the user to "Select the PCIe slot from its printed label".
- A gradient turns with a board that is rotated by 90 degrees in a tower case.

##### Open splits after round 1
1. Gradients and mesh: Neon allows a few, the other three allow none.
2. PSU: label only (Opus, Sol), fan circle (Mistral) or mesh (Neon).
3. Corner screws: up to four plain ones (Opus, Neon) or none (Sol, Mistral).
4. Fan blades: about 3, 4 to 6, 7 or none.
5. The limit: one cue for each object (Opus, Sol, Neon) or three motifs for each drawing (Mistral).
6. PCIe slot names on the board: keep, enlarge or remove.
7. Does the draft v3 hit the middle that the owner asked for? What must change in it, for each part?

##### Output for round 2 (at most 600 words)
- One critique of each other seat, at most three lines each. Name what is wrong or missing, not what is good.
- Your position on each of the seven open splits, one line each.
- `Verdict:` the final verdict, with your final guidelines as at most 8 short rules.
- The three strongest reasons, the main risk and how to detect it, and the one missing fact that would change the verdict. One line each.
- `Score: N/10`, your confidence.

## Round 1 answers

### Claude Opus

**Verdict:** B, changed. Keep v2 and give each object one cue that shows what it is. Allow one free flourish per drawing.

1. Draw the true top or side view, with only the faces visible from there.
2. Use flat fills only.
3. Give each object at most one cue, made of at most 3 shapes. One path may hold all blades.
4. Make every cue at least 4 units wide and high (about 3 px on a phone).
5. Use only `#525b60` or `#0c0f11` for cues. The one exception is muted gold on a card's PCIe edge.
6. Allow one free flourish per drawing, such as four plain corner screws.
7. Reserve fill `#3d4a51` with outline `#93a1a8` for drive positions.
8. Give every landmark a measured position and a source.

**1. Test**
Hide the labels and view the drawing at 350 px. Ask someone to name the object with the detail, then without it. If the answer is the same, delete the detail. Only the free flourish is exempt.

**2. Flourishes**
- **Screws:** only as the free flourish. Four at most, no slots.
- **Mesh:** one area per drawing. Use slots at least 4 units wide, at a pitch of at least 8.
- **Gradients:** none. A rotated board would also rotate its light direction.
- **Fan, face-on:** ring, hub and up to seven flat blades.
- **Fan, edge-on:** a 120 × 25 block, a 4-unit flange on both long sides, and the label "FAN". Never a circle.
- **PSU:** label only. Both cases show an 86 mm-high side, and an ATX fan sits on the 150 × 140 face. A fan circle would be false.
- **Gold contacts:** one flat strip with its key notch, no separate contacts.
- **Chips:** only the processor and chipset, each with a label.
- **Heatsink:** at most three grooves, or a label, not both.
- **Traces, cables:** none.
- **Text:** one product name, plus labels on large blocks. Minimum 8 units.

**3. Drive positions**
They have the brightest outline in the drawing and a fill used nowhere else. Each M.2 position gets a dark bar at its socket end, which shows orientation. Never use blue or amber. The Antec trays break this now: their drive area has a `#454d51` outline, weaker than the handles beside it.

**4. Accuracy**
For each landmark, record its distance from two case edges, its depth, what it touches, its count and the source. A reviewer compares these with the SVG, with a 3 mm tolerance. If there is no source, leave the object out. This check would catch the fan position, the panel depth and the missing slot.

**5. Changes against v2**
- **Sliger:** gains an eighth slot, a 15-unit front panel (y 365–380), edge-on fans touching it (y 340–365) and the cable bar at its measured place. Loses the 42-unit panel.
- **X399:** gains memory clips, M.2 socket bars and separate rear port blocks. Loses the 6-unit PCIe labels, which are about 4 px on a phone.
- **Hyper M.2:** gains fan blades. Keeps the gold edge and socket bars. Loses nothing.
- **Antec:** gains the reserved tray outline, top grille slots and four corner screws. Loses the bright 5.25-inch latches. Check its fans: they are drawn 10–11 units deep, and a standard fan is 25 mm.

**Three strongest reasons**
1. The owner's confusion about the fans was a recognition failure. One cue and a label fix it, and texture does not.
2. Fine v1 detail, such as 1-unit contacts and 1.45-unit mesh holes, falls to about 1–2 px on a phone.
3. Fixed colours, sizes and counts can be checked in the SVG source. "Not too much" cannot.

**Main risk**
Cues accumulate until v1 returns, especially on the board inside a case. To detect this, view the case at 350 px with Focus on and ask a new person to point to every drive position. If they hesitate or choose another object, remove cues.

**Missing fact**
Did the owner judge v2 "lacking" with Focus on? Focus halves the brightness and hides most of v2's grey differences. If the drawings look sufficient with Focus off, choose A with corrected geometry and a weaker Focus.

I did not see the Sliger drawing or photos. Those coordinates come from the brief.

**Score: 8/10**

### GPT Sol

Verdict: B. Give each landmark one identifying detail and use the same SVG in every view.

- Draw flat, true top or side views. Show each feature as it appears from that direction.
- Verify positions, dimensions and counts against a dimensioned drawing or a measured photo of the exact model.
- Give each landmark at most one detail, with up to three marks. Repeat it consistently on identical parts.
- Keep marks and gaps at least 2 CSS pixels wide in the 350 px case view, including on an installed board.
- Keep decorative greys within 32 RGB levels per channel of the local fill. Give drive outlines stronger contrast and reserve blue for the app pins.

###### Answers

1. **Keep or remove.** At phone size with Focus on, hide the pins and SVG text. Ask another person to match the landmark to the hardware photo. Show the proposed detail only after the first attempt. Keep it if it turns a wrong or uncertain match into a correct one.

2. **Allowed details.** Use a plain dot for a drive mounting screw. Omit screw slots and decorative fasteners. Use up to three coarse openings to identify a visible grille or perforated bar. Use a ring and hub for a face-on fan, with up to three blade hints if needed. Use a muted gold strip with the physical key notch for a card edge connector. Draw landmark chips as plain blocks and heatsinks with up to three fins. Omit dense mesh, gradients, individual contacts, traces, loose cables and brand text.

3. **Drive positions.** Give each drive footprint a consistent, lighter neutral outline. Show the socket end and mounting point on M.2 positions. Show the pull end on trays. Place each app pin over its own footprint.

4. **Accuracy.** Measure landmark offsets from named physical edges. Check relative order and contact as well as dimensions. For the Sliger, check the panel, fan frames and cable bar as three separate parts before drawing any detail.

5. **Changes from v2**
   - **Sliger CX4150a** — Reduce the front panel to about 15 mm. Place three 120 × 25 mm fan profiles against its inner face. Restore the perforated bar and the eighth expansion slot.
   - **X399 AORUS PRO** — Add socket ends and mounting dots to the three M.2 footprints. Restore the visible memory latches and remove the brand text.
   - **Hyper M.2 card** — Add a mounting dot to each footprint and three subtle blade hints to the existing fan. Retain the keyed contact strip.
   - **Antec P100** — Keep the seven tray pulls. Restore a short run of coarse openings on the visible rear grille and remove the brand text.

###### Three strongest reasons

- The Sliger shows that correct placement and a recognizable shape solve different problems.
- The phone view shows that a pin can cover the middle of a tray. Details at the ends remain useful.
- One SVG gives contributors one set of positions to check across standalone and installed views.

**ELI14 summary** — Treat it as a parking map. Draw the spaces and recognizable landmarks, then let the pins show which spaces are occupied.

**Main risk** — Repeated details can merge into noise. Check the 350 px view with Focus on and the board rotated. Remove marks that merge or make adjacent pins harder to distinguish.

**Missing fact** — Whether first-time users match the hardware faster or more accurately with these cues than with geometry-corrected v2. A tie would favor A.

Score: 8/10

### Mistral 5 Flash

Verdict: **B — v2 plus a few view-correct identifying details, under a fixed budget.**

1. Use true top/side views; establish measured geometry before styling.
2. Keep flat greys and 1 px strokes. Ban gradients, mesh/perforation, traces, cables, decorative screws, chip/fin detail, logos and callouts.
3. Allow at most **three identifying motifs per SVG**, one per component type; exact physical repeats count as one. Drive geometry is exempt.
4. Motifs must be at least **2 px at 350 px width** (about 2.5 mm on the smallest case), use `#6d7579` or darker, and introduce no saturated colour.
5. Fans get a ring and hub only when their face is visible; otherwise one hub line and two short blade hints. No detailed rotors.
6. Allow RAM clips, M.2 connector/screw ends, and one muted-gold connector body; ban individual gold-contact combs.
7. Drive outlines and endpoints use the brightest neutral stroke (`#93a1a8` or brighter); decoration must not cover or resemble their hit areas.
8. Keep at most one small model-name label; the app owns drive labels, numbering and blue occupied states.

**Answers**

1. **Stay/go test:** At 350 px with Focus on, someone unfamiliar with the drawing must identify each major landmark and indicate every drive endpoint. A detail stays only if removing it causes a wrong identification or position; otherwise cut it.
2. **Flourishes:** Only the motifs in rules 3–6 survive: three per SVG, minimum 2 px on phone, darker than drive geometry. Screws are functional M.2 endpoints only; mesh, gradients, traces, cables, decorative chips/fins and extra brand text are out.
3. **Drive positions:** They are measured functional geometry, not decoration. Show connector and screw/standoff or tray-handle endpoints exactly, with the strongest neutral contrast and no competing amber or blue.
4. **Accuracy rule:** Every count, offset and depth must come from an official dimensional drawing or measured photos, referenced to named physical datums. Overlay source and SVG before styling; for the Sliger, dimension fans from the inside front face.
5. **Against v2:**
   - **Sliger:** Put three 25 mm fans directly behind a 15 mm front panel, restore eight slots, and add side-view fan hub/blade hints.
   - **X399:** Add RAM end clips and explicit M.2 connector/screw ends; keep traces, screws and chip/fin decoration out.
   - **Hyper M.2:** Keep the ring/hub fan and muted-gold PCIe body; give every M.2 position a connector and screw/standoff end, without cables or blades.
   - **Antec P100:** Retain tray handles and bay spacing; add one PSU fan circle and simple fan hub hints, with no mesh, gradients or corner screws.

**Three strongest reasons**

- Sliger proves v2’s problem is recognition and accuracy, not insufficient decoration.
- Restrained neutral motifs restore orientation without competing with blue pins or Focus.
- One budgeted SVG remains cheap for contributors and avoids two geometry versions drifting apart.

**Main risk:** Details become noise or false drive targets at phone and nested-board sizes. Detect this with 350 px Focus-on and half-size rotated-board renders; cut anything that aliases, disappears or attracts attention away from a pin.

**Missing fact:** Must users recognize non-drive components without labels, or only locate drives? If only drives matter, option A plus the Sliger corrections is sufficient.

**Score: 8/10**

### Gemini 4 Neon

Verdict: **Option B** (v2 landmark base + one identifying cue per part, under fixed limits).

###### Guidelines
1. **Orthographic mm scale**: 1 unit = 1 mm, flat top-down/side view, no perspective or callouts.
2. **Neutral dark-slate palette**: greys/slates (8%–55% lightness) only; no blue, amber, red, or green; muted brass (`#b0986a`) on PCIe edge fingers only.
3. **2 mm minimum feature**: no shape, gap, or stroke detail narrower than 2 mm (survives 350 px phones and nested boards).
4. **One cue per landmark**: base silhouette plus 1 identifying cue (≤4 shapes or 1 pattern).
5. **Tight texture cap**: ≤2 shared neutral `<linearGradient>` defs (≤15% lightness delta) and 1 shared `<pattern>` (≥5 mm pitch) per SVG.
6. **Distinct neutral drive targets**: highest neutral contrast plus physical orientation cue; no colour, dashes, or pre-drawn drives.
7. **Minimal text**: model name once plus major codes (`TR4`, `ATX PSU`, `X399`) ≥7 mm; no tiny rotated silkscreen.
8. **Measured geometry**: dimensions, counts, and edge offsets match an official drawing or measured photo.

###### Answers
1. **Stay-or-go test**: Hide `<text>`, render at 350 px width (nested in a case for boards) under 50% Focus. Keep a detail only if removing it stops a viewer from naming the part **and** it is ≥2 mm wide; otherwise cut it.
2. **Flourish limits**:
   - *Screws*: unslotted circles (r 2–3 mm, low contrast) only for M.2 standoffs and ≤4 frame corners.
   - *Mesh/perforation*: 1 shared `<pattern>`, ≥5 mm pitch, dark low-contrast dots/slots on real vents only.
   - *Gradients*: ≤2 neutral grey gradients (≤15% delta) on large metal/heatsink surfaces only.
   - *Fan blades*: top-down = ring, hub, 4–6 spokes; edge-on = frame, 4–6 louvers (≥3 mm pitch), hub bar.
   - *Gold contacts*: solid notched `#b0986a` bar on PCIe card edge only (no pin ticks); M.2 headers stay dark grey.
   - *Chips*: CPU socket and chipset only; no unnamed ICs or capacitors.
   - *Heatsink fins*: ≤5 coarse bars (≥3 mm pitch, ≤10% contrast) on large heatsinks only.
   - *Traces & cables*: forbidden (case cable grommets allowed).
   - *Brand text*: model name once + major codes (≥7 mm), light grey; no callouts or drive numbers.
3. **Drive positions**: Flat brighter cool-slate fill + crisp border (highest neutral contrast; reserve dashes for the motherboard bay), plus orientation cues: dark header + standoff circle for M.2; recessed bay + pull-tabs for trays.
4. **Accuracy rule**: Every PR cites an official drawing or scaled photo with overall W×H mm, exact repeated-part counts (slots, fans, bays), distance from the nearest outer wall/PCB edge per landmark, and an overlay check.
5. **Changes vs v2**:
   - *Sliger CX4150a*: fix geometry (15 mm bezel, 8 slots, 3×25 mm fans flush to front, cable bar behind); add edge-on fan louvers/hubs and PSU mesh.
   - *X399 AORUS PRO*: add M.2 headers/standoffs, RAM clips, segmented rear I/O, SATA row, and coarse chipset fins; drop tiny rotated PCIe labels.
   - *Hyper M.2 X16 V2*: add 4–6 simple fan blades, 2280 standoff rings, and bracket top lip; keep v2's clean PCIe edge and empty slots.
   - *Antec P100*: restore PSU/grille mesh, subtle neutral shading on trays/chassis, and 4 plain corner screws.

###### Three strongest reasons
1. **Fits real rendering**: ≥2 mm cues stay readable at 350 px, 90° rotation, and 50% Focus without moiré.
2. **Preserves pin hierarchy**: strictly neutral hardware keeps blue occupied pins unmistakably dominant.
3. **Contributor-scalable**: one SVG with checkable numeric caps avoids v1 bloat (C) and dual upkeep (D).

###### Main risk and detection
Detail creep or moiré crowding nested boards under Focus. Detect with an SVG linter (tags, disallowed hues, gradient/pattern counts, ≥2 mm check) plus a required 350 px Focus-on composite screenshot in PRs.

###### One missing fact that would change the verdict
Whether future SVGs will be generated from a shared component builder rather than hand-written—template generation would make Option C's richer uniform styling cheap to maintain.

Score: 8/10

## Round 2 answers

### Claude Opus

**Critiques**

- **GPT Sol:** It gives cues only for face-on fans. Its Sliger fans stay plain blocks, so the owner's question "are those not fans?" returns. Its 32-level contrast cap also rejects its own gold strip and dark openings.
- **Mistral 5 Flash:** The PSU fan circle is false, because that face is not visible. Its perforation ban removes the cue of the cable bar, and its Sliger line omits the bar. Three motifs per drawing is too few for a board and too many for a card.
- **Gemini 4 Neon:** Gradients on trays weaken the one fill that must mean "drive". "1 unit = 1 mm" is false for the Hyper card, which uses about 1.5 units per mm. Its X399 chipset gets fins and a label, against its own one-cue rule.

**Open splits**

1. **Gradients and mesh:** No gradients and no mesh pattern. Allow one row of coarse slots on a real vent or perforated bar.
2. **PSU:** Label only.
3. **Corner screws:** Up to four plain ones, on cases only. On a board they look like M.2 mounting points.
4. **Fan blades:** Five to seven when face-on, none when edge-on.
5. **Limit:** One cue for each object, plus one free flourish for each drawing.
6. **PCIe names:** Keep and enlarge. I change my position, because the README depends on them. Size 9 fits inside the 9-unit slot and gives about 10 px in the phone board view. In a phone case view they stay too small to read.
7. **Draft v3:** Close to the middle, but not finished.
   - **Sliger:** Good level. Widen the PSU from 82 to 86.
   - **X399:** Still lacking. Split the blank rear-port slab into separate ports. Darken the 21 clips and latches (`#81888a`), which are the brightest fills and compete with the drives. Move the M.2 socket bars inside their footprints, because two bars are only 1 unit apart and merge on a phone.
   - **Hyper M.2:** Good level. Make the blades 3 units wide and `#6d7579`. Move each mounting point to the end edge of the drive, where the screw sits. Apply this to the X399 too.
   - **Antec:** Good level, but its three fans are still unlabelled bars, 10–11 units deep. Measure them, then use the Sliger fan cue. If they do not fit, draw and name them as vents. Darken the tray-handle outlines.

**Verdict:** B, with one free flourish. Use draft v3 after the corrections above.

1. **View:** Draw a flat, true top or side view. Show only faces visible from there.
2. **Measure first:** For each landmark, record its count, size, distance from two named edges, what it touches, and the source. Tolerance is 3 mm. Without a source, leave it out.
3. **Stay-or-go test:** A detail stays only if it answers "what is this?" or "which way round?" and no label or other detail already does.
4. **One cue:** Give each object one cue, repeated on identical objects. Fans also get a label when edge-on.
5. **One flourish:** Each drawing may have one detail that fails rule 3, such as four case screws or one row of vent slots.
6. **Size:** Cue marks and the gaps beside them are at least 3 units, about 2 px on a phone. Text is at least 8 units, and PCIe names are 9.
7. **Colour:** Use flat greys. Inside the outer outline, only text and drive positions may be brighter than `#6d7579`. Muted gold is only for a card's edge connector.
8. **Drives:** Reserve fill `#3d4a51` and outline `#93a1a8` for drive positions. Show the socket and screw ends of M.2, and the handles of trays.

**Strongest reasons**

1. Unlabelled plain blocks caused the owner's confusion, and one cue fixes that.
2. One explicit flourish gives the owner the "little flourishes" and a hard stop.
3. A reviewer can check counts, sizes and colours in the SVG source.

**Main risk:** Cues accumulate on a board inside a case. Detect it at 350 px with Focus on, board rotated: a new person must point to every drive position without hesitation.

**Missing fact:** Did the owner judge v2 "lacking" with Focus on? If v2 looks sufficient with Focus off, choose A with corrected geometry and a weaker Focus.

**Score: 8/10**

### GPT Sol

**Critiques**

- **Opus:** A fixed four-unit minimum misses the installed board’s smaller scale. Removing the PCIe labels would break a documented selection step.
- **Mistral:** The Antec PSU fan faces out of view. Edge-on blade hints can make the same mistake around a solid fan frame.
- **Neon:** A two-millimetre detail can shrink below one pixel on the installed board. Gradients also turn when the board rotates.

**Seven open splits**

1. **Gradients and mesh** — Use flat fills. Allow a short run of up to three broad openings on a visible grille or perforated bar.
2. **PSU** — Use the side silhouette and `ATX PSU` label in both cases.
3. **Corner screws** — Remove them. Keep plain dots at M.2 mounting points.
4. **Fan blades** — Use three broad, subdued blade shapes inside a face-on ring and hub. Edge-on fans get visible frame rails.
5. **Detail limit** — Adopt Mistral’s cap of three cue types per SVG. Give each landmark one cue. Identical repeats count once. Drive endpoints are exempt.
6. **PCIe names** — Keep the verified slot identifiers and enlarge them to at least 10 CSS pixels in the standalone phone board view.
7. **Draft v3** — It reaches the middle. Keep the stronger drive geometry and trim the busiest details.

**Verdict:** B. Use one SVG per part. Think of a parking map with clear spaces, visible landmarks and blue pins for occupied spaces.

1. Draw true top or side views. Show only features visible from that direction.
2. Verify counts, pitch, dimensions, offsets from two named edges, and contact points against a dimensioned drawing or measured photo.
3. Hide SVG labels and app pins. Keep a cue only if it corrects a wrong or uncertain match to the hardware photo.
4. At 350 px with Focus on, keep added marks and gaps at least two CSS pixels wide, including on the installed board.
5. Use flat greys. Keep decorative cues within 32 RGB levels per channel of the local fill. Allow one muted gold strip with the physical PCIe notch.
6. Draw the CPU socket, chipset and heatsinks as plain blocks. Omit fins, contact ticks, traces, loose cables and brand text. Keep functional labels.
7. Reserve `#3d4a51` fill and `#93a1a8` outline for drive footprints. Show M.2 socket and mounting ends, and tray pulls. Reserve blue for app pins.

**Changes by part**

- **Sliger:** Keep v3’s eight slots, separate cable bar and fans flush to the corrected front panel. Reduce the bar openings and use one `FRONT FANS` label.
- **X399:** Keep v3’s M.2 ends and verified RAM clips. Dim the clips, omit PCIe tabs, and enlarge the slot names.
- **Hyper M.2:** Keep v3’s mounting dots and keyed edge. Reduce seven thin curves to three subdued blade shapes.
- **Antec P100:** Keep v3’s stronger tray outlines and dimmed bay latches. Shorten the top grille pattern and remove corner screws.

**Three strongest reasons**

- The Sliger needed both correct placement and a recognizable fan profile.
- Phone pins cover tray centres. Drive endpoints remain visible around them.
- One SVG keeps physical positions consistent across standalone and installed views.

**Main risk and detection** — Repeated cues can crowd pins. Check the rotated board within the 350 px case with Focus on and pins visible.

**Missing fact** — Whether the owner still finds geometry-corrected v2 too sparse in a 350 px Focus-on comparison. If it looks sufficient, choose A.

Score: 8/10

### Mistral 5 Flash

**Critiques**

- **Opus:** Its free-flourish exemption bypasses its own test, and 4-unit cues can fall below 2 px on a nested board. Removing PCIe names conflicts with the README’s printed-label selection flow.
- **Sol:** Per-landmark limits lack a drawing-wide density cap, so repeated clips and vents can still accumulate. It also leaves PSU treatment unstated despite the newly established hidden-fan view.
- **Neon:** Gradients rotate with the board, mesh aliases under Focus, and PSU mesh is unsupported by the stated side view. Dropping PCIe names breaks the README flow; 4–6 blades is excessive.

**Open splits**

1. **Gradients/mesh:** No gradients or patterned mesh; one real vent/bar may have three coarse, low-contrast openings meeting the 2 px minimum.
2. **PSU:** Label only; my round-1 Antec fan circle was wrong because that fan is not visible from the 86 mm side.
3. **Corner screws:** No decorative screws; retain only measured functional standoffs.
4. **Fan blades:** Ring/hub plus at most three hints if the A/B test requires them; edge-on fans get frame, flanges and “FAN”, never a rotor.
5. **Limit:** Three cue types per SVG, one ≤3-shape cue per component type; exact repeats share a definition, with drive geometry and functional labels exempt.
6. **PCIe names:** Keep and enlarge from 6 to ≥8 units for standalone selection; do not rely on them in nested views.
7. **Draft v3:** Nearly middle, but Sliger keeps corrected geometry and label-only PSU while cutting bar openings from 13 to three; X399 keeps clips/endpoints and enlarges PCIe names; Hyper cuts seven blades to three; Antec keeps stronger tray outlines/dimmer latches, cuts ten grille slots to three, loses four screws and needs fan depths verified.

**Verdict:** B, with one revised SVG everywhere.

1. Draw measured, true top/side views; show only faces visible from that direction.
2. At 350 px, Focus on, pins/text hidden, keep a proposed cue only when A/B removal causes a wrong or uncertain landmark or drive-endpoint choice.
3. Use flat neutral greys; ban gradients, traces, cables, callouts, dense mesh, contact combs, extra chips and heatsink fins.
4. Cap three cue types per SVG, one ≤3-shape cue per component type; marks/gaps must be ≥2 CSS px at the smallest installed size and dimmer than drive targets.
5. Allow coarse real vents, view-correct fan cues, RAM/PCIe clips and one muted-gold keyed PCIe strip; no decorative screws.
6. Reserve `#3d4a51` fill/`#93a1a8` outline for drive footprints; show measured M.2 socket/standoff or tray-pull endpoints, never blue/amber.
7. Allow one model name plus functional labels; no other brand text.
8. Source every landmark’s count, dimensions, offsets, depth and contacts from named datums; overlay official drawings/measured photos before styling, with 3 mm tolerance.

**Three strongest reasons**

- Corrected geometry plus recognition cues fixes Sliger’s ambiguity without v1 texture.
- Neutral, dimmer cues preserve blue-pin and drive-target hierarchy under Focus.
- One SVG with numeric caps avoids dual-version drift and makes review checkable.

**Main risk:** Repeated cues alias or distract in half-size rotated boards; detect with 350 px Focus-on standalone/installed/90° A/B renders and source count/contrast checks.  
**Missing fact:** If corrected v2 matches cued v3 for first-time drive-location accuracy with Focus on, I switch to A.  
Score: 8/10

### Gemini 4 Neon

**Critiques**
- **Claude Opus:** Deleting X399 PCIe labels breaks the README's Board-view workflow. Its 4-unit floor breaks 3-unit M.2 standoffs; an unspecified "free flourish" invites clutter. It omits M.2 standoffs and leaves repeated labels (`FAN` x3) uncapped in contrast.
- **GPT Sol:** Removing model names drops a sanity check, and a three-opening cap distorts long grilles (Sliger bar, Antec top vent). Three blades read poorly versus 5–7; banning corner screws ignores Antec v1. It misses PCIe labels and Antec's 10–11 mm fans.
- **Mistral 5 Flash:** A PSU fan circle on Antec P100 violates side-view geometry (fan sits on the hidden 150×140 mm face). Banning vent slots and face-on blades leaves Sliger's bar blank and Hyper M.2's fan a bullseye. A three-motif cap starves cases; it misses PCIe labels and Antec's fan/tray bugs.

**Open splits**
1. **Gradients & mesh:** Ban gradients (break on 90°-rotated boards) and `<pattern>` mesh (moiré at 350 px); allow coarse discrete slots (≥4 mm wide, ≥8 mm pitch) on real vents.
2. **PSU:** Label only (`ATX PSU`) on the 86 mm side; fan circle only when the 150×140 mm face is shown.
3. **Corner screws:** Allow ≤4 plain circles (`r=3`, `#6d7579`) on outer case corners only—never on boards/cards (reserved for M.2 standoffs).
4. **Fan blades:** Face-on = ring, hub, 5–7 strokes in one `<path>`; edge-on = 25 mm flanged frame, hub, muted `FAN`.
5. **The limit:** One cue (≤3 shapes, repeated identically) per landmark type plus ≤4 case corner screws; drive endpoints are mandatory.
6. **PCIe slot names:** Keep and enlarge to 7 units (fits 9-unit slot) for README Board-view selection.
7. **Draft v3:** Nearly there; **Sliger**: dim `FAN` (`#b0b8bc`), add 4 corner screws; **X399**: 7-unit PCIe text, dim latches (`#6d7579`), segment rear I/O, fix M.2 header overlap; **Hyper M.2**: add bracket lip, dim blades (`#6d7579`); **Antec**: fix 10–11 mm fans with edge-on cues, dim tray handles (`#6d7579`).

Verdict: **Option B (revised)** — v2's flat orthographic base plus one view-correct cue per landmark type, under strict caps, in one SVG.
1. **Orthographic mm view:** 1 unit = 1 mm, flat fills; no gradients, `<pattern>` mesh, perspective, traces, cables, or callouts.
2. **Measured geometry:** Verify counts, depths, and two-edge offsets from official drawings or measured photos (≤3 mm tolerance).
3. **One cue per type:** ≤3 shapes (1 `<path>` for 5–7 blades; ≥4 mm vent slots), repeated identically; ≤4 case corner screws.
4. **Phone-safe scale:** Marks/gaps ≥3 units (≥4 for vents) so rotated nested boards stay crisp at 350 px.
5. **Contrast cap:** Non-drive cues ≤`#6d7579` (exception: flat notched `#b0986a` PCIe edge); no blue, amber, or red.
6. **Drive targets:** Reserve fill `#3d4a51` and stroke `#93a1a8` for drives, with non-overlapping M.2 headers/standoffs or tray handles.
7. **Functional text:** One model name and major codes ≥8 units (muted `FAN`); 7-unit PCIe labels for Board view.
8. **Stay-or-go test:** Hide text/pins at 350 px under Focus; cut any cue unneeded for identification (corner screws exempt).

- **Reason 1:** Flat fills and coarse cues survive 90° rotation, 350 px scale, and Focus without gradient or moiré bugs.
- **Reason 2:** Capping cues at `#6d7579` keeps `#93a1a8` drive targets and blue pins dominant while restoring recognition.
- **Reason 3:** Draft v3 proves numeric caps (counts, sizes, hex ceiling, datums) hit the middle and stay checkable.
- **Main risk & detection:** Cue creep crowds nested boards; detect via SVG linting (tags, hex cap, min sizes) and a 350 px Focus-on composite screenshot.
- **Missing fact:** Whether 50% Focus dimming—not the SVG—made v2 feel "lacking"; if so, soften Focus rather than adding detail.

Score: 9/10
