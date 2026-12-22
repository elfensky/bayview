const samples = new Map();
const staleAfter = 5 * 60 * 1000;
let current, refresh, controls;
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
  slot.append(...slots.map(id => new Option(id,id)));
  container.replaceChildren(slot,' ',drive,' ',bind,' ',clear,status,details);

  function assignments() {
    try { return JSON.parse(GM_getValue(key,'{}')); }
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
    bind.disabled = !bindings || !drive.value || !!bindings[slot.value];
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
    if (lines.length === 1) lines.push('Visit Storage → Disks. Verify the physical label before assignment.');
    lines.push('\nPartial views only. A filter or collapsed row can hide a healthy drive.');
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
    if (!bindings || !active()) return;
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
      saveLocal(key,JSON.stringify(bindings));
      status.textContent = ' Saved locally.';
    } catch { status.textContent = ' Storage unavailable.'; }
    update();
  }
  bind.onclick = () => { if (drive.value) change(drive.value); };
  clear.onclick = () => change(null);
  slot.onchange = drive.onchange = refresh = update;
  update();
}

const bayIcon = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' +
  '<rect x="2.5" y="3.5" width="19" height="17" rx="2"/><path d="M3 12h18M6 8h6m-6 8h6"/>' +
  '<path d="M17.5 8h.1m-.1 8h.1" stroke-width="2.6"/></svg>';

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
  if (button.className === mode) return;
  button.className = mode;
  button.innerHTML = compact ? bayIcon : bayIcon + '<span>Bayview</span>';
  button.style.cssText = 'display:flex;align-items:center;gap:16px;width:100%;height:48px;box-sizing:border-box;' +
    'border:0;border-radius:4px;cursor:pointer;background:transparent;color:inherit;font:inherit;text-align:left;' +
    (compact ? 'justify-content:center;padding:0' : 'padding:0 16px');
}

function launcher() {
  const key = 'layout:' + location.origin;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Bayview');
  dialog.style.cssText = 'background:#202020;color:#eee;width:min(820px,94vw);max-height:90vh;padding:8px;border:1px solid #444';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close map';
  close.style.cssText = 'background:#333;color:white;padding:8px;border:1px solid #666;margin:0 0 8px;cursor:pointer';
  close.onclick = () => dialog.close();
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.title = 'Bayview';
  launch.setAttribute('aria-label','Bayview');
  launch.setAttribute('aria-haspopup','dialog');
  launch.onmouseenter = () => {
    if (launch.className !== 'bayview-floating') launch.style.background = 'var(--hover-bg, #8883)';
  };
  launch.onmouseleave = () => {
    if (launch.className !== 'bayview-floating') launch.style.background = 'transparent';
  };
  launch.onclick = () => {
    if (!active()) return;
    scan();
    const panel = document.createElement('section');
    dialog.replaceChildren(close, panel);
    mount(panel, library, {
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
    }, showMonitor);
    dialog.showModal();
  };
  document.body.append(dialog, launch);
  return {dialog,launch};
}

function scan() {
  const root = active();
  current = undefined;
  if (!root) {
    controls?.dialog.remove();
    controls?.launch.remove();
    controls = refresh = undefined;
    samples.clear();
    return;
  }
  controls ??= launcher();
  placeLauncher(root, controls.launch);
  const page = readPage(root, location.pathname);
  if (page) {
    const [source,data] = page;
    current = source;
    samples.set(source,observe(samples.get(source),data,Date.now()));
  }
  if (controls.dialog.open) refresh?.();
}

if (document.querySelector('ix-root')) {
  scan();
  setInterval(scan, 2000);
}
