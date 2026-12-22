export function validId(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,80}$/.test(id);
}

function find(library, kind, id) {
  return library.find(p => p.kind === kind && p.id === id);
}

export function positions(...parts) {
  return parts.flatMap(p => [...p?.sockets ?? [],...p?.panel?.sockets ?? []]).map(s => s.id);
}

export function usbOnly(id) {
  return id === 'KVM' || id.includes('-USB-');
}

// Ports above each other have the same place in the main drawing. Their sticks move next to each other.
export function spread(places, step, end) {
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
export function seat({mount:[x,y,w],turned}, [width,height]) {
  return turned ? [x,y,height,width] : [x + w - width,y,width,height];
}
export function onBoard(chassis, size, s) {
  const [x,y] = seat(chassis,size);
  return chassis.turned ? {x:x + s.y, y:y + size[0] - s.x} : {x:x + s.x, y:y + s.y};
}

// Where memory, processor and card sit in a drawing of the case, or of the board alone. The card strip shows the slot, not the size of the card.
export function marks(chassis, board, connector) {
  const slot = board.connectors.find(c => c.id === connector);
  const parts = [...(board.memory ?? []).map(r => ['part:memory',r]),...(board.cpu ? [['part:cpu',board.cpu]] : []),
    ...(slot ? [['part:card',[slot.x-10,0,20,board.size[1]]]] : [])];
  return parts.map(([key,[x,y,w,h]]) => {
    const [a,b] = [{x,y},{x:x+w,y:y+h}].map(p => chassis ? onBoard(chassis,board.size,p) : p);
    return {key,x:(a.x+b.x)/2,y:(a.y+b.y)/2,w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};
  });
}

export function configuration(library, input) {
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

export function matchPart(library, kind, labels = []) {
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
    const fits = byKind('board').filter(p => !chassis || chassis.formFactors.includes(p.formFactor));
    // A complete machine has one board of its own, so there is nothing to choose.
    options('board', fits, fits.length === 1 ? fits[0].id : data.board, 'Choose motherboard');
    const board = find(library,'board',fields.board.value);
    options('carrier',byKind('carrier').filter(p => !board || board.connectors.some(c => c.lanes >= p.lanes)),
      data.carrier, 'No card');
    const card = find(library,'carrier',fields.carrier.value);
    // The same slot name on another board is another slot.
    const slots = board?.id === data.board ? data : {};
    fields.connector.parentElement.hidden = !card;
    options('connector',card && board ? board.connectors.filter(s => s.lanes >= card.lanes) : [],
      slots.connector, 'Choose physical slot');
    options('kvm',byKind('kvm').filter(p => !board || board.connectors.some(c => c.lanes >= p.lanes)), data.kvm, 'No KVM card');
    const kvm = find(library,'kvm',fields.kvm.value);
    fields.kvmSlot.parentElement.hidden = !kvm;
    options('kvmSlot',kvm && board ? board.connectors.filter(s => s.lanes >= kvm.lanes && s.id !== fields.connector.value) : [],
      slots.kvmSlot, 'Choose physical slot');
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

export function mount(root, library, storage, monitor) {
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
  function marker(slot, text, id, name, upright) {
    const el = document.createElement('button');
    el.textContent = text;
    if (upright) Object.assign(el.style, {writingMode:'vertical-rl',padding:'6px 1px'});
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
  // The name follows the long side of an upright drive. Else the names in a row of trays cover each other.
  const pin = (s,at,[w,h] = [1,1]) => marker(at, s.id.replace('_32G','').replace(/^.+-USB-/,''), s.id, undefined, h > 2*w);
  base.sockets?.forEach(s => pin(s,s,s.drive ?? base.drive));
  if (mounted) board?.sockets.forEach(s => {
    const drive = s.drive ?? board.drive;
    pin(s,place(s),chassis.turned ? [drive[1],drive[0]] : drive);
  });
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
