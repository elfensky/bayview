// ==UserScript==
// @name         Bayview
// @namespace    https://github.com/elfensky/bayview
// @version      0.4.0
// @description  Map drive bays, PCIe cards and M.2 sockets inside TrueNAS SCALE.
// @author       elfensky
// @license      LicenseRef-MITNC-1.0
// @match        https://*/ui/*
// @noframes
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_setValues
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

function positions(board, card) {
  return [...board.sockets, ...(card?.sockets ?? [])].map(s => s.id);
}

function configuration(library, input) {
  const { version, chassis, board, carrier, connector, occupied } = input;
  const c = find(library, 'case', chassis);
  const b = find(library, 'board', board);
  const a = find(library, 'carrier', carrier);
  if (version !== 1 || !c || !b || !c.formFactors.includes(b.formFactor)) {
    throw new Error('Unsupported case or board');
  }
  if (carrier !== null && !validId(carrier)) throw new Error('Invalid card');
  if (carrier === null ? connector !== null :
      !a || !b.connectors.some(s => s.id === connector && s.lanes >= a.lanes)) {
    throw new Error('Unsupported card or connector');
  }
  const slots = positions(b, a);
  if (!Array.isArray(occupied) || new Set(occupied).size !== occupied.length ||
      !occupied.every(id => slots.includes(id))) throw new Error('Unknown or repeated socket');
  return { version, chassis, board, carrier, connector, occupied };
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
  const kinds = {chassis:'case',board:'board',carrier:'carrier'};
  const matches = {};
  for (const [key, title] of Object.entries({chassis:'Case',board:'Motherboard',carrier:'Expansion card',connector:'PCIe slot'})) {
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
    const board = find(library,'board',fields.board.value);
    options('carrier',byKind('carrier').filter(p => !board || board.connectors.some(c => c.lanes >= p.lanes)),
      data.carrier, 'No card');
    const card = find(library,'carrier',fields.carrier.value);
    fields.connector.parentElement.hidden = !card;
    options('connector',card && board ? board.connectors.filter(s => s.lanes >= card.lanes) : [],
      data.connector, 'Choose physical slot');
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
    const tabs = get('.tabs');
    const chips = get('.chips');
    const figure = get('figure');
    tabs.replaceChildren();
    chips.replaceChildren();
    figure.replaceChildren();
    const parts = {Case:chassis,Board:board,Card:card};
    view = parts[view] ? view : board ? 'Board' : chassis ? 'Case' : 'Card';
    const example = !parts[view];
    const part = parts[view] ?? library.find(p => p.kind === 'board');
    get('.caption').textContent = (example ? 'Example · ' : toggle ? '' : 'Preview · ') + part.name;
    get('.guide').textContent = example ? 'Choose a part to see its drawing here.' :
      board?.id === 'manual-board' ? 'Use your own numbering. The drawing does not show real locations.' :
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
    const component = view === 'Card' ? card : board;
    const buttons = new Map();
    function select(id) {
      if (id === null) {
        show(config,toggle,'Card');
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
    draw(figure,view,chassis,board,card,config,select,buttons);
    for (const s of component?.sockets ?? []) {
      const pin = buttons.get(s.id)[0];
      if (!toggle) { pin.disabled = true; continue; }
      const chip = document.createElement('button');
      chip.textContent = s.id;
      chip.setAttribute('aria-pressed',String(config.occupied.includes(s.id)));
      chip.onclick = () => select(s.id);
      buttons.get(s.id).push(chip);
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
  const sockets = config => positions(find(library,'board',config.board), find(library,'carrier',config.carrier));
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
    get('.note').textContent = [layout.chassis,layout.board,layout.carrier].filter(Boolean)
      .map(id => library.find(p => p.id === id).name).concat(layout.connector || []).join(' · ');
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
    get('.apply').disabled = !draft.chassis || !draft.board || (!!draft.carrier && !draft.connector);
    get('.apply').textContent = layout || protectedSave ? 'Replace layout' : 'Use layout';
    get('.note').textContent = draft.carrier && !draft.connector ? 'Check the printed PCIe slot label. Bayview cannot locate the card.' :
      'Hardware missing? Use eight numbered positions and choose your own numbering.';
    show({...draft,occupied:[]}, null, view);
  }
  get('.parts').onchange = e => {
    const values = fields.values();
    if (['board','carrier'].includes(e.target.name)) values.connector = null;
    preview(values, {chassis:'Case',board:'Board',carrier:'Card',connector:'Board'}[e.target.name]);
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
    const occupied = layout?.board === draft.board ? layout.occupied.filter(id => sockets(draft).includes(id) &&
      (layout.carrier === draft.carrier || find(library,'board',draft.board).sockets.some(s => s.id === id))) : [];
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

function draw(figure, view, chassis, board, card, config, select, buttons) {
  const base = view === 'Case' ? chassis : view === 'Board' ? board : card;
  const [width,height] = base.size;
  figure.style.aspectRatio = width + '/' + height;
  const percent = (v, max) => (100*v/max) + '%';
  function image(profile, [x,y,w,h]) {
    const img = document.createElement('img');
    img.src = profile.image;
    img.alt = profile.name;
    Object.assign(img.style, {left:percent(x,width),top:percent(y,height),width:percent(w,width),height:percent(h,height)});
    figure.append(img);
  }
  image(base,[0,0,width,height]);
  if (view === 'Case' && board) image(board,chassis.mount);
  const [x,y,w,h] = view === 'Case' ? chassis.mount : [0,0,width,height];
  function marker(slot, text, id) {
    const el = document.createElement('button');
    el.textContent = text;
    el.style.left = percent(x+slot.x*w/(view === 'Case' ? board : base).size[0],width);
    el.style.top = percent(y+slot.y*h/(view === 'Case' ? board : base).size[1],height);
    if (id !== null) el.setAttribute('aria-pressed', String(config.occupied.includes(id)));
    if (id !== null) buttons.set(id,[el]);
    el.onclick = () => select(id);
    figure.append(el);
  }
  const component = view === 'Card' ? card : board;
  component?.sockets.forEach(s => marker(s, s.id.replace('_32G',''), s.id));
  if (card && config.connector && view !== 'Card') {
    const connector = board.connectors.find(c => c.id === config.connector);
    marker({x:connector.x,y:board.size[1]*0.1}, 'Card ›', null);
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
    const slots = board ? positions(board,card) : [];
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
      const chassis = library.find(p => p.id === config.chassis);
      for (const [part,type] of [[chassis,'Case'],[board,'Motherboard'],[card,config.connector]]) {
        if (!part) continue;
        const ids = part === chassis ? slots : part.sockets.map(s => s.id);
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

const library = [{"id":"sliger-cx4150a","kind":"case","name":"Sliger CX4150a","size":[432,381],"mount":[27,18,305,244],"formFactors":["ATX","manual"],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MzIgMzgxIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9InN0ZWVsIiB4Mj0iMSIgeTI9IjEiPgo8c3RvcCBzdG9wLWNvbG9yPSIjNjg2ZTcxIi8+CjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzM3M2M0MCIvPgo8L2xpbmVhckdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9ImNoaXAiIHgyPSIxIiB5Mj0iMSI+CjxzdG9wIHN0b3AtY29sb3I9IiM0NTRiNTAiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMWQyMjI2Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0iYmx1ZSIgeDI9IjEiIHkyPSIxIj4KPHN0b3Agc3RvcC1jb2xvcj0iIzAwODhiNiIvPgo8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwMDRkNzAiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJyYW0iIHgyPSIxIiB5Mj0iMSI+CjxzdG9wIHN0b3AtY29sb3I9IiM0NzQ3NDciLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMjUyNzI4Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxwYXR0ZXJuIGlkPSJtZXNoIiB3aWR0aD0iNSIgaGVpZ2h0PSI0IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KPGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEuNDUiIGZpbGw9IiMxMDEyMTQiLz4KPC9wYXR0ZXJuPgo8L2RlZnM+CjxyZWN0IHg9IjEiIHk9IjEiIHdpZHRoPSI0MzAiIGhlaWdodD0iMzc5IiBmaWxsPSIjMmMzMDMzIiBzdHJva2U9IiM4MTg4OGEiIHJ4PSIzIiAvPgo8cmVjdCB4PSI3IiB5PSI3IiB3aWR0aD0iNDE4IiBoZWlnaHQ9IjM2MSIgZmlsbD0iIzE1MTkxYyIgc3Ryb2tlPSIjMGYxMjEzIiByeD0iMSIgLz4KPHJlY3QgeD0iMTIiIHk9IjEwIiB3aWR0aD0iNDA2IiBoZWlnaHQ9IjI5NiIgZmlsbD0iIzMyMzgzYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTQiIHk9IjEyIiB3aWR0aD0iMTAiIGhlaWdodD0iMjc1IiBmaWxsPSJ1cmwoI21lc2gpIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIzNiIgeT0iNSIgd2lkdGg9IjE3IiBoZWlnaHQ9IjEwIiBmaWxsPSIjMTYxOTFiIiBzdHJva2U9IiM3Mzc5N2IiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI0NCIgY3k9IjkiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjQyLjQiIHk9IjguNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjU2IiB5PSI1IiB3aWR0aD0iMTciIGhlaWdodD0iMTAiIGZpbGw9IiMxNjE5MWIiIHN0cm9rZT0iIzczNzk3YiIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjY0IiBjeT0iOSIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iNjIuNCIgeT0iOC43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iNzYiIHk9IjUiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxMCIgZmlsbD0iIzE2MTkxYiIgc3Ryb2tlPSIjNzM3OTdiIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iODQiIGN5PSI5IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSI4Mi40IiB5PSI4LjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5NiIgeT0iNSIgd2lkdGg9IjE3IiBoZWlnaHQ9IjEwIiBmaWxsPSIjMTYxOTFiIiBzdHJva2U9IiM3Mzc5N2IiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSIxMDQiIGN5PSI5IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIxMDIuNCIgeT0iOC43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTE2IiB5PSI1IiB3aWR0aD0iMTciIGhlaWdodD0iMTAiIGZpbGw9IiMxNjE5MWIiIHN0cm9rZT0iIzczNzk3YiIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjEyNCIgY3k9IjkiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjEyMi40IiB5PSI4LjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMzYiIHk9IjUiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxMCIgZmlsbD0iIzE2MTkxYiIgc3Ryb2tlPSIjNzM3OTdiIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iMTQ0IiBjeT0iOSIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iMTQyLjQiIHk9IjguNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE1NiIgeT0iNSIgd2lkdGg9IjE3IiBoZWlnaHQ9IjEwIiBmaWxsPSIjMTYxOTFiIiBzdHJva2U9IiM3Mzc5N2IiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSIxNjQiIGN5PSI5IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIxNjIuNCIgeT0iOC43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTc2IiB5PSI1IiB3aWR0aD0iMTciIGhlaWdodD0iMTAiIGZpbGw9IiMxNjE5MWIiIHN0cm9rZT0iIzczNzk3YiIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjE4NCIgY3k9IjkiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjE4Mi40IiB5PSI4LjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgyNyAxOCkiPgo8cmVjdCB4PSIwIiB5PSIwIiB3aWR0aD0iMzA1IiBoZWlnaHQ9IjI0NCIgZmlsbD0iIzE1MTkxYyIgc3Ryb2tlPSIjNTM1YjYwIiByeD0iMiIgc3Ryb2tlLWRhc2hhcnJheT0iNCA0Ii8+CjwvZz4KPGc+Cjx0aXRsZT5BVFggcG93ZXIgc3VwcGx5PC90aXRsZT4KPHJlY3QgeD0iMzM3IiB5PSIxMyIgd2lkdGg9IjgyIiBoZWlnaHQ9IjE1MCIgZmlsbD0idXJsKCNjaGlwKSIgc3Ryb2tlPSIjN2E4Mjg2IiByeD0iMiIgY2xhc3M9ImhpdCIvPgo8cmVjdCB4PSIzNDIiIHk9IjE5IiB3aWR0aD0iNzIiIGhlaWdodD0iODEiIGZpbGw9InVybCgjbWVzaCkiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjM0MiIgeT0iMTA4IiB3aWR0aD0iNzIiIGhlaWdodD0iNDYiIGZpbGw9IiMyMzI4MmIiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+Cjx0ZXh0IHg9IjM3OCIgeT0iMTM1IiBmb250LXNpemU9IjEwIiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIiA+QVRYIFBTVTwvdGV4dD4KPC9nPgo8cmVjdCB4PSIyNCIgeT0iMjc3IiB3aWR0aD0iMzg1IiBoZWlnaHQ9IjEwIiBmaWxsPSJ1cmwoI3N0ZWVsKSIgc3Ryb2tlPSIjMTcxODE5IiByeD0iMSIgLz4KPHJlY3QgeD0iMzMiIHk9IjI4MCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjQiIGZpbGw9IiMxOTFkMWYiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjY0IiB5PSIyODAiIHdpZHRoPSIxOCIgaGVpZ2h0PSI0IiBmaWxsPSIjMTkxZDFmIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5NSIgeT0iMjgwIiB3aWR0aD0iMTgiIGhlaWdodD0iNCIgZmlsbD0iIzE5MWQxZiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTI2IiB5PSIyODAiIHdpZHRoPSIxOCIgaGVpZ2h0PSI0IiBmaWxsPSIjMTkxZDFmIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTciIHk9IjI4MCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjQiIGZpbGw9IiMxOTFkMWYiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE4OCIgeT0iMjgwIiB3aWR0aD0iMTgiIGhlaWdodD0iNCIgZmlsbD0iIzE5MWQxZiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjE5IiB5PSIyODAiIHdpZHRoPSIxOCIgaGVpZ2h0PSI0IiBmaWxsPSIjMTkxZDFmIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyNTAiIHk9IjI4MCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjQiIGZpbGw9IiMxOTFkMWYiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI4MSIgeT0iMjgwIiB3aWR0aD0iMTgiIGhlaWdodD0iNCIgZmlsbD0iIzE5MWQxZiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzEyIiB5PSIyODAiIHdpZHRoPSIxOCIgaGVpZ2h0PSI0IiBmaWxsPSIjMTkxZDFmIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIzNDMiIHk9IjI4MCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjQiIGZpbGw9IiMxOTFkMWYiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjM3NCIgeT0iMjgwIiB3aWR0aD0iMTgiIGhlaWdodD0iNCIgZmlsbD0iIzE5MWQxZiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGc+Cjx0aXRsZT5Gcm9udCBmYW4gbW91bnRzPC90aXRsZT4KPHJlY3QgeD0iMjUiIHk9IjMwMiIgd2lkdGg9IjExOCIgaGVpZ2h0PSIyOSIgZmlsbD0iIzI3MmMyZSIgc3Ryb2tlPSIjNzQ3YjdjIiByeD0iMiIgY2xhc3M9ImhpdCIvPgo8cmVjdCB4PSIzMCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzgiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjQ2IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI1NCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iNjIiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjcwIiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI3OCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iODYiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9Ijk0IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMDIiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjExMCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTE4IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMjYiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjEzNCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzUiIHk9IjMxMiIgd2lkdGg9Ijk4IiBoZWlnaHQ9IjgiIGZpbGw9IiM1MjU5NWIiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjMwIiBjeT0iMzA3IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIyOC40IiB5PSIzMDYuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjEzOCIgY3k9IjMyNiIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iMTM2LjQiIHk9IjMyNS43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTQ1IiB5PSIzMDIiIHdpZHRoPSIxMTgiIGhlaWdodD0iMjkiIGZpbGw9IiMyNzJjMmUiIHN0cm9rZT0iIzc0N2I3YyIgcng9IjIiIGNsYXNzPSJoaXQiLz4KPHJlY3QgeD0iMTUwIiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTgiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE2NiIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTc0IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxODIiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE5MCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTk4IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMDYiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIxNCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjIyIiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMzAiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIzOCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjQ2IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyNTQiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE1NSIgeT0iMzEyIiB3aWR0aD0iOTgiIGhlaWdodD0iOCIgZmlsbD0iIzUyNTk1YiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iMTUwIiBjeT0iMzA3IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIxNDguNCIgeT0iMzA2LjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSIyNTgiIGN5PSIzMjYiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjI1Ni40IiB5PSIzMjUuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI2NSIgeT0iMzAyIiB3aWR0aD0iMTE4IiBoZWlnaHQ9IjI5IiBmaWxsPSIjMjcyYzJlIiBzdHJva2U9IiM3NDdiN2MiIHJ4PSIyIiBjbGFzcz0iaGl0Ii8+CjxyZWN0IHg9IjI3MCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjc4IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyODYiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI5NCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzAyIiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIzMTAiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjMxOCIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzI2IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIzMzQiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjM0MiIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzUwIiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIzNTgiIHk9IjMwNSIgd2lkdGg9IjUiIGhlaWdodD0iMjIiIGZpbGw9IiMxNzFhMWMiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjM2NiIgeT0iMzA1IiB3aWR0aD0iNSIgaGVpZ2h0PSIyMiIgZmlsbD0iIzE3MWExYyIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzc0IiB5PSIzMDUiIHdpZHRoPSI1IiBoZWlnaHQ9IjIyIiBmaWxsPSIjMTcxYTFjIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyNzUiIHk9IjMxMiIgd2lkdGg9Ijk4IiBoZWlnaHQ9IjgiIGZpbGw9IiM1MjU5NWIiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjI3MCIgY3k9IjMwNyIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iMjY4LjQiIHk9IjMwNi43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iMzc4IiBjeT0iMzI2IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIzNzYuNCIgeT0iMzI1LjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8L2c+CjxyZWN0IHg9IjEyIiB5PSIzMzciIHdpZHRoPSI0MDgiIGhlaWdodD0iMzEiIGZpbGw9InVybCgjbWVzaCkiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE1NSIgeT0iMzM5IiB3aWR0aD0iMTIxIiBoZWlnaHQ9IjI2IiBmaWxsPSIjMWMyMDIzIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8dGV4dCB4PSIyMTUiIHk9IjM1NSIgZm9udC1zaXplPSIxMCIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCIgPlNMSUdFUiAgIENYNDE1MGE8L3RleHQ+CjxyZWN0IHg9IjE1IiB5PSIzNDciIHdpZHRoPSIxNCIgaGVpZ2h0PSIzMCIgZmlsbD0idXJsKCNzdGVlbCkiIHN0cm9rZT0iIzE3MTkxYyIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjIyIiBjeT0iMzU4IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIyMC40IiB5PSIzNTcuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjQwMyIgeT0iMzQ3IiB3aWR0aD0iMTQiIGhlaWdodD0iMzAiIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiMxNzE5MWMiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI0MTAiIGN5PSIzNTgiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjQwOC40IiB5PSIzNTcuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+Cjwvc3ZnPgo="},{"id":"gigabyte-x399-aorus-pro","kind":"board","name":"Gigabyte X399 AORUS PRO","size":[305,244],"formFactor":"ATX","connectors":[{"id":"PCIEX16_1","x":141,"lanes":16},{"id":"PCIEX8_1","x":104,"lanes":8},{"id":"PCIEX4","x":85,"lanes":4},{"id":"PCIEX16_2","x":65,"lanes":16},{"id":"PCIEX8_2","x":24,"lanes":8}],"sockets":[{"id":"M2M_32G","x":124,"y":105},{"id":"M2Q_32G","x":45,"y":105},{"id":"M2P_32G","x":38,"y":198}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMDUgMjQ0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9InN0ZWVsIiB4Mj0iMSIgeTI9IjEiPgo8c3RvcCBzdG9wLWNvbG9yPSIjNjg2ZTcxIi8+CjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzM3M2M0MCIvPgo8L2xpbmVhckdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9ImNoaXAiIHgyPSIxIiB5Mj0iMSI+CjxzdG9wIHN0b3AtY29sb3I9IiM0NTRiNTAiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMWQyMjI2Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0iYmx1ZSIgeDI9IjEiIHkyPSIxIj4KPHN0b3Agc3RvcC1jb2xvcj0iIzAwODhiNiIvPgo8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwMDRkNzAiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJyYW0iIHgyPSIxIiB5Mj0iMSI+CjxzdG9wIHN0b3AtY29sb3I9IiM0NzQ3NDciLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMjUyNzI4Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxwYXR0ZXJuIGlkPSJtZXNoIiB3aWR0aD0iNSIgaGVpZ2h0PSI0IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KPGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEuNDUiIGZpbGw9IiMxMDEyMTQiLz4KPC9wYXR0ZXJuPgo8L2RlZnM+CjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSIzMDUiIGhlaWdodD0iMjQ0IiBmaWxsPSIjMjAyNzJhIiBzdHJva2U9IiM2ODcyNzYiIHJ4PSIyIiAvPgo8cGF0aCBkPSJNNiAyMjh2LTM1bDE5IC0xOXYtMTciIHN0cm9rZT0iIzNiNDU0NyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNSIvPgo8cGF0aCBkPSJNMTEgMjI4di0zNWwxOSAtMTl2LTE3IiBzdHJva2U9IiMzYjQ1NDciIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iLjUiLz4KPHBhdGggZD0iTTE2IDIyOHYtMzVsMTkgLTE5di0xNyIgc3Ryb2tlPSIjM2I0NTQ3IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9Ii41Ii8+CjxwYXRoIGQ9Ik0yMSAyMjh2LTM1bDE5IC0xOXYtMTciIHN0cm9rZT0iIzNiNDU0NyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNSIvPgo8cGF0aCBkPSJNMjYgMjI4di0zNWwxOSAtMTl2LTE3IiBzdHJva2U9IiMzYjQ1NDciIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iLjUiLz4KPHBhdGggZD0iTTMxIDIyOHYtMzVsMTkgLTE5di0xNyIgc3Ryb2tlPSIjM2I0NTQ3IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9Ii41Ii8+CjxwYXRoIGQ9Ik0zNiAyMjh2LTM1bDE5IC0xOXYtMTciIHN0cm9rZT0iIzNiNDU0NyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNSIvPgo8cGF0aCBkPSJNNDEgMjI4di0zNWwxOSAtMTl2LTE3IiBzdHJva2U9IiMzYjQ1NDciIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iLjUiLz4KPHBhdGggZD0iTTQ2IDIyOHYtMzVsMTkgLTE5di0xNyIgc3Ryb2tlPSIjM2I0NTQ3IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9Ii41Ii8+CjxwYXRoIGQ9Ik01MSAyMjh2LTM1bDE5IC0xOXYtMTciIHN0cm9rZT0iIzNiNDU0NyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNSIvPgo8cGF0aCBkPSJNNTYgMjI4di0zNWwxOSAtMTl2LTE3IiBzdHJva2U9IiMzYjQ1NDciIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iLjUiLz4KPHBhdGggZD0iTTYxIDIyOHYtMzVsMTkgLTE5di0xNyIgc3Ryb2tlPSIjM2I0NTQ3IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9Ii41Ii8+CjxwYXRoIGQ9Ik02NiAyMjh2LTM1bDE5IC0xOXYtMTciIHN0cm9rZT0iIzNiNDU0NyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNSIvPgo8cGF0aCBkPSJNNzEgMjI4di0zNWwxOSAtMTl2LTE3IiBzdHJva2U9IiMzYjQ1NDciIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iLjUiLz4KPHBhdGggZD0iTTc2IDIyOHYtMzVsMTkgLTE5di0xNyIgc3Ryb2tlPSIjM2I0NTQ3IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9Ii41Ii8+CjxwYXRoIGQ9Ik04MSAyMjh2LTM1bDE5IC0xOXYtMTciIHN0cm9rZT0iIzNiNDU0NyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNSIvPgo8cGF0aCBkPSJNODYgMjI4di0zNWwxOSAtMTl2LTE3IiBzdHJva2U9IiMzYjQ1NDciIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iLjUiLz4KPHBhdGggZD0iTTkxIDIyOHYtMzVsMTkgLTE5di0xNyIgc3Ryb2tlPSIjM2I0NTQ3IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9Ii41Ii8+CjxwYXRoIGQ9Ik05NiAyMjh2LTM1bDE5IC0xOXYtMTciIHN0cm9rZT0iIzNiNDU0NyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNSIvPgo8cGF0aCBkPSJNMTAxIDIyOHYtMzVsMTkgLTE5di0xNyIgc3Ryb2tlPSIjM2I0NTQ3IiBmaWxsPSJub25lIiBzdHJva2Utd2lkdGg9Ii41Ii8+CjxwYXRoIGQ9Ik0xMDYgMjI4di0zNWwxOSAtMTl2LTE3IiBzdHJva2U9IiMzYjQ1NDciIGZpbGw9Im5vbmUiIHN0cm9rZS13aWR0aD0iLjUiLz4KPHBhdGggZD0iTTExMSAyMjh2LTM1bDE5IC0xOXYtMTciIHN0cm9rZT0iIzNiNDU0NyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIuNSIvPgo8cmVjdCB4PSIxNTUiIHk9IjEiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxNyIgZmlsbD0idXJsKCNzdGVlbCkiIHN0cm9rZT0iIzE3MWMxZCIgcng9IjEiIC8+CjxyZWN0IHg9IjE1OCIgeT0iMiIgd2lkdGg9IjE1IiBoZWlnaHQ9IjMiIGZpbGw9IiMxNzFjMWQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE3OSIgeT0iMSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjE3IiBmaWxsPSJ1cmwoI3N0ZWVsKSIgc3Ryb2tlPSIjMTcxYzFkIiByeD0iMSIgLz4KPHJlY3QgeD0iMTgyIiB5PSIyIiB3aWR0aD0iMTUiIGhlaWdodD0iMyIgZmlsbD0iIzE3MWMxZCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjAzIiB5PSIxIiB3aWR0aD0iMjEiIGhlaWdodD0iMTciIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiMxNzFjMWQiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMDYiIHk9IjIiIHdpZHRoPSIxNSIgaGVpZ2h0PSIzIiBmaWxsPSIjMTcxYzFkIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMjciIHk9IjEiIHdpZHRoPSIyMSIgaGVpZ2h0PSIxNyIgZmlsbD0idXJsKCNzdGVlbCkiIHN0cm9rZT0iIzE3MWMxZCIgcng9IjEiIC8+CjxyZWN0IHg9IjIzMCIgeT0iMiIgd2lkdGg9IjE1IiBoZWlnaHQ9IjMiIGZpbGw9IiMxNzFjMWQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI1MSIgeT0iMSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjE3IiBmaWxsPSJ1cmwoI3N0ZWVsKSIgc3Ryb2tlPSIjMTcxYzFkIiByeD0iMSIgLz4KPHJlY3QgeD0iMjU0IiB5PSIyIiB3aWR0aD0iMTUiIGhlaWdodD0iMyIgZmlsbD0iIzE3MWMxZCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjc1IiB5PSIxIiB3aWR0aD0iMjEiIGhlaWdodD0iMTciIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiMxNzFjMWQiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyNzgiIHk9IjIiIHdpZHRoPSIxNSIgaGVpZ2h0PSIzIiBmaWxsPSIjMTcxYzFkIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI1IiB5PSIzMiIgd2lkdGg9IjExIiBoZWlnaHQ9IjExIiBmaWxsPSIjMTQxODE5IiBzdHJva2U9IiM0NDQiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI3IiBjeT0iMzQiIHI9IjEiIGZpbGw9IiNiYmIiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1IiB5PSI1OCIgd2lkdGg9IjExIiBoZWlnaHQ9IjExIiBmaWxsPSIjMTQxODE5IiBzdHJva2U9IiM0NDQiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI3IiBjeT0iNjAiIHI9IjEiIGZpbGw9IiNiYmIiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1IiB5PSI4NCIgd2lkdGg9IjExIiBoZWlnaHQ9IjExIiBmaWxsPSIjMTQxODE5IiBzdHJva2U9IiM0NDQiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI3IiBjeT0iODYiIHI9IjEiIGZpbGw9IiNiYmIiIHN0cm9rZT0ibm9uZSIvPgo8cmVjdCB4PSI1IiB5PSIxMTAiIHdpZHRoPSIxMSIgaGVpZ2h0PSIxMSIgZmlsbD0iIzE0MTgxOSIgc3Ryb2tlPSIjNDQ0IiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iNyIgY3k9IjExMiIgcj0iMSIgZmlsbD0iI2JiYiIgc3Ryb2tlPSJub25lIi8+CjxyZWN0IHg9IjEwMiIgeT0iMTc3IiB3aWR0aD0iMzUiIGhlaWdodD0iMzQiIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiMxNDE3MTkiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMDUiIHk9IjE3OSIgd2lkdGg9IjEuNSIgaGVpZ2h0PSIyNiIgZmlsbD0iIzI3MmQzMCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTA5IiB5PSIxNzkiIHdpZHRoPSIxLjUiIGhlaWdodD0iMjYiIGZpbGw9IiMyNzJkMzAiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjExMyIgeT0iMTc5IiB3aWR0aD0iMS41IiBoZWlnaHQ9IjI2IiBmaWxsPSIjMjcyZDMwIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMTciIHk9IjE3OSIgd2lkdGg9IjEuNSIgaGVpZ2h0PSIyNiIgZmlsbD0iIzI3MmQzMCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTIxIiB5PSIxNzkiIHdpZHRoPSIxLjUiIGhlaWdodD0iMjYiIGZpbGw9IiMyNzJkMzAiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjEyNSIgeT0iMTc5IiB3aWR0aD0iMS41IiBoZWlnaHQ9IjI2IiBmaWxsPSIjMjcyZDMwIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMjkiIHk9IjE3OSIgd2lkdGg9IjEuNSIgaGVpZ2h0PSIyNiIgZmlsbD0iIzI3MmQzMCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTMzIiB5PSIxNzkiIHdpZHRoPSIxLjUiIGhlaWdodD0iMjYiIGZpbGw9IiMyNzJkMzAiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+Cjx0ZXh0IHg9IjEyMCIgeT0iMTk2IiBmb250LXNpemU9IjciIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5YMzk5PC90ZXh0Pgo8cmVjdCB4PSIxNjMiIHk9IjIyNiIgd2lkdGg9IjU3IiBoZWlnaHQ9IjEyIiBmaWxsPSIjMTUxNjE2IiBzdHJva2U9IiM2NzY3NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNjUiIHk9IjIyOCIgd2lkdGg9IjIuNyIgaGVpZ2h0PSI3IiBmaWxsPSIjNTI1MTRkIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNjkuNSIgeT0iMjI4IiB3aWR0aD0iMi43IiBoZWlnaHQ9IjciIGZpbGw9IiM1MjUxNGQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE3NCIgeT0iMjI4IiB3aWR0aD0iMi43IiBoZWlnaHQ9IjciIGZpbGw9IiM1MjUxNGQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE3OC41IiB5PSIyMjgiIHdpZHRoPSIyLjciIGhlaWdodD0iNyIgZmlsbD0iIzUyNTE0ZCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTgzIiB5PSIyMjgiIHdpZHRoPSIyLjciIGhlaWdodD0iNyIgZmlsbD0iIzUyNTE0ZCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTg3LjUiIHk9IjIyOCIgd2lkdGg9IjIuNyIgaGVpZ2h0PSI3IiBmaWxsPSIjNTI1MTRkIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxOTIiIHk9IjIyOCIgd2lkdGg9IjIuNyIgaGVpZ2h0PSI3IiBmaWxsPSIjNTI1MTRkIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxOTYuNSIgeT0iMjI4IiB3aWR0aD0iMi43IiBoZWlnaHQ9IjciIGZpbGw9IiM1MjUxNGQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIwMSIgeT0iMjI4IiB3aWR0aD0iMi43IiBoZWlnaHQ9IjciIGZpbGw9IiM1MjUxNGQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIwNS41IiB5PSIyMjgiIHdpZHRoPSIyLjciIGhlaWdodD0iNyIgZmlsbD0iIzUyNTE0ZCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjEwIiB5PSIyMjgiIHdpZHRoPSIyLjciIGhlaWdodD0iNyIgZmlsbD0iIzUyNTE0ZCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjE0LjUiIHk9IjIyOCIgd2lkdGg9IjIuNyIgaGVpZ2h0PSI3IiBmaWxsPSIjNTI1MTRkIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI1NiIgeT0iMjI5IiB3aWR0aD0iMTMiIGhlaWdodD0iMTMiIGZpbGw9IiMwZTExMTQiIHN0cm9rZT0iIzUxNTc1YyIgcng9IjEiIC8+CjxyZWN0IHg9IjU5IiB5PSIyMzQiIHdpZHRoPSI3IiBoZWlnaHQ9IjMiIGZpbGw9IiM1NjVkNjQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjcxIiB5PSIyMjkiIHdpZHRoPSIxMyIgaGVpZ2h0PSIxMyIgZmlsbD0iIzBlMTExNCIgc3Ryb2tlPSIjNTE1NzVjIiByeD0iMSIgLz4KPHJlY3QgeD0iNzQiIHk9IjIzNCIgd2lkdGg9IjciIGhlaWdodD0iMyIgZmlsbD0iIzU2NWQ2NCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iODYiIHk9IjIyOSIgd2lkdGg9IjEzIiBoZWlnaHQ9IjEzIiBmaWxsPSIjMGUxMTE0IiBzdHJva2U9IiM1MTU3NWMiIHJ4PSIxIiAvPgo8cmVjdCB4PSI4OSIgeT0iMjM0IiB3aWR0aD0iNyIgaGVpZ2h0PSIzIiBmaWxsPSIjNTY1ZDY0IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMDEiIHk9IjIyOSIgd2lkdGg9IjEzIiBoZWlnaHQ9IjEzIiBmaWxsPSIjMGUxMTE0IiBzdHJva2U9IiM1MTU3NWMiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMDQiIHk9IjIzNCIgd2lkdGg9IjciIGhlaWdodD0iMyIgZmlsbD0iIzU2NWQ2NCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iNSIgY3k9IjYiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjMuNCIgeT0iNS43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iMTQ3IiBjeT0iNiIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iMTQ1LjQiIHk9IjUuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjI5OSIgY3k9IjYiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjI5Ny40IiB5PSI1LjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI1IiBjeT0iMTYzIiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIzLjQiIHk9IjE2Mi43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iMTQ3IiBjeT0iMTYzIiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIxNDUuNCIgeT0iMTYyLjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSIyOTkiIGN5PSIxNjMiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjI5Ny40IiB5PSIxNjIuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjUiIGN5PSIyMzciIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjMuNCIgeT0iMjM2LjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSIxNDciIGN5PSIyMzciIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjE0NS40IiB5PSIyMzYuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjI5OSIgY3k9IjIzNyIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iMjk3LjQiIHk9IjIzNi43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGc+Cjx0aXRsZT5ERFI0IHNsb3RzPC90aXRsZT4KPHJlY3QgeD0iMTQ5IiB5PSI2MCIgd2lkdGg9IjE0MyIgaGVpZ2h0PSIxNjEiIGZpbGw9InRyYW5zcGFyZW50IiBzdHJva2U9IiM0NDRjNTAiIHJ4PSIyIiBjbGFzcz0iaGl0Ii8+CjxyZWN0IHg9IjE0OSIgeT0iNjEiIHdpZHRoPSIxNDIiIGhlaWdodD0iNiIgZmlsbD0idXJsKCNyYW0pIiBzdHJva2U9IiM5MTk2OTYiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTgiIHk9IjYzIiB3aWR0aD0iMTI0IiBoZWlnaHQ9IjEuNCIgZmlsbD0iIzE1MTgxYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTUwIiB5PSI2MiIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjg2IiB5PSI2MiIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTQ5IiB5PSI3MCIgd2lkdGg9IjE0MiIgaGVpZ2h0PSI2IiBmaWxsPSJ1cmwoI3JhbSkiIHN0cm9rZT0iIzkxOTY5NiIgcng9IjEiIC8+CjxyZWN0IHg9IjE1OCIgeT0iNzIiIHdpZHRoPSIxMjQiIGhlaWdodD0iMS40IiBmaWxsPSIjMTUxODFhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTAiIHk9IjcxIiB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjYWFhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyODYiIHk9IjcxIiB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjYWFhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNDkiIHk9Ijc5IiB3aWR0aD0iMTQyIiBoZWlnaHQ9IjYiIGZpbGw9InVybCgjcmFtKSIgc3Ryb2tlPSIjOTE5Njk2IiByeD0iMSIgLz4KPHJlY3QgeD0iMTU4IiB5PSI4MSIgd2lkdGg9IjEyNCIgaGVpZ2h0PSIxLjQiIGZpbGw9IiMxNTE4MWEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE1MCIgeT0iODAiIHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiNhYWEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI4NiIgeT0iODAiIHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiNhYWEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE0OSIgeT0iODgiIHdpZHRoPSIxNDIiIGhlaWdodD0iNiIgZmlsbD0idXJsKCNyYW0pIiBzdHJva2U9IiM5MTk2OTYiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTgiIHk9IjkwIiB3aWR0aD0iMTI0IiBoZWlnaHQ9IjEuNCIgZmlsbD0iIzE1MTgxYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTUwIiB5PSI4OSIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjg2IiB5PSI4OSIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTQ5IiB5PSIxODciIHdpZHRoPSIxNDIiIGhlaWdodD0iNiIgZmlsbD0idXJsKCNyYW0pIiBzdHJva2U9IiM5MTk2OTYiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTgiIHk9IjE4OSIgd2lkdGg9IjEyNCIgaGVpZ2h0PSIxLjQiIGZpbGw9IiMxNTE4MWEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE1MCIgeT0iMTg4IiB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjYWFhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyODYiIHk9IjE4OCIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTQ5IiB5PSIxOTYiIHdpZHRoPSIxNDIiIGhlaWdodD0iNiIgZmlsbD0idXJsKCNyYW0pIiBzdHJva2U9IiM5MTk2OTYiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTgiIHk9IjE5OCIgd2lkdGg9IjEyNCIgaGVpZ2h0PSIxLjQiIGZpbGw9IiMxNTE4MWEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE1MCIgeT0iMTk3IiB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjYWFhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyODYiIHk9IjE5NyIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTQ5IiB5PSIyMDUiIHdpZHRoPSIxNDIiIGhlaWdodD0iNiIgZmlsbD0idXJsKCNyYW0pIiBzdHJva2U9IiM5MTk2OTYiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTgiIHk9IjIwNyIgd2lkdGg9IjEyNCIgaGVpZ2h0PSIxLjQiIGZpbGw9IiMxNTE4MWEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE1MCIgeT0iMjA2IiB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjYWFhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyODYiIHk9IjIwNiIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTQ5IiB5PSIyMTQiIHdpZHRoPSIxNDIiIGhlaWdodD0iNiIgZmlsbD0idXJsKCNyYW0pIiBzdHJva2U9IiM5MTk2OTYiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTgiIHk9IjIxNiIgd2lkdGg9IjEyNCIgaGVpZ2h0PSIxLjQiIGZpbGw9IiMxNTE4MWEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE1MCIgeT0iMjE1IiB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjYWFhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyODYiIHk9IjIxNSIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHRleHQgeD0iMjE5IiB5PSI1OCIgZm9udC1zaXplPSI4IiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIiA+RERSNDwvdGV4dD4KPC9nPgo8Zz4KPHRpdGxlPlRSNCBzb2NrZXQ8L3RpdGxlPgo8cmVjdCB4PSIxNjEiIHk9IjEwMiIgd2lkdGg9IjExOCIgaGVpZ2h0PSI3NyIgZmlsbD0idXJsKCNzdGVlbCkiIHN0cm9rZT0iIzlkYTNhNiIgcng9IjMiIGNsYXNzPSJoaXQiLz4KPHJlY3QgeD0iMTcwIiB5PSIxMDgiIHdpZHRoPSIxMDAiIGhlaWdodD0iNjUiIGZpbGw9IiMyMDI2MjgiIHN0cm9rZT0iIzExMSIgcng9IjEiIC8+CjxyZWN0IHg9IjE4NSIgeT0iMTEzIiB3aWR0aD0iNzAiIGhlaWdodD0iNTUiIGZpbGw9IiM4ZTk0OTgiIHN0cm9rZT0iI2QwZDJkMyIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjE2NiIgY3k9IjEwNyIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iMTY0LjQiIHk9IjEwNi43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iMjc0IiBjeT0iMTA3IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIyNzIuNCIgeT0iMTA2LjciIHdpZHRoPSIzLjIiIGhlaWdodD0iMC42IiBmaWxsPSIjYTlhZWIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSIxNjYiIGN5PSIxNzQiIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjE2NC40IiB5PSIxNzMuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjI3NCIgY3k9IjE3NCIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iMjcyLjQiIHk9IjE3My43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHRleHQgeD0iMjIwIiB5PSIxMzkiIGZvbnQtc2l6ZT0iMTIiIGZpbGw9IiMxNDE4MWEiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5UUjQ8L3RleHQ+CjwvZz4KPGc+Cjx0aXRsZT5QQ0lFWDE2XzE8L3RpdGxlPgo8cmVjdCB4PSIxMzciIHk9IjQyIiB3aWR0aD0iOCIgaGVpZ2h0PSI5OCIgZmlsbD0iIzExMTQxNiIgc3Ryb2tlPSIjOTg5ZmEzIiByeD0iMC41IiBjbGFzcz0iaGl0Ii8+CjxyZWN0IHg9IjE0MCIgeT0iNDUiIHdpZHRoPSIyIiBoZWlnaHQ9Ijg3IiBmaWxsPSIjNDE0NzRhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMzciIHk9IjEzMiIgd2lkdGg9IjgiIGhlaWdodD0iNSIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTQzIDkxKSByb3RhdGUoLTkwKSI+Cjx0ZXh0IHg9IjAiIHk9IjAiIGZvbnQtc2l6ZT0iNi42IiBmaWxsPSIjZTNlN2U5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIiA+WDE2XzE8L3RleHQ+CjwvZz4KPC9nPgo8Zz4KPHRpdGxlPlBDSUVYOF8xPC90aXRsZT4KPHJlY3QgeD0iMTAwIiB5PSI0MiIgd2lkdGg9IjgiIGhlaWdodD0iOTgiIGZpbGw9IiMxMTE0MTYiIHN0cm9rZT0iIzk4OWZhMyIgcng9IjAuNSIgY2xhc3M9ImhpdCIvPgo8cmVjdCB4PSIxMDMiIHk9IjQ1IiB3aWR0aD0iMiIgaGVpZ2h0PSI4NyIgZmlsbD0iIzQxNDc0YSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTAwIiB5PSIxMzIiIHdpZHRoPSI4IiBoZWlnaHQ9IjUiIGZpbGw9IiNhYWEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEwNiA5MSkgcm90YXRlKC05MCkiPgo8dGV4dCB4PSIwIiB5PSIwIiBmb250LXNpemU9IjYuNiIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCIgPlg4XzE8L3RleHQ+CjwvZz4KPC9nPgo8Zz4KPHRpdGxlPlBDSUVYNDwvdGl0bGU+CjxyZWN0IHg9IjgxIiB5PSI0MiIgd2lkdGg9IjgiIGhlaWdodD0iOTgiIGZpbGw9IiMxMTE0MTYiIHN0cm9rZT0iIzk4OWZhMyIgcng9IjAuNSIgY2xhc3M9ImhpdCIvPgo8cmVjdCB4PSI4NCIgeT0iNDUiIHdpZHRoPSIyIiBoZWlnaHQ9Ijg3IiBmaWxsPSIjNDE0NzRhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI4MSIgeT0iMTMyIiB3aWR0aD0iOCIgaGVpZ2h0PSI1IiBmaWxsPSIjYWFhIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg4NyA5MSkgcm90YXRlKC05MCkiPgo8dGV4dCB4PSIwIiB5PSIwIiBmb250LXNpemU9IjYuNiIgZmlsbD0iI2UzZTdlOSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCIgPlg0PC90ZXh0Pgo8L2c+CjwvZz4KPGc+Cjx0aXRsZT5QQ0lFWDE2XzI8L3RpdGxlPgo8cmVjdCB4PSI2MSIgeT0iNDIiIHdpZHRoPSI4IiBoZWlnaHQ9Ijk4IiBmaWxsPSIjMTExNDE2IiBzdHJva2U9IiM5ODlmYTMiIHJ4PSIwLjUiIGNsYXNzPSJoaXQiLz4KPHJlY3QgeD0iNjQiIHk9IjQ1IiB3aWR0aD0iMiIgaGVpZ2h0PSI4NyIgZmlsbD0iIzQxNDc0YSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iNjEiIHk9IjEzMiIgd2lkdGg9IjgiIGhlaWdodD0iNSIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNjcgOTEpIHJvdGF0ZSgtOTApIj4KPHRleHQgeD0iMCIgeT0iMCIgZm9udC1zaXplPSI2LjYiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5YMTZfMjwvdGV4dD4KPC9nPgo8L2c+CjxnPgo8dGl0bGU+UENJRVg4XzI8L3RpdGxlPgo8cmVjdCB4PSIyMCIgeT0iNDIiIHdpZHRoPSI4IiBoZWlnaHQ9Ijk4IiBmaWxsPSIjMTExNDE2IiBzdHJva2U9IiM5ODlmYTMiIHJ4PSIwLjUiIGNsYXNzPSJoaXQiLz4KPHJlY3QgeD0iMjMiIHk9IjQ1IiB3aWR0aD0iMiIgaGVpZ2h0PSI4NyIgZmlsbD0iIzQxNDc0YSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjAiIHk9IjEzMiIgd2lkdGg9IjgiIGhlaWdodD0iNSIgZmlsbD0iI2FhYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjYgOTEpIHJvdGF0ZSgtOTApIj4KPHRleHQgeD0iMCIgeT0iMCIgZm9udC1zaXplPSI2LjYiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5YOF8yPC90ZXh0Pgo8L2c+CjwvZz4KPGNpcmNsZSBjeD0iNDUiIGN5PSIxMDkiIHI9IjExIiBmaWxsPSIjNzY3ZTgyIiBzdHJva2U9IiMxMTEiLz4KPGNpcmNsZSBjeD0iNDUiIGN5PSIxMDkiIHI9IjgiIGZpbGw9IiM1MjU5NWIiIHN0cm9rZT0ibm9uZSIvPgo8Zz4KPHRpdGxlPk0yTV8zMkc8L3RpdGxlPgo8cmVjdCB4PSIxMTYiIHk9IjYyIiB3aWR0aD0iMTYiIGhlaWdodD0iODQiIGZpbGw9IiM0MTM3MjUiIHN0cm9rZT0iI2VkYmQ2MyIgcng9IjEiIGNsYXNzPSJoaXQiIHN0cm9rZS1kYXNoYXJyYXk9IjMgMiIvPgo8cmVjdCB4PSIxMTUiIHk9IjE0NCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjQiIGZpbGw9IiNkN2FkNjAiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjEyNCIgY3k9IjY2IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIxMjIuNCIgeT0iNjUuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEyNyAxMDUpIHJvdGF0ZSgtOTApIj4KPHRleHQgeD0iMCIgeT0iMCIgZm9udC1zaXplPSI4IiBmaWxsPSIjZmZkYjkzIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIiA+TTJNPC90ZXh0Pgo8L2c+CjwvZz4KPGc+Cjx0aXRsZT5NMlFfMzJHPC90aXRsZT4KPHJlY3QgeD0iMzciIHk9IjYyIiB3aWR0aD0iMTYiIGhlaWdodD0iODQiIGZpbGw9IiM0MTM3MjUiIHN0cm9rZT0iI2VkYmQ2MyIgcng9IjEiIGNsYXNzPSJoaXQiIHN0cm9rZS1kYXNoYXJyYXk9IjMgMiIvPgo8cmVjdCB4PSIzNiIgeT0iMTQ0IiB3aWR0aD0iMTgiIGhlaWdodD0iNCIgZmlsbD0iI2Q3YWQ2MCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iNDUiIGN5PSI2NiIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iNDMuNCIgeT0iNjUuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDQ4IDEwNSkgcm90YXRlKC05MCkiPgo8dGV4dCB4PSIwIiB5PSIwIiBmb250LXNpemU9IjgiIGZpbGw9IiNmZmRiOTMiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5NMlE8L3RleHQ+CjwvZz4KPC9nPgo8Zz4KPHRpdGxlPk0yUF8zMkc8L3RpdGxlPgo8cmVjdCB4PSIzMCIgeT0iMTU3IiB3aWR0aD0iMTYiIGhlaWdodD0iODQiIGZpbGw9IiM0MTM3MjUiIHN0cm9rZT0iI2VkYmQ2MyIgcng9IjEiIGNsYXNzPSJoaXQiIHN0cm9rZS1kYXNoYXJyYXk9IjMgMiIvPgo8cmVjdCB4PSIyOSIgeT0iMTU1IiB3aWR0aD0iMTgiIGhlaWdodD0iNCIgZmlsbD0iI2Q3YWQ2MCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iMzgiIGN5PSIyMzciIHI9IjIuNCIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNzE3ODdiIi8+CjxyZWN0IHg9IjM2LjQiIHk9IjIzNi43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNDEgMTk4KSByb3RhdGUoLTkwKSI+Cjx0ZXh0IHg9IjAiIHk9IjAiIGZvbnQtc2l6ZT0iOCIgZmlsbD0iI2ZmZGI5MyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCIgPk0yUDwvdGV4dD4KPC9nPgo8L2c+Cjx0ZXh0IHg9IjIyMSIgeT0iMjI0IiBmb250LXNpemU9IjciIGZpbGw9IiNkYWRmZTIiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5YMzk5IEFPUlVTIFBSTzwvdGV4dD4KPC9zdmc+Cg=="},{"id":"asus-hyper-m2-x16-v2","kind":"carrier","name":"ASUS Hyper M.2 X16 V2","size":[440,263],"lanes":16,"sockets":[{"id":"M2_1","x":187,"y":33},{"id":"M2_2","x":187,"y":77},{"id":"M2_3","x":187,"y":121},{"id":"M2_4","x":187,"y":165}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDAgMjYzIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9InN0ZWVsIiB4Mj0iMSIgeTI9IjEiPgo8c3RvcCBzdG9wLWNvbG9yPSIjNjg2ZTcxIi8+CjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzM3M2M0MCIvPgo8L2xpbmVhckdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9ImNoaXAiIHgyPSIxIiB5Mj0iMSI+CjxzdG9wIHN0b3AtY29sb3I9IiM0NTRiNTAiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMWQyMjI2Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0iYmx1ZSIgeDI9IjEiIHkyPSIxIj4KPHN0b3Agc3RvcC1jb2xvcj0iIzAwODhiNiIvPgo8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwMDRkNzAiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJyYW0iIHgyPSIxIiB5Mj0iMSI+CjxzdG9wIHN0b3AtY29sb3I9IiM0NzQ3NDciLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMjUyNzI4Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxwYXR0ZXJuIGlkPSJtZXNoIiB3aWR0aD0iNSIgaGVpZ2h0PSI0IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KPGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEuNDUiIGZpbGw9IiMxMDEyMTQiLz4KPC9wYXR0ZXJuPgo8L2RlZnM+CjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgLTMyKSI+CjxnIHRyYW5zZm9ybT0ic2NhbGUoLjk4KSI+CjxyZWN0IHg9IjMwIiB5PSI0MCIgd2lkdGg9IjQxMSIgaGVpZ2h0PSIyMDEiIGZpbGw9IiMyNzJjMzMiIHN0cm9rZT0iIzRjNTI1YyIgcng9IjIiIC8+CjxyZWN0IHg9IjIyIiB5PSI0NiIgd2lkdGg9IjYiIGhlaWdodD0iMjI5IiBmaWxsPSJ1cmwoI3N0ZWVsKSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMiIgeT0iNDUiIHdpZHRoPSIyNCIgaGVpZ2h0PSI0IiBmaWxsPSIjYTdhZmI2IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMjQiIHk9IjIzOSIgd2lkdGg9IjE3MyIgaGVpZ2h0PSIxNiIgZmlsbD0iI2M0YTI2YiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTI1IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjEyNy44IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjEzMC42IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjEzMy40IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjEzNi4yIiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjEzOSIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNDEuOCIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNDQuNiIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNDcuNCIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTAuMiIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTMiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTU1LjgiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTU4LjYiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTYxLjQiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTY0LjIiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTY3IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE2OS44IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE3Mi42IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE3NS40IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE3OC4yIiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE4MSIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxODMuOCIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxODYuNiIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxODkuMzk5OTk5OTk5OTk5OTgiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTkyLjIiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTk1IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE5Ny44IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIwMC42IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIwMy4zOTk5OTk5OTk5OTk5OCIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMDYuMiIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMDkiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjExLjgiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjE0LjYiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjE3LjM5OTk5OTk5OTk5OTk4IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIyMC4yIiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIyMyIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMjUuOCIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMjguNiIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMzEuMzk5OTk5OTk5OTk5OTgiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjM0LjIiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjM3IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjIzOS44IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI0Mi42IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI0NS4zOTk5OTk5OTk5OTk5OCIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyNDguMiIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyNTEiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjUzLjc5OTk5OTk5OTk5OTk4IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI1Ni42IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI1OS40IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI2Mi4yIiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI2NSIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyNjcuNzk5OTk5OTk5OTk5OTUiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjcwLjYiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjczLjQiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjc2LjIiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjc5IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjI4MS43OTk5OTk5OTk5OTk5NSIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyODQuNiIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyODcuNCIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyOTAuMiIgeT0iMjQ2IiB3aWR0aD0iMSIgaGVpZ2h0PSI5IiBmaWxsPSIjNzE1NjM4IiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIyOTMiIHk9IjI0NiIgd2lkdGg9IjEiIGhlaWdodD0iOSIgZmlsbD0iIzcxNTYzOCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMjk1Ljc5OTk5OTk5OTk5OTk1IiB5PSIyNDYiIHdpZHRoPSIxIiBoZWlnaHQ9IjkiIGZpbGw9IiM3MTU2MzgiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjE0NSIgeT0iMjQyIiB3aWR0aD0iNCIgaGVpZ2h0PSIxNCIgZmlsbD0iIzFiMWIxYiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzAyIiB5PSIyMzgiIHdpZHRoPSIyNCIgaGVpZ2h0PSIxMSIgZmlsbD0iIzMwMzUzYSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iNzIiIGN5PSI1NCIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iNzAuNCIgeT0iNTMuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjQwMyIgY3k9IjU0IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSI0MDEuNCIgeT0iNTMuNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjcyIiBjeT0iMjE5IiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSI3MC40IiB5PSIyMTguNyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjQwMyIgY3k9IjIxOSIgcj0iMi40IiBmaWxsPSIjMTAxNDE2IiBzdHJva2U9IiM3MTc4N2IiLz4KPHJlY3QgeD0iNDAxLjQiIHk9IjIxOC43IiB3aWR0aD0iMy4yIiBoZWlnaHQ9IjAuNiIgZmlsbD0iI2E5YWViMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iNDAiIHk9IjU2IiB3aWR0aD0iMTYiIGhlaWdodD0iMTciIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiMxMTEiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI2NSIgY3k9IjY1IiByPSI1IiBmaWxsPSIjNzA3OTdmIiBzdHJva2U9IiMxNjE5MWIiLz4KPHJlY3QgeD0iNDAiIHk9IjgxIiB3aWR0aD0iMTYiIGhlaWdodD0iMTciIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiMxMTEiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI2NSIgY3k9IjkwIiByPSI1IiBmaWxsPSIjNzA3OTdmIiBzdHJva2U9IiMxNjE5MWIiLz4KPHJlY3QgeD0iNDAiIHk9IjEwNiIgd2lkdGg9IjE2IiBoZWlnaHQ9IjE3IiBmaWxsPSJ1cmwoI3N0ZWVsKSIgc3Ryb2tlPSIjMTExIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iNjUiIGN5PSIxMTUiIHI9IjUiIGZpbGw9IiM3MDc5N2YiIHN0cm9rZT0iIzE2MTkxYiIvPgo8cmVjdCB4PSI0MCIgeT0iMTMxIiB3aWR0aD0iMTYiIGhlaWdodD0iMTciIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiMxMTEiIHJ4PSIxIiAvPgo8Y2lyY2xlIGN4PSI2NSIgY3k9IjE0MCIgcj0iNSIgZmlsbD0iIzcwNzk3ZiIgc3Ryb2tlPSIjMTYxOTFiIi8+CjxyZWN0IHg9IjQwIiB5PSIxNTYiIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNyIgZmlsbD0idXJsKCNzdGVlbCkiIHN0cm9rZT0iIzExMSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjY1IiBjeT0iMTY1IiByPSI1IiBmaWxsPSIjNzA3OTdmIiBzdHJva2U9IiMxNjE5MWIiLz4KPHJlY3QgeD0iNDAiIHk9IjE4MSIgd2lkdGg9IjE2IiBoZWlnaHQ9IjE3IiBmaWxsPSJ1cmwoI3N0ZWVsKSIgc3Ryb2tlPSIjMTExIiByeD0iMSIgLz4KPGNpcmNsZSBjeD0iNjUiIGN5PSIxOTAiIHI9IjUiIGZpbGw9IiM3MDc5N2YiIHN0cm9rZT0iIzE2MTkxYiIvPgo8cmVjdCB4PSIzMjgiIHk9IjUyIiB3aWR0aD0iMTAiIGhlaWdodD0iOSIgZmlsbD0iIzEzMTgxZCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzQyIiB5PSI1MiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjkiIGZpbGw9IiMxMzE4MWQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjM1NiIgeT0iNTIiIHdpZHRoPSIxMCIgaGVpZ2h0PSI5IiBmaWxsPSIjMTMxODFkIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIzNzAiIHk9IjUyIiB3aWR0aD0iMTAiIGhlaWdodD0iOSIgZmlsbD0iIzEzMTgxZCIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzg0IiB5PSI1MiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjkiIGZpbGw9IiMxMzE4MWQiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjMzNyIgeT0iNzIiIHdpZHRoPSI5IiBoZWlnaHQ9IjE1IiBmaWxsPSIjYzliYmEzIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cGF0aCBkPSJNMzQ2IDc5IEgzODggUTQwMSA3OSA0MDEgMTAwIiBmaWxsPSJub25lIiBzdHJva2U9IiNhZDQ5M2MiIHN0cm9rZS13aWR0aD0iMiIvPgo8ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgzOTAgMTM0KSI+CjxjaXJjbGUgY3g9IjAiIGN5PSIwIiByPSI0MiIgZmlsbD0iIzEwMTQxNiIgc3Ryb2tlPSIjNTI1OTVlIi8+CjxnIHRyYW5zZm9ybT0icm90YXRlKDApIHNjYWxlKDAuODQpIj4KPHBhdGggZD0iTTAgLTkgUS0xNSAtMjggMCAtNDcgUTE5IC00OCAyNSAtMzcgUTUgLTMzIDcgLTEwWiIgZmlsbD0iIzM4M2Y0NCIgc3Ryb2tlPSIjNTI1OTVjIiBzdHJva2Utd2lkdGg9Ii42Ii8+CjwvZz4KPGcgdHJhbnNmb3JtPSJyb3RhdGUoNDApIHNjYWxlKDAuODQpIj4KPHBhdGggZD0iTTAgLTkgUS0xNSAtMjggMCAtNDcgUTE5IC00OCAyNSAtMzcgUTUgLTMzIDcgLTEwWiIgZmlsbD0iIzM4M2Y0NCIgc3Ryb2tlPSIjNTI1OTVjIiBzdHJva2Utd2lkdGg9Ii42Ii8+CjwvZz4KPGcgdHJhbnNmb3JtPSJyb3RhdGUoODApIHNjYWxlKDAuODQpIj4KPHBhdGggZD0iTTAgLTkgUS0xNSAtMjggMCAtNDcgUTE5IC00OCAyNSAtMzcgUTUgLTMzIDcgLTEwWiIgZmlsbD0iIzM4M2Y0NCIgc3Ryb2tlPSIjNTI1OTVjIiBzdHJva2Utd2lkdGg9Ii42Ii8+CjwvZz4KPGcgdHJhbnNmb3JtPSJyb3RhdGUoMTIwKSBzY2FsZSgwLjg0KSI+CjxwYXRoIGQ9Ik0wIC05IFEtMTUgLTI4IDAgLTQ3IFExOSAtNDggMjUgLTM3IFE1IC0zMyA3IC0xMFoiIGZpbGw9IiMzODNmNDQiIHN0cm9rZT0iIzUyNTk1YyIgc3Ryb2tlLXdpZHRoPSIuNiIvPgo8L2c+CjxnIHRyYW5zZm9ybT0icm90YXRlKDE2MCkgc2NhbGUoMC44NCkiPgo8cGF0aCBkPSJNMCAtOSBRLTE1IC0yOCAwIC00NyBRMTkgLTQ4IDI1IC0zNyBRNSAtMzMgNyAtMTBaIiBmaWxsPSIjMzgzZjQ0IiBzdHJva2U9IiM1MjU5NWMiIHN0cm9rZS13aWR0aD0iLjYiLz4KPC9nPgo8ZyB0cmFuc2Zvcm09InJvdGF0ZSgyMDApIHNjYWxlKDAuODQpIj4KPHBhdGggZD0iTTAgLTkgUS0xNSAtMjggMCAtNDcgUTE5IC00OCAyNSAtMzcgUTUgLTMzIDcgLTEwWiIgZmlsbD0iIzM4M2Y0NCIgc3Ryb2tlPSIjNTI1OTVjIiBzdHJva2Utd2lkdGg9Ii42Ii8+CjwvZz4KPGcgdHJhbnNmb3JtPSJyb3RhdGUoMjQwKSBzY2FsZSgwLjg0KSI+CjxwYXRoIGQ9Ik0wIC05IFEtMTUgLTI4IDAgLTQ3IFExOSAtNDggMjUgLTM3IFE1IC0zMyA3IC0xMFoiIGZpbGw9IiMzODNmNDQiIHN0cm9rZT0iIzUyNTk1YyIgc3Ryb2tlLXdpZHRoPSIuNiIvPgo8L2c+CjxnIHRyYW5zZm9ybT0icm90YXRlKDI4MCkgc2NhbGUoMC44NCkiPgo8cGF0aCBkPSJNMCAtOSBRLTE1IC0yOCAwIC00NyBRMTkgLTQ4IDI1IC0zNyBRNSAtMzMgNyAtMTBaIiBmaWxsPSIjMzgzZjQ0IiBzdHJva2U9IiM1MjU5NWMiIHN0cm9rZS13aWR0aD0iLjYiLz4KPC9nPgo8ZyB0cmFuc2Zvcm09InJvdGF0ZSgzMjApIHNjYWxlKDAuODQpIj4KPHBhdGggZD0iTTAgLTkgUS0xNSAtMjggMCAtNDcgUTE5IC00OCAyNSAtMzcgUTUgLTMzIDcgLTEwWiIgZmlsbD0iIzM4M2Y0NCIgc3Ryb2tlPSIjNTI1OTVjIiBzdHJva2Utd2lkdGg9Ii42Ii8+CjwvZz4KPGNpcmNsZSBjeD0iMCIgY3k9IjAiIHI9IjEwLjkyIiBmaWxsPSIjMWMyMTIzIiBzdHJva2U9IiM2NjYiLz4KPC9nPgo8cmVjdCB4PSIzMzciIHk9IjE5NCIgd2lkdGg9IjgiIGhlaWdodD0iMTEiIGZpbGw9IiMxMDE1MWIiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjM0OSIgeT0iMTk0IiB3aWR0aD0iOCIgaGVpZ2h0PSIxMSIgZmlsbD0iIzEwMTUxYiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMzYxIiB5PSIxOTQiIHdpZHRoPSI4IiBoZWlnaHQ9IjExIiBmaWxsPSIjMTAxNTFiIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIzNzMiIHk9IjE5NCIgd2lkdGg9IjgiIGhlaWdodD0iMTEiIGZpbGw9IiMxMDE1MWIiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjM4NSIgeT0iMTk0IiB3aWR0aD0iOCIgaGVpZ2h0PSIxMSIgZmlsbD0iIzEwMTUxYiIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHRleHQgeD0iMjIwIiB5PSIxMzYiIGZvbnQtc2l6ZT0iNyIgZmlsbD0iI2M5ZDFkYiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9IjYwMCIgPkFTVVMgICBIWVBFUiBNLjIgWDE2IENBUkQgVjI8L3RleHQ+CjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgNjYpIj4KPGc+Cjx0aXRsZT5NLjIgc29ja2V0IDE8L3RpdGxlPgo8cmVjdCB4PSI5MSIgeT0iLTIxIiB3aWR0aD0iMTYiIGhlaWdodD0iNDIiIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiM5OTkiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTE4IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTE0IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTEwIiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTYiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSItMiIgd2lkdGg9IjgiIGhlaWdodD0iMSIgZmlsbD0iIzE0MWEyMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iOTMiIHk9IjIiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSI2IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iMTAiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSIxNCIgd2lkdGg9IjgiIGhlaWdodD0iMSIgZmlsbD0iIzE0MWEyMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTA1IiB5PSItMTQiIHdpZHRoPSI4IiBoZWlnaHQ9IjI4IiBmaWxsPSIjZDdiMzYzIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMTAiIHk9Ii0xNiIgd2lkdGg9IjE2MyIgaGVpZ2h0PSIzMiIgZmlsbD0idXJsKCNibHVlKSIgc3Ryb2tlPSIjMTg5OWM0IiByeD0iMiIgY2xhc3M9ImhpdCIvPgo8cmVjdCB4PSIxMTQiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTAiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxODYiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMjIiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNDUiIHk9Ii0xMyIgd2lkdGg9IjgyIiBoZWlnaHQ9IjI2IiBmaWxsPSIjMTAxOTFlIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8dGV4dCB4PSIxODYiIHk9Ii0xIiBmb250LXNpemU9IjkiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5NLjIgMjI4MDwvdGV4dD4KPHRleHQgeD0iMTg2IiB5PSI5IiBmb250LXNpemU9IjciIGZpbGw9IiM4MGU1ZmYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5QQ0llPC90ZXh0Pgo8Y2lyY2xlIGN4PSIyNzEiIGN5PSIwIiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIyNjkuNCIgeT0iLTAuMyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjMzMCIgY3k9IjAiIHI9IjUiIGZpbGw9IiMyZTMxMzUiIHN0cm9rZT0iIzg0Nzc2NiIvPgo8Y2lyY2xlIGN4PSIyOTIiIGN5PSIwIiByPSI5IiBmaWxsPSIjMDA4YWJkIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMjkyIiB5PSIzLjUiIGZvbnQtc2l6ZT0iMTAiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID4xPC90ZXh0Pgo8L2c+CjwvZz4KPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMTEpIj4KPGc+Cjx0aXRsZT5NLjIgc29ja2V0IDI8L3RpdGxlPgo8cmVjdCB4PSI5MSIgeT0iLTIxIiB3aWR0aD0iMTYiIGhlaWdodD0iNDIiIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiM5OTkiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTE4IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTE0IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTEwIiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTYiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSItMiIgd2lkdGg9IjgiIGhlaWdodD0iMSIgZmlsbD0iIzE0MWEyMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iOTMiIHk9IjIiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSI2IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iMTAiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSIxNCIgd2lkdGg9IjgiIGhlaWdodD0iMSIgZmlsbD0iIzE0MWEyMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTA1IiB5PSItMTQiIHdpZHRoPSI4IiBoZWlnaHQ9IjI4IiBmaWxsPSIjZDdiMzYzIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMTAiIHk9Ii0xNiIgd2lkdGg9IjE2MyIgaGVpZ2h0PSIzMiIgZmlsbD0idXJsKCNibHVlKSIgc3Ryb2tlPSIjMTg5OWM0IiByeD0iMiIgY2xhc3M9ImhpdCIvPgo8cmVjdCB4PSIxMTQiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTAiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxODYiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMjIiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNDUiIHk9Ii0xMyIgd2lkdGg9IjgyIiBoZWlnaHQ9IjI2IiBmaWxsPSIjMTAxOTFlIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8dGV4dCB4PSIxODYiIHk9Ii0xIiBmb250LXNpemU9IjkiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5NLjIgMjI4MDwvdGV4dD4KPHRleHQgeD0iMTg2IiB5PSI5IiBmb250LXNpemU9IjciIGZpbGw9IiM4MGU1ZmYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5QQ0llPC90ZXh0Pgo8Y2lyY2xlIGN4PSIyNzEiIGN5PSIwIiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIyNjkuNCIgeT0iLTAuMyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjMzMCIgY3k9IjAiIHI9IjUiIGZpbGw9IiMyZTMxMzUiIHN0cm9rZT0iIzg0Nzc2NiIvPgo8Y2lyY2xlIGN4PSIyOTIiIGN5PSIwIiByPSI5IiBmaWxsPSIjMDA4YWJkIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMjkyIiB5PSIzLjUiIGZvbnQtc2l6ZT0iMTAiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID4yPC90ZXh0Pgo8L2c+CjwvZz4KPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxNTYpIj4KPGc+Cjx0aXRsZT5NLjIgc29ja2V0IDM8L3RpdGxlPgo8cmVjdCB4PSI5MSIgeT0iLTIxIiB3aWR0aD0iMTYiIGhlaWdodD0iNDIiIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiM5OTkiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTE4IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTE0IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTEwIiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTYiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSItMiIgd2lkdGg9IjgiIGhlaWdodD0iMSIgZmlsbD0iIzE0MWEyMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iOTMiIHk9IjIiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSI2IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iMTAiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSIxNCIgd2lkdGg9IjgiIGhlaWdodD0iMSIgZmlsbD0iIzE0MWEyMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTA1IiB5PSItMTQiIHdpZHRoPSI4IiBoZWlnaHQ9IjI4IiBmaWxsPSIjZDdiMzYzIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMTAiIHk9Ii0xNiIgd2lkdGg9IjE2MyIgaGVpZ2h0PSIzMiIgZmlsbD0idXJsKCNibHVlKSIgc3Ryb2tlPSIjMTg5OWM0IiByeD0iMiIgY2xhc3M9ImhpdCIvPgo8cmVjdCB4PSIxMTQiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTAiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxODYiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMjIiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNDUiIHk9Ii0xMyIgd2lkdGg9IjgyIiBoZWlnaHQ9IjI2IiBmaWxsPSIjMTAxOTFlIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8dGV4dCB4PSIxODYiIHk9Ii0xIiBmb250LXNpemU9IjkiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5NLjIgMjI4MDwvdGV4dD4KPHRleHQgeD0iMTg2IiB5PSI5IiBmb250LXNpemU9IjciIGZpbGw9IiM4MGU1ZmYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5QQ0llPC90ZXh0Pgo8Y2lyY2xlIGN4PSIyNzEiIGN5PSIwIiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIyNjkuNCIgeT0iLTAuMyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjMzMCIgY3k9IjAiIHI9IjUiIGZpbGw9IiMyZTMxMzUiIHN0cm9rZT0iIzg0Nzc2NiIvPgo8Y2lyY2xlIGN4PSIyOTIiIGN5PSIwIiByPSI5IiBmaWxsPSIjMDA4YWJkIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMjkyIiB5PSIzLjUiIGZvbnQtc2l6ZT0iMTAiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID4zPC90ZXh0Pgo8L2c+CjwvZz4KPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAyMDEpIj4KPGc+Cjx0aXRsZT5NLjIgc29ja2V0IDQ8L3RpdGxlPgo8cmVjdCB4PSI5MSIgeT0iLTIxIiB3aWR0aD0iMTYiIGhlaWdodD0iNDIiIGZpbGw9InVybCgjc3RlZWwpIiBzdHJva2U9IiM5OTkiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTE4IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTE0IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTEwIiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iLTYiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSItMiIgd2lkdGg9IjgiIGhlaWdodD0iMSIgZmlsbD0iIzE0MWEyMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iOTMiIHk9IjIiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSI2IiB3aWR0aD0iOCIgaGVpZ2h0PSIxIiBmaWxsPSIjMTQxYTIxIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSI5MyIgeT0iMTAiIHdpZHRoPSI4IiBoZWlnaHQ9IjEiIGZpbGw9IiMxNDFhMjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxyZWN0IHg9IjkzIiB5PSIxNCIgd2lkdGg9IjgiIGhlaWdodD0iMSIgZmlsbD0iIzE0MWEyMSIgc3Ryb2tlPSJub25lIiByeD0iMSIgLz4KPHJlY3QgeD0iMTA1IiB5PSItMTQiIHdpZHRoPSI4IiBoZWlnaHQ9IjI4IiBmaWxsPSIjZDdiMzYzIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8cmVjdCB4PSIxMTAiIHk9Ii0xNiIgd2lkdGg9IjE2MyIgaGVpZ2h0PSIzMiIgZmlsbD0idXJsKCNibHVlKSIgc3Ryb2tlPSIjMTg5OWM0IiByeD0iMiIgY2xhc3M9ImhpdCIvPgo8cmVjdCB4PSIxMTQiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNTAiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxODYiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIyMjIiIHk9Ii0xMiIgd2lkdGg9IjMyIiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTMxODFjIiBzdHJva2U9IiMzNDU2NjciIHJ4PSIxIiAvPgo8cmVjdCB4PSIxNDUiIHk9Ii0xMyIgd2lkdGg9IjgyIiBoZWlnaHQ9IjI2IiBmaWxsPSIjMTAxOTFlIiBzdHJva2U9Im5vbmUiIHJ4PSIxIiAvPgo8dGV4dCB4PSIxODYiIHk9Ii0xIiBmb250LXNpemU9IjkiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5NLjIgMjI4MDwvdGV4dD4KPHRleHQgeD0iMTg2IiB5PSI5IiBmb250LXNpemU9IjciIGZpbGw9IiM4MGU1ZmYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID5QQ0llPC90ZXh0Pgo8Y2lyY2xlIGN4PSIyNzEiIGN5PSIwIiByPSIyLjQiIGZpbGw9IiMxMDE0MTYiIHN0cm9rZT0iIzcxNzg3YiIvPgo8cmVjdCB4PSIyNjkuNCIgeT0iLTAuMyIgd2lkdGg9IjMuMiIgaGVpZ2h0PSIwLjYiIGZpbGw9IiNhOWFlYjEiIHN0cm9rZT0ibm9uZSIgcng9IjEiIC8+CjxjaXJjbGUgY3g9IjMzMCIgY3k9IjAiIHI9IjUiIGZpbGw9IiMyZTMxMzUiIHN0cm9rZT0iIzg0Nzc2NiIvPgo8Y2lyY2xlIGN4PSIyOTIiIGN5PSIwIiByPSI5IiBmaWxsPSIjMDA4YWJkIiBzdHJva2U9Im5vbmUiLz4KPHRleHQgeD0iMjkyIiB5PSIzLjUiIGZvbnQtc2l6ZT0iMTAiIGZpbGw9IiNlM2U3ZTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID40PC90ZXh0Pgo8L2c+CjwvZz4KPC9nPgo8dGV4dCB4PSI5NyIgeT0iMjgwIiBmb250LXNpemU9IjEwIiBmaWxsPSIjYzZjZGQwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iNjAwIiA+U29ja2V0IGVuZDwvdGV4dD4KPHRleHQgeD0iMjY2IiB5PSIyODAiIGZvbnQtc2l6ZT0iMTAiIGZpbGw9IiNjNmNkZDAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtd2VpZ2h0PSI2MDAiID4yMjgwIHNjcmV3IGVuZDwvdGV4dD4KPHBhdGggZD0iTTk3IDI2N1YyMzFNMjY2IDI2N1YyNTMiIHN0cm9rZT0iIzc1N2Y4OSIgc3Ryb2tlLWRhc2hhcnJheT0iMiAyIi8+CjwvZz4KPC9zdmc+Cg=="},{"kind":"case","name":"Unlisted case","id":"manual-case","size":[360,300],"mount":[27,26,305,244],"formFactors":["ATX","manual"],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzNjAgMzAwIj4KPHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjM1NiIgaGVpZ2h0PSIyOTYiIHJ4PSI4IiBmaWxsPSIjMTkyZDNiIiBzdHJva2U9IiM3OTkyYTQiIHN0cm9rZS1kYXNoYXJyYXk9IjYgNCIvPgo8L3N2Zz4K"},{"kind":"board","name":"Numbered positions","id":"manual-board","size":[305,244],"formFactor":"manual","connectors":[],"sockets":[{"id":"Bay-1","x":80,"y":38},{"id":"Bay-2","x":225,"y":38},{"id":"Bay-3","x":80,"y":94},{"id":"Bay-4","x":225,"y":94},{"id":"Bay-5","x":80,"y":150},{"id":"Bay-6","x":225,"y":150},{"id":"Bay-7","x":80,"y":206},{"id":"Bay-8","x":225,"y":206}],"image":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMDUgMjQ0Ij4KPHJlY3QgeD0iMiIgeT0iMiIgd2lkdGg9IjMwMSIgaGVpZ2h0PSIyNDAiIHJ4PSI4IiBmaWxsPSIjMTkyZDNiIiBzdHJva2U9IiM3OTkyYTQiIHN0cm9rZS1kYXNoYXJyYXk9IjYgNCIvPgo8cmVjdCB4PSIxNCIgeT0iMTYiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIyNiIgY3k9IjM4IiByPSIzIiBmaWxsPSIjYWVjNWNmIi8+CjxyZWN0IHg9IjE1OSIgeT0iMTYiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIxNzEiIGN5PSIzOCIgcj0iMyIgZmlsbD0iI2FlYzVjZiIvPgo8cmVjdCB4PSIxNCIgeT0iNzIiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIyNiIgY3k9Ijk0IiByPSIzIiBmaWxsPSIjYWVjNWNmIi8+CjxyZWN0IHg9IjE1OSIgeT0iNzIiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIxNzEiIGN5PSI5NCIgcj0iMyIgZmlsbD0iI2FlYzVjZiIvPgo8cmVjdCB4PSIxNCIgeT0iMTI4IiB3aWR0aD0iMTMyIiBoZWlnaHQ9IjQ0IiByeD0iNCIgZmlsbD0iIzMyNGM1ZSIgc3Ryb2tlPSIjNzg5NGE2Ii8+PGNpcmNsZSBjeD0iMjYiIGN5PSIxNTAiIHI9IjMiIGZpbGw9IiNhZWM1Y2YiLz4KPHJlY3QgeD0iMTU5IiB5PSIxMjgiIHdpZHRoPSIxMzIiIGhlaWdodD0iNDQiIHJ4PSI0IiBmaWxsPSIjMzI0YzVlIiBzdHJva2U9IiM3ODk0YTYiLz48Y2lyY2xlIGN4PSIxNzEiIGN5PSIxNTAiIHI9IjMiIGZpbGw9IiNhZWM1Y2YiLz4KPHJlY3QgeD0iMTQiIHk9IjE4NCIgd2lkdGg9IjEzMiIgaGVpZ2h0PSI0NCIgcng9IjQiIGZpbGw9IiMzMjRjNWUiIHN0cm9rZT0iIzc4OTRhNiIvPjxjaXJjbGUgY3g9IjI2IiBjeT0iMjA2IiByPSIzIiBmaWxsPSIjYWVjNWNmIi8+CjxyZWN0IHg9IjE1OSIgeT0iMTg0IiB3aWR0aD0iMTMyIiBoZWlnaHQ9IjQ0IiByeD0iNCIgZmlsbD0iIzMyNGM1ZSIgc3Ryb2tlPSIjNzg5NGE2Ii8+PGNpcmNsZSBjeD0iMTcxIiBjeT0iMjA2IiByPSIzIiBmaWxsPSIjYWVjNWNmIi8+Cjwvc3ZnPgo="}];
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
    try { return checkedAssignments(JSON.parse(GM_getValue(key,'{}')),slots); }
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
      return checkedAssignments(JSON.parse(GM_getValue(bindingKey(config),'{}')), slots);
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
    const panel = document.createElement('section');
    dialog.replaceChildren(close, panel);
    const diskSummary = samples.has('Disks') ?
      'Last Disks view: ' + samples.get('Disks').data.length + ' rows. Filters can hide drives.' : '';
    mount(panel, library, {...storage,hints,diskSummary}, showMonitor);
    dialog.showModal();
  }
  let page;
  function leave() {
    if (!page) return;
    page.events.abort();
    page.main.inert = page.inert;
    page.host.remove();
    launch.removeAttribute('aria-current');
    launch.style.boxShadow = '';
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
  };
  launch.onclick = () => {
    const root = active();
    if (!root) return;
    scan();
    if (page) return;
    const main = root.querySelector('mat-sidenav-content main');
    if (!main) return configure();
    const host = document.createElement('section');
    host.setAttribute('aria-label','Bayview');
    const events = new AbortController();
    page = {main,host,events,url:location.href,inert:main.inert};
    main.after(host);
    main.inert = true;
    launch.setAttribute('aria-current','page');
    launch.style.boxShadow = 'inset 4px 0 var(--primary, #00aadd)';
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
    },options);
    window.addEventListener('resize',sync,options);
    window.addEventListener('popstate',leave,options);
    host.addEventListener('keydown',event=>{ if (event.key === 'Escape') back(); },options);
    root.querySelector('mat-sidenav.mat-drawer-over.mat-drawer-opened')
      ?.closest('mat-sidenav-container')?.querySelector('.mat-drawer-backdrop.mat-drawer-shown')?.click();
  };
  document.body.append(dialog, launch);
  return {dialog,launch,leave,sync};
}

function scan() {
  const root = active();
  if (!root) {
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
  scan();
  setInterval(scan, 2000);
}

})();
