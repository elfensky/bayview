# Dashboard Panel Implementation Plan

Historical record of 2026-12-22. `ROADMAP.md` has what shipped.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the whole machine with live drive health in a panel at the top of the TrueNAS Dashboard.

**Architecture:** The Storage panel's drawing code moves to `src/panel.js`, so both panels draw drives the same way. Pure
rules (placing, faults, facts, geometry) live in `src/monitor.js` and `web/map.js` with unit tests. A new
`src/dashboard.js` renders the panel, and `src/userscript.js` mounts one panel per page from a small table.

**Tech Stack:** Plain JavaScript with no dependency, Node 26, `node --test`, Tampermonkey.

**Spec:** `.planning/2026-12-22-dashboard-and-apps-design.md`, step 1 only. The GPU, the Apps line and the sidebar page
get their own plans. Mockup: `.planning/files/drive-map/apps-dashboard-2.html`.

## Global Constraints
- Base: `origin/main` (0.6.0). In this worktree, run `git merge --ff-only origin/main` first.
- After each change in `web/`, `src/` or `hardware/`: `npm run build`, then `npm test`. Commit the generated files.
- Read calls only, over the connection that TrueNAS has open. No token, no second connection, one call at a time.
- "No reading" is grey and never looks healthy. Memory and CPU are blue with the words "No health reading", never green.
- Colour is never the only signal. The pulse stops with reduced motion.
- No serials, hostnames or machine data in files, tests or commits. Test serials look like `TEST-A`.
- The Storage page must look and work as before.

## Differences from the design
- Memory text: "126 GiB found, ECC", not "128 GB installed". TrueNAS reports the memory that the system can use, which is
  less than the installed modules. "Installed" would be a false statement.
- `system.info` runs in the same cycle as the drive reads, after them, until it has one answer. The design has a separate
  retry every two seconds. One cycle needs no queue, and an account without access is asked every ten seconds, not two.

## Review Focus
1. Reload on the Dashboard: no connection exists at first. The panel says "Waiting for TrueNAS", then fills. (Task 1)
2. The connection drops: green drives turn grey, and no drive is called missing. (Task 1)
3. No layout, or a drive without a socket, and that drive fails: it is still named as a fault. (Task 2)
4. A board without `cpu` and `memory` in its profile: no mark and no error, and the facts still show. (Task 2)
5. A second drive fails after the user selected a part: the selection stays, and the list names the new fault. (Task 2, 3)

---

### Task 1: Share the Storage drawing and the read cycle

No visible change. A reviewer can reject this task alone if Storage changes.

**Files:**
- Create: `src/panel.js`
- Modify: `src/storage.js`, `src/monitor.js`, `build.mjs` (add `src/panel.js` before `src/storage.js` in the file list)
- Test: `test.mjs`

**Interfaces, produced:**
- `src/monitor.js`: `placeDrives({slots, bindings, occupied, drives, live}) → {placed, loose}`. Moved from `render` in
  `storageMap`. `live` is true when the last read succeeded. Items keep today's fields, with `key` and `socket`.
- `src/panel.js`, moved out of `storageMap` and its style without a change in output:
  - `panelStyle` (string): the rules that both panels use.
  - `node(parent, tag, text, className) → Element` (today `add`)
  - `driveButton(parent, item, selected, choose) → Element` (today `drive`)
  - `drawPart(parent, base, {chassis, board, card, connector, items, selected, choose}) → Element`: one figure with its
    drives. Returns the `.art` element.
  - `readings(box, item)`: the title, the note, the list of values and the disk report link.
  - `reportLink(parent, text, href)`: a link with today's in-page navigation.
- `src/storage.js`: `watchDrives(answer, once) → stop`. `once` is an optional read, such as `['system.info',[]]`. It runs
  after the drive reads of a cycle, until it has one answer, then never again. The result gets the field `once`: the
  answer, or null. A missing answer never makes the drive reading fail. `ask` does not change.
- `src/storage.js` must still load alone, because a test runs only that file. Use `panelStyle` and the other names from
  `src/panel.js` inside `storageMap`, not at the top level.

- [ ] **Step 1: Write the failing tests**

```js
const place = patch => placeDrives({slots:['S1','S2','S3'],bindings:{S1:'TEST-A',S2:'TEST-X'},occupied:['S3'],
  drives:driveHealth(nas()),live:true,...patch});
test('a placed drive keeps its reading and a lost one is a problem', () => {
  const {placed,loose} = place();
  assert.deepEqual(placed.map(p=>[p.socket,p.state,p.note]),
    [['S1','ok','Online, no errors'],['S2','bad','Not detected'],['S3','empty','Choose drive']]);
  assert.deepEqual(loose.map(d=>d.serial),['TEST-B','TEST-C','TEST-D']);
});
test('without a current reading nothing looks healthy or lost', () => {
  const {placed,loose} = place({live:false});
  assert.deepEqual(placed.map(p=>p.state),['unknown','unknown','empty']);
  assert.ok(loose.every(d=>d.state === 'unknown' && d.note === 'No reading'));
});
```

Extend the existing test 'live readings use the open TrueNAS connection…' with a second watch,
`watchDrives(answer, ['system.info',[]])`, on an open connection:
- `system.info` is refused: the drives are there, and `once` is null. `main.sent` has `system.info` after `alert.list`.
- The next cycle asks again and gets an answer. The cycle after it does not send `system.info`, and `once` still has
  the answer.
- The first watch, without `once`, never sends `system.info`. The list of six methods in the test stays as it is.

- [ ] **Step 2:** Run `node --test test.mjs`. Expected: FAIL, `placeDrives` is not exported.
- [ ] **Step 3:** Implement `placeDrives` and `once` in `watchDrives`.
- [ ] **Step 4:** Move the drawing code to `src/panel.js` and use it in `storageMap`. Move code, do not rewrite it.
- [ ] **Step 5:** Run `npm run build && npm test`. Expected: all tests pass.
- [ ] **Step 6:** Commit: `refactor: share the drive drawing and the read cycle`

---

### Task 2: Rules for faults, facts and marks

**Files:**
- Modify: `web/map.js`, `src/monitor.js`, `hardware/gigabyte-x399-aorus-pro/profile.json`, `build.mjs`
- Test: `test.mjs`

**Interfaces:**
- Consumes: `placeDrives` items from Task 1.
- Produces:
  - `src/monitor.js`: `faults(items) → items`: only `bad` and `warn`, `bad` first, otherwise in the given order.
  - `src/monitor.js`: `driveFact(placed, loose) → {state, text}`.
  - `src/monitor.js`: `machineFacts(info) → {memory:{state,text,note}, cpu:{state,text,note}}`, `info` from
    `system.info` or null. New state `found`, drawn in the blue of `unused`.
  - `web/map.js`: `marks(chassis, board, connector) → [{key, x, y, w, h}]` in case units. `x` and `y` are the centre,
    as for sockets. Keys: `part:memory` (one per bank), `part:cpu`, `part:card`. `connector` is an id or null.
- Profile fields, `[x, y, w, h]` from the top left in board units. Values for this board, from its drawing:
  `"cpu": [160,102,120,77]`, `"memory": [[150,62,142,33],[150,188,142,32]]`. Both are optional. `build.mjs` checks that each
  rectangle has four finite numbers, a positive size, and lies inside `size`.
- The card strip is 20 units wide, centred on the connector, from `y` 0 to the full board height.

- [ ] **Step 1: Write the failing tests**

```js
test('faults name every bad drive first, placed or not', () => {
  const list = [{key:'a',state:'warn'},{key:'b',state:'ok'},{key:'c',state:'bad'},{key:'d',state:'unknown'},{key:'e',state:'bad'}];
  assert.deepEqual(faults(list).map(f=>f.key),['c','e','a']);
  const {placed,loose} = placeDrives({slots:[],bindings:{},occupied:[],live:true,drives:driveHealth(nas({a:{status:'FAULTED'}}))});
  assert.deepEqual(faults([...placed,...loose]).map(f=>f.serial),['TEST-A']);
});
test('the drive fact counts only what is known', () => {
  const items = (...all) => all.map(state=>({state}));
  const fact = (placed,loose = []) => driveFact(placed,loose);
  assert.deepEqual(fact(items('ok','ok','empty')),{state:'ok',text:'2 of 2 online, no errors'});
  assert.deepEqual(fact(items('ok'),items('unused')),{state:'ok',text:'1 of 2 online, no errors. 1 not in a pool. 1 not placed.'});
  assert.deepEqual(fact(items('ok','bad','warn')),{state:'bad',text:'1 of 3 has a problem'});
  assert.deepEqual(fact(items('ok','warn','warn')),{state:'warn',text:'2 of 3 have a warning'});
  assert.deepEqual(fact(items('ok','unknown')),{state:'unknown',text:'1 of 2 has no reading'});
  assert.deepEqual(fact([]),{state:'unknown',text:'No drives found'});
});
test('memory and processor are found, never healthy', () => {
  const info = {physmem:134_900_000_000,ecc_memory:true,model:'Demo CPU',physical_cores:12};
  assert.deepEqual(machineFacts(info),{memory:{state:'found',text:'126 GiB found, ECC',note:'No health reading'},
    cpu:{state:'found',text:'Demo CPU, 12 cores',note:'No health reading'}});
  for (const fact of Object.values(machineFacts(null))) assert.deepEqual(fact,{state:'unknown',text:'No reading',note:''});
});
test('marks follow the board into a rack case and a turned tower', () => {
  const part = id => library.find(p=>p.id === id);
  const board = part('gigabyte-x399-aorus-pro');
  const find = (chassis,key) => marks(part(chassis),board,'PCIEX16_2').filter(m=>m.key === key);
  assert.deepEqual(find('sliger-cx4150a','part:cpu'),[{key:'part:cpu',x:247,y:158.5,w:120,h:77}]);
  assert.deepEqual(find('antec-p100','part:cpu'),[{key:'part:cpu',x:156.5,y:152,w:77,h:120}]);
  assert.equal(find('sliger-cx4150a','part:memory').length,2);
  assert.deepEqual(find('sliger-cx4150a','part:card'),[{key:'part:card',x:92,y:140,w:20,h:244}]);
});
test('a board without processor or memory positions has no marks', () => {
  const board = {size:[305,244],connectors:[]};
  assert.deepEqual(marks({mount:[0,0,305,244]},board,null),[]);
});
```

- [ ] **Step 2:** Run `node --test test.mjs`. Expected: FAIL, `faults` is not exported.
- [ ] **Step 3:** Implement the four functions, the two profile fields and the check in `build.mjs`. For `marks`, map two
  opposite corners with `onBoard`, then take the centre and the absolute size.
- [ ] **Step 4:** Run `npm run build && npm test`. Expected: all tests pass, and `web/catalog.json` has the new fields.
- [ ] **Step 5:** Commit: `feat: locate processor, memory and card, and rank drive faults`

---

### Task 3: The panel on the Dashboard

**Files:**
- Create: `src/dashboard.js`
- Modify: `src/userscript.js`, `src/storage.js` (one constant), `build.mjs` (file list, version `0.7.0`), `README.md`
- Test: `test.mjs`

**Interfaces:**
- Consumes: everything from Task 1 and 2.
- Produces:
  - `src/storage.js`: `const machine = ['system.info',[]]`, given to `watchDrives` as `once`. AGENTS.md says that all read
    calls stay in this file. Add `'system.info'` to the list in the test 'the script talks only to this NAS…'.
  - `src/dashboard.js`: `dashboardMap(host, storage, configure) → {host, render, stop}`, as `storageMap`.
  - `src/userscript.js`: `storagePanel` becomes `pagePanel(root)` with this table. Header rule and removal stay the same.

| Path | Page element | Opens |
|---|---|---|
| `/^\/ui\/storage\/?$/` | `ix-pools-dashboard` | `storageMap` |
| `/^\/ui\/dashboard\/?$/` | `ix-dashboard` | `dashboardMap` |

**What the panel shows** (the spec's Dashboard section, with these values):
- Title: "Waiting for TrueNAS", "No current reading", or the text of `driveFact`, with its state. Time and setup button as
  on Storage.
- Drawing: `drawPart` with the case, always. Marks first, drives above them. Height about 300 px on a wide page.
- The card mark has the text "Card", the worst state of its drives as an outline, and "⚠" when that state is `bad`.
- Fact rows: Drives, Memory, CPU. Each row is a button that selects its part. Drives selects the first fault.
- Fault list: one button per item of `faults`, with name, socket and note. No list without a fault.
- Selection: `chosen ?? faults[0]?.key`. `chosen` is set only by the user, and is dropped when its key no longer exists.
- Details: a drive uses `readings`. Memory and CPU show their fact and `reportLink` to `/ui/reportsdashboard/memory` or
  `/ui/reportsdashboard/cpu`. An empty socket shows "Open Storage to place a drive", with a link to `/ui/storage`.
- The side view of the card (`drawPart` with the card) opens when the card or a drive on it is selected.
- Without a readable layout: facts, fault list and "Set up hardware". No drawing.

- [ ] **Step 1: Write the failing test.** Extend 'the drive panel lives only on the Storage page…' into 'each panel lives
  only on its own page'. Give the sandbox a `dashboardMap` stub that counts like `storageMap`. Assert:
  - `/ui/dashboard` with an `ix-dashboard`: `dashboardMap` opens once in two ticks, and `storageMap` never.
  - From `/ui/dashboard` to `/ui/storage`: the first stops once, the second opens once.
  - `/ui/dashboard/x`: nothing opens.
  - Sign-out on `/ui/dashboard`: the panel stops.
- [ ] **Step 2:** Run `node --test test.mjs`. Expected: FAIL, `dashboardMap` is never called.
- [ ] **Step 3:** Implement `pagePanel` and `dashboardMap`.
- [ ] **Step 4:** README: a section "See the whole system on the Dashboard" with the colours, the meaning of blue, and the
  sentence "The card strip shows the slot, not the real size of the card". Add `system.info` to the list of read calls, and
  name the Dashboard there. In "Contribute a part", add the optional `cpu` and `memory` fields.
- [ ] **Step 5:** Run `npm run build && npm test`. Expected: all tests pass.
- [ ] **Step 6: Check on a real TrueNAS**, signed in by the owner, with temporary in-memory storage and read calls only:
  - The panel appears once, also after leaving and returning. A reload keeps the sign-in.
  - Dashboard edit mode: widgets still move and save is not pressed. The edit buttons are not covered.
  - Disk, memory and CPU links open the right report. Two different disks are tried.
  - Storage looks as before.
  - Faults are shown with changed answers in the page, never with a real drive.
  - Dark and light theme, 390 px width, keyboard only, reduced motion, rack case and tower case.
  - Screenshot at the owner's normal window size: is the first widget row still visible? If not, ask the owner.
- [ ] **Step 7:** Commit: `feat: show the whole system on the TrueNAS Dashboard`
