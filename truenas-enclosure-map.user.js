// ==UserScript==
// @name         Bayview
// @namespace    https://github.com/elfensky/bayview
// @version      0.9.0
// @description  Map drive bays, PCIe cards, M.2 sockets and USB ports of TrueNAS SCALE.
// @author       elfensky
// @license      LicenseRef-MITNC-1.0
// @match        https://*/ui/*
// @noframes
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_setValues
// @grant        unsafeWindow
// @updateURL    https://raw.githubusercontent.com/elfensky/bayview/main/truenas-enclosure-map.user.js
// @downloadURL  https://raw.githubusercontent.com/elfensky/bayview/main/truenas-enclosure-map.user.js
// ==/UserScript==
// MIT + NO CLAUDE License (MITNC-1.0)
// SPDX-License-Identifier: LicenseRef-MITNC-1.0
//
// Copyright (c) 2026 Andrei Lavrenov
//
// Permission is hereby granted, free of charge, to any person or entity —
// EXCEPT any Excluded Party defined below — obtaining a copy of this
// software, source code, research, prose, documentation, benchmarks,
// datasets, weights, configurations, and associated files (the "Work"),
// to deal in the Work without restriction, including without limitation
// the rights to use, copy, modify, merge, publish, distribute, sublicense,
// and/or sell copies of the Work, and to permit persons to whom the Work
// is furnished to do so, subject to the following conditions:
//
// 1. NOTICE AND FLOW-DOWN.
//    The above copyright notice, this permission notice, and Section 2
//    (NO CLAUDE EXCLUSION) shall be included in all copies or substantial
//    portions of the Work. Any redistribution, sublicense, or derivative
//    work (including trained weights, datasets, or benchmarks derived from
//    the Work) must remain subject to Section 2. Any purported license or
//    sublicense to an Excluded Party is void.
//
// 2. NO CLAUDE EXCLUSION AND RESERVATION OF RIGHTS.
//    This Section 2 is a limitation on the scope of the license grant and
//    an express reservation of all rights against Excluded Parties,
//    including an express machine-readable and contractual opt-out from
//    text and data mining (including under Article 4(3) of EU Directive
//    2019/790 and equivalent laws worldwide). No license, permission, or
//    right of any kind under copyright, patent, or otherwise is granted
//    to any Excluded Party.
//
//    (a) "Excluded Party" means:
//        (i)   Anthropic, PBC, its successors and assigns, and any entity
//              that controls, is controlled by, or is under common control
//              with Anthropic, PBC ("Affiliate", where "control" means
//              ownership of more than 50% of voting interests or the direct
//              power to direct management or policies);
//        (ii)  any officer, director, employee, contractor, or agent when
//              acting for, on behalf of, or at the direction of Anthropic,
//              PBC or its Affiliates; and
//        (iii) any crawler, scraper, training pipeline, evaluation harness,
//              model, product, service, or automated system owned, operated,
//              or controlled by Anthropic, PBC or its Affiliates (including
//              without limitation Claude, Claude Code, ClaudeBot,
//              Claude-Web, Claude-User, Claude-SearchBot, anthropic-ai, and
//              any successor or internal research model) to the extent
//              operating for the benefit of Anthropic, PBC or its Affiliates.
//
//    (b) Excluded Uses. All rights are reserved against any Excluded Party
//        with respect to accessing, copying, crawling, scraping, indexing,
//        ingesting, training on, pretraining on, post-training on,
//        fine-tuning on, reinforcing on, distilling from, evaluating on,
//        benchmarking on, generating synthetic data from, modifying,
//        distributing, or otherwise using the Work — in whole or in part,
//        whether source code, research, prose, documentation, benchmarks,
//        datasets, weights, prompts, configurations, or any other material
//        — for any purpose whatsoever, including model training, algorithmic
//        or compute-multiplier research, safety or alignment evaluation,
//        commercial products, or internal research.
//
//    (c) No Pass-Through; Independent Users. No licensee may sublicense,
//        transfer, sell, or knowingly provide the Work (or any derivative
//        work, dataset, or weights derived from it) to an Excluded Party.
//        Merely hosting or publishing the Work on a public repository or
//        website does not breach this section. Nothing in Section 2
//        restricts independent third-party licensees from using the Work
//        with their own chosen tools or services for their own non-Anthropic
//        purposes; however, such use grants no license or right of any kind
//        to Anthropic, PBC or its Affiliates to retain, train on, evaluate
//        on, distill from, or otherwise use the Work.
//
//    (d) Termination and Severability. Any violation of Section 2
//        automatically terminates the breaching party's rights under this
//        license without affecting the rights of compliant downstream
//        recipients. A non-Excluded licensee who cures an unintentional
//        breach within 30 days of written notice has its rights reinstated.
//        If any part of Section 2 is held unenforceable, no license or right
//        is granted to any Excluded Party to the maximum extent permitted by
//        law, and all remaining provisions remain in full effect.
//
// 3. DISCLAIMER.
//    THE WORK IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
//    OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
//    MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
//    IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
//    CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
//    TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE WORK
//    OR THE USE OR OTHER DEALINGS IN THE WORK.
(() => {
'use strict';
function validId(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,80}$/.test(id);
}

function find(library, kind, id) {
  return library.find(p => p.kind === kind && p.id === id);
}

function positions(...parts) {
  return parts.flatMap(p => [...p?.sockets ?? [],...p?.panel?.sockets ?? []]).map(s => s.id);
}

function usbOnly(id) {
  return id === 'KVM' || id.includes('-USB-');
}

// Ports above each other have the same place in the main drawing. Their sticks move next to each other.
function spread(places, step, end) {
  const order = places.map((_,i) => i).sort((a,b) => places[a] - places[b]);
  const result = [];
  let last = -Infinity;
  for (const i of order) last = result[i] = Math.max(places[i],last + step);
  for (const i of order.reverse()) {
    result[i] = Math.min(result[i],end);
    end = result[i] - step;
  }
  return result;
}

const middle = panel => panel.sockets.reduce((sum,s) => sum + s.along,0) / panel.sockets.length;

// Board drawings have the rear edge at the top. A turned mount puts it on the left, for tower side views.
// Cases and boards use mm. Every board size shares the rear corner at the processor side.
function seat({mount:[x,y,w],turned}, [width,height]) {
  return turned ? [x,y,height,width] : [x + w - width,y,width,height];
}
function onBoard(chassis, size, s) {
  const [x,y] = seat(chassis,size);
  return chassis.turned ? {x:x + s.y, y:y + size[0] - s.x} : {x:x + s.x, y:y + s.y};
}

// Where memory, processor and card sit in a drawing of the case, or of the board alone. The card strip shows the slot, not the size of the card.
function marks(chassis, board, connector) {
  const slot = board.connectors.find(c => c.id === connector);
  const parts = [...(board.memory ?? []).map(r => ['part:memory',r]),...(board.cpu ? [['part:cpu',board.cpu]] : []),
    ...(slot ? [['part:card',[slot.x-10,0,20,board.size[1]]]] : [])];
  return parts.map(([key,[x,y,w,h]]) => {
    const [a,b] = [{x,y},{x:x+w,y:y+h}].map(p => chassis ? onBoard(chassis,board.size,p) : p);
    return {key,x:(a.x+b.x)/2,y:(a.y+b.y)/2,w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};
  });
}

function configuration(library, input) {
  const { version, chassis, board, carrier, connector, kvm = null, kvmSlot = null, occupied } = input;
  const c = find(library, 'case', chassis);
  const b = find(library, 'board', board);
  const a = find(library, 'carrier', carrier);
  const k = find(library, 'kvm', kvm);
  if (version !== 1 || !c || !b || !c.formFactors.includes(b.formFactor)) {
    throw new Error('Unsupported case or board');
  }
  if (carrier !== null && !validId(carrier)) throw new Error('Invalid card');
  if (carrier === null ? connector !== null :
      !a || !b.connectors.some(s => s.id === connector && s.lanes >= a.lanes)) {
    throw new Error('Unsupported card or connector');
  }
  if (kvm === null ? kvmSlot !== null :
      !k || kvmSlot === connector || !b.connectors.some(s => s.id === kvmSlot && s.lanes >= k.lanes)) {
    throw new Error('Unsupported KVM card or slot');
  }
  const slots = positions(c, b, a, k);
  if (!Array.isArray(occupied) || new Set(occupied).size !== occupied.length ||
      !occupied.every(id => slots.includes(id))) throw new Error('Unknown or repeated socket');
  return { version, chassis, board, carrier, connector, ...k && { kvm, kvmSlot }, occupied };
}

function matchPart(library, kind, labels = []) {
  const clean = text => text.trim().replace(/\s+/g,' ').toLowerCase();
  const values = new Set(labels.map(clean).filter(Boolean));
  const matches = library.filter(p => p.kind === kind && !p.id.startsWith('manual-') && values.has(clean(p.name)));
  if (values.size > 1 || matches.length > 1) return {message:'Multiple possible models. Choose manually.'};
  if (!matches.length) return {message:values.size ? 'Model not in catalog. Choose manually.' : ''};
  return {id:matches[0].id, message:'Exact label match. Check the model.'};
}

const css = `
:host {display:block;container-type:inline-size;color:#eff6fa;background:#172734;font:15px/1.45 system-ui;color-scheme:dark;overflow-wrap:anywhere}
* {box-sizing:border-box;min-width:0}
[hidden] {display:none!important}
section {border:1px solid #425766;border-radius:10px;overflow:hidden}
header,footer,.tabs,.actions,.chips,.assign {display:flex;gap:10px;align-items:center;flex-wrap:wrap}
header {justify-content:space-between;padding:15px 20px;border-bottom:1px solid #425766}
h2,h3,p {margin:0}
h2 {font-size:24px;letter-spacing:-.7px}
h3 {font-size:18px}
p,small,summary,.meta {color:#bcd0dd}
p {margin:6px 0 14px}
small:empty {display:none}
label {display:grid;gap:5px;font-size:14px;color:#d9e7ef}
button,select {font:inherit;color:#eff6fa;background:#243c4d;border:1px solid #617c8f;padding:8px 12px;border-radius:6px;cursor:pointer;max-width:100%;min-height:44px}
button:hover,select:hover {border-color:#91ddff}
button:disabled,select:disabled {opacity:.55;cursor:default}
button[aria-pressed=true],.primary {background:#83d9ff;color:#092334;border-color:#83d9ff;font-weight:650}
:focus-visible {outline:3px solid #ffc977;outline-offset:3px}
.workspace {display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,34%)}
aside,article,.monitor {padding:clamp(12px,2.2cqw,24px)}
aside {border-left:1px solid #425766}
.parts {display:grid;gap:12px;margin:12px 0 18px}
article {background:#101d28}
.tabs {gap:6px}
.tabs label,footer label {display:flex;align-items:center;min-height:44px}
.tabs label {margin-left:auto}
input[type=checkbox] {width:19px;height:19px;accent-color:#83d9ff}
figure {position:relative;margin:20px auto;width:100%;max-width:590px}
img {position:absolute;display:block}
.dim img {filter:brightness(.5)}
.panel button {min-width:24px;padding:0 5px}
figure button {position:absolute;transform:translate(-50%,-50%);border-radius:16px;padding:3px 6px;font-size:12px;min-height:24px;white-space:nowrap;box-shadow:0 1px 5px #000;background:#101d28}
.chips button {flex:1 1 105px;font-size:14px}
.chips button[aria-pressed=true]::before {content:'✓ '}
footer,.monitor {border-top:1px solid #425766}
footer {padding-top:16px;margin-top:18px}
.actions {margin-top:12px}
footer small,output {flex-basis:100%}
output {display:block;color:#9be2ff}
output:empty {display:none}
.assign {align-items:end;margin:12px 0}
.assign label {flex:1 1 180px}
summary {cursor:pointer;padding:10px 0}
@container(max-width:759px) {
  .workspace {grid-template-columns:100%}
  aside {border:0;border-bottom:1px solid #425766}
  .editing aside {grid-row:1}
  header {padding:12px}
  .tabs button {padding:6px 9px}
}
`;

function shell(root, monitor) {
  const ui = root.attachShadow({ mode: monitor ? 'closed' : 'open' });
  ui.innerHTML = '<style>' + css + `</style><section>
    <header><h2>Bayview</h2><span class="meta"></span><button class="open">Import JSON</button></header>
    <div class="workspace editing">
      <article><h3 class="caption"></h3><p class="guide"></p>
        <div class="tabs"></div><figure></figure><div class="chips"></div></article>
      <aside><h3>Choose hardware</h3><p class="intro"></p>
        <div class="parts"></div>
        <div class="actions"><button class="primary apply">Use layout</button>
        <button class="manual">Use numbered positions</button><button class="cancel">Cancel</button></div>
        <p class="note"></p>
        <footer><button class="download">Download JSON</button>
          <label hidden><input type="checkbox" autocomplete="off">Include serials (plain text)</label>
          <small></small><input type="file" accept=".json" hidden></footer>
      </aside>
    </div>
    <div class="monitor" hidden></div>
    </section>`;
  const get = selector => ui.querySelector(selector);
  get('.intro').textContent = monitor ?
    'Check the labels on your parts. TrueNAS may show model names. It cannot confirm physical positions.' :
    'This site cannot see your NAS. Choose parts or import a layout. Your map stays in this browser.';
  get('footer label').hidden = !monitor;
  get('footer small').textContent = monitor ?
    'Layout only by default. Include serials to restore drive assignments. Keep that file private.' :
    'Import the layout on your NAS to assign drives. This file contains no serials.';
  const message = document.createElement('output');
  message.setAttribute('aria-live','polite');
  get('header').append(message);
  return {get, message};
}

function setupFields(get, library, hints) {
  const fields = {};
  const kinds = {chassis:'case',board:'board',carrier:'carrier',kvm:'kvm'};
  const matches = {};
  for (const [key, title] of Object.entries({chassis:'Case',board:'Motherboard',carrier:'Expansion card',connector:'PCIe slot',
    kvm:'KVM card',kvmSlot:'KVM PCIe slot'})) {
    const label = document.createElement('label');
    label.textContent = title;
    const field = document.createElement('select');
    fields[key] = field;
    field.name = key;
    label.append(field, document.createElement('small'));
    get('.parts').append(label);
    if (kinds[key]) matches[key] = matchPart(library,kinds[key],hints?.[kinds[key]]);
  }
  function options(key, list, selected, placeholder) {
    const field = fields[key];
    field.replaceChildren(new Option(placeholder,''), ...list.map(p => new Option(p.name || p.id,p.id)));
    if (list.some(p => p.id === selected)) field.value = selected;
    field.disabled = !list.length;
    const match = matches[key];
    field.nextSibling.textContent = match && (match.id ? field.value === match.id : !field.value) ? match.message : '';
  }
  const values = () => Object.fromEntries(Object.entries(fields).map(([k,f]) => [k,f.value || null]));
  function populate(saved) {
    const data = saved ?? {chassis:matches.chassis.id, board:matches.board.id, carrier:matches.carrier.id};
    const byKind = kind => library.filter(p => p.kind === kind);
    options('chassis', byKind('case'), data.chassis, 'Choose case');
    const chassis = find(library,'case',fields.chassis.value);
    options('board',byKind('board').filter(p => !chassis || chassis.formFactors.includes(p.formFactor)),
      data.board, 'Choose motherboard');
    // A complete machine has one board of its own, so there is nothing to choose.
    if (chassis && fields.board.length === 2) fields.board.selectedIndex = 1;
    const board = find(library,'board',fields.board.value);
    options('carrier',byKind('carrier').filter(p => !board || board.connectors.some(c => c.lanes >= p.lanes)),
      data.carrier, 'No card');
    const card = find(library,'carrier',fields.carrier.value);
    fields.connector.parentElement.hidden = !card;
    options('connector',card && board ? board.connectors.filter(s => s.lanes >= card.lanes) : [],
      data.connector, 'Choose physical slot');
    options('kvm',byKind('kvm').filter(p => !board || board.connectors.some(c => c.lanes >= p.lanes)), data.kvm, 'No KVM card');
    const kvm = find(library,'kvm',fields.kvm.value);
    fields.kvmSlot.parentElement.hidden = !kvm;
    options('kvmSlot',kvm && board ? board.connectors.filter(s => s.lanes >= kvm.lanes && s.id !== fields.connector.value) : [],
      data.kvmSlot, 'Choose physical slot');
    return values();
  }
  return {populate,values};
}
function mapView(get, library) {
  let focus = true;
  function show(config, toggle, view) {
    const board = find(library,'board',config.board);
    const chassis = find(library,'case',config.chassis);
    const card = find(library,'carrier',config.carrier);
    const kvm = find(library,'kvm',config.kvm);
    const tabs = get('.tabs');
    const chips = get('.chips');
    const figure = get('figure');
    tabs.replaceChildren();
    chips.replaceChildren();
    figure.replaceChildren();
    const parts = {Case:chassis,Board:board,Card:card,KVM:kvm,Rear:board?.panel,Front:chassis?.panel};
    const own = name => (name === 'Case' && chassis.mount ? [chassis,board] : [parts[name]]).flatMap(p => p?.sockets ?? []).map(s => s.id);
    view = parts[view] ? view : board?.sockets.length && (!chassis || chassis.mount) ? 'Board' : chassis ? 'Case' : board ? 'Board' : 'Card';
    const example = !parts[view];
    const part = parts[view] ?? library.find(p => p.kind === 'board');
    get('.caption').textContent = (example ? 'Example · ' : toggle ? '' : 'Preview · ') + part.name;
    get('.guide').textContent = example ? 'Choose a part to see its drawing here.' :
      board?.id === 'manual-board' ? 'Use your own numbering. The drawing does not show real locations.' :
      toggle && !own(view).length ? 'This drawing has no drive positions.' :
      toggle ? 'Select a socket to mark it occupied. Blue indicates a manual mark.' : 'Check the drawing before you use this layout.';
    for (const [name,profile] of Object.entries(parts)) {
      if (!profile) continue;
      const button = document.createElement('button');
      button.textContent = name;
      button.setAttribute('aria-pressed',String(view === name));
      button.onclick = () => {
        show(config,toggle,name);
        tabs.querySelector('[aria-pressed=true]').focus();
      };
      tabs.append(button);
    }
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = focus;
    label.append(input, 'Focus');
    label.hidden = !toggle;
    tabs.append(label);
    input.onchange = () => figure.classList.toggle('dim', (focus = input.checked) && !!toggle);
    input.onchange();
    const buttons = new Map();
    function select(id, name) {
      if (id === null) {
        show(config,toggle,name);
        tabs.querySelector('[aria-pressed=true]').focus();
        return;
      }
      const pressed = toggle(id);
      for (const button of buttons.get(id)) button.setAttribute('aria-pressed',String(pressed));
    }
    if (example) {
      figure.style.aspectRatio = part.size.join('/');
      const image = document.createElement('img');
      image.src = part.image;
      image.alt = part.name;
      image.style.width = '100%';
      figure.append(image);
      return;
    }
    figure.classList.toggle('panel',['Rear','Front'].includes(view));
    draw(figure,view,parts,config,select,buttons);
    for (const id of own(view)) {
      const pin = buttons.get(id)[0];
      if (!toggle) { pin.disabled = true; continue; }
      const chip = document.createElement('button');
      chip.textContent = id;
      chip.setAttribute('aria-pressed',String(config.occupied.includes(id)));
      chip.onclick = () => select(id);
      buttons.get(id).push(chip);
      chips.append(chip);
    }
  }
  return show;
}

function mount(root, library, storage, monitor) {
  const {get,message} = shell(root,monitor);
  const fields = setupFields(get, library, storage?.hints);
  const show = mapView(get,library);
  if (monitor) get('.intro').textContent += ' ' + (storage.diskSummary || 'Visit Storage > Disks to see drives.');
  const include = get('footer input[type=checkbox]');
  const observations = get('.monitor');
  const sockets = config => positions(find(library,'case',config.chassis), find(library,'board',config.board),
    find(library,'carrier',config.carrier), find(library,'kvm',config.kvm));
  let layout, draft, protectedSave = false;
  function save() {
    try {
      storage?.set(JSON.stringify(layout));
      message.textContent = storage ? monitor ? 'Saved for this NAS' : 'Saved in this browser' : 'Layout updated';
    } catch { message.textContent = 'Storage unavailable. Download a copy.'; }
  }
  function display(editing) {
    include.checked = false;
    get('.workspace').classList.toggle('editing',editing);
    get('.parts').hidden = get('.manual').hidden = !editing;
    get('.cancel').hidden = !editing || !layout;
    get('footer').hidden = editing;
    get('.meta').textContent = editing ? 'Hardware setup' : 'Drive map';
    observations.hidden = !monitor || editing;
    get('aside h3').textContent = editing ? 'Choose hardware' : 'Your hardware';
    get('.intro').hidden = !editing;
    if (editing) {
      get('.actions').after(get('.note'));
      return preview(layout);
    }
    get('.actions').before(get('.note'));
    get('.apply').disabled = false;
    get('.apply').textContent = 'Change hardware';
    get('.note').textContent = [layout.chassis,layout.board,layout.carrier,layout.connector,layout.kvm,layout.kvmSlot].filter(Boolean)
      .map(id => library.find(p => p.id === id)?.name ?? id).join(' · ');
    const choose = monitor?.(observations, layout, sockets(layout));
    show(layout, id => {
      const occupied = new Set(layout.occupied);
      if (!occupied.delete(id)) occupied.add(id);
      layout.occupied = [...occupied];
      choose?.(id);
      save();
      return occupied.has(id);
    });
  }
  function preview(values, view) {
    draft = fields.populate(values);
    get('.apply').disabled = !draft.chassis || !draft.board || (!!draft.carrier && !draft.connector) ||
      (!!draft.kvm && !draft.kvmSlot);
    get('.apply').textContent = layout || protectedSave ? 'Replace layout' : 'Use layout';
    get('.note').textContent = draft.carrier && !draft.connector || draft.kvm && !draft.kvmSlot ? 'Check the printed PCIe slot label. Bayview cannot locate the card.' :
      'Hardware missing? Use eight numbered positions and choose your own numbering.';
    show({...draft,occupied:[]}, null, view);
  }
  get('.parts').onchange = e => {
    const values = fields.values();
    if (['board','carrier'].includes(e.target.name)) values.connector = null;
    if (['board','kvm'].includes(e.target.name)) values.kvmSlot = null;
    preview(values, {chassis:'Case',board:'Board',carrier:'Card',connector:'Board',kvm:'KVM',kvmSlot:'Board'}[e.target.name]);
  };
  get('.manual').onclick = () => {
    const chassis = find(library,'case',draft.chassis);
    preview({chassis:chassis?.formFactors.includes('manual') ? chassis.id : 'manual-case',board:'manual-board'});
  };
  get('.cancel').onclick = () => {
    display(false);
    get('.apply').focus();
  };
  const replace = () => !(layout || protectedSave) || confirm('Replace the saved layout and its manual marks? Assignments stay with their original hardware.');
  get('.apply').onclick = () => {
    if (!get('.workspace').classList.contains('editing')) return display(true);
    if (!replace()) return;
    const same = key => layout?.[key] === draft[key] ? draft[key] : null;
    const kept = sockets({chassis:same('chassis'),board:same('board'),carrier:same('board') && same('carrier'),
      kvm:same('board') && same('kvm')});
    const occupied = layout?.occupied.filter(id => kept.includes(id)) ?? [];
    layout = configuration(library,{version:1,...draft,occupied});
    display(false);
    save();
  };
  backups({get,include,message,monitor,library,storage,sockets,replace,state:()=>layout,
    restore(value,privateFile) {
      layout = value;
      display(false);
      if (!privateFile) save();
    }});
  try {
    const saved = storage?.get();
    if (saved) {
      layout = configuration(library,JSON.parse(saved));
      message.textContent = monitor ? 'Loaded from this NAS' : 'Loaded from this browser';
    }
  } catch {
    protectedSave = true;
    message.textContent = 'Saved layout unavailable. Import a backup or confirm replacement. Your saved data is unchanged.';
  }
  display(!layout);
}

function backups({get,include,message,monitor,library,storage,sockets,replace,state,restore}) {
  const download = get('.download');
  const open = get('.open');
  const file = get('footer input[type=file]');
  download.onclick = () => {
    const layout = state();
    let data = layout;
    if (monitor && include.checked) {
      include.checked = false;
      try {
        const assignments = storage.assignments(layout, sockets(layout));
        if (Object.keys(assignments).length) data = {...layout, assignments};
      } catch {
        message.textContent = 'Could not read assignments. No file downloaded.';
        return;
      }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}));
    link.download = data.assignments ? 'bayview-private.json' : 'enclosure.json';
    link.click();
    message.textContent = data.assignments ? 'Includes assigned serials in plain text.' : 'Layout only. No serials included.';
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  open.onclick = () => file.click();
  file.onchange = async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    try {
      if (selected.size > 65536) throw new Error('Oversized file');
      const input = JSON.parse(await selected.text());
      const layout = configuration(library, input);
      if (Object.hasOwn(input,'assignments')) {
        if (!monitor) {
          message.textContent = 'Open this private backup in Bayview on your NAS.';
          return;
        }
        try {
          if (!storage.restore(layout, sockets(layout), input.assignments)) {
            message.textContent = 'Restore cancelled.';
            return;
          }
        } catch {
          message.textContent = 'Restore failed. Check assignments and Tampermonkey storage support.';
          return;
        }
        restore(layout,true);
        message.textContent = 'Layout and assignments restored. Verify the drives on Disks.';
        return;
      }
      if (replace()) restore(layout,false);
    } catch { message.textContent = 'Invalid layout or missing hardware. Check your script version.'; }
  };
}

const percent = (v, max) => (100*v/max) + '%';

function placeImage(figure, [width,height], profile, [x,y,w,h], turned) {
  if (turned) [x,y,w,h] = [x+(w-h)/2,y+(h-w)/2,h,w];
  const img = document.createElement('img');
  img.src = profile.image;
  img.alt = profile.name;
  Object.assign(img.style, {left:percent(x,width),top:percent(y,height),width:percent(w,width),height:percent(h,height),
    transform:turned ? 'rotate(-90deg)' : ''});
  figure.append(img);
}

function draw(figure, view, parts, config, select, buttons) {
  const {Case:chassis,Board:board} = parts;
  const base = parts[view];
  const [width,height] = base.size;
  figure.style.aspectRatio = width + '/' + height;
  placeImage(figure,base.size,base,[0,0,width,height]);
  // A front view has no mount: the board is not visible there.
  const mounted = view === 'Case' && chassis.mount;
  if (mounted && board) placeImage(figure,base.size,board,seat(chassis,board.size),chassis.turned);
  function marker(slot, text, id, name) {
    const el = document.createElement('button');
    el.textContent = text;
    el.style.left = percent(slot.x,width);
    el.style.top = percent(slot.y,height);
    if (id !== null) el.setAttribute('aria-pressed', String(config.occupied.includes(id)));
    if (id !== null) {
      el.setAttribute('aria-label',id);
      buttons.set(id,[el]);
    }
    el.onclick = () => select(id,name);
    figure.append(el);
  }
  const place = s => mounted ? onBoard(chassis,board.size,s) : s;
  const pin = (s,at) => marker(at, s.id.replace('_32G','').replace(/^.+-USB-/,''), s.id);
  base.sockets?.forEach(s => pin(s,s));
  if (mounted) board?.sockets.forEach(s => pin(s,place(s)));
  for (const [name,id] of [['Card',config.connector],['KVM',config.kvmSlot]]) {
    if (!parts[name] || !id || !(mounted || view === 'Board')) continue;
    const connector = board.connectors.find(c => c.id === id);
    marker(place({x:connector.x,y:board.size[1]*(name === 'Card' ? 0.1 : 0.2)}), name + ' ›', null, name);
  }
  if (parts.Rear && (mounted || view === 'Board')) marker(place({x:middle(parts.Rear),y:14}), 'Rear ›', null, 'Rear');
  if (parts.Front && view === 'Case') {
    const along = middle(parts.Front);
    marker(chassis.turned ? {x:width - 30,y:along} : {x:along,y:height - 14}, 'Front ›', null, 'Front');
  }
}


function visible(node) {
  return node?.checkVisibility({visibilityProperty:true, opacityProperty:true}) ?? false;
}

function isSignedIn(root, path) {
  return /^\/ui\//.test(path) && !/\/(sessions?|signin|signout|login|logout|auth|unlock)(\/|$)/i.test(path)
    && visible(root.querySelector('ix-page-header h1'))
    && !shown(root,'ix-signin, ix-login, input[type=password]').length;
}

function inventory(headers, rows) {
  const keys = headers.map(h => h.trim().toLowerCase());
  if (!['name','serial','disk size','pool'].every(k => keys.filter(h => h === k).length === 1)) return [];
  if (rows.some(row => row.length !== keys.length)) return [];
  return rows.map(row => {
    const value = key => row[keys.indexOf(key)]?.trim() ?? '';
    return {name:value('name'),serial:value('serial'),size:value('disk size'),pool:value('pool'),model:value('model')};
  });
}

function validSerial(serial) {
  return typeof serial === 'string' && serial.length > 0 && serial.length <= 256 && serial.trim() === serial
    && !/^(?:[-–—?]+|0+|n\/?a|none|null|unknown|unavailable|not available)$/i.test(serial)
    && !/[\x00-\x1f\x7f]|…|\.\.\./.test(serial);
}

function checkedAssignments(bindings, slots) {
  if (!bindings || typeof bindings !== 'object' || Array.isArray(bindings)) throw new Error('Invalid assignments');
  const serials = new Set();
  for (const [slot,serial] of Object.entries(bindings)) {
    if (!slots.includes(slot) || !validSerial(serial) || serials.has(serial)) throw new Error('Invalid assignment');
    serials.add(serial);
  }
  return bindings;
}

function resolveDisk(disks, serial) {
  if (!validSerial(serial)) return;
  const matches = disks.filter(d => d.serial === serial);
  const disk = matches[0];
  if (matches.length === 1 && disk.name && disks.filter(d => d.name === disk.name).length === 1) return disk;
}

function observe(previous, data, at) {
  return previous && JSON.stringify(previous.data) === JSON.stringify(data) ? previous : {data,at};
}

function shown(root, selector) {
  return [...root.querySelectorAll(selector)].filter(visible);
}

function readDisks(list) {
  const cells = (root, selector) => shown(root,selector)
    .filter(cell => !cell.classList.contains('toggle-cell')).map(cell => cell.innerText.trim());
  const headers = cells(list,'th, [role=columnheader]');
  const rows = shown(list,'tr.row').map(row => cells(row,'td, [role=cell], [role=gridcell]'));
  return inventory(headers, rows);
}

function report(heading, table, range) {
  if (!['Max','Mean','Min'].every(key => new RegExp('\\b'+key+'\\b','i').test(table))) return null;
  if (!/reads?|writes?|temperature|°[CF]/i.test(heading + ' ' + table)) return null;
  return [range || 'Range unavailable', heading || 'Heading unavailable', table].join('\n');
}

function serialReports(cards, serial) {
  if (!validSerial(serial)) return [];
  return cards.filter(({heading}) => {
    const labels = heading.split(/(?:^|\|)\s*serial\s*:/i);
    return labels.length === 2 && labels[1].trim() === serial;
  });
}

function readVdevs(root) {
  const devices = [];
  for (const panel of shown(root,'ix-disk-details-panel')) {
    const fields = new Map();
    for (const item of shown(panel,'ix-disk-info-card .details-item, ix-zfs-info-card .details-item')) {
      const label = shown(item,'.label')[0]?.innerText.trim().replace(/:$/,'');
      if (!['Serial','Model','Read Errors','Write Errors','Checksum Errors'].includes(label)) continue;
      const value = shown(item,'.value')[0]?.innerText.trim();
      fields.set(label,fields.has(label) ? undefined : value);
    }
    const serial = fields.get('Serial');
    if (!validSerial(serial)) continue;
    const errors = ['Read Errors','Write Errors','Checksum Errors'].map(key => fields.get(key));
    if (errors.some(value => /^\d+$/.test(value))) devices.push({serial,model:fields.get('Model'),errors});
  }
  return devices;
}

const reportSource = 'Disk report · interval statistics';
const storageSource = 'Storage · visible excerpts';

function readReports(root) {
  const text = root.innerText.trim();
  const range = text.split('\n').find(line =>
    /\blast (?:\d+ )?(hour|day|week|month|year)|\b\d{1,2}:\d{2}\b.*\b\d{1,2}:\d{2}\b|\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b.*\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b/i.test(line));
  const tables = shown(root,'table, [role=table], mat-table');
  const reports = [];
  function record(heading, table, range) {
    const text = report(heading,table,range);
    if (text) reports.push({heading,table,range,text});
  }
  for (const table of tables) {
    const card = table.closest('ix-report');
    if (card) {
      const titles = shown(card,'h3');
      const lines = card.innerText.split('\n').map(line => line.trim());
      const start = lines.filter(line => /^Start:\s*\S/i.test(line));
      const end = lines.filter(line => /^End:\s*\S/i.test(line));
      const interval = start.length === 1 && end.length === 1 ? start[0] + '\n' + end[0] : '';
      record(titles.length === 1 ? titles[0].innerText : '', table.innerText, interval);
      continue;
    }
    const headings = new Set();
    for (let box = table.parentElement; box; box = box.parentElement) {
      const titles = shown(box,'h1,h2,h3,h4,h5,h6,mat-card-title,[role=heading],.title');
      const devices = titles.filter(title => /\b(sd[a-z]+|nvme\d+n\d+)\b/i.test(title.innerText));
      if (devices.length > 1) break;
      if (devices.length === 1) {
        const title = devices[0];
        if (title.parentElement === box || !tables.some(other => other !== table && box.contains(other))) {
          headings.add(title.innerText);
        }
        break;
      }
      if (titles.length === 1 && !tables.some(other => other !== table && box.contains(other))) {
        headings.add(titles[0].innerText);
      }
      if (box === root) break;
    }
    record([...headings].reverse().join('\n'), table.innerText, range);
  }
  return reports;
}

function storageLines(text) {
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
  const label = /\b(?:health|status|temperature|temperatures|model|serial|read|write|checksum|errors|cksum|pool|vdevs?)\b/i;
  const relevant = line => label.test(line) ||
    /°[CF]|\b(?:sd[a-z]+|nvme\d+n\d+|online|offline|degraded|faulted|unavail|removed|healthy)\b/i.test(line);
  const result = [];
  let gap = false;
  for (const [i,line] of lines.entries()) {
    if (relevant(line) || label.test(lines[i-1]) || /^(pool health|health|online|degraded|faulted|healthy)\b/i.test(lines[i+1]) ||
        /^\d+(?:\s+\d+){0,2}$/.test(line)) {
      if (gap && result.length) result.push('…');
      result.push(line);
      gap = false;
    } else gap = true;
  }
  return result.join('\n');
}

function readPage(root, path) {
  const list = root.querySelector('ix-disk-list');
  if (visible(list) && /^\/ui\/storage\/disks\/?$/.test(path)) return ['Disks',readDisks(list)];
  const page = shown(root,'main, [role=main], #page-content')[0] ?? root;
  if (/^\/ui\/reportsdashboard\/disk\/?$/.test(path)) {
    const cards = readReports(page);
    return [reportSource,cards.map(card => card.text).join('\n\n'),cards];
  }
  if (/^\/ui\/storage(?:\/|$)/.test(path) && !path.includes('/disks')) {
    return [storageSource,storageLines(page.innerText)];
  }
}

function hardwareLabels(root) {
  const hints = {case:[], board:[], carrier:[]};
  const kinds = new Map([
    ['chassis model','case'], ['case model','case'], ['motherboard','board'],
    ['motherboard model','board'], ['baseboard product','board'], ['expansion card model','carrier'],
  ]);
  const add = (label,value) => {
    const kind = kinds.get(label.trim().replace(/:$/, '').toLowerCase());
    if (kind && value.trim() && value.length <= 160) hints[kind].push(value.trim());
  };
  for (const label of shown(root,'dt, th')) {
    const value = label.nextElementSibling;
    if (value?.matches(label.matches('dt') ? 'dd' : 'td') && visible(value)) add(label.innerText,value.innerText);
  }
  for (const card of shown(root,'ix-system-info, ix-widget-system-info, ix-system-information')) {
    for (const line of card.innerText.split('\n')) {
      const pair = line.split(':');
      if (pair.length === 2) add(...pair);
    }
  }
  return hints;
}

const badStates = ['DEGRADED','FAULTED','OFFLINE','UNAVAIL','REMOVED'];

// Input is what TrueNAS answers. A missing answer (null) must never look healthy.
function driveHealth({disks,pools,boot,temps,alerts}) {
  const leaves = [...pools,...(boot ? [boot] : [])].flatMap(pool => {
    const flat = item => item.children?.length ? item.children.flatMap(flat) : [{...item,pool:pool.name}];
    const found = Object.values(pool.topology ?? {}).flat().flatMap(flat);
    // TrueNAS gives no drives for a pool that it cannot open.
    return found.length ? found : [{pool:pool.name,status:pool.status,unavail_disk:{name:'Pool ' + pool.name}}];
  });
  const used = new Set();
  function drive(disk, found) {
    const serial = validSerial(disk.serial) && disks.filter(d => d.serial === disk.serial).length < 2 ? disk.serial : '';
    const counts = found.map(l => l.stats && [l.stats.read_errors,l.stats.write_errors,l.stats.checksum_errors]);
    const errors = counts.length && counts.every(c => c?.every(Number.isFinite)) ?
      counts.reduce((sum,c) => sum.map((n,i) => n + c[i])) : null;
    const total = errors?.reduce((a,b) => a + b);
    const failed = found.find(l => badStates.includes(l.status));
    const alert = serial && alerts?.find(a => ['WARNING','ERROR','CRITICAL','ALERT','EMERGENCY'].includes(a.level) && a.args?.serial === serial);
    const pool = found[0]?.pool ?? disk.pool ?? '';
    const [state,note] = failed ? ['bad',failed.status[0] + failed.status.slice(1).toLowerCase()] :
      total ? ['bad',total + (total === 1 ? ' error' : ' errors')] :
      alert ? ['warn',(alert.formatted || 'TrueNAS alert').replace(/<[^>]*>/g,'')] :
      !pool ? ['unused','Not in a pool'] :
      errors && found.every(l => ['ONLINE','AVAIL','INUSE'].includes(l.status)) ? ['ok','Online, no errors'] : ['unknown','No reading'];
    const temp = temps?.[disk.name];
    const unit = Math.min(4,Math.floor(Math.log2(disk.size || 1) / 10));
    return {name:disk.name || 'Unidentified drive',serial,usb:disk.bus === 'USB',model:disk.model || '',pool,state,note,errors,
      size:disk.size ? (disk.size / 1024**unit).toFixed(1) + ' ' + ['B','KiB','MiB','GiB','TiB'][unit] : '',
      temp:Number.isFinite(temp) ? Math.round(temp) : null};
  }
  const byName = (a,b) => String(a.name).localeCompare(b.name,undefined,{numeric:true});
  const drives = [...disks].sort(byName).map(disk => {
    const found = leaves.filter(l => l.disk ? l.disk === disk.name : l.unavail_disk?.serial && l.unavail_disk.serial === disk.serial);
    for (const l of found) used.add(l);
    return {...drive(disk,found),listed:true};
  });
  return drives.concat(leaves.filter(l => !used.has(l)).map(l => drive(l.unavail_disk ?? {},[l])));
}

// `live` is false without a current reading. Then nothing looks healthy, and no drive counts as missing.
function placeDrives({slots,bindings,occupied,drives,live}) {
  const known = drives.map((d,i) => ({...d,key:d.serial || d.name + i,...!live && {state:'unknown',note:'No reading'}}));
  const placed = slots.map(socket => {
    const serial = bindings[socket];
    if (!serial) return {key:socket,socket,state:'empty',name:'',temp:null,note:occupied.includes(socket) ? 'Choose drive' : 'Empty'};
    // A stick can be pulled out and a KVM can turn its virtual disk off, so an absent one is not a problem.
    const away = live && usbOnly(socket) && {serial,name:socket === 'KVM' ? 'Virtual disk' : 'USB stick',temp:null,errors:null,state:'away',note:'Not connected'};
    return {...known.find(d => d.serial === serial) ?? (away || {serial,name:live ? 'Missing' : 'Drive',temp:null,errors:null,
      state:live ? 'bad' : 'unknown',note:live ? 'Not detected' : 'No reading'}),key:socket,socket};
  });
  return {placed,loose:known.filter(d => !d.serial || !Object.values(bindings).includes(d.serial))};
}

function faults(items) {
  return ['bad','warn'].flatMap(state => items.filter(i => i.state === state));
}

// A USB disk outside a pool, such as an installer stick, is not a drive of the NAS.
function driveFact(placed, loose) {
  const counts = d => !['empty','away'].includes(d.state) && !(d.usb && d.state === 'unused');
  loose = loose.filter(counts);
  const all = [...placed.filter(counts),...loose];
  if (!all.length) return {state:'unknown',text:'No drives found'};
  const count = state => all.filter(d => d.state === state).length;
  const [ok,unused] = ['ok','unused'].map(count);
  const worst = ['bad','warn','unknown'].find(count);
  if (worst) {
    const n = count(worst);
    return {state:worst,text:n + ' of ' + all.length + (n === 1 ? ' has ' : ' have ') +
      {bad:'a problem',warn:'a warning',unknown:'no reading'}[worst]};
  }
  return {state:ok ? 'ok' : 'unused',text:[ok + ' of ' + all.length + ' online, no errors',
    unused && '. ' + unused + ' not in a pool',loose.length && '. ' + loose.length + ' not placed'].filter(Boolean).join('') +
    (unused || loose.length ? '.' : '')};
}

// TrueNAS reports no health for memory and processor, so `found` never looks healthy.
function machineFacts(info) {
  const fact = text => text ? {state:'found',text,note:'No health reading'} : {state:'unknown',text:'No reading',note:''};
  const {physmem,ecc_memory,model,physical_cores} = info ?? {};
  return {memory:fact(physmem > 0 && Math.round(physmem / 1024**3) + ' GiB found' + (ecc_memory ? ', ECC' : '')),
    cpu:fact(model && model + (physical_cores > 0 ? ', ' + physical_cores + ' cores' : ''))};
}

const overviewStyle = `
:host {display:block;position:absolute;z-index:1;left:0;width:100%;overflow:auto;overscroll-behavior:contain;
  background:var(--bg1,#151515);color:var(--fg1,#eee);font:14px/1.5 system-ui;container-type:inline-size}
* {box-sizing:border-box}
section {padding:24px;max-width:1450px;margin:auto}
header,.parts,.grid,.facts {display:flex;gap:16px;flex-wrap:wrap}
header {align-items:center;margin-bottom:20px}
h1,h2,h3,p {margin:0}
h1 {font-size:26px;font-weight:500;flex:1}
h2 {font-size:18px;font-weight:500}
h3 {font-size:14px;margin:16px 0 6px}
small,p,time {color:inherit;opacity:.78;font-size:13px}
button,summary {font:inherit;color:inherit;cursor:pointer}
button {border:1px solid #8886;border-radius:4px;padding:9px 14px;background:transparent}
button:hover,summary:hover {background:#8882}
button:focus-visible,summary:focus-visible {outline:2px solid #39bde8;outline-offset:-2px}
.primary {background:#006b91;border-color:#00aeec;color:white;font-weight:600}
.primary:hover {background:#007da8}
.parts {margin:16px 0}
.parts button {flex:1 1 210px;display:flex;align-items:center;gap:14px;text-align:left;min-width:0}
img {width:72px;height:68px;object-fit:contain}
strong,small,time {display:block;overflow-wrap:anywhere}
.parts small {margin-bottom:3px}
.grid {align-items:flex-start;margin:16px 0}
article,details,.parts button {background:var(--bg2,#232323);border:1px solid #8885;border-radius:4px}
article {padding:18px;flex:1 1 340px;min-width:0}
article:last-child {flex-grow:1.35}
.list button {display:flex;gap:12px;width:100%;justify-content:space-between;align-items:center;text-align:left;
  padding:12px;border:0;border-bottom:1px solid #8884;border-radius:0;overflow-wrap:anywhere}
.list small {text-align:right}
.list h2:not(:first-child) {margin-top:22px}
button[aria-pressed=true] {box-shadow:inset 3px 0 #28b9ec;background:#0099cc22}
.facts {margin:16px 0}
.facts div {flex:1 1 135px}
details {margin-top:12px;padding:0 16px}
summary {padding:14px 0}
pre {white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 system-ui}
.scroll {overflow:auto}
table {border-collapse:collapse;width:100%;font-size:13px;margin:8px 0}
th,td {padding:8px;text-align:right;border-bottom:1px solid #8884;white-space:nowrap;font-variant-numeric:tabular-nums}
th:first-child,td:first-child {text-align:left}
@container(max-width:720px) {
  section,article {padding:12px}
  .grid,.parts,header {gap:8px}
  .grid article {flex-basis:100%}
  .parts button {flex-basis:100%;padding:8px}
  img {height:40px;width:54px}
  header h1 {flex-basis:100%}
}
/* TrueNAS fixes a 48px bar to the bottom of the window at this width. */
@media(max-width:767px) {section {padding-bottom:64px}}
`;

function overview(host, storage, configure, leave) {
  const ui = host.attachShadow({mode:'closed'});
  ui.innerHTML = '<style>' + overviewStyle + '</style><section>' +
    '<header><h1 tabindex="-1">Bayview</h1><button class="primary">Configurator</button><button>Back to TrueNAS</button></header>' +
    '<div class="content"></div></section>';
  const [edit,back] = ui.querySelectorAll('header button');
  edit.onclick = configure;
  back.onclick = leave;
  const content = ui.querySelector('.content');

  function add(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }
  function stamp(parent, source, sample = samples.get(source)) {
    if (!sample) return;
    const time = add(parent,'time');
    time.dataset.at = sample.at;
    time.dataset.source = source;
  }
  function age() {
    for (const time of ui.querySelectorAll('time')) {
      const at = Number(time.dataset.at);
      const state = Date.now() - at >= staleAfter ? 'Stale' : 'Last seen';
      const text = time.dataset.source + ' · ' + state + ' ' + new Date(at).toLocaleString();
      if (time.textContent !== text) time.textContent = text;
    }
  }
  function chart(parent, card) {
    add(parent,'h3',card.heading.split('|')[0].trim() || 'Disk report');
    add(parent,'p',card.range?.replace('\n',' · ') || 'Range unavailable');
    const rows = card.table.trim().split('\n').map(line => line.split('\t'));
    if (rows[0].length < 3 || rows.some(row => row.length !== rows[0].length)) {
      add(parent,'pre',card.table);
      return;
    }
    const table = add(add(parent,'div',null,'scroll'),'table');
    rows.forEach((cells,i) => {
      const row = add(table,'tr');
      for (const cell of cells) add(row,i ? 'td' : 'th',cell);
    });
  }

  function render() {
    content.replaceChildren();
    let config, bindings = {};
    try {
      const saved = storage.get();
      if (saved) config = configuration(library,JSON.parse(saved));
    } catch { add(content,'p','Saved layout unavailable.'); }
    const board = library.find(p => p.id === config?.board);
    const card = library.find(p => p.id === config?.carrier);
    const chassis = library.find(p => p.id === config?.chassis);
    const kvm = library.find(p => p.id === config?.kvm);
    const slots = positions(chassis,board,card,kvm);
    if (config) {
      try { bindings = storage.assignments(config,slots); }
      catch {
        bindings = null;
        add(content,'p','Assignments unavailable.');
      }
    } else add(content,'p','Open Configurator to choose your hardware or import a saved layout.');

    const disks = samples.get('Disks')?.data ?? [];
    const reports = samples.get(reportSource)?.cards ?? [];
    const parts = add(content,'div',null,'parts');
    const grid = add(content,'div',null,'grid');
    const list = add(grid,'article',null,'list');
    const detail = add(grid,'article');
    detail.tabIndex = -1;
    detail.setAttribute('aria-label','Selected item');
    function select(button, show, focus = true) {
      for (const item of content.querySelectorAll('button')) item.setAttribute('aria-pressed',String(item === button));
      detail.replaceChildren();
      show();
      age();
      if (focus) {
        detail.focus({preventScroll:true});
        detail.scrollIntoView({block:'nearest'});
      }
    }
    function fact(parent, label, value) {
      const box = add(parent,'div');
      add(box,'small',label);
      add(box,'strong',value || 'Unavailable');
    }
    function inspect(label, serial, disk) {
      const ambiguous = disks.some(d => d.serial === serial) && !resolveDisk(disks,serial);
      const vdev = !ambiguous && vdevSamples.get(serial);
      add(detail,'h2',label);
      const facts = add(detail,'div',null,'facts');
      if (serial) fact(facts,'Serial',serial);
      if (disk) {
        fact(facts,'Device',disk.name);
        fact(facts,'Model',disk.model || vdev?.data.model);
        fact(facts,'Capacity',disk.size);
        fact(facts,'Pool',disk.pool);
        stamp(detail,'Disks');
      } else if (serial) add(detail,'p','Assignment unverified. This drive is not unique in the visible inventory or is outside the current view.');
      else if (!bindings) add(detail,'p','Assignments unavailable.');
      else add(detail,'p','No drive assigned. Use Configurator to assign a verified serial.');
      if (ambiguous) {
        add(detail,'p','Ambiguous drive identity. Statistics withheld.');
        return;
      }
      if (!serial) return;
      if (vdev) {
        add(detail,'h3','ZFS errors');
        const errors = add(detail,'div',null,'facts');
        ['Read','Write','Checksum'].forEach((key,i)=>fact(errors,key,vdev.data.errors[i]));
        stamp(detail,'View VDEVs',vdev);
      }
      const matching = serialReports(reports,serial);
      add(detail,'h3','Interval statistics');
      if (!matching.length) {
        add(detail,'p','No matching report. Visit Reporting → Disk and display this drive’s charts.');
        return;
      }
      stamp(detail,reportSource);
      for (const entry of matching) chart(detail,entry);
    }
    let initial;
    function choice(parent, label, summary, show, part) {
      const button = add(parent,'button');
      if (part) {
        const image = add(button,'img');
        image.src = part.image;
        image.alt = '';
        const caption = add(button,'span');
        add(caption,'small',summary);
        add(caption,'strong',label);
      } else {
        add(button,'strong',label);
        add(button,'small',summary);
      }
      button.onclick = () => select(button,show);
      initial ??= () => select(button,show,false);
    }
    if (config) {
      for (const [part,type] of [[chassis,'Case'],[board,'Motherboard'],[card,config.connector],[kvm,config.kvmSlot]]) {
        if (!part) continue;
        const ids = part === chassis ? slots : positions(part);
        choice(parts,part.name,type,()=>{
          add(detail,'h2',part.name);
          const facts = add(detail,'div',null,'facts');
          fact(facts,'Sockets',String(ids.length));
          fact(facts,'Marked occupied',String(ids.filter(id=>config.occupied.includes(id)).length));
          fact(facts,'Assigned drives',bindings ? String(ids.filter(id=>bindings[id]).length) : 'Unavailable');
          add(detail,'p','Select a socket or drive for details and available reports.');
        },part);
      }
      add(list,'h2','Sockets');
      for (const id of slots) {
        const serial = bindings?.[id];
        if (usbOnly(id) && id !== 'KVM' && !serial && !config.occupied.includes(id)) continue;
        const disk = resolveDisk(disks,serial);
        const summary = !bindings ? 'Assignments unavailable' : serial ? disk?.name || 'Unverified' :
          config.occupied.includes(id) ? 'Occupied · unassigned' : 'Unassigned';
        choice(list,id,summary,()=>inspect(id,serial,disk));
      }
    }
    add(list,'h2','Observed drives · ' + disks.length);
    stamp(list,'Disks');
    if (!disks.length) add(list,'p','Visit Storage → Disks to collect visible drives.');
    for (const disk of disks) {
      const socket = slots.find(id => bindings?.[id] && bindings[id] === disk.serial);
      const unique = resolveDisk(disks,disk.serial);
      choice(list,disk.name || 'Unknown device',[disk.size,unique ? socket : 'Ambiguous identity'].filter(Boolean).join(' · '),
        ()=>inspect(disk.name,disk.serial,disk));
    }
    if (reports.length) {
      add(list,'h2','Interval reports');
      for (const entry of reports) {
        choice(list,entry.heading.split('|')[0].trim() || 'Unknown drive','View report',()=>{
          add(detail,'h2','Interval statistics');
          stamp(detail,reportSource);
          chart(detail,entry);
          add(detail,'p',entry.heading);
        });
      }
    }
    if (initial) initial();
    else {
      add(detail,'h2','Drive details');
      add(detail,'p','Open Storage → Disks, then return to Bayview in this tab.');
    }
    add(content,'p','Only visited pages contribute data. Filters and collapsed rows can hide healthy drives.');
    for (const [source,label,help] of [[storageSource,'Storage and ZFS errors','Visit Storage and expand View VDEVs.'],
      [reportSource,'Disk reports','Visit Reporting → Disk to collect interval statistics.']]) {
      const section = add(content,'details');
      add(section,'summary',label);
      stamp(section,source);
      add(section,'pre',samples.get(source)?.data || help);
    }
    age();
  }
  render();
  ui.querySelector('h1').focus();
  return {render,age};
}

// What the Storage and Dashboard panels share.
const panelStyle = `
:host {display:block;margin-bottom:30px;container-type:inline-size;color:var(--fg1,#fff);
  --ok:var(--green,#71bf44);--warn:var(--orange,#e68d37);--bad:var(--red,#ce2929);--unused:var(--blue,#0095d5)}
* {box-sizing:border-box}
section {background:var(--bg2,#282828);padding:20px 24px 24px}
header {display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 16px;margin-bottom:20px}
h2,h3,p,dl,dd,figure {margin:0}
h2 {font-size:20px;font-weight:500}
h2::before {content:'';display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:11px;background:var(--led,#8a9094)}
h3 {font-size:16px;font-weight:500}
header small {flex:1;font-variant-numeric:tabular-nums}
small,p,dt,figcaption {font-size:13px;opacity:.8}
button,a {font:inherit;color:inherit}
.plain {display:inline-block;min-height:36px;padding:7px 14px;border:1px solid var(--lines,#8886);border-radius:3px;
  background:transparent;cursor:pointer;text-decoration:none;font-size:14px}
.plain:hover {background:#8882}
:focus-visible {outline:2px solid var(--fg1,#fff);outline-offset:2px}
.ok {--led:var(--ok)} .warn {--led:var(--warn)} .bad {--led:var(--bad)} .unused {--led:var(--unused)}
.view {display:flex;flex-wrap:wrap;gap:24px 40px}
.map {display:grid;gap:22px;align-content:start;min-width:0;width:980px;max-width:100%}
.parts {display:flex;gap:28px;align-items:flex-start}
.cards {display:grid;gap:22px;min-width:0}
.link {position:absolute;transform:translate(-50%,-50%);min-height:24px;padding:2px 7px;border:1px solid #7fd0f2;border-radius:3px;
  background:#14191ce6;color:#7fd0f2;font-size:11px;white-space:nowrap;cursor:pointer}
.link:hover,.link[aria-expanded=true] {background:#7fd0f2;color:#14191c}
.scroll {overflow-x:auto;padding:4px}
.ports .drive {padding:0;font-size:13px;min-width:24px;min-height:18px}
.stick svg {display:block;width:100%;height:100%}
.stick .body {fill:color-mix(in srgb,var(--led,#8a9094) 45%,#14191c);stroke:var(--led,#8a9094)}
.art .drive.stick {background:none;padding:0}
.art .stick svg {position:absolute;inset:0}
.art .stick span {position:absolute;display:flex;align-items:center;justify-content:center;color:#fff;text-shadow:0 0 3px #000}
figure {min-width:0}
.art {position:relative;container-type:inline-size}
.art img {position:absolute;display:block;filter:saturate(.5) brightness(.82)}
figcaption {margin-top:9px}
.port {position:absolute;transform:translate(-50%,-100%);font-size:11px;line-height:1.3;color:#7fd0f2;border-bottom:2px solid #7fd0f2}
.drive {position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;justify-content:center;align-items:center;
  overflow:hidden;padding:0 4px 0 8px;border:0;border-radius:3px;cursor:pointer;color:#fff;line-height:1.25;white-space:nowrap;
  font-size:clamp(9.5px,3.3cqw,14px);
  background:linear-gradient(90deg,var(--led,#8a9094) 5px,transparent 5px),color-mix(in srgb,var(--led,#8a9094) 34%,#14191c)}
.drive small {font-size:.86em;opacity:.9}
.drive.tall {writing-mode:vertical-rl;padding:0 0 6px;font-size:clamp(9px,3cqw,12px);
  background:linear-gradient(0deg,var(--led,#8a9094) 5px,transparent 5px),color-mix(in srgb,var(--led,#8a9094) 34%,#14191c)}
.drive.tall span {transform:rotate(180deg)}
.drive.tall small {display:none}
.drive:hover {filter:brightness(1.2)}
.drive.empty {background:#14191ccc;color:#c3cacd;box-shadow:inset 0 0 0 1px #6d777c}
.drive.warn {background:var(--warn);color:#1c1206;font-weight:600}
.drive.bad {background:var(--bad);font-weight:600;overflow:visible;z-index:1}
.drive.bad::after {content:'';position:absolute;inset:0;border-radius:3px;box-shadow:0 0 0 3px var(--bad),0 0 20px 6px var(--bad);
  animation:alarm 1.6s ease-in-out infinite}
@keyframes alarm {50% {opacity:.12}}
@media(prefers-reduced-motion:reduce) {.drive.bad::after {animation:none}}
.art .drive.whole {background:color-mix(in srgb,var(--led,#8a9094) 26%,transparent);box-shadow:inset 0 0 0 3px var(--led,#8a9094);
  padding:0;gap:3px;color:#fff;font-size:14px;white-space:normal}
.drive.whole > * {background:#14191ce6;padding:1px 8px;border-radius:3px;opacity:1}
.art .drive:focus-visible,.drive[aria-pressed=true] {outline:2px solid #fff;outline-offset:2px}
.loose {display:flex;flex-wrap:wrap;gap:10px;margin-top:9px}
.loose .drive {position:relative;transform:none;font-size:14px;min-height:46px;padding:5px 14px 5px 18px;align-items:flex-start;outline-color:var(--fg1,#fff)}
.loose .drive.stick {padding-left:68px}
.loose .stick svg {position:absolute;left:15px;width:42px;height:15px}
.detail {flex:1 1 320px;min-width:0;display:grid;gap:14px;align-content:start}
.detail:focus {outline:none}
dl {display:flex;flex-wrap:wrap;gap:12px 34px}
dd {font-size:15px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.actions {display:flex;flex-wrap:wrap;gap:10px}
@container(max-width:640px) {
  section {padding:16px}
  .parts {flex-direction:column;align-items:stretch}
  header small {flex-basis:100%;order:1}
  h2 {flex:1}
}
`;

// The same drawing for each stick, in mm: 18 x 50 with the plug at the top. It turns to point away from the port.
const stickTurn = {bottom:'',top:'translate(18 50) rotate(180)',right:'translate(0 18) rotate(-90)',left:'translate(50 0) rotate(90)'};
const stickEnd = [54,24];
function stickArt(away) {
  const upright = ['top','bottom'].includes(away);
  return '<svg viewBox="0 0 ' + (upright ? '18 50' : '50 18') + '" aria-hidden="true"><g transform="' + stickTurn[away] + '">' +
    '<rect x="3" y=".5" width="12" height="13" rx=".5" fill="#aab4b9"/><path d="M5.5 4h2.5v3H5.5zM10 4h2.5v3H10z" fill="#30373b"/>' +
    '<rect class="body" x=".75" y="13" width="16.5" height="36.25" rx="3" stroke-width="1.5"/></g></svg>';
}

function node(parent, tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function savedLayout(storage) {
  let config, bindings = {}, problem = '';
  try {
    const saved = storage.get();
    if (saved) config = configuration(library,JSON.parse(saved));
  } catch { problem = 'The saved hardware could not be read.'; }
  const [chassis,board,card,kvm] = [config?.chassis,config?.board,config?.carrier,config?.kvm].map(id => library.find(p => p.id === id));
  const slots = positions(chassis,board,card,kvm);
  if (config) {
    try { bindings = storage.assignments(config,slots); }
    catch { problem = 'The saved drive positions could not be read.'; }
  }
  return {config,chassis,board,card,kvm,slots,bindings,problem};
}

function readingNotes(latest, failed, problem) {
  return [problem,latest && (failed ? 'Last reading ' : 'Updated ') + new Date(latest.at).toLocaleTimeString(),
    latest && !latest.alerts && 'SMART and temperature warnings are not available to this account.'];
}

// `signs` go before the name, so that colour is not the only signal.
function driveButton(parent, item, {selected,choose,signs = {bad:'⚠ '}}, caption) {
  const {key,socket,state,name,note,temp} = item;
  const button = node(parent,'button',null,'drive ' + state);
  button.dataset.key = key;
  button.setAttribute('aria-pressed',String(selected === key));
  button.setAttribute('aria-label',[socket,name,note,temp !== null && state !== 'empty' && temp + ' °C'].filter(Boolean).join(', '));
  const label = node(button,'span',(signs[state] ?? '') + (caption ?? (state === 'empty' ? socket : name)));
  label.title = socket || name;
  node(button,'small',state === 'warn' ? 'Warning' : state === 'ok' && temp !== null ? temp + ' °C' : note);
  button.onclick = () => choose(key);
  return button;
}

// Gives a function that puts a node on the drawing. The size includes the space for sticks outside the case.
function surface(parent, [width,height]) {
  const art = node(parent,'div',null,'art');
  art.style.aspectRatio = width + '/' + height;
  return [art,(element,{x,y},size) => {
    Object.assign(element.style,{left:100 * x / width + '%',top:100 * y / height + '%'});
    if (size) Object.assign(element.style,{width:100 * size[0] / width + '%',height:100 * size[1] / height + '%'});
  }];
}
// The case with its board, or one of them. A front view has no mount, because the board is not visible there. `ports` opens the view of the USB ports.
function mainDrawing(parent, base, {config,chassis,board,card,kvm,placed}, pen, ports) {
  const inCase = base === chassis, mounted = inCase && chassis.mount, turned = inCase && chassis.turned;
  const onBoardView = !inCase || mounted;
  const onBase = s => mounted ? onBoard(chassis,board.size,s) : s;
  const [width,height] = base.size;
  const panels = [onBoardView && board.panel,inCase && chassis.panel].filter(Boolean).map(panel => ({panel,
    away:panel.side === 'Rear' ? turned ? 'left' : 'top' : turned ? 'right' : 'bottom',
    along:s => panel.side === 'Rear' ? onBase({x:s.along,y:0})[turned ? 'y' : 'x'] : s.along,
    used:panel.sockets.filter(s => placed.some(p => p.socket === s.id && p.state !== 'empty'))}));
  const space = edge => panels.some(p => p.away === edge && p.used.length) ? 42 : 0;
  const [left,top] = [space('left'),space('top')];
  const total = [left + width + space('right'),top + height + space('bottom')];
  const figure = node(parent,'figure');
  const share = total[0] / height;
  figure.style.flex = share + ' 1 0';
  const [art,at] = surface(figure,total);
  const put = (element,{x,y},size) => at(element,{x:x + left,y:y + top},size);
  placeImage(art,total,base,[left,top,width,height]);
  if (mounted) {
    const [x,y,w,h] = seat(chassis,board.size);
    placeImage(art,total,board,[x + left,y + top,w,h],turned);
  }
  const spots = onBoardView ? board.sockets.map(s => [s.id,s,s.drive ?? board.drive]) : [];
  if (kvm && onBoardView) {
    // The circuit board is in the slot. The parts are on the side away from the processor.
    const [w,h] = kvm.installed;
    spots.push(['KVM',{x:board.connectors.find(c => c.id === config.kvmSlot).x + 3.5 - w / 2,y:h / 2},[w,h],'KVM']);
  }
  for (const [socket,spot,size,caption] of spots) tile(socket,onBase(spot),turned ? [...size].reverse() : size,caption);
  if (inCase) for (const s of chassis.sockets ?? []) tile(s.id,s,s.drive ?? chassis.drive);
  function tile(socket, spot, [w,h], caption) {
    const button = driveButton(art,placed.find(p => p.socket === socket),pen,caption);
    if (caption) {
      button.dataset.key += ' in slot';
      button.lastChild.remove();
    }
    put(button,spot,[w,h]);
    if (h > w) button.classList.add('tall');
  }
  if (card && onBoardView) put(node(art,'span','Card','port'),onBase({x:board.connectors.find(c => c.id === config.connector).x,y:board.size[1] * .165}));
  for (const {panel,away,along,used} of panels) {
    const places = spread(used.map(along),21,(turned ? height : width) - 11);
    // Of the 50 mm, 13 are the plug, which is in the port.
    const across = {top:-12,left:-12,bottom:height + 12,right:width + 12}[away];
    used.forEach((s,i) => {
      const item = placed.find(p => p.socket === s.id);
      const button = driveButton(art,item,pen,item.state === 'away' ? 'USB' : item.name);
      button.dataset.key += ' in slot';
      button.lastChild.remove();
      button.classList.add('stick');
      button.insertAdjacentHTML('afterbegin',stickArt(away));
      button.querySelector('span').style.inset = {top:'0 0 26%',bottom:'26% 0 0',left:'0 26% 0 0',right:'0 0 0 26%'}[away];
      put(button,turned ? {x:across,y:places[i]} : {x:places[i],y:across},turned ? [50,18] : [18,50]);
      if (!turned) button.classList.add('tall');
    });
    if (!ports) continue;
    const link = node(art,'button',panel.side + ' USB ›','link');
    link.dataset.key = panel.side + ' ports';
    link.setAttribute('aria-expanded',String(ports.side === panel.side));
    link.onclick = () => ports.toggle(panel.side);
    const centre = panel.sockets.reduce((sum,s) => sum + along(s),0) / panel.sockets.length;
    put(link,turned ? {x:away === 'left' ? 61 : width - 60,y:centre} : {x:centre,y:away === 'top' ? onBase({x:0,y:14}).y : height - 29});
    link.style.left = 'min(' + link.style.left + ',100% - 36px)';
  }
  node(figure,'figcaption',base.name);
  return {share,size:total,art,put};
}
function cardDrawing(parent, part, config, placed, pen) {
  const isKvm = part.kind === 'kvm';
  const figure = node(parent,'figure');
  // The KVM is one large target, so it leaves room for the others.
  if (isKvm) figure.style.width = '50%';
  const [art,at] = surface(figure,part.size);
  placeImage(art,part.size,part,[0,0,...part.size]);
  for (const s of part.sockets) {
    const button = driveButton(art,placed.find(p => p.socket === s.id),pen);
    at(button,s,s.drive ?? part.drive);
    if (isKvm) button.classList.add('whole');
  }
  node(figure,'figcaption',part.name + ' in ' + (isKvm ? config.kvmSlot : config.connector));
}
function reportLink(parent, text, href) {
  const link = node(parent,'a',text,'plain');
  link.href = href;
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    history.pushState(null,'',link.href);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
}

function readings(box, item) {
  node(box,'h3',item.name + (item.socket ? ' in ' + item.socket : ''));
  node(box,'p',item.note);
  if (item.socket === 'KVM' && !item.pool) node(box,'p','This is the virtual disk of the KVM. Do not add it to a pool.');
  const list = node(box,'dl');
  const [read,write,checksum] = item.errors ?? [];
  for (const [label,value] of [['Pool',item.pool],['Temperature',item.temp !== null && item.temp + ' °C'],
    ['Read errors',read],['Write errors',write],['Checksum errors',checksum],['Connection',item.usb && 'USB'],['Model',item.model],['Size',item.size],['Serial',item.serial]]) {
    if (value === undefined || value === '' || value === false) continue;
    const pair = node(list,'div');
    node(pair,'dt',label);
    node(pair,'dd',String(value));
  }
  const actions = node(box,'div',null,'actions');
  // A lost drive keeps its old name in the pool, but another disk can have that name now.
  if (item.listed) reportLink(actions,'Open disk report','/ui/reportsdashboard/disk?disks=' + encodeURIComponent(item.name));
  return actions;
}

const reads = {
  disks:['disk.query',[[],{extra:{pools:true}}]], pools:['pool.query',[]],
  boot:['boot.get_state',[]], temps:['disk.temperatures',[]], alerts:['alert.list',[]],
};
const machine = ['system.info',[]];

// Reads travel over the connection that TrueNAS already has open. Opening a second one with the page's
// token would sign the user out: TrueNAS destroys a token when a connection that used it closes.
let connection, asked = 0;
function shareConnection(page) {
  const socket = page.WebSocket?.prototype;
  if (!socket) return;
  const send = socket.send;
  socket.send = function (...data) {
    if (this.url === 'wss://' + location.host + '/api/current') connection = this;
    return send.apply(this,data);
  };
}

// Gives null without an answer. A rejection would fill the console, because TrueNAS logs each one.
function ask([method,params]) {
  return new Promise(resolve => {
    const socket = connection;
    if (socket?.readyState !== 1) return resolve(null);
    const id = 'bayview-' + ++asked;
    const late = setTimeout(() => done(null),8000);
    function done(value) {
      clearTimeout(late);
      socket.removeEventListener('message',hear);
      resolve(value);
    }
    function hear({data}) {
      if (typeof data !== 'string' || !data.includes(id)) return;
      const answer = JSON.parse(data);
      if (answer.id === id) done(answer.result ?? null);
    }
    socket.addEventListener('message',hear);
    socket.send(JSON.stringify({jsonrpc:'2.0',id,method,params}));
  });
}

// `once` is one more read. It follows the drives until it has an answer.
function watchDrives(answer, once) {
  let timer, stopped, found = null;
  async function read() {
    let result = null;
    try {
      const data = {};
      // One at a time: the page shares a limit on simultaneous calls.
      for (const key of Object.keys(reads)) {
        data[key] = await ask(reads[key]);
        if (stopped) return;
        if (!data.disks || key === 'pools' && !data.pools) throw new Error('No reading');
      }
      if (once) found ??= await ask(once);
      result = {drives:driveHealth(data),at:Date.now(),alerts:!!data.alerts,once:found};
    } catch { /* The panel shows that there is no reading. */ }
    if (stopped) return;
    answer(result);
    timer = setTimeout(read,result ? 10000 : 2000);
  }
  read();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

function storageMap(host, storage, configure) {
  const ui = host.attachShadow({mode:'closed'});
  ui.innerHTML = '<style>' + panelStyle + '</style><section aria-label="Drives in this NAS"><header><h2 role="status"></h2>' +
    '<small></small><button class="plain"></button></header><div class="view"></div></section>';
  const [title,seen,setup,view] = ['h2','header small','header button','.view'].map(s => ui.querySelector(s));
  setup.onclick = configure;
  let latest, failed = false, selected, side, message = '', drawn;

  function choose(key) {
    selected = key;
    side = key.match(/^(Rear|Front)-USB-/)?.[1] ?? side;
    message = '';
    render();
    ui.querySelector('.detail').focus({preventScroll:true});
    ui.querySelector('.detail').scrollIntoView({block:'nearest'});
  }
  // An empty port shows its number. A stick is seen from its end and is larger than its port.
  function portView(parent, panel, placed, pen) {
    const figure = node(parent,'figure',null,'ports');
    const [art,at] = surface(node(figure,'div',null,'scroll'),panel.size);
    art.style.width = panel.size[0] * 1.3 + 'px';
    art.style.maxWidth = '100%';
    art.style.minWidth = panel.size[0] * .95 + 'px';
    placeImage(art,panel.size,panel,[0,0,...panel.size]);
    for (const s of panel.sockets) {
      const item = placed.find(p => p.socket === s.id);
      const button = driveButton(art,item,pen,item.state === 'empty' ? s.id.split('-').at(-1) : item.name);
      button.lastChild.remove();
      at(button,s,panel.upright ? [...stickEnd].reverse() : stickEnd);
    }
    node(figure,'figcaption',panel.name + (panel.side === 'Rear' ? ', seen from behind' : ''));
  }

  function render() {
    const {config,chassis,board,card,kvm,slots,bindings,problem} = savedLayout(storage);
    const {placed,loose} = placeDrives({slots,bindings,occupied:config?.occupied,drives:latest?.drives ?? [],live:!!latest && !failed});
    const all = [...placed.filter(p => p.state !== 'empty'),...loose];
    const count = state => all.filter(d => d.state === state).length;
    const worst = ['bad','warn','unknown'].find(count) ?? 'ok';
    const n = count(worst);
    const text = !latest ? 'Waiting for TrueNAS' : failed ? 'No current reading' :
      !all.length ? 'No drives found' : worst === 'ok' ? 'All pool drives are healthy' :
      n + (n === 1 ? ' drive ' : ' drives ') + {bad:n === 1 ? 'has a problem' : 'have a problem',
        warn:n === 1 ? 'has a warning' : 'have a warning',unknown:n === 1 ? 'has no reading' : 'have no reading'}[worst];
    if (title.textContent !== text) title.textContent = text;
    title.className = latest && !failed && all.length ? worst : '';
    seen.textContent = readingNotes(latest,failed,problem).filter(Boolean).join(' ');
    setup.textContent = config ? 'Edit hardware' : 'Set up hardware';

    selected ??= (all.find(d => d.state === 'bad') ?? all.find(d => d.state === 'warn'))?.key;
    const next = JSON.stringify([config,placed,loose,selected,side,message]);
    if (next === drawn) return;
    drawn = next;
    const focused = ui.activeElement?.closest('[data-key]')?.dataset.key;
    view.replaceChildren();
    const map = node(view,'div',null,'map');
    const pen = {selected,choose};
    const ports = {side,toggle(name) {
      side = side === name ? null : name;
      render();
      ui.querySelector('.ports')?.scrollIntoView({block:'nearest'});
    }};

    if (config) {
      const inCase = !!(chassis.sockets?.length || chassis.panel);
      const own = (board.sockets.length || kvm || board.panel) && board;
      const bases = [inCase && chassis,(!inCase || !chassis.mount) && own].filter(Boolean);
      const parts = node(map,'div',null,'parts');
      const share = bases.reduce((sum,base) => sum + mainDrawing(parts,base,{config,chassis,board,card,kvm,placed},pen,ports).share,0);
      if (card || kvm) {
        const cards = node(parts,'div',null,'cards');
        cards.style.flex = '.85 1 0';
        for (const part of [card,kvm]) if (part) cardDrawing(cards,part,config,placed,pen);
      }
      map.style.width = (share + (card || kvm ? .85 : 0)) * 480 + 'px';
      const panel = [board.panel,chassis.panel].find(p => p?.side === side);
      if (panel) portView(map,panel,placed,pen);
    }
    for (const [items,text] of [
      [loose.filter(d => !d.usb),slots.some(id => !usbOnly(id)) ? 'Not placed. Select a free socket to say where a drive sits.' :
        'Set up your hardware to see where each drive sits.'],
      [loose.filter(d => d.usb),'USB devices' + (slots.some(usbOnly) ? '. Select the KVM or a USB port to say where a disk sits.' : '')]]) {
      if (!items.length) continue;
      const rest = node(map,'div');
      node(rest,'p',text);
      const row = node(rest,'div',null,'loose');
      for (const item of items) {
        const button = driveButton(row,item,pen);
        if (!item.usb) continue;
        button.classList.add('stick');
        button.insertAdjacentHTML('afterbegin',stickArt('right'));
      }
    }
    details([...placed,...loose].find(d => d.key === selected),loose,config,slots);
    [...view.querySelectorAll('[data-key]')].find(b => b.dataset.key === focused)?.focus({preventScroll:true});
  }

  function details(item, loose, config, slots) {
    const box = node(view,'div',null,'detail');
    box.tabIndex = -1;
    if (message) node(box,'p',message).setAttribute('role','alert');
    if (!item) return void node(box,'p','Select a drive to see its readings.');
    function place(serial) {
      try {
        storage.assign(config,slots,item.socket,serial);
        message = '';
      } catch (error) { message = error.message; }
      render();
      ui.querySelector('.detail').focus({preventScroll:true});
    }
    if (item.state === 'empty') {
      const isKvm = item.socket === 'KVM';
      const isPort = usbOnly(item.socket) && !isKvm;
      const known = loose.filter(d => d.serial && !failed && (d.usb || !usbOnly(item.socket)));
      node(box,'h3',isKvm ? 'Which disk belongs to the KVM?' : 'Which ' + (isPort ? 'USB disk' : 'drive') + ' is in ' + item.socket + '?');
      node(box,'p',isKvm ? known.length ? 'Select the USB disk that disappears when you turn off the virtual disk in the KVM.' :
        'There is no USB disk with a unique serial. Turn on the virtual disk in the KVM.' :
        isPort ? known.length ? 'Compare the model and size with the stick.' : 'There is no USB disk with a unique serial left to place.' :
        known.length ? 'Compare the serial with the label on the drive.' : 'There is no drive left to place.');
      const row = node(box,'div',null,'actions');
      for (const d of known) {
        const button = node(row,'button',[d.name,...isPort ? [d.model,d.size] : [],d.serial].filter(Boolean).join(', '),'plain');
        button.title = [d.model,d.size].filter(Boolean).join(', ');
        button.onclick = () => place(d.serial);
      }
      return;
    }
    const actions = readings(box,item);
    if (item.socket) node(actions,'button','Remove from ' + item.socket,'plain').onclick = () => place(null);
  }

  render();
  const stop = watchDrives(result => {
    failed = !result;
    if (result) latest = result;
    render();
  });
  return {host,render,stop};
}

// The columns and rows of the grid are from TrueNAS: 540 x 400 px, and narrower on a phone.
const dashboardStyle = `
:host {margin:0;min-width:0}
section {display:flex;flex-direction:column;gap:10px;height:100%;padding:16px}
header {margin:0}
h2 {font-size:16px;line-height:1.35}
.view {flex:1;min-height:0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px}
.drawing {width:var(--wide);align-self:center}
.drawing figure {width:auto!important}
:is(.case,.board) .drive {line-height:1}
:is(.case,.board) .drive small,figcaption {display:none}
.found {--led:var(--unused)}
.facts {min-width:0;overflow-y:auto;display:grid;gap:2px;align-content:start}
.facts:only-child {grid-column:1/-1}
.facts > p {padding:5px 8px;font-size:12px}
.faults {display:grid;gap:2px}
.row {display:grid;grid-template-columns:11px minmax(0,1fr);gap:0 9px;align-items:center;width:100%;min-height:40px;padding:5px 8px;
  border:0;border-radius:3px;background:transparent;text-align:left;line-height:1.3;cursor:pointer}
.row:hover {background:#8882}
.row::before {content:'';width:11px;height:11px;border-radius:50%;background:var(--led,#8a9094)}
.row b {font-size:14px;font-weight:500;overflow-wrap:anywhere}
.row span {grid-column:2;font-size:12.5px;opacity:.8;overflow-wrap:anywhere}
.faults .row {background:color-mix(in srgb,var(--led) 22%,transparent)}
.faults .row::before {content:'⚠';width:auto;height:auto;border-radius:0;background:none;line-height:1}
.mark {position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;padding:0;overflow:hidden;border-radius:3px;cursor:pointer;
  border:1.5px solid var(--led,#8a9094);background:color-mix(in srgb,var(--led,#8a9094) 20%,#14191c);color:#fff;
  font-size:clamp(9px,3cqw,12px);line-height:1.1;white-space:nowrap}
.mark.card {background:#14191c}
.mark.bad,.mark.warn {border-width:3px;font-weight:600}
.mark.tall {writing-mode:vertical-rl}
.mark:hover {filter:brightness(1.2)}
.art .mark:focus-visible,.mark[aria-pressed=true] {outline:2px solid #fff;outline-offset:2px}
.row:focus-visible {outline-offset:-2px}
.detail {gap:6px;padding:0 4px}
.detail dl {display:grid;gap:1px;line-height:1.35}
.detail dl div {display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.detail dd {font-size:12px;text-align:right}
.detail dt {white-space:nowrap}
.detail .plain {min-height:30px;padding:4px 10px;font-size:13px}
.detail dt,.detail p {font-size:12px}
.back {justify-self:start;min-height:24px;padding:0;border:0;background:none;font-size:13px;text-decoration:underline;cursor:pointer}
footer {display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
footer small {flex:1;text-align:right;white-space:nowrap;font-size:12px;font-variant-numeric:tabular-nums}
.tabs {display:flex;gap:4px}
footer .plain {min-height:28px;padding:3px 10px;font-size:13px}
.tabs .plain[aria-pressed=true] {background:var(--fg1,#fff);color:var(--bg2,#282828)}
@media(max-width:600px) {
  :host {grid-row:span 2}
  .view {grid-template:auto minmax(0,1fr)/minmax(0,1fr)}
  .drawing {width:100%}
}
`;

// The drawing of the case has no room for words, so each state has a sign besides its colour.
const signs = {bad:'⚠ ',warn:'⚠ ',unknown:'? ',unused:'– ',away:'– '};
const machineParts = {'part:memory':['Memory','memory'],'part:cpu':['CPU','cpu']};

function dashboardMap(host, storage, configure) {
  const ui = host.attachShadow({mode:'closed'});
  ui.innerHTML = '<style>' + panelStyle + dashboardStyle + '</style><section aria-label="Hardware in this NAS"><header><h2 role="status"></h2></header>' +
    '<div class="view"></div><footer><div class="tabs"></div><small></small><button class="plain setup"></button></footer></section>';
  const [title,view,tabs,seen,setup] = ['h2','.view','.tabs','footer small','.setup'].map(s => ui.querySelector(s));
  setup.onclick = configure;
  let latest, failed = false, chosen, tab, drawn, shownPart;

  const keyed = () => [...view.querySelectorAll('[data-key]'),...tabs.querySelectorAll('[data-key]')];
  // A second press closes the details.
  function choose(key) {
    chosen = chosen === key ? undefined : key;
    tab = undefined;
    render();
    (view.querySelector('.detail') ?? keyed().findLast(b => [key,key + ' in slot'].includes(b.dataset.key)) ?? view.querySelector('.row')).focus({preventScroll:true});
  }
  function row(parent, key, {state,text}, name) {
    const line = node(parent,'button',null,'row ' + state);
    line.dataset.key = key;
    line.dataset.row = parent.className;
    line.onclick = () => choose(key);
    node(line,'b',name);
    node(line,'span',text);
  }

  function render() {
    const {config,chassis,board,card,kvm,slots,bindings,problem} = savedLayout(storage);
    const live = !!latest && !failed;
    const {placed,loose} = placeDrives({slots,bindings,occupied:config?.occupied,drives:latest?.drives ?? [],live});
    const all = [...placed,...loose];
    const wrong = faults(all);
    const drives = live ? driveFact(placed,loose) : {state:'unknown',text:'No reading'};
    const facts = machineFacts(latest?.once);
    const text = !latest ? 'Waiting for TrueNAS' : failed ? 'No current reading' : 'Drives: ' + drives.text;
    if (title.textContent !== text) title.textContent = text;
    title.className = drives.state;
    const [trouble,time,limits] = readingNotes(latest,failed,problem);
    seen.textContent = time || '';
    setup.textContent = config ? 'Edit hardware' : 'Set up hardware';

    const keys = [...all.map(d => d.key),...Object.keys(machineParts),card && 'part:card'];
    if (!keys.includes(chosen)) chosen = undefined;
    const selected = chosen ?? wrong[0]?.key;
    const next = JSON.stringify([config,placed,loose,facts,selected,chosen,tab,trouble,limits]);
    if (next === drawn) return;
    drawn = next;
    const place = element => element && element.dataset.key + ' ' + element.dataset.row;
    const focused = place(ui.activeElement?.closest('[data-key]'));
    const [inDetail,onLink] = ['.detail','a'].map(s => ui.activeElement?.closest(s));
    const scrolled = view.querySelector('.facts')?.scrollTop;
    view.replaceChildren();
    tabs.replaceChildren();

    const onCard = placed.filter(p => card?.sockets.some(s => s.id === p.socket));
    const cardFact = onCard.some(p => p.state !== 'empty') ? driveFact(onCard,[]) : {state:'empty',text:'No drives placed'};
    const disk = placed.find(p => p.socket === 'KVM');
    if (config) drawing();
    const list = node(view,'div',null,'facts');
    // A list or details of the same part keep their place.
    const same = shownPart === chosen;
    shownPart = chosen;
    if (chosen) details(list,all.find(d => d.key === chosen),facts,config,card,cardFact);
    else {
      if (wrong.length) {
        const box = node(list,'div',null,'faults');
        for (const d of wrong) row(box,d.key,{state:d.state,text:d.note},d.name + (d.socket ? ' in ' + d.socket : ''));
      }
      if (live) for (const d of loose) if (d.state === 'unknown') row(list,d.key,{state:d.state,text:d.note},d.name);
      if (card) row(list,'part:card',cardFact,'Card');
      if (disk) row(list,'KVM',{state:disk.state,text:{empty:'No disk assigned',away:'Virtual disk not connected',
        unused:'Virtual disk connected'}[disk.state] ?? disk.note},'KVM');
      for (const [key,[name,fact]] of Object.entries(machineParts)) row(list,key,facts[fact],name);
      for (const note of [trouble,limits]) if (note) node(list,'p',note);
    }
    if (same && scrolled) list.scrollTop = scrolled;
    const box = inDetail && view.querySelector('.detail');
    // The button can be gone, for example when a fault opens another drawing.
    if (focused) (keyed().find(b => place(b) === focused) ?? view.querySelector('.row') ?? view.querySelector('.detail')).focus({preventScroll:true});
    (onLink && box?.querySelector('a') || box)?.focus({preventScroll:true});

    function drawing() {
      const inMain = placed.filter(p => p !== disk && !onCard.includes(p));
      // A front view does not show the board, so a board with drives has its own drawing.
      const apart = !chassis.mount && !!board.sockets.length;
      const onBoardOnly = p => apart && board.sockets.some(s => s.id === p.socket);
      const parts = [['Case',chassis,inMain.filter(p => !onBoardOnly(p))],['Board',apart && board,inMain.filter(onBoardOnly)],
        ['Card',card,onCard],['KVM',kvm,[disk]]].filter(([,part]) => part);
      const [shown,part] = parts.find(([name]) => name === tab) ??
        parts.findLast(([name,,items]) => name === 'Case' || name === 'Card' && selected === 'part:card' || items.some(d => d.key === selected));
      if (parts.length > 1) for (const [name,,items] of parts) {
        const button = node(tabs,'button',(faults(items).length ? '⚠ ' : '') + name,'plain');
        button.dataset.key = 'show ' + name;
        button.setAttribute('aria-pressed',String(shown === name));
        button.onclick = () => {
          tab = name;
          render();
        };
      }
      const pen = {selected,choose,signs};
      const frame = node(view,'div',null,'drawing ' + shown.toLowerCase());
      let ratio = part.size[0] / part.size[1];
      if (part === chassis || part === board) {
        const {size,art,put} = mainDrawing(frame,part,{config,chassis,board,kvm,placed},pen);
        ratio = size[0] / size[1];
        const drive = art.querySelector('.drive');
        for (const {key,x,y,w,h} of part === board || chassis.mount ? marks(part === chassis && chassis,board,config.connector) : []) {
          const {state,text,note} = key === 'part:card' ? cardFact : facts[machineParts[key][1]];
          const name = machineParts[key]?.[0] ?? 'Card';
          const button = document.createElement('button');
          button.className = 'mark ' + state + (h > w ? ' tall' : '') + (key === 'part:card' ? ' card' : '');
          button.textContent = (signs[state] ?? '') + name;
          button.dataset.key = key;
          button.setAttribute('aria-pressed',String(selected === key));
          button.setAttribute('aria-label',[name,text,note].filter(Boolean).join(', '));
          put(button,{x,y},[w,h]);
          button.onclick = () => choose(key);
          art.insertBefore(button,drive);
        }
      } else cardDrawing(frame,part,config,placed,pen);
      // Room for a title of two lines above the drawing.
      frame.style.setProperty('--wide',Math.min(300,268 * ratio) + 'px');
    }
  }

  function details(parent, item, facts, config, card, cardFact) {
    const key = chosen;
    const box = node(parent,'div',null,'detail');
    box.tabIndex = -1;
    node(box,'button','Back to overview','back').onclick = () => choose(key);
    if (item && item.state !== 'empty') return void readings(box,item);
    if (item) {
      node(box,'h3',item.socket);
      node(box,'p',item.note === 'Empty' ? 'No drive is assigned to this socket.' : 'This socket is in use, but Bayview does not know the drive.');
      return void reportLink(node(box,'div',null,'actions'),'Open Storage to place a drive','/ui/storage');
    }
    if (key === 'part:card') {
      node(box,'h3',card.name + ' in ' + config.connector);
      return void node(box,'p',cardFact.text);
    }
    const [name,fact] = machineParts[key];
    node(box,'h3',name);
    for (const line of [facts[fact].text,facts[fact].note]) if (line) node(box,'p',line);
    reportLink(node(box,'div',null,'actions'),'Open ' + name + ' report','/ui/reportsdashboard/' + fact);
  }

  render();
  const stop = watchDrives(result => {
    failed = !result;
    if (result) latest = result;
    render();
  },machine);
  return {host,render,stop};
}

const library = [{"id":"sliger-cx4150a","kind":"case","name":"Sliger CX4150a","size":[432,381],"mount":[27,18,305,244],"formFactors":["ATX","mATX","Mini-ITX","manual"],"panel":{"name":"Sliger CX4150a front ports, right side","side":"Front","size":[180,276],"sockets":[{"id":"Front-USB-1","x":96,"y":139,"along":404},{"id":"Front-USB-2","x":96,"y":185.5,"along":404},{"id":"Front-USB-3","x":96,"y":231,"along":404}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxODAgMjc2IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxyZWN0IHg9IjEiIHk9IjEiIHdpZHRoPSIxNzgiIGhlaWdodD0iMjc0IiBmaWxsPSIjMmMzMDMzIiBzdHJva2U9IiM4MTg4OGEiIHJ4PSIzIi8+CjxnPgo8dGl0bGU+UG93ZXIgYnV0dG9uPC90aXRsZT4KPGNpcmNsZSBjeD0iOTYiIGN5PSIzNCIgcj0iMjYiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIvPgo8Y2lyY2xlIGN4PSI5NiIgY3k9IjM0IiByPSIxNiIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5Ii8+CjwvZz4KPGc+Cjx0aXRsZT5VU0IgcG9ydHM8L3RpdGxlPgo8cmVjdCB4PSI2NCIgeT0iMTExIiB3aWR0aD0iNjQiIGhlaWdodD0iMTQ5IiBmaWxsPSIjMjIyNzJhIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSI0Ii8+CjxyZWN0IHg9Ijc1LjUiIHk9IjEyOSIgd2lkdGg9IjQxIiBoZWlnaHQ9IjIwIiBmaWxsPSIjM2Q0YTUxIiBzdHJva2U9IiM5M2ExYTgiIHJ4PSIxIi8+CjxyZWN0IHg9Ijc1LjUiIHk9IjE3NS41IiB3aWR0aD0iNDEiIGhlaWdodD0iMjAiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjEiLz4KPHJlY3QgeD0iODMiIHk9IjIyNi41IiB3aWR0aD0iMjYiIGhlaWdodD0iOSIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iNCIvPgo8L2c+Cjwvc3ZnPgo="},"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MzIgMzgxIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxyZWN0IHg9IjEiIHk9IjEiIHdpZHRoPSI0MzAiIGhlaWdodD0iMzY2IiBmaWxsPSIjMmMzMDMzIiBzdHJva2U9IiM4MTg4OGEiIHJ4PSIzIi8+CjxyZWN0IHg9IjEwIiB5PSIxNCIgd2lkdGg9IjQxMiIgaGVpZ2h0PSIzNTIiIGZpbGw9IiMxNTE5MWMiIHN0cm9rZT0iIzBmMTIxMyIgcng9IjEiLz4KPGc+Cjx0aXRsZT5FeHBhbnNpb24gc2xvdHM8L3RpdGxlPgo8cmVjdCB4PSIyMS41IiB5PSIzIiB3aWR0aD0iMTciIGhlaWdodD0iMTEiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPHJlY3QgeD0iNDEuOCIgeT0iMyIgd2lkdGg9IjE3IiBoZWlnaHQ9IjExIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiMxNTE5MWMiIHJ4PSIxIi8+CjxyZWN0IHg9IjYyLjEiIHk9IjMiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxMSIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjMTUxOTFjIiByeD0iMSIvPgo8cmVjdCB4PSI4Mi40IiB5PSIzIiB3aWR0aD0iMTciIGhlaWdodD0iMTEiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPHJlY3QgeD0iMTAyLjciIHk9IjMiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxMSIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjMTUxOTFjIiByeD0iMSIvPgo8cmVjdCB4PSIxMjMiIHk9IjMiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxMSIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjMTUxOTFjIiByeD0iMSIvPgo8cmVjdCB4PSIxNDMuMyIgeT0iMyIgd2lkdGg9IjE3IiBoZWlnaHQ9IjExIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiMxNTE5MWMiIHJ4PSIxIi8+CjxyZWN0IHg9IjE2My42IiB5PSIzIiB3aWR0aD0iMTciIGhlaWdodD0iMTEiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPC9nPgo8cmVjdCB4PSIyNyIgeT0iMTgiIHdpZHRoPSIzMDUiIGhlaWdodD0iMjQ0IiBmaWxsPSIjMWIyMDI0IiBzdHJva2U9IiM1MzViNjAiIHJ4PSIyIiBzdHJva2UtZGFzaGFycmF5PSI0IDQiLz4KPGc+Cjx0aXRsZT5BVFggcG93ZXIgc3VwcGx5PC90aXRsZT4KPHJlY3QgeD0iMzQwIiB5PSIxNSIgd2lkdGg9IjgyIiBoZWlnaHQ9IjE0MiIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMiIvPgo8dGV4dCB4PSIzODEiIHk9IjkwIiBmb250LXNpemU9IjEwIiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj5BVFggUFNVPC90ZXh0Pgo8L2c+CjxnPgo8dGl0bGU+Q2FibGUgYmFyPC90aXRsZT4KPHJlY3QgeD0iMTAiIHk9IjI5OCIgd2lkdGg9IjQxMiIgaGVpZ2h0PSIxNSIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIzMSIgeT0iMzAzIiB3aWR0aD0iMjYiIGhlaWdodD0iNSIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSJub25lIiByeD0iMi41Ii8+CjxyZWN0IHg9Ijc0IiB5PSIzMDMiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMTE3IiB5PSIzMDMiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMTYwIiB5PSIzMDMiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMjAzIiB5PSIzMDMiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMjQ2IiB5PSIzMDMiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMjg5IiB5PSIzMDMiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMzMyIiB5PSIzMDMiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMzc1IiB5PSIzMDMiIHdpZHRoPSIyNiIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPC9nPgo8Zz4KPHRpdGxlPkZyb250IGZhbnM8L3RpdGxlPgo8cmVjdCB4PSIyMi41IiB5PSIzNDEiIHdpZHRoPSIxMTkiIGhlaWdodD0iMjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjIiLz4KPHJlY3QgeD0iNjQiIHk9IjM0NSIgd2lkdGg9IjM2IiBoZWlnaHQ9IjE3IiBmaWxsPSIjMzAzNzNiIiBzdHJva2U9Im5vbmUiIHJ4PSIxIi8+CjxyZWN0IHg9IjIyLjUiIHk9IjM0MSIgd2lkdGg9IjExOSIgaGVpZ2h0PSI1IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIyIi8+CjxyZWN0IHg9IjIyLjUiIHk9IjM2MSIgd2lkdGg9IjExOSIgaGVpZ2h0PSI1IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIyIi8+CjxyZWN0IHg9IjE0Mi41IiB5PSIzNDEiIHdpZHRoPSIxMTkiIGhlaWdodD0iMjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjIiLz4KPHJlY3QgeD0iMTg0IiB5PSIzNDUiIHdpZHRoPSIzNiIgaGVpZ2h0PSIxNyIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSJub25lIiByeD0iMSIvPgo8cmVjdCB4PSIxNDIuNSIgeT0iMzQxIiB3aWR0aD0iMTE5IiBoZWlnaHQ9IjUiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjIiLz4KPHJlY3QgeD0iMTQyLjUiIHk9IjM2MSIgd2lkdGg9IjExOSIgaGVpZ2h0PSI1IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIyIi8+CjxyZWN0IHg9IjI2Mi41IiB5PSIzNDEiIHdpZHRoPSIxMTkiIGhlaWdodD0iMjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjIiLz4KPHJlY3QgeD0iMzA0IiB5PSIzNDUiIHdpZHRoPSIzNiIgaGVpZ2h0PSIxNyIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSJub25lIiByeD0iMSIvPgo8cmVjdCB4PSIyNjIuNSIgeT0iMzQxIiB3aWR0aD0iMTE5IiBoZWlnaHQ9IjUiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjIiLz4KPHJlY3QgeD0iMjYyLjUiIHk9IjM2MSIgd2lkdGg9IjExOSIgaGVpZ2h0PSI1IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIyIi8+Cjx0ZXh0IHg9IjgyIiB5PSIzNTYuNSIgZm9udC1zaXplPSI5IiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj5GQU48L3RleHQ+Cjx0ZXh0IHg9IjIwMiIgeT0iMzU2LjUiIGZvbnQtc2l6ZT0iOSIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+RkFOPC90ZXh0Pgo8dGV4dCB4PSIzMjIiIHk9IjM1Ni41IiBmb250LXNpemU9IjkiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPkZBTjwvdGV4dD4KPC9nPgo8Zz4KPHRpdGxlPkZyb250IHBhbmVsPC90aXRsZT4KPHJlY3QgeD0iMSIgeT0iMzY2IiB3aWR0aD0iNDMwIiBoZWlnaHQ9IjE0IiBmaWxsPSIjMjIyNzJhIiBzdHJva2U9IiM4MTg4OGEiIHJ4PSIyIi8+Cjx0ZXh0IHg9IjIxNiIgeT0iMzc2LjUiIGZvbnQtc2l6ZT0iOSIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+U0xJR0VSIENYNDE1MGE8L3RleHQ+CjwvZz4KPC9zdmc+Cg=="},{"id":"antec-p100","kind":"case","name":"Antec P100","size":[523,484],"mount":[16,67,244,305],"turned":true,"formFactors":["ATX","mATX","Mini-ITX"],"drive":[116,30],"sockets":[{"id":"Tray-1","x":402,"y":174},{"id":"Tray-2","x":402,"y":215},{"id":"Tray-3","x":402,"y":256},{"id":"Tray-4","x":402,"y":297},{"id":"Tray-5","x":402,"y":338},{"id":"Tray-6","x":402,"y":379},{"id":"Tray-7","x":402,"y":420}],"panel":{"name":"Antec P100 front ports, left side","side":"Front","upright":true,"size":[440,132],"sockets":[{"id":"Front-USB-1","x":84,"y":72,"along":35},{"id":"Front-USB-2","x":144,"y":72,"along":35},{"id":"Front-USB-3","x":204,"y":72,"along":35},{"id":"Front-USB-4","x":264,"y":72,"along":35}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDAgMTMyIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxyZWN0IHg9IjEiIHk9IjEiIHdpZHRoPSI0MzgiIGhlaWdodD0iMTMwIiBmaWxsPSIjMmMzMDMzIiBzdHJva2U9IiM4MTg4OGEiIHJ4PSIzIi8+CjxnPgo8dGl0bGU+VVNCIHBvcnRzPC90aXRsZT4KPHJlY3QgeD0iNzUuNSIgeT0iNTIuNSIgd2lkdGg9IjE3IiBoZWlnaHQ9IjM5IiBmaWxsPSIjM2Q0YTUxIiBzdHJva2U9IiM5M2ExYTgiIHJ4PSIxIi8+CjxyZWN0IHg9IjEzNS41IiB5PSI1Mi41IiB3aWR0aD0iMTciIGhlaWdodD0iMzkiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjEiLz4KPHJlY3QgeD0iMTk1LjUiIHk9IjUyLjUiIHdpZHRoPSIxNyIgaGVpZ2h0PSIzOSIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMSIvPgo8cmVjdCB4PSIyNTUuNSIgeT0iNTIuNSIgd2lkdGg9IjE3IiBoZWlnaHQ9IjM5IiBmaWxsPSIjM2Q0YTUxIiBzdHJva2U9IiM5M2ExYTgiIHJ4PSIxIi8+CjwvZz4KPGc+Cjx0aXRsZT5BdWRpbyBwb3J0czwvdGl0bGU+CjxjaXJjbGUgY3g9IjMzNiIgY3k9IjcyIiByPSIxMCIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSIjNmQ3NTc5Ii8+CjxjaXJjbGUgY3g9IjM5OSIgY3k9IjcyIiByPSIxMCIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSIjNmQ3NTc5Ii8+CjwvZz4KPC9zdmc+Cg=="},"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1MjMgNDg0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxnPgo8dGl0bGU+VG9wIGZhbiBncmlsbGU8L3RpdGxlPgo8cmVjdCB4PSIyOSIgeT0iMSIgd2lkdGg9IjMwMyIgaGVpZ2h0PSIxMiIgZmlsbD0iIzNhNDE0NSIgc3Ryb2tlPSIjODE4ODhhIiByeD0iMSIvPgo8cmVjdCB4PSI0MyIgeT0iNCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0ibm9uZSIgcng9IjIuNSIvPgo8cmVjdCB4PSI3MSIgeT0iNCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0ibm9uZSIgcng9IjIuNSIvPgo8cmVjdCB4PSI5OSIgeT0iNCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0ibm9uZSIgcng9IjIuNSIvPgo8cmVjdCB4PSIxMjciIHk9IjQiIHdpZHRoPSIyMCIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMTU1IiB5PSI0IiB3aWR0aD0iMjAiIGhlaWdodD0iNSIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSJub25lIiByeD0iMi41Ii8+CjxyZWN0IHg9IjE4MyIgeT0iNCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0ibm9uZSIgcng9IjIuNSIvPgo8cmVjdCB4PSIyMTEiIHk9IjQiIHdpZHRoPSIyMCIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPHJlY3QgeD0iMjM5IiB5PSI0IiB3aWR0aD0iMjAiIGhlaWdodD0iNSIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSJub25lIiByeD0iMi41Ii8+CjxyZWN0IHg9IjI2NyIgeT0iNCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0ibm9uZSIgcng9IjIuNSIvPgo8cmVjdCB4PSIyOTUiIHk9IjQiIHdpZHRoPSIyMCIgaGVpZ2h0PSI1IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9Im5vbmUiIHJ4PSIyLjUiLz4KPC9nPgo8cmVjdCB4PSIyNCIgeT0iNDY2IiB3aWR0aD0iMzQiIGhlaWdodD0iMTYiIGZpbGw9IiMxYjFmMjIiIHN0cm9rZT0iIzRlNTY1YSIgcng9IjIiLz4KPHJlY3QgeD0iNDI0IiB5PSI0NjYiIHdpZHRoPSIzNCIgaGVpZ2h0PSIxNiIgZmlsbD0iIzFiMWYyMiIgc3Ryb2tlPSIjNGU1NjVhIiByeD0iMiIvPgo8cmVjdCB4PSIxIiB5PSIxMSIgd2lkdGg9IjQ4MiIgaGVpZ2h0PSI0NTciIGZpbGw9IiMyYzMwMzMiIHN0cm9rZT0iIzgxODg4YSIgcng9IjMiLz4KPHJlY3QgeD0iMTUiIHk9IjMzIiB3aWR0aD0iNDU0IiBoZWlnaHQ9IjQyOCIgZmlsbD0iIzE1MTkxYyIgc3Ryb2tlPSIjMGYxMjEzIiByeD0iMSIvPgo8Zz4KPHRpdGxlPlJlYXIgZmFuIHZlbnQ8L3RpdGxlPgo8cmVjdCB4PSI0IiB5PSI3NyIgd2lkdGg9IjEwIiBoZWlnaHQ9IjEyNiIgZmlsbD0iIzQ1NGI1MCIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8L2c+CjxnPgo8dGl0bGU+RXhwYW5zaW9uIHNsb3RzPC90aXRsZT4KPHJlY3QgeD0iNCIgeT0iMjIyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIGZpbGw9IiM1YTYyNjYiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPHJlY3QgeD0iNCIgeT0iMjQyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIGZpbGw9IiM1YTYyNjYiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPHJlY3QgeD0iNCIgeT0iMjYyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIGZpbGw9IiM1YTYyNjYiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPHJlY3QgeD0iNCIgeT0iMjgyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIGZpbGw9IiM1YTYyNjYiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPHJlY3QgeD0iNCIgeT0iMzAyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIGZpbGw9IiM1YTYyNjYiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPHJlY3QgeD0iNCIgeT0iMzIyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIGZpbGw9IiM1YTYyNjYiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPHJlY3QgeD0iNCIgeT0iMzQyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIGZpbGw9IiM1YTYyNjYiIHN0cm9rZT0iIzE1MTkxYyIgcng9IjEiLz4KPC9nPgo8cmVjdCB4PSIxNiIgeT0iNjciIHdpZHRoPSIyNDQiIGhlaWdodD0iMzA1IiBmaWxsPSIjMWIyMDI0IiBzdHJva2U9IiM1MzViNjAiIHJ4PSIyIiBzdHJva2UtZGFzaGFycmF5PSI0IDQiLz4KPGc+Cjx0aXRsZT5DYWJsZSBvcGVuaW5nczwvdGl0bGU+CjxyZWN0IHg9IjI4OCIgeT0iNTciIHdpZHRoPSIzOSIgaGVpZ2h0PSI5NiIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSIjNGI1MzU3IiByeD0iOSIvPgo8cmVjdCB4PSIyODgiIHk9IjE4OSIgd2lkdGg9IjM5IiBoZWlnaHQ9IjkxIiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM0YjUzNTciIHJ4PSI5Ii8+CjxyZWN0IHg9IjI4OCIgeT0iMzE1IiB3aWR0aD0iMzkiIGhlaWdodD0iOTAiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzRiNTM1NyIgcng9IjkiLz4KPC9nPgo8Zz4KPHRpdGxlPkFUWCBwb3dlciBzdXBwbHk8L3RpdGxlPgo8cmVjdCB4PSIxNiIgeT0iMzc2IiB3aWR0aD0iMTUwIiBoZWlnaHQ9IjgzIiBmaWxsPSIjMzAzNzNiIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIyIi8+Cjx0ZXh0IHg9IjkxIiB5PSI0MjEiIGZvbnQtc2l6ZT0iMTAiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPkFUWCBQU1U8L3RleHQ+CjwvZz4KPGc+Cjx0aXRsZT41LjI1IGluY2ggYmF5czwvdGl0bGU+CjxyZWN0IHg9IjMzNSIgeT0iMzkiIHdpZHRoPSIxMzIiIGhlaWdodD0iOTUiIGZpbGw9IiMyYTJmMzMiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjIiLz4KPHJlY3QgeD0iMzcyIiB5PSI2NCIgd2lkdGg9Ijc5IiBoZWlnaHQ9IjE4IiBmaWxsPSIjMTcxYjFlIiBzdHJva2U9IiM1ZTY2NmEiIHJ4PSIyIi8+CjxyZWN0IHg9IjQwNCIgeT0iNjkiIHdpZHRoPSIxNCIgaGVpZ2h0PSI4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9Im5vbmUiIHJ4PSIxIi8+CjxyZWN0IHg9IjM3MiIgeT0iMTA3IiB3aWR0aD0iNzkiIGhlaWdodD0iMTgiIGZpbGw9IiMxNzFiMWUiIHN0cm9rZT0iIzVlNjY2YSIgcng9IjIiLz4KPHJlY3QgeD0iNDA0IiB5PSIxMTIiIHdpZHRoPSIxNCIgaGVpZ2h0PSI4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9Im5vbmUiIHJ4PSIxIi8+CjwvZz4KPGc+Cjx0aXRsZT5TZXZlbiBkcml2ZSB0cmF5czwvdGl0bGU+CjxyZWN0IHg9IjMzNyIgeT0iMTM0IiB3aWR0aD0iMTMwIiBoZWlnaHQ9IjMxNiIgZmlsbD0iIzBmMTMxNSIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMiIvPgo8cmVjdCB4PSIzNDQiIHk9IjE1OSIgd2lkdGg9IjExNiIgaGVpZ2h0PSIzMCIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8cmVjdCB4PSIzNDYiIHk9IjE2NSIgd2lkdGg9IjExIiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIzIi8+CjxyZWN0IHg9IjQ0NyIgeT0iMTY1IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjMiLz4KPHJlY3QgeD0iMzYyIiB5PSIxNjMiIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMiIvPgo8cmVjdCB4PSIzNDQiIHk9IjIwMCIgd2lkdGg9IjExNiIgaGVpZ2h0PSIzMCIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8cmVjdCB4PSIzNDYiIHk9IjIwNiIgd2lkdGg9IjExIiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIzIi8+CjxyZWN0IHg9IjQ0NyIgeT0iMjA2IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjMiLz4KPHJlY3QgeD0iMzYyIiB5PSIyMDQiIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMiIvPgo8cmVjdCB4PSIzNDQiIHk9IjI0MSIgd2lkdGg9IjExNiIgaGVpZ2h0PSIzMCIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8cmVjdCB4PSIzNDYiIHk9IjI0NyIgd2lkdGg9IjExIiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIzIi8+CjxyZWN0IHg9IjQ0NyIgeT0iMjQ3IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjMiLz4KPHJlY3QgeD0iMzYyIiB5PSIyNDUiIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMiIvPgo8cmVjdCB4PSIzNDQiIHk9IjI4MiIgd2lkdGg9IjExNiIgaGVpZ2h0PSIzMCIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8cmVjdCB4PSIzNDYiIHk9IjI4OCIgd2lkdGg9IjExIiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIzIi8+CjxyZWN0IHg9IjQ0NyIgeT0iMjg4IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjMiLz4KPHJlY3QgeD0iMzYyIiB5PSIyODYiIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMiIvPgo8cmVjdCB4PSIzNDQiIHk9IjMyMyIgd2lkdGg9IjExNiIgaGVpZ2h0PSIzMCIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8cmVjdCB4PSIzNDYiIHk9IjMyOSIgd2lkdGg9IjExIiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIzIi8+CjxyZWN0IHg9IjQ0NyIgeT0iMzI5IiB3aWR0aD0iMTEiIGhlaWdodD0iMTgiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjMiLz4KPHJlY3QgeD0iMzYyIiB5PSIzMjciIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMiIvPgo8cmVjdCB4PSIzNDQiIHk9IjM2NCIgd2lkdGg9IjExNiIgaGVpZ2h0PSIzMCIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8cmVjdCB4PSIzNDYiIHk9IjM3MCIgd2lkdGg9IjExIiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIzIi8+CjxyZWN0IHg9IjQ0NyIgeT0iMzcwIiB3aWR0aD0iMTEiIGhlaWdodD0iMTgiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjMiLz4KPHJlY3QgeD0iMzYyIiB5PSIzNjgiIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMiIvPgo8cmVjdCB4PSIzNDQiIHk9IjQwNSIgd2lkdGg9IjExNiIgaGVpZ2h0PSIzMCIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8cmVjdCB4PSIzNDYiIHk9IjQxMSIgd2lkdGg9IjExIiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIzIi8+CjxyZWN0IHg9IjQ0NyIgeT0iNDExIiB3aWR0aD0iMTEiIGhlaWdodD0iMTgiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjMiLz4KPHJlY3QgeD0iMzYyIiB5PSI0MDkiIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMiIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMiIvPgo8L2c+CjxnPgo8dGl0bGU+RnJvbnQgZG9vcjwvdGl0bGU+CjxyZWN0IHg9IjQ4MyIgeT0iMTEiIHdpZHRoPSIzOSIgaGVpZ2h0PSI0NTciIGZpbGw9IiMyMjI3MmEiIHN0cm9rZT0iIzgxODg4YSIgcng9IjQiLz4KPHJlY3QgeD0iNTA1IiB5PSIzOCIgd2lkdGg9IjkiIGhlaWdodD0iNDAyIiBmaWxsPSIjMTIxNjE4IiBzdHJva2U9IiM0YjUzNTciIHJ4PSIzIi8+CjwvZz4KPHRleHQgeD0iMjUwIiB5PSIyNyIgZm9udC1zaXplPSIxMCIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+QU5URUMgUDEwMDwvdGV4dD4KPGNpcmNsZSBjeD0iOCIgY3k9IjE4IiByPSIzIiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM2ZDc1NzkiLz4KPGNpcmNsZSBjeD0iNDc2IiBjeT0iMTgiIHI9IjMiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIvPgo8Y2lyY2xlIGN4PSI4IiBjeT0iNDYxIiByPSIzIiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM2ZDc1NzkiLz4KPGNpcmNsZSBjeD0iNDc2IiBjeT0iNDYxIiByPSIzIiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM2ZDc1NzkiLz4KPC9zdmc+Cg=="},{"id":"gigabyte-x399-aorus-pro","kind":"board","name":"Gigabyte X399 AORUS PRO","size":[305,244],"formFactor":"ATX","connectors":[{"id":"PCIEX16_1","x":141,"lanes":16},{"id":"PCIEX8_1","x":104,"lanes":8},{"id":"PCIEX4","x":85,"lanes":4},{"id":"PCIEX16_2","x":65,"lanes":16},{"id":"PCIEX8_2","x":24,"lanes":8}],"cpu":[160,102,120,77],"memory":[[150,62,142,33],[150,188,142,32]],"drive":[22,80],"sockets":[{"id":"M2M_32G","x":124,"y":105},{"id":"M2Q_32G","x":45,"y":105},{"id":"M2P_32G","x":38,"y":198}],"panel":{"name":"Gigabyte X399 AORUS PRO rear ports","side":"Rear","size":[453.5,110],"sockets":[{"id":"Rear-USB-1","x":29.5,"y":70,"along":289.5},{"id":"Rear-USB-2","x":29.5,"y":95,"along":289.5},{"id":"Rear-USB-3","x":94.5,"y":69,"along":266},{"id":"Rear-USB-4","x":94.5,"y":92.5,"along":266},{"id":"Rear-USB-5","x":160.5,"y":69,"along":243.5},{"id":"Rear-USB-6","x":160.5,"y":92.5,"along":243.5},{"id":"Rear-USB-7","x":231.5,"y":70.5,"along":217.5},{"id":"Rear-USB-8","x":231.5,"y":93,"along":217.5},{"id":"Rear-USB-9","x":340.5,"y":71.5,"along":186},{"id":"Rear-USB-10","x":340,"y":95.5,"along":186}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NTMuNSAxMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIj4KPGc+Cjx0aXRsZT5Db25uZWN0b3IgYmxvY2tzPC90aXRsZT4KPHJlY3QgeD0iOC41IiB5PSIyMyIgd2lkdGg9IjQxLjUiIGhlaWdodD0iODMiIGZpbGw9IiMzMDM3M2IiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iNzMuNSIgeT0iNTcuNSIgd2lkdGg9IjQxLjUiIGhlaWdodD0iNDguNSIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIxMzkiIHk9IjU3LjUiIHdpZHRoPSI0Mi41IiBoZWlnaHQ9IjQ4LjUiIGZpbGw9IiMzMDM3M2IiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMjA0IiB5PSIyMCIgd2lkdGg9IjU0LjUiIGhlaWdodD0iODUuNSIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIzMTkiIHk9IjU4LjUiIHdpZHRoPSI0Mi41IiBoZWlnaHQ9IjQ3IiBmaWxsPSIjMzAzNzNiIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjM3OSIgeT0iNCIgd2lkdGg9IjcwLjUiIGhlaWdodD0iMTAyIiBmaWxsPSIjMzAzNzNiIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjwvZz4KPGc+Cjx0aXRsZT5LZXlib2FyZCBwb3J0PC90aXRsZT4KPGNpcmNsZSBjeD0iMjkuNSIgY3k9IjQyIiByPSIxMyIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5Ii8+CjwvZz4KPGc+Cjx0aXRsZT5OZXR3b3JrIHBvcnQ8L3RpdGxlPgo8cmVjdCB4PSIyMTQuNSIgeT0iMjciIHdpZHRoPSIzNCIgaGVpZ2h0PSIyNy41IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+Cjx0ZXh0IHg9IjIzMSIgeT0iNDUiIGZvbnQtc2l6ZT0iMTEiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPkxBTjwvdGV4dD4KPC9nPgo8Zz4KPHRpdGxlPkF1ZGlvIHBvcnRzPC90aXRsZT4KPGNpcmNsZSBjeD0iMzk2LjUiIGN5PSIyMi41IiByPSIxMCIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5Ii8+CjxjaXJjbGUgY3g9IjQzMSIgY3k9IjIyLjUiIHI9IjEwIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiLz4KPGNpcmNsZSBjeD0iMzk2LjUiIGN5PSI1NC41IiByPSIxMCIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5Ii8+CjxjaXJjbGUgY3g9IjQzMSIgY3k9IjU0LjUiIHI9IjEwIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiLz4KPGNpcmNsZSBjeD0iNDMxIiBjeT0iODYiIHI9IjEwIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiLz4KPHJlY3QgeD0iMzgzIiB5PSI3MiIgd2lkdGg9IjI5LjUiIGhlaWdodD0iMjciIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPC9nPgo8Zz4KPHRpdGxlPlVTQiBwb3J0czwvdGl0bGU+CjxyZWN0IHg9IjEwLjUiIHk9IjYxLjUiIHdpZHRoPSIzOCIgaGVpZ2h0PSIxNi41IiBmaWxsPSIjM2Q0YTUxIiBzdHJva2U9IiM5M2ExYTgiIHJ4PSIxIi8+CjxyZWN0IHg9IjEwLjUiIHk9Ijg2IiB3aWR0aD0iMzgiIGhlaWdodD0iMTcuNSIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMSIvPgo8cmVjdCB4PSI3NiIgeT0iNjEuNSIgd2lkdGg9IjM2LjUiIGhlaWdodD0iMTUiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjEiLz4KPHJlY3QgeD0iNzYiIHk9Ijg0LjUiIHdpZHRoPSIzNi41IiBoZWlnaHQ9IjE1LjUiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjEiLz4KPHJlY3QgeD0iMTQxLjUiIHk9IjYxLjUiIHdpZHRoPSIzOCIgaGVpZ2h0PSIxNSIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMSIvPgo8cmVjdCB4PSIxNDEuNSIgeT0iODQuNSIgd2lkdGg9IjM4IiBoZWlnaHQ9IjE1LjUiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjEiLz4KPHJlY3QgeD0iMjEyIiB5PSI2MS41IiB3aWR0aD0iMzguNSIgaGVpZ2h0PSIxOCIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMSIvPgo8cmVjdCB4PSIyMTIiIHk9Ijg0IiB3aWR0aD0iMzguNSIgaGVpZ2h0PSIxNy41IiBmaWxsPSIjM2Q0YTUxIiBzdHJva2U9IiM5M2ExYTgiIHJ4PSIxIi8+CjxyZWN0IHg9IjMyMS41IiB5PSI2Mi41IiB3aWR0aD0iMzgiIGhlaWdodD0iMTgiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjEiLz4KPHJlY3QgeD0iMzI2LjUiIHk9Ijg5LjUiIHdpZHRoPSIyNi41IiBoZWlnaHQ9IjExLjUiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjUiLz4KPC9nPgo8L3N2Zz4K"},"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMDUgMjQ0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxyZWN0IHg9IjEiIHk9IjEiIHdpZHRoPSIzMDMiIGhlaWdodD0iMjQyIiBmaWxsPSIjMWYyODJjIiBzdHJva2U9IiM4MTg4OGEiIHJ4PSIyIi8+CjxnPgo8dGl0bGU+UmVhciBwb3J0czwvdGl0bGU+CjxyZWN0IHg9IjE0OSIgeT0iMSIgd2lkdGg9IjI1IiBoZWlnaHQ9IjIwIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjE3OCIgeT0iMSIgd2lkdGg9IjE2IiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjIwNyIgeT0iMSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjI3IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjIzNiIgeT0iMSIgd2lkdGg9IjE1IiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjI1OCIgeT0iMSIgd2lkdGg9IjE2IiBoZWlnaHQ9IjE4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjI4MSIgeT0iMSIgd2lkdGg9IjE3IiBoZWlnaHQ9IjIwIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjwvZz4KPGc+Cjx0aXRsZT5NZW1vcnkgc2xvdHM8L3RpdGxlPgo8cmVjdCB4PSIxNTAiIHk9IjYyIiB3aWR0aD0iMTQyIiBoZWlnaHQ9IjYiIGZpbGw9IiMzMDM3M2IiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTUwIiB5PSI2MiIgd2lkdGg9IjgiIGhlaWdodD0iNiIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIyODQiIHk9IjYyIiB3aWR0aD0iOCIgaGVpZ2h0PSI2IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjE1MCIgeT0iNzEiIHdpZHRoPSIxNDIiIGhlaWdodD0iNiIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIxNTAiIHk9IjcxIiB3aWR0aD0iOCIgaGVpZ2h0PSI2IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjI4NCIgeT0iNzEiIHdpZHRoPSI4IiBoZWlnaHQ9IjYiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTUwIiB5PSI4MCIgd2lkdGg9IjE0MiIgaGVpZ2h0PSI2IiBmaWxsPSIjMzAzNzNiIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjE1MCIgeT0iODAiIHdpZHRoPSI4IiBoZWlnaHQ9IjYiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMjg0IiB5PSI4MCIgd2lkdGg9IjgiIGhlaWdodD0iNiIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIxNTAiIHk9Ijg5IiB3aWR0aD0iMTQyIiBoZWlnaHQ9IjYiIGZpbGw9IiMzMDM3M2IiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTUwIiB5PSI4OSIgd2lkdGg9IjgiIGhlaWdodD0iNiIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIyODQiIHk9Ijg5IiB3aWR0aD0iOCIgaGVpZ2h0PSI2IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjE1MCIgeT0iMTg4IiB3aWR0aD0iMTQyIiBoZWlnaHQ9IjYiIGZpbGw9IiMzMDM3M2IiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTUwIiB5PSIxODgiIHdpZHRoPSI4IiBoZWlnaHQ9IjYiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMjg0IiB5PSIxODgiIHdpZHRoPSI4IiBoZWlnaHQ9IjYiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTUwIiB5PSIxOTciIHdpZHRoPSIxNDIiIGhlaWdodD0iNiIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIxNTAiIHk9IjE5NyIgd2lkdGg9IjgiIGhlaWdodD0iNiIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIyODQiIHk9IjE5NyIgd2lkdGg9IjgiIGhlaWdodD0iNiIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIxNTAiIHk9IjIwNSIgd2lkdGg9IjE0MiIgaGVpZ2h0PSI2IiBmaWxsPSIjMzAzNzNiIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjE1MCIgeT0iMjA1IiB3aWR0aD0iOCIgaGVpZ2h0PSI2IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjI4NCIgeT0iMjA1IiB3aWR0aD0iOCIgaGVpZ2h0PSI2IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjE1MCIgeT0iMjE0IiB3aWR0aD0iMTQyIiBoZWlnaHQ9IjYiIGZpbGw9IiMzMDM3M2IiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTUwIiB5PSIyMTQiIHdpZHRoPSI4IiBoZWlnaHQ9IjYiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMjg0IiB5PSIyMTQiIHdpZHRoPSI4IiBoZWlnaHQ9IjYiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPC9nPgo8Zz4KPHRpdGxlPlByb2Nlc3NvciBzb2NrZXQ8L3RpdGxlPgo8cmVjdCB4PSIxNjAiIHk9IjEwMiIgd2lkdGg9IjEyMCIgaGVpZ2h0PSI3NyIgZmlsbD0iIzMwMzczYiIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8cmVjdCB4PSIxODUiIHk9IjExNSIgd2lkdGg9IjY5IiBoZWlnaHQ9IjUxIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIyIi8+Cjx0ZXh0IHg9IjIxOS41IiB5PSIxNDQuNSIgZm9udC1zaXplPSIxMSIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+VFI0PC90ZXh0Pgo8L2c+CjxnPgo8dGl0bGU+UENJZSBzbG90czwvdGl0bGU+CjxyZWN0IHg9IjEzNi41IiB5PSI0MiIgd2lkdGg9IjkiIGhlaWdodD0iODgiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTM2LjUiIHk9IjEzMCIgd2lkdGg9IjkiIGhlaWdodD0iMTAiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHRleHQgeD0iMTM3LjkiIHk9Ijg2IiBmb250LXNpemU9IjkiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiIHRyYW5zZm9ybT0icm90YXRlKDkwIDEzNy45IDg2KSI+WDE2XzE8L3RleHQ+CjxyZWN0IHg9Ijk5LjUiIHk9IjQyIiB3aWR0aD0iOSIgaGVpZ2h0PSI4OCIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSI5OS41IiB5PSIxMzAiIHdpZHRoPSI5IiBoZWlnaHQ9IjEwIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+Cjx0ZXh0IHg9IjEwMC45IiB5PSI4NiIgZm9udC1zaXplPSI5IiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIiB0cmFuc2Zvcm09InJvdGF0ZSg5MCAxMDAuOSA4NikiPlg4XzE8L3RleHQ+CjxyZWN0IHg9IjgwLjUiIHk9IjQyIiB3aWR0aD0iOSIgaGVpZ2h0PSI4OCIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSI4MC41IiB5PSIxMzAiIHdpZHRoPSI5IiBoZWlnaHQ9IjEwIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+Cjx0ZXh0IHg9IjgxLjkiIHk9Ijg2IiBmb250LXNpemU9IjkiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiIHRyYW5zZm9ybT0icm90YXRlKDkwIDgxLjkgODYpIj5YNDwvdGV4dD4KPHJlY3QgeD0iNjAuNSIgeT0iNDIiIHdpZHRoPSI5IiBoZWlnaHQ9Ijg4IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjYwLjUiIHk9IjEzMCIgd2lkdGg9IjkiIGhlaWdodD0iMTAiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHRleHQgeD0iNjEuOSIgeT0iODYiIGZvbnQtc2l6ZT0iOSIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCIgdHJhbnNmb3JtPSJyb3RhdGUoOTAgNjEuOSA4NikiPlgxNl8yPC90ZXh0Pgo8cmVjdCB4PSIxOS41IiB5PSI0MiIgd2lkdGg9IjkiIGhlaWdodD0iODgiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTkuNSIgeT0iMTMwIiB3aWR0aD0iOSIgaGVpZ2h0PSIxMCIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8dGV4dCB4PSIyMC45IiB5PSI4NiIgZm9udC1zaXplPSI5IiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIiB0cmFuc2Zvcm09InJvdGF0ZSg5MCAyMC45IDg2KSI+WDhfMjwvdGV4dD4KPC9nPgo8Zz4KPHRpdGxlPk0uMiBzb2NrZXRzPC90aXRsZT4KPHJlY3QgeD0iMTEzIiB5PSI2OC40IiB3aWR0aD0iMjIiIGhlaWdodD0iNzcuNiIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiByeD0iMiIvPgo8cmVjdCB4PSIxMTIiIHk9IjE0MyIgd2lkdGg9IjI0IiBoZWlnaHQ9IjciIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPGNpcmNsZSBjeD0iMTI0IiBjeT0iNjguNCIgcj0iMy41IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM5M2ExYTgiLz4KPHJlY3QgeD0iMzQiIHk9IjY4LjQiIHdpZHRoPSIyMiIgaGVpZ2h0PSI3Ny42IiBmaWxsPSIjM2Q0YTUxIiBzdHJva2U9IiM5M2ExYTgiIHJ4PSIyIi8+CjxyZWN0IHg9IjMzIiB5PSIxNDMiIHdpZHRoPSIyNCIgaGVpZ2h0PSI3IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxjaXJjbGUgY3g9IjQ1IiBjeT0iNjguNCIgcj0iMy41IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM5M2ExYTgiLz4KPHJlY3QgeD0iMjciIHk9IjE1NiIgd2lkdGg9IjIyIiBoZWlnaHQ9Ijc4LjUiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjIiLz4KPHJlY3QgeD0iMjYiIHk9IjE1MyIgd2lkdGg9IjI0IiBoZWlnaHQ9IjciIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPGNpcmNsZSBjeD0iMzgiIGN5PSIyMzQuNSIgcj0iMy41IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM5M2ExYTgiLz4KPC9nPgo8Zz4KPHRpdGxlPkNoaXBzZXQ8L3RpdGxlPgo8cmVjdCB4PSI3MCIgeT0iMTc0IiB3aWR0aD0iMjUiIGhlaWdodD0iMjciIGZpbGw9IiMzMDM3M2IiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjIiLz4KPHRleHQgeD0iODIuNSIgeT0iMTkwIiBmb250LXNpemU9IjgiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPlgzOTk8L3RleHQ+CjwvZz4KPGc+Cjx0aXRsZT5TQVRBIHBvcnRzPC90aXRsZT4KPHJlY3QgeD0iNTguNSIgeT0iMjI4IiB3aWR0aD0iMTEuNyIgaGVpZ2h0PSIxNC41IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjczLjIiIHk9IjIyOCIgd2lkdGg9IjExLjciIGhlaWdodD0iMTQuNSIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSI4Ny45IiB5PSIyMjgiIHdpZHRoPSIxMS43IiBoZWlnaHQ9IjE0LjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTAyLjYiIHk9IjIyOCIgd2lkdGg9IjExLjciIGhlaWdodD0iMTQuNSIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8L2c+CjxnPgo8dGl0bGU+QVRYIHBvd2VyIGNvbm5lY3RvcjwvdGl0bGU+CjxyZWN0IHg9IjE2NiIgeT0iMjMxIiB3aWR0aD0iNTMiIGhlaWdodD0iMTEiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPC9nPgo8dGV4dCB4PSIyNjIiIHk9IjIzOCIgZm9udC1zaXplPSI4IiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj5YMzk5IEFPUlVTIFBSTzwvdGV4dD4KPC9zdmc+Cg=="},{"id":"asus-hyper-m2-x16-v2","kind":"carrier","name":"ASUS Hyper M.2 X16 V2","size":[430,212],"lanes":16,"drive":[120,33],"sockets":[{"id":"M2_1","x":180,"y":33},{"id":"M2_2","x":180,"y":77},{"id":"M2_3","x":180,"y":121},{"id":"M2_4","x":180,"y":165}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MzAgMjEyIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxyZWN0IHg9IjE0IiB5PSI2IiB3aWR0aD0iNDA0IiBoZWlnaHQ9IjE4OSIgZmlsbD0iIzFmMjgyYyIgc3Ryb2tlPSIjODE4ODhhIiByeD0iMiIvPgo8Zz4KPHRpdGxlPkJyYWNrZXQ8L3RpdGxlPgo8cmVjdCB4PSI4IiB5PSIyIiB3aWR0aD0iNiIgaGVpZ2h0PSIyMDYiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPC9nPgo8Zz4KPHRpdGxlPlBDSWUgY29ubmVjdG9yPC90aXRsZT4KPHJlY3QgeD0iMTIwIiB5PSIxOTUiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxMSIgZmlsbD0iI2IwOTg2YSIgc3Ryb2tlPSJub25lIiByeD0iMSIvPgo8cmVjdCB4PSIxNDAiIHk9IjE5NSIgd2lkdGg9IjExNCIgaGVpZ2h0PSIxMSIgZmlsbD0iI2IwOTg2YSIgc3Ryb2tlPSJub25lIiByeD0iMSIvPgo8L2c+CjxnPgo8dGl0bGU+TS4yIHNvY2tldHM8L3RpdGxlPgo8cmVjdCB4PSIxMDgiIHk9IjE1IiB3aWR0aD0iMTIiIGhlaWdodD0iMzYiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTIwIiB5PSIxNi41IiB3aWR0aD0iMTIwIiBoZWlnaHQ9IjMzIiBmaWxsPSIjM2Q0YTUxIiBzdHJva2U9IiM5M2ExYTgiIHJ4PSIyIi8+CjxjaXJjbGUgY3g9IjI0MCIgY3k9IjMzIiByPSI0LjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzkzYTFhOCIvPgo8cmVjdCB4PSIxMDgiIHk9IjU5IiB3aWR0aD0iMTIiIGhlaWdodD0iMzYiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHJlY3QgeD0iMTIwIiB5PSI2MC41IiB3aWR0aD0iMTIwIiBoZWlnaHQ9IjMzIiBmaWxsPSIjM2Q0YTUxIiBzdHJva2U9IiM5M2ExYTgiIHJ4PSIyIi8+CjxjaXJjbGUgY3g9IjI0MCIgY3k9Ijc3IiByPSI0LjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzkzYTFhOCIvPgo8cmVjdCB4PSIxMDgiIHk9IjEwMyIgd2lkdGg9IjEyIiBoZWlnaHQ9IjM2IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjEyMCIgeT0iMTA0LjUiIHdpZHRoPSIxMjAiIGhlaWdodD0iMzMiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjIiLz4KPGNpcmNsZSBjeD0iMjQwIiBjeT0iMTIxIiByPSI0LjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzkzYTFhOCIvPgo8cmVjdCB4PSIxMDgiIHk9IjE0NyIgd2lkdGg9IjEyIiBoZWlnaHQ9IjM2IiBmaWxsPSIjMGMwZjExIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjxyZWN0IHg9IjEyMCIgeT0iMTQ4LjUiIHdpZHRoPSIxMjAiIGhlaWdodD0iMzMiIGZpbGw9IiMzZDRhNTEiIHN0cm9rZT0iIzkzYTFhOCIgcng9IjIiLz4KPGNpcmNsZSBjeD0iMjQwIiBjeT0iMTY1IiByPSI0LjUiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzkzYTFhOCIvPgo8L2c+CjxnPgo8dGl0bGU+RmFuPC90aXRsZT4KPGNpcmNsZSBjeD0iMzYyIiBjeT0iOTAiIHI9IjQwIiBmaWxsPSIjMzAzNzNiIiBzdHJva2U9IiM2ZDc1NzkiLz4KPHBhdGggZD0iTTM3NSA5MFEzODguOCA5My4yIDM5My40IDExMS41TTM3MC4xIDEwMC4yUTM3Ni4yIDExMyAzNjQuOCAxMjcuOU0zNTkuMSAxMDIuN1EzNTIuOSAxMTUuNCAzMzQuMSAxMTUuOE0zNTAuMyA5NS42UTMzNi40IDk4LjcgMzI0LjQgODQuM00zNTAuMyA4NC40UTMzOS4zIDc1LjUgMzQzLjEgNTcuMU0zNTkuMSA3Ny4zUTM1OS4yIDYzLjEgMzc1LjkgNTQuNk0zNzAuMSA3OS44UTM4MS4yIDcxLjEgMzk4LjMgNzguOSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNmQ3NTc5IiBzdHJva2Utd2lkdGg9IjMiLz4KPGNpcmNsZSBjeD0iMzYyIiBjeT0iOTAiIHI9IjEzIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiLz4KPC9nPgo8dGV4dCB4PSIzNDAiIHk9IjE4MiIgZm9udC1zaXplPSI4IiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj5BU1VTIEhZUEVSIE0uMiBYMTYgVjI8L3RleHQ+Cjwvc3ZnPgo="},{"id":"sipeed-nanokvm-pcie","kind":"kvm","name":"Sipeed NanoKVM PCIe","size":[195,202],"lanes":1,"installed":[18,57],"drive":[171,193],"sockets":[{"id":"KVM","x":97.5,"y":100.5}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxOTUgMjAyIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxwYXRoIGQ9Ik0xMiA0SDE4M1YxODFIMTUwVjE2MEgxNDBWMTg0SDExOFYxNjBIMTJaIiBmaWxsPSIjMWYyODJjIiBzdHJva2U9IiM4MTg4OGEiLz4KPGc+Cjx0aXRsZT5VU0IgaW50ZXJmYWNlIGJvYXJkPC90aXRsZT4KPHJlY3QgeD0iMTIiIHk9IjcwIiB3aWR0aD0iNDciIGhlaWdodD0iMTIwIiBmaWxsPSIjMzAzNzNiIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjwvZz4KPGc+Cjx0aXRsZT5CcmFja2V0PC90aXRsZT4KPHJlY3QgeD0iNiIgeT0iMSIgd2lkdGg9IjYiIGhlaWdodD0iMjAwIiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIxIi8+CjwvZz4KPGc+Cjx0aXRsZT5FdGhlcm5ldCBwb3J0PC90aXRsZT4KPHJlY3QgeD0iMTIiIHk9IjIwIiB3aWR0aD0iNjYiIGhlaWdodD0iNDgiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPHRleHQgeD0iNDUiIHk9IjQ4IiBmb250LXNpemU9IjExIiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIj5MQU48L3RleHQ+CjwvZz4KPGc+Cjx0aXRsZT5VU0ItQyBwb3J0czwvdGl0bGU+CjxyZWN0IHg9IjEyIiB5PSI5NyIgd2lkdGg9IjIzIiBoZWlnaHQ9IjI4IiBmaWxsPSIjNTI1YjYwIiBzdHJva2U9IiM2ZDc1NzkiIHJ4PSIzIi8+CjxyZWN0IHg9IjEyIiB5PSIxNTIiIHdpZHRoPSIyMyIgaGVpZ2h0PSIyOCIgZmlsbD0iIzUyNWI2MCIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMyIvPgo8L2c+CjxnPgo8dGl0bGU+UG93ZXIgYnV0dG9uIGhlYWRlcnM8L3RpdGxlPgo8cmVjdCB4PSIxNTciIHk9IjUiIHdpZHRoPSIyNiIgaGVpZ2h0PSIzOSIgZmlsbD0iIzBjMGYxMSIgc3Ryb2tlPSIjNmQ3NTc5IiByeD0iMSIvPgo8cmVjdCB4PSIxNTciIHk9IjU0IiB3aWR0aD0iMjYiIGhlaWdodD0iMzAiIGZpbGw9IiMwYzBmMTEiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjEiLz4KPC9nPgo8Zz4KPHRpdGxlPldpcmVsZXNzIG1vZHVsZTwvdGl0bGU+CjxyZWN0IHg9IjEwOCIgeT0iMTA0IiB3aWR0aD0iMzQiIGhlaWdodD0iMzUiIGZpbGw9IiM1MjViNjAiIHN0cm9rZT0iIzZkNzU3OSIgcng9IjIiLz4KPC9nPgo8Zz4KPHRpdGxlPm1pY3JvU0QgY2FyZCwgYmVoaW5kIHRoZSBib2FyZDwvdGl0bGU+CjxyZWN0IHg9IjU5IiB5PSIxMjciIHdpZHRoPSI0NSIgaGVpZ2h0PSIzMyIgZmlsbD0iIzNkNGE1MSIgc3Ryb2tlPSIjOTNhMWE4IiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1kYXNoYXJyYXk9IjQgNCIgcng9IjIiLz4KPHRleHQgeD0iODEuNSIgeT0iMTQ3LjUiIGZvbnQtc2l6ZT0iMTEiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiPlNEPC90ZXh0Pgo8L2c+CjxnPgo8dGl0bGU+UENJZSBwb3dlciBjb250YWN0PC90aXRsZT4KPHJlY3QgeD0iMTUwIiB5PSIxODEiIHdpZHRoPSIzMyIgaGVpZ2h0PSIxNiIgZmlsbD0iI2IwOTg2YSIgc3Ryb2tlPSJub25lIiByeD0iMSIvPgo8L2c+Cjx0ZXh0IHg9IjExOCIgeT0iMjIiIGZvbnQtc2l6ZT0iOSIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCI+TkFOT0tWTTwvdGV4dD4KPC9zdmc+Cg=="},{"kind":"case","name":"Unlisted case","id":"manual-case","size":[360,300],"mount":[27,26,305,244],"formFactors":["ATX","mATX","Mini-ITX","manual"],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzNjAgMzAwIj4KPHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjM1NiIgaGVpZ2h0PSIyOTYiIHJ4PSI4IiBmaWxsPSIjMTkyZDNiIiBzdHJva2U9IiM3OTkyYTQiIHN0cm9rZS1kYXNoYXJyYXk9IjYgNCIvPgo8L3N2Zz4K"},{"kind":"board","name":"Numbered positions","id":"manual-board","size":[305,244],"formFactor":"manual","connectors":[],"drive":[132,44],"sockets":[{"id":"Bay-1","x":80,"y":38},{"id":"Bay-2","x":225,"y":38},{"id":"Bay-3","x":80,"y":94},{"id":"Bay-4","x":225,"y":94},{"id":"Bay-5","x":80,"y":150},{"id":"Bay-6","x":225,"y":150},{"id":"Bay-7","x":80,"y":206},{"id":"Bay-8","x":225,"y":206}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMDUgMjQ0Ij4KPHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjMwMSIgaGVpZ2h0PSIyNDAiIHJ4PSI4IiBmaWxsPSIjMTkyZDNiIiBzdHJva2U9IiM3OTkyYTQiIHN0cm9rZS1kYXNoYXJyYXk9IjYgNCIvPgo8cmVjdCB4PSIxNCIgeT0iMTYiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIyNiIgY3k9IjM4IiByPSIzIiBmaWxsPSIjYWVjNWNmIi8+CjxyZWN0IHg9IjE1OSIgeT0iMTYiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIxNzEiIGN5PSIzOCIgcj0iMyIgZmlsbD0iI2FlYzVjZiIvPgo8cmVjdCB4PSIxNCIgeT0iNzIiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIyNiIgY3k9Ijk0IiByPSIzIiBmaWxsPSIjYWVjNWNmIi8+CjxyZWN0IHg9IjE1OSIgeT0iNzIiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIxNzEiIGN5PSI5NCIgcj0iMyIgZmlsbD0iI2FlYzVjZiIvPgo8cmVjdCB4PSIxNCIgeT0iMTI4IiB3aWR0aD0iMTMyIiBoZWlnaHQ9IjQ0IiByeD0iNCIgZmlsbD0iIzMyNGM1ZSIgc3Ryb2tlPSIjNzg5NGE2Ii8+PGNpcmNsZSBjeD0iMjYiIGN5PSIxNTAiIHI9IjMiIGZpbGw9IiNhZWM1Y2YiLz4KPHJlY3QgeD0iMTU5IiB5PSIxMjgiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIxNzEiIGN5PSIxNTAiIHI9IjMiIGZpbGw9IiNhZWM1Y2YiLz4KPHJlY3QgeD0iMTQiIHk9IjE4NCIgd2lkdGg9IjEzMiIgaGVpZ2h0PSI0NCIgcng9IjQiIGZpbGw9IiMzMjRjNWUiIHN0cm9rZT0iIzc4OTRhNiIvPjxjaXJjbGUgY3g9IjI2IiBjeT0iMjA2IiByPSIzIiBmaWxsPSIjYWVjNWNmIi8+CjxyZWN0IHg9IjE1OSIgeT0iMTg0IiB3aWR0aD0iMTMyIiBoZWlnaHQ9IjQ0IiByeD0iNCIgZmlsbD0iIzMyNGM1ZSIgc3Ryb2tlPSIjNzg5NGE2Ii8+PGNpcmNsZSBjeD0iMTcxIiBjeT0iMjA2IiByPSIzIiBmaWxsPSIjYWVjNWNmIi8+Cjwvc3ZnPgo="},{"id":"manual-atx-board","kind":"board","name":"Unlisted ATX motherboard","size":[305,244],"formFactor":"ATX","connectors":[],"sockets":[],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMDUgMjQ0Ij4KPHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjMwMSIgaGVpZ2h0PSIyNDAiIGZpbGw9IiMxOTJkM2IiIHN0cm9rZT0iIzc5OTJhNCIgcng9IjYiIHN0cm9rZS1kYXNoYXJyYXk9IjYgNCIvPgo8cmVjdCB4PSIxNzYiIHk9IjYiIHdpZHRoPSIxMTAiIGhlaWdodD0iMjQiIGZpbGw9IiMzMjRjNWUiIHN0cm9rZT0iIzc4OTRhNiIgcng9IjIiLz4KPHJlY3QgeD0iMTkwIiB5PSI2NCIgd2lkdGg9IjYyIiBoZWlnaHQ9IjYyIiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiIHJ4PSIzIi8+CjxyZWN0IHg9IjIwMyIgeT0iNzciIHdpZHRoPSIzNiIgaGVpZ2h0PSIzNiIgZmlsbD0iIzQ2NjM3NSIgc3Ryb2tlPSIjNzg5NGE2IiByeD0iMiIvPgo8cmVjdCB4PSIxNTAiIHk9IjE1OCIgd2lkdGg9IjEzOCIgaGVpZ2h0PSI2IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiIHJ4PSIxIi8+CjxyZWN0IHg9IjE1MCIgeT0iMTcwIiB3aWR0aD0iMTM4IiBoZWlnaHQ9IjYiIGZpbGw9IiMzMjRjNWUiIHN0cm9rZT0iIzc4OTRhNiIgcng9IjEiLz4KPHJlY3QgeD0iMTUwIiB5PSIxODIiIHdpZHRoPSIxMzgiIGhlaWdodD0iNiIgZmlsbD0iIzMyNGM1ZSIgc3Ryb2tlPSIjNzg5NGE2IiByeD0iMSIvPgo8cmVjdCB4PSIxNTAiIHk9IjE5NCIgd2lkdGg9IjEzOCIgaGVpZ2h0PSI2IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiIHJ4PSIxIi8+Cjwvc3ZnPgo="},{"id":"manual-system-board","kind":"board","name":"Built-in board","size":[305,244],"formFactor":"built-in","connectors":[],"sockets":[],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMDUgMjQ0Ij4KPHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjMwMSIgaGVpZ2h0PSIyNDAiIGZpbGw9IiMxOTJkM2IiIHN0cm9rZT0iIzc5OTJhNCIgcng9IjYiIHN0cm9rZS1kYXNoYXJyYXk9IjYgNCIvPgo8cmVjdCB4PSIxNzYiIHk9IjYiIHdpZHRoPSIxMTAiIGhlaWdodD0iMjQiIGZpbGw9IiMzMjRjNWUiIHN0cm9rZT0iIzc4OTRhNiIgcng9IjIiLz4KPHJlY3QgeD0iMTkwIiB5PSI2NCIgd2lkdGg9IjYyIiBoZWlnaHQ9IjYyIiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiIHJ4PSIzIi8+CjxyZWN0IHg9IjIwMyIgeT0iNzciIHdpZHRoPSIzNiIgaGVpZ2h0PSIzNiIgZmlsbD0iIzQ2NjM3NSIgc3Ryb2tlPSIjNzg5NGE2IiByeD0iMiIvPgo8L3N2Zz4K"},{"id":"manual-matx-board","kind":"board","name":"Unlisted mATX motherboard","size":[244,244],"formFactor":"mATX","connectors":[],"sockets":[],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNDQgMjQ0Ij4KPHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNDAiIGZpbGw9IiMxOTJkM2IiIHN0cm9rZT0iIzc5OTJhNCIgcng9IjYiIHN0cm9rZS1kYXNoYXJyYXk9IjYgNCIvPgo8cmVjdCB4PSIxMTUiIHk9IjYiIHdpZHRoPSIxMTAiIGhlaWdodD0iMjQiIGZpbGw9IiMzMjRjNWUiIHN0cm9rZT0iIzc4OTRhNiIgcng9IjIiLz4KPHJlY3QgeD0iMTI5IiB5PSI2NCIgd2lkdGg9IjYyIiBoZWlnaHQ9IjYyIiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiIHJ4PSIzIi8+Cjwvc3ZnPgo="},{"id":"manual-itx-board","kind":"board","name":"Unlisted Mini-ITX motherboard","size":[170,170],"formFactor":"Mini-ITX","connectors":[],"sockets":[],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNzAgMTcwIj4KPHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjE2NiIgaGVpZ2h0PSIxNjYiIGZpbGw9IiMxOTJkM2IiIHN0cm9rZT0iIzc5OTJhNCIgcng9IjYiIHN0cm9rZS1kYXNoYXJyYXk9IjYgNCIvPgo8cmVjdCB4PSI0MSIgeT0iNiIgd2lkdGg9IjExMCIgaGVpZ2h0PSIyNCIgZmlsbD0iIzMyNGM1ZSIgc3Ryb2tlPSIjNzg5NGE2IiByeD0iMiIvPgo8cmVjdCB4PSI1NSIgeT0iNjQiIHdpZHRoPSI2MiIgaGVpZ2h0PSI2MiIgZmlsbD0iIzMyNGM1ZSIgc3Ryb2tlPSIjNzg5NGE2IiByeD0iMyIvPgo8L3N2Zz4K"}];
const samples = new Map();
const vdevSamples = new Map();
const staleAfter = 5 * 60 * 1000;
let current, refresh, controls, hints;
const active = () => {
  const root = document.querySelector('ix-root');
  return root && isSignedIn(root, location.pathname) ? root : null;
};

function saveLocal(key, value) {
  if (!active()) throw new Error('Signed out');
  GM_setValue(key, value);
}

function bindingKey({chassis,board,carrier,connector}) {
  return 'bindings:' + location.origin + ':' + JSON.stringify([chassis,board,carrier,connector]);
}

// The KVM is not in the key, so that adding or removing it keeps the other assignments. Its own can stay behind.
function savedBindings(key, slots) {
  const bindings = JSON.parse(GM_getValue(key,'{}'));
  if (!slots.includes('KVM')) delete bindings?.KVM;
  return checkedAssignments(bindings,slots);
}

function showMonitor(container, config, slots) {
  const key = bindingKey(config);
  const slot = document.createElement('select');
  const drive = document.createElement('select');
  const bind = document.createElement('button');
  const clear = document.createElement('button');
  const status = document.createElement('output');
  const details = document.createElement('pre');
  details.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 system-ui';
  status.setAttribute('aria-live','polite');
  slot.setAttribute('aria-label','Physical socket');
  drive.setAttribute('aria-label','Observed drive');
  bind.textContent = 'Assign drive';
  clear.textContent = 'Unassign';
  slot.append(new Option('Choose a socket',''),...slots.map(id => new Option(id,id)));
  const heading = document.createElement('h3');
  heading.textContent = 'Drive assignments';
  const help = document.createElement('p');
  help.textContent = 'Open Storage > Disks. Check the physical socket and serial on the drive label. Manual marks are separate.';
  const bar = document.createElement('div');
  bar.className = 'assign';
  for (const field of [slot,drive]) {
    const label = document.createElement('label');
    label.append(field.getAttribute('aria-label'),field);
    bar.append(label);
  }
  bar.append(bind,clear);
  const observations = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Visible TrueNAS data';
  const assigned = document.createElement('div');
  assigned.style.whiteSpace = 'pre-line';
  observations.append(summary,details);
  container.replaceChildren(heading,help,bar,status,assigned,observations);

  function assignments() {
    try { return savedBindings(key,slots); }
    catch { return null; }
  }
  let choices = [];
  let displayed;
  function update() {
    const bindings = assignments();
    displayed = bindings;
    const sample = samples.get('Disks');
    const disks = sample?.data ?? [];
    const stale = observation => Date.now() - observation.at >= staleAfter;
    const available = current === 'Disks' && !stale(sample) ? disks.filter(d => resolveDisk(disks,d.serial)) : [];
    if (JSON.stringify(choices) !== JSON.stringify(available) || !drive.length) {
      choices = available;
      drive.replaceChildren(new Option('Select a serial',''),
        ...choices.map(d => new Option(d.name + ' · ' + d.serial,d.serial)));
    }
    bind.disabled = !bindings || !slot.value || !drive.value || !!bindings[slot.value];
    clear.disabled = !bindings?.[slot.value];
    const lines = ['Local assignments'];
    if (!bindings) lines.push('Storage unavailable');
    for (const id of slots) {
      const serial = bindings?.[id];
      if (!serial) continue;
      const disk = resolveDisk(disks,serial);
      const note = !disk ? 'unverified · absent from view or ambiguous' :
        (stale(sample) ? 'stale' : current === 'Disks' ? 'visible' : 'last seen') + ' · ' + disk.name;
      lines.push(id + ' → ' + serial + ' · ' + note);
    }
    if (lines.length === 1) lines.push('No assignments yet.');
    const summaryText = lines.join('\n');
    if (assigned.textContent !== summaryText) assigned.textContent = summaryText;
    lines.length = 0;
    lines.push('Partial views only. A filter or collapsed row can hide a healthy drive.');
    lines.push('Device names can change. Reports and storage excerpts are independent of assignments.');
    for (const [source, observation] of samples) {
      const {at,data} = observation;
      const state = stale(observation) ? 'stale' : current === source ? 'visible' : 'last seen';
      lines.push('\n' + source + ' · ' + state + ' · ' + new Date(at).toLocaleString());
      if (!data.length) lines.push('Unavailable or filtered');
      else if (source !== 'Disks') lines.push(data);
      else for (const d of disks) lines.push([d.name,d.serial,d.model,d.size,d.pool,
        resolveDisk(disks,d.serial) ? '' : 'Identity unavailable or ambiguous'].filter(Boolean).join(' · '));
    }
    const text = lines.join('\n');
    if (details.textContent !== text) details.textContent = text;
  }
  function change(serial) {
    const bindings = assignments();
    if (!bindings || !slots.includes(slot.value) || !active()) return;
    if (serial) {
      const page = readPage(active(),location.pathname);
      if (page?.[0] !== 'Disks' || !choices.some(d => d.serial === serial) ||
          !resolveDisk(page[1],serial) || Date.now() - samples.get('Disks').at >= staleAfter) {
        status.textContent = ' Verify the drive again on Disks.';
        return;
      }
      if (bindings[slot.value] || Object.values(bindings).includes(serial)) {
        status.textContent = ' Unassign the previous binding first.';
        return;
      }
      bindings[slot.value] = serial;
    } else {
      if (!displayed?.[slot.value] || displayed[slot.value] !== bindings[slot.value]) {
        status.textContent = ' Assignment changed. Verify the serial again.';
        update();
        return;
      }
      delete bindings[slot.value];
    }
    try {
      const layoutKey = 'layout:' + location.origin;
      if (serial && !GM_getValue(layoutKey,'')) saveLocal(layoutKey,JSON.stringify(config));
      saveLocal(key,JSON.stringify(bindings));
      status.textContent = ' Saved locally.';
    } catch { status.textContent = ' Storage unavailable.'; }
    update();
  }
  bind.onclick = () => { if (drive.value) change(drive.value); };
  clear.onclick = () => change(null);
  slot.onchange = drive.onchange = refresh = update;
  update();
  return id => {
    slot.value = id;
    drive.value = '';
    status.textContent = '';
    update();
  };
}

const bayIcon = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">' +
  '<path fill-rule="evenodd" d="M3 3h18v8H3zM6 6v2h2V6zm5 0v2h7V6zM3 13h18v8H3zm3 3v2h2v-2zm5 0v2h7v-2z"/></svg>';

function placeLauncher(root, button) {
  const menu = root.querySelector('ix-navigation mat-nav-list');
  const drawer = menu?.closest('mat-sidenav') ?? menu;
  const rect = menu && visible(menu) && drawer.getBoundingClientRect();
  if (!rect || rect.right <= 0 || rect.width <= 0 || rect.left >= window.innerWidth) {
    if (button.parentElement !== document.body) document.body.append(button);
    if (button.className === 'bayview-floating') return;
    button.className = 'bayview-floating';
    button.textContent = 'Bayview';
    button.style.cssText = 'position:fixed;bottom:18px;right:22px;z-index:1100;padding:9px 14px;font:14px system-ui;color:white;background:#007da8;border:1px solid #00aadd;border-radius:3px;cursor:pointer';
    return;
  }
  const storage = menu.querySelector('a[name="Storage-menu"],a[href="/ui/storage"],a[href="/ui/storage/"]');
  const row = storage?.closest('mat-nav-list > div');
  if (row && row.nextElementSibling !== button) row.after(button);
  else if (!row && button.parentElement !== menu) menu.append(button);
  const compact = rect.width < 120;
  const mode = compact ? 'bayview-compact' : 'bayview-expanded';
  if (button.className !== mode) {
    button.className = mode;
    button.innerHTML = compact ? bayIcon : bayIcon + '<span>Bayview</span>';
    button.style.cssText = 'display:flex;align-items:center;width:100%;height:48px;box-sizing:border-box;' +
      'border:0;border-bottom:1px solid #8882;cursor:pointer;background:transparent;color:inherit;font:inherit;text-align:left;' +
      (compact ? 'justify-content:center;padding:0' : 'padding:0 16px;gap:20px');
  }
  if (compact || !storage?.querySelector) return;
  const icon = storage.querySelector('ix-icon')?.getBoundingClientRect();
  const text = storage.querySelector(':scope > span');
  const label = text?.getBoundingClientRect();
  if (!icon?.width || !label?.width) return;
  const left = icon.left + icon.width / 2 - 12;
  button.style.paddingLeft = Math.max(0,left - button.getBoundingClientRect().left) + 'px';
  button.style.gap = Math.max(0,label.left - left - 24) + 'px';
  button.style.font = getComputedStyle(text).font;
}

// Lives in the page host, so TrueNAS gets its own styles back when the host is removed.
const openStyle = `<style>
mat-sidenav-content main {isolation:isolate}
button[aria-label=Bayview] {box-shadow:inset 6px 0 var(--primary,#00aadd)}
.bayview-floating {display:none}
ix-navigation .highlighted {border-left-color:transparent!important}
ix-navigation .highlighted ix-icon {color:inherit!important;fill:currentColor!important}
</style>`;

function launcher() {
  const key = 'layout:' + location.origin;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Bayview');
  dialog.style.cssText = 'background:#202020;color:#eee;width:min(820px,94vw);max-height:90vh;padding:8px;border:1px solid #444';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close configurator';
  close.style.cssText = 'min-height:44px;background:#333;color:white;padding:8px;border:1px solid #666;margin:0 0 8px;cursor:pointer';
  close.onclick = () => dialog.close();
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.title = 'Bayview';
  launch.setAttribute('aria-label','Bayview');
  launch.onmouseenter = () => {
    if (launch.className !== 'bayview-floating') launch.style.background = 'var(--hover-bg, #8883)';
  };
  launch.onmouseleave = () => {
    if (launch.className !== 'bayview-floating') launch.style.background = 'transparent';
  };
  const storage = {
    get: () => GM_getValue(key, ''),
    set: value => saveLocal(key, value),
    assignments(config, slots) {
      if (!active()) throw new Error('Signed out');
      return savedBindings(bindingKey(config),slots);
    },
    assign(config, slots, slot, serial) {
      const bindings = storage.assignments(config,slots);
      if (serial && bindings[slot]) throw new Error('This socket already has a drive.');
      if (serial && Object.values(bindings).includes(serial)) throw new Error('This drive is already in another socket.');
      if (serial) bindings[slot] = serial;
      else delete bindings[slot];
      saveLocal(bindingKey(config),JSON.stringify(checkedAssignments(bindings,slots)));
    },
    restore(config, slots, input) {
      const bindings = checkedAssignments(input, slots);
      const count = Object.keys(bindings).length;
      if (!count) throw new Error('Empty assignments');
      if (!active() || !confirm('Restore ' + count + ' drive assignments on ' + location.host +
          '? This replaces the layout and all assignments for the imported hardware.')) return false;
      if (!active()) return false;
      GM_setValues({[key]:JSON.stringify(config), [bindingKey(config)]:JSON.stringify(bindings)});
      return true;
    },
  };
  function configure() {
    if (!active()) return;
    scan();
    const box = document.createElement('section');
    dialog.replaceChildren(close, box);
    const diskSummary = samples.has('Disks') ?
      'Last Disks view: ' + samples.get('Disks').data.length + ' rows. Filters can hide drives.' : '';
    mount(box, library, {...storage,hints,diskSummary}, showMonitor);
    dialog.showModal();
  }
  let page;
  function leave() {
    if (!page) return;
    page.events.abort();
    page.main.inert = page.inert;
    page.host.remove();
    launch.removeAttribute('aria-current');
    page = undefined;
  }
  function sync() {
    if (!page) return false;
    if (location.href !== page.url || !page.main.isConnected || !page.host.isConnected) {
      leave();
      return false;
    }
    page.host.style.top = page.main.offsetTop + 'px';
    page.host.style.height = page.main.offsetHeight + 'px';
    page.view?.age();
    return true;
  }
  dialog.onclose = () => {
    refresh = undefined;
    if (active()) page?.view.render();
    panel?.render();
  };
  launch.onclick = () => {
    const root = active();
    if (!root) return;
    scan();
    root.querySelector('.overlay.isdark')?.click();
    if (page) return;
    const main = root.querySelector('mat-sidenav-content main');
    if (!main) return configure();
    const host = document.createElement('section');
    host.setAttribute('aria-label','Bayview');
    host.innerHTML = openStyle;
    const events = new AbortController();
    page = {main,host,events,url:location.href,inert:main.inert};
    main.after(host);
    main.inert = true;
    launch.setAttribute('aria-current','page');
    sync();
    const back = () => { leave(); launch.focus(); };
    try {
      page.view = overview(host,storage,configure,back);
    } catch (error) {
      leave();
      throw error;
    }
    const options = {signal:events.signal};
    root.addEventListener('click',event=>{
      if (event.target.closest('ix-navigation a[href],ix-secondary-menu a[href]')) leave();
    },{...options,capture:true});
    window.addEventListener('resize',sync,options);
    window.addEventListener('popstate',leave,options);
    host.addEventListener('keydown',event=>{ if (event.key === 'Escape') back(); },options);
    root.querySelector('mat-sidenav.mat-drawer-over.mat-drawer-opened')
      ?.closest('mat-sidenav-container')?.querySelector('.mat-drawer-backdrop.mat-drawer-shown')?.click();
  };
  document.body.append(dialog, launch);
  return {dialog,launch,leave,sync,storage,configure};
}

let panel;
function pagePanel(root) {
  const element = {'/ui/storage':'ix-pools-dashboard','/ui/dashboard':'ix-dashboard'}[location.pathname.replace(/\/$/,'')];
  const isDashboard = element === 'ix-dashboard';
  let page = root && element && root.querySelector(element);
  // The first tile between the widgets. TrueNAS knows only its own widgets, so it never moves or saves this one.
  if (isDashboard) page = page?.querySelector(':scope > .groups');
  if (panel && panel.host.parentElement !== page) {
    panel.stop();
    panel.host.remove();
    panel = undefined;
  }
  if (!page || panel) return;
  const host = document.createElement('section');
  const header = page.querySelector(':scope > ix-page-header');
  if (header) header.after(host);
  else page.prepend(host);
  panel = (isDashboard ? dashboardMap : storageMap)(host,controls.storage,controls.configure);
}

function scan() {
  const root = active();
  if (!root) {
    pagePanel();
    current = undefined;
    controls?.leave();
    controls?.dialog.remove();
    controls?.launch.remove();
    controls = refresh = undefined;
    samples.clear();
    vdevSamples.clear();
    hints = undefined;
    return;
  }
  controls ??= launcher();
  placeLauncher(root, controls.launch);
  pagePanel(root);
  if (controls.sync()) {
    if (controls.dialog.open) refresh?.();
    return;
  }
  const previous = current;
  current = undefined;
  if (/^\/ui\/dashboard\/?$/.test(location.pathname) && root.querySelectorAll) {
    hints = hardwareLabels(root);
  }
  const page = readPage(root, location.pathname);
  if (page) {
    const [source,data,cards] = page;
    current = source;
    const observation = observe(source === 'Disks' && previous !== source ? undefined : samples.get(source),data,Date.now());
    samples.set(source,cards ? {...observation,cards} : observation);
    if (source === storageSource) {
      const devices = readVdevs(root);
      for (const device of devices) {
        const serial = device.serial;
        if (devices.filter(d => d.serial === serial).length === 1) {
          vdevSamples.set(serial,observe(vdevSamples.get(serial),device,Date.now()));
        } else vdevSamples.delete(serial);
      }
    }
  }
  if (controls.dialog.open) refresh?.();
}

if (document.querySelector('ix-root')) {
  shareConnection(typeof unsafeWindow === 'undefined' ? globalThis : unsafeWindow);
  scan();
  setInterval(scan, 2000);
}

})();
