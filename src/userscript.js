const samples = new Map();
const vdevSamples = new Map();
const staleAfter = 5 * 60 * 1000;
let current, controls, hints;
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
  dialog.style.cssText = 'background:#202020;color:#eee;width:min(1080px,96vw);max-width:none;max-height:92vh;padding:8px 8px 0;border:1px solid #444';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close configurator';
  close.style.cssText = 'min-height:44px;background:#333;color:white;padding:8px;border:1px solid #666;margin:0 0 8px;cursor:pointer';
  close.onclick = () => { if (mayClose()) dialog.close(); };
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
    editor?.stop();
    editor = undefined;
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
  return {dialog,launch,leave,sync,storage,configure,stop:() => editor?.stop()};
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
    controls?.stop();
    controls?.dialog.remove();
    controls?.launch.remove();
    controls = undefined;
    samples.clear();
    vdevSamples.clear();
    hints = undefined;
    return;
  }
  controls ??= launcher();
  placeLauncher(root, controls.launch);
  pagePanel(root);
  if (controls.sync()) return;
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
}

if (document.querySelector('ix-root')) {
  shareConnection(typeof unsafeWindow === 'undefined' ? globalThis : unsafeWindow);
  scan();
  setInterval(scan, 2000);
}
