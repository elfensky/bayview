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
