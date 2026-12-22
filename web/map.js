export function validId(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,80}$/.test(id);
}

function find(library, kind, id) {
  return library.find(p => p.kind === kind && p.id === id);
}

function positions(board, card) {
  return [...board.sockets, ...(card?.sockets ?? [])].map(s => s.id);
}

export function configuration(library, input) {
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

const css = `
:host {display:block;color:#ddd;background:#202020;font:14px/1.45 system-ui;color-scheme:dark}
* {box-sizing:border-box}
section {padding:16px;border:1px solid #444}
header,footer,.tabs,.parts {display:flex;gap:10px;align-items:center;flex-wrap:wrap}
header {justify-content:space-between;margin-bottom:12px}
h2 {font-size:21px;margin:0}
label {display:grid;gap:4px;font-size:12px;color:#ccc}
.parts label {flex:1;min-width:135px}
button,select {font:inherit;color:#eee;background:#363636;border:1px solid #646464;padding:8px;border-radius:3px;cursor:pointer;max-width:100%}
button:hover,select:hover {border-color:#6ed4ff}
button[aria-pressed=true],.primary {background:#006b91;border-color:#00aeec}
.tabs {border-bottom:1px solid #444;padding:14px 0}
.tabs label {display:flex;margin-left:auto;align-items:center}
figure {position:relative;margin:16px auto;width:100%;max-width:540px}
img {position:absolute;display:block}
.dim img {filter:brightness(.48)}
figure button {position:absolute;transform:translate(-50%,-50%);border-radius:16px;padding:4px 7px;font-size:12px;white-space:nowrap;box-shadow:0 1px 5px #000;background:#181818}
figure button[aria-pressed=true] {border-color:#82e0ff}
footer {border-top:1px solid #444;padding-top:12px}
footer label {display:flex;align-items:center;font-size:14px}
p {color:#ccc;margin:10px 0}
output {color:#82dcff}
@media (max-width:480px) {
  .parts label {flex:1 1 100%;min-width:0;grid-template-columns:minmax(0,1fr)}
  select {display:block;width:100%;margin-bottom:6px}
}
@media (max-width:350px) {
  figure button {padding-block:2px}
}
`;

export function mount(root, library, storage, monitor) {
  const ui = root.attachShadow({ mode: monitor ? 'closed' : 'open' });
  ui.innerHTML = '<style>' + css + '</style><section>' +
    '<header><h2>Bayview</h2><span>Manual layout</span></header>' +
    '<div class="parts"></div><div class="tabs"></div><figure></figure>' +
    '<p>Select a socket to mark it occupied. Blue indicates your selection. No live drive data.</p>' +
    '<footer><button class="primary">Download JSON</button><button>Import JSON</button>' +
    '<input type="file" accept=".json" hidden><output aria-live="polite"></output></footer></section>';
  const get = selector => ui.querySelector(selector);
  const observations = document.createElement('div');
  const include = document.createElement('input');
  if (monitor) {
    get('p').textContent = 'Blue marks manual occupancy. Drive assignments are separate. Keep backups with serials private.';
    get('footer').before(observations);
    include.type = 'checkbox';
    include.autocomplete = 'off';
    const label = document.createElement('label');
    label.append(include, 'Include serials (plain text)');
    get('footer').prepend(label);
  }
  const fields = {};
  for (const [key, title] of Object.entries({chassis:'Case',board:'Board',carrier:'Expansion card',connector:'PCIe slot'})) {
    const label = document.createElement('label');
    label.textContent = title;
    const field = document.createElement('select');
    fields[key] = field;
    label.append(field);
    get('.parts').append(label);
  }
  function options(field, list, selected) {
    field.replaceChildren(...list.map(p => new Option(p.name || p.id, p.id)));
    if (list.some(p => p.id === selected)) field.value = selected;
    field.disabled = !list.length;
  }
  let occupied = new Set();
  let view = 'Case';
  const byKind = kind => library.filter(p => p.kind === kind);
  const state = () => configuration(library, {
    version: 1, chassis: fields.chassis.value, board: fields.board.value,
    carrier: fields.carrier.value || null, connector: fields.connector.value || null,
    occupied: [...occupied],
  });
  function populate(saved = {}) {
    include.checked = false;
    options(fields.chassis, byKind('case'), saved.chassis);
    const chassis = find(library, 'case', fields.chassis.value);
    options(fields.board, byKind('board').filter(p => chassis.formFactors.includes(p.formFactor)), saved.board);
    const board = find(library, 'board', fields.board.value);
    const cards = byKind('carrier').filter(p => board.connectors.some(c => c.lanes >= p.lanes));
    options(fields.carrier, [...cards, {id:'', name:'None'}], saved.carrier === null ? '' : saved.carrier);
    const card = find(library, 'carrier', fields.carrier.value);
    options(fields.connector, card ? board.connectors.filter(s => s.lanes >= card.lanes) : [], saved.connector);
    occupied = new Set(saved.occupied ?? []);
    if (!card && view === 'Card') view = 'Case';
    monitor?.(observations, state(), positions(board, card));
    render();
  }

  function render() {
    const config = state();
    const board = find(library, 'board', config.board);
    const chassis = find(library, 'case', config.chassis);
    const card = find(library, 'carrier', config.carrier);
    const tabs = get('.tabs');
    const focus = tabs.querySelector('input')?.checked ?? true;
    tabs.replaceChildren();
    for (const name of card ? ['Case','Board','Card'] : ['Case','Board']) {
      const button = document.createElement('button');
      button.textContent = name;
      button.setAttribute('aria-pressed', String(view === name));
      button.onclick = () => { view = name; render(); };
      tabs.append(button);
    }
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = focus;
    label.append(input, 'Focus');
    tabs.append(label);
    const figure = get('figure');
    figure.replaceChildren();
    input.onchange = () => figure.classList.toggle('dim', input.checked);
    input.onchange();
    draw(figure, view, chassis, board, card, config, id => {
      if (id === null) { view = 'Card'; render(); return; }
      if (!occupied.delete(id)) occupied.add(id);
      save();
      return occupied.has(id);
    });
  }

  function save() {
    get('footer output').textContent = 'Layout updated';
    if (!storage) return;
    try {
      storage.set(JSON.stringify(state()));
      get('footer output').textContent = 'Saved for this NAS';
    } catch { get('footer output').textContent = 'Storage unavailable. Download a copy.'; }
  }
  get('.parts').onchange = e => {
    const values = Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.value]));
    const retained = e.target === fields.connector ? [...occupied] :
      e.target === fields.carrier ? [...occupied].filter(id => find(library,'board',values.board).sockets.some(s => s.id === id)) : [];
    populate({...values, carrier: values.carrier || null, occupied: retained});
    save();
  };
  const [download, open] = ui.querySelectorAll('footer button');
  const file = get('footer input[type=file]');
  const message = get('footer output');
  const sockets = config => positions(find(library,'board',config.board), find(library,'carrier',config.carrier));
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
        populate(layout);
        message.textContent = 'Layout and assignments restored. Verify the drives on Disks.';
        return;
      }
      populate(layout);
      save();
    } catch { get('footer output').textContent = 'Invalid layout or missing hardware. Check your script version.'; }
  };
  try {
    const saved = storage?.get();
    populate(saved ? configuration(library, JSON.parse(saved)) : {});
  } catch {
    populate();
    get('footer output').textContent = 'Could not load a saved map. Showing defaults.';
  }
}

function draw(figure, view, chassis, board, card, config, select) {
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
  if (view === 'Case') image(board,chassis.mount);
  const [x,y,w,h] = view === 'Case' ? chassis.mount : [0,0,width,height];
  function marker(slot, text, id) {
    const el = document.createElement('button');
    el.textContent = text;
    el.style.left = percent(x+slot.x*w/(view === 'Case' ? board : base).size[0],width);
    el.style.top = percent(y+slot.y*h/(view === 'Case' ? board : base).size[1],height);
    if (id !== null) el.setAttribute('aria-pressed', String(config.occupied.includes(id)));
    el.onclick = () => {
      const pressed = select(id);
      if (id !== null) el.setAttribute('aria-pressed', String(pressed));
    };
    figure.append(el);
  }
  const component = view === 'Card' ? card : board;
  component.sockets.forEach(s => marker(s, s.id.replace('_32G',''), s.id));
  if (card && view !== 'Card') {
    const connector = board.connectors.find(c => c.id === config.connector);
    marker({x:connector.x,y:board.size[1]*0.1}, 'Card ›', null);
  }
}
