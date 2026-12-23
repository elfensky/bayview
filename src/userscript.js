let controls, hints;
const active = () => {
  const root = document.querySelector('ix-root');
  return root && isSignedIn(root, location.pathname) ? root : null;
};

function saveLocal(key, value) {
  if (!active()) throw new Error('Signed out');
  GM_setValue(key, value);
}

// The cards are not in the key, so that another card keeps the drives elsewhere.
function recordKey(kind, {chassis,board}) {
  return kind + ':' + location.origin + ':' + JSON.stringify([chassis,board]);
}

function savedRecord(key) {
  const text = GM_getValue(key,'');
  if (!text) return;
  const record = JSON.parse(text);
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Damaged record');
  return record;
}

// Version 1 had the card with drives and its slot in the key. That record stays, for an older script.
function savedBindings(config) {
  const saved = savedRecord(recordKey('bindings',config));
  if (saved) return saved;
  const {chassis,board} = config;
  let now;
  try { now = JSON.parse(GM_getValue('layout:' + location.origin,'')); } catch { /* No layout, or a damaged one. */ }
  const isCarrier = c => find(library,'carrier',c.id), slots = find(library,'board',board)?.connectors ?? [];
  // The layout in use has the record that counts. Else the nearest one: with these cards, without a card, with a card elsewhere.
  const tries = now?.version === 1 && now.chassis === chassis && now.board === board ? [{id:now.carrier ?? null,slot:now.connector ?? null}] :
    [...config.cards.filter(isCarrier),{id:null,slot:null},...library.filter(isCarrier).flatMap(p => slots.map(s => ({id:p.id,slot:s.id})))];
  for (const {id:carrier,slot:connector} of tries) {
    const old = savedRecord('bindings:' + location.origin + ':' + JSON.stringify([chassis,board,carrier,connector]));
    if (old) return upgrade(library,{version:1,chassis,board,carrier,connector,assignments:old}).assignments;
  }
  return {};
}

// A record can have positions on a card that is not in this layout.
function within(record, ids, key = 0) {
  return Object.fromEntries(Object.entries(record).filter(entry => ids.includes(entry[key])));
}

function configurator() {
  const key = 'layout:' + location.origin;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Bayview');
  dialog.style.cssText = 'background:#202020;color:#eee;width:min(1080px,96vw);max-width:none;max-height:92vh;padding:8px 8px 0;border:1px solid #444';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close configurator';
  close.style.cssText = 'min-height:44px;background:#333;color:white;padding:8px;border:1px solid #666;margin:0 0 8px;cursor:pointer';
  close.onclick = () => { if (mayClose()) dialog.close(); };
  const storage = {
    get: () => GM_getValue(key, ''),
    // Without a list of positions, the answer also has the drives on cards that are not in the layout.
    assignments(config, slots) {
      if (!active()) throw new Error('Signed out');
      const record = savedBindings(config);
      return checkedAssignments(slots ? within(record,slots) : record,slots ?? Object.keys(record));
    },
    cables(config, ends) {
      if (!active()) throw new Error('Signed out');
      const record = savedRecord(recordKey('cables',config)) ?? {};
      return checkedCables(ends ? within(record,ends,1) : record,ends ?? Object.values(record));
    },
    assign(config, slots, slot, serial) {
      const bindings = storage.assignments(config,slots);
      if (serial && bindings[slot]) throw new Error('This socket already has a drive.');
      if (serial && Object.values(bindings).includes(serial)) throw new Error('This drive is already in another socket.');
      if (serial) checkedAssignments({...bindings,[slot]:serial},slots);
      const record = Object.fromEntries(Object.entries(savedBindings(config)).filter(([id,value]) => id !== slot && value !== serial));
      if (serial) record[slot] = serial;
      saveLocal(recordKey('bindings',config),JSON.stringify(record));
      // A cable goes to a drive in the case.
      if (serial && positions(find(library,'case',config.chassis)).includes(slot)) return;
      const key = recordKey('cables',config), moved = serial || bindings[slot];
      let cables;
      try { cables = savedRecord(key); } catch { /* A damaged record stays as it is. */ }
      if (!cables || !Object.hasOwn(cables,moved)) return;
      delete cables[moved];
      saveLocal(key,JSON.stringify(cables));
    },
    save(config, {drives,cables}) {
      if (!active()) throw new Error('Signed out');
      checkedAssignments(drives,Object.keys(drives));
      checkedCables(cables,Object.values(cables));
      // All at once, so that a failure cannot leave a new layout with old positions.
      GM_setValues({[recordKey('bindings',config)]:JSON.stringify(drives),[recordKey('cables',config)]:JSON.stringify(cables),[key]:JSON.stringify(config)});
    },
    restore(config, records) {
      const {chassis,board,cards} = hardware(library,config);
      checkedAssignments(records.drives,positions(chassis,board,...cards));
      checkedCables(records.cables,ports(board,cards));
      if (!active() || !confirm('Restore ' + Object.keys(records.drives).length + ' drive assignments on ' + location.host +
          '? This replaces the layout and all assignments for the imported hardware.')) return false;
      if (!active()) return false;
      storage.save(config,records);
      return true;
    },
  };
  let editor;
  const mayClose = () => !editor?.changed() || confirm('Close without saving your changes?');
  dialog.oncancel = event => { if (!mayClose()) event.preventDefault(); };
  function configure() {
    if (!active()) return;
    scan();
    const box = document.createElement('section');
    dialog.replaceChildren(close, box);
    editor = mount(box, library, {...storage,hints}, answer => watchDrives(answer,machine));
    dialog.showModal();
  }
  dialog.onclose = () => {
    editor?.stop();
    editor = undefined;
    panel?.render();
  };
  document.body.append(dialog);
  return {dialog,storage,configure,stop:() => editor?.stop()};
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
    controls?.stop();
    controls?.dialog.remove();
    controls = undefined;
    hints = undefined;
    return;
  }
  controls ??= configurator();
  pagePanel(root);
  if (/^\/ui\/dashboard\/?$/.test(location.pathname) && root.querySelectorAll) {
    hints = hardwareLabels(root);
  }
}

if (document.querySelector('ix-root')) {
  shareConnection(typeof unsafeWindow === 'undefined' ? globalThis : unsafeWindow);
  scan();
  setInterval(scan, 2000);
}
