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
