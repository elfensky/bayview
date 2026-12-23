// The columns and rows of the grid are from TrueNAS: 540 x 400 px, and narrower on a phone.
const dashboardStyle = `
:host {margin:0;min-width:0}
section {display:flex;flex-direction:column;gap:10px;height:100%;padding:16px}
header {margin:0}
h2 {font-size:16px;line-height:1.35}
.view {flex:1;min-height:0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px}
.drawing {width:var(--wide);align-self:center}
.drawing .kvm-slot:not(:hover,:focus-visible,[aria-pressed=true]) {color:transparent}
.drawing .drive[aria-pressed=true] {outline-width:1px}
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
.mark:not(:hover,:focus-visible,[aria-pressed=true]) {color:transparent;background:transparent;border-color:transparent}
.mark.card {background:#14191c}
.mark.card:not(:hover,:focus-visible,[aria-pressed=true]) {border-color:var(--led,#8a9094);background:#14191c99}
.mark.card:is(.bad,.warn):not(:hover,:focus-visible,[aria-pressed=true]) {color:white}
.art .mark:not(.card):is(:hover,:focus-visible,[aria-pressed=true]) {z-index:1}

.mark.bad,.mark.warn {border-width:3px;font-weight:600}
.mark.tall {writing-mode:vertical-rl}
.mark:hover {filter:brightness(1.2)}
.art .mark:focus-visible,.mark[aria-pressed=true] {outline:2px solid #fff;outline-offset:-2px}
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
.tabs {display:flex;flex-wrap:wrap;gap:4px;max-width:100%}
footer .plain {min-height:28px;padding:3px 10px;font-size:13px}
.tabs .plain[aria-pressed=true] {background:var(--fg1,#fff);color:var(--bg2,#282828)}
@media(max-width:600px) {
  :host {grid-row:span 2}
  .view {grid-template:auto minmax(0,1fr)/minmax(0,1fr)}
  .drawing {width:min(100%,var(--wide) * 1.5);justify-self:center}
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
    const {config,chassis,board,cards,slots,bindings,cables,problem} = savedLayout(storage);
    const live = !!latest && !failed;
    const {placed,loose} = placeDrives({slots,bindings,occupied:config?.occupied,drives:latest?.drives ?? [],live});
    const all = [...placed,...loose];
    const wrong = faults(all);
    const drives = live ? driveFact(placed,loose) : {state:'unknown',text:'No reading'};
    const facts = machineFacts(latest?.once);
    if (config?.dimms) facts.memory.slots = 'Manual · ' + memorySummary(config.dimms);
    const text = !latest ? 'Waiting for TrueNAS' : failed ? 'No current reading' : 'Drives: ' + drives.text;
    if (title.textContent !== text) title.textContent = text;
    title.className = drives.state;
    const [trouble,time,limits] = readingNotes(latest,failed,problem);
    seen.textContent = time || '';
    setup.textContent = config ? 'Edit hardware' : 'Set up hardware';

    const keys = [...all.map(d => d.key),...Object.keys(machineParts),...cards.map(c => 'card:' + c.slot)];
    if (!keys.includes(chosen)) chosen = undefined;
    const selected = chosen ?? wrong[0]?.key;
    const next = JSON.stringify([config,placed,loose,cables,facts,selected,chosen,tab,trouble,limits]);
    if (next === drawn) return;
    drawn = next;
    const place = element => element && element.dataset.key + ' ' + element.dataset.row;
    const focused = place(ui.activeElement?.closest('[data-key]'));
    const [inDetail,onLink] = ['.detail','a'].map(s => ui.activeElement?.closest(s));
    const scrolled = view.querySelector('.facts')?.scrollTop;
    view.replaceChildren();
    tabs.replaceChildren();

    // The KVM has a row and a place of its own.
    const others = cards.filter(c => c.kind !== 'kvm').map(card => {
      const items = placed.filter(p => card.sockets.some(s => s.id === p.socket));
      const twin = cards.some(c => c !== card && c.short === card.short);
      return {card,key:'card:' + card.slot,items,name:card.short + (twin ? ' ' + card.slot : ''),
        fact:!card.sockets.length ? {state:'empty',text:card.title} : items.some(p => p.state !== 'empty') ? driveFact(items,[]) : {state:'empty',text:'No drives placed'}};
    });
    const kvm = cards.find(c => c.kind === 'kvm');
    const disk = placed.find(p => p.socket === 'KVM');
    if (config) drawing();
    const list = node(view,'div',null,'facts');
    // A list or details of the same part keep their place.
    const same = shownPart === chosen;
    shownPart = chosen;
    if (chosen) details(list,all.find(d => d.key === chosen),facts,others,cables);
    else {
      if (wrong.length) {
        const box = node(list,'div',null,'faults');
        for (const d of wrong) row(box,d.key,{state:d.state,text:d.note},d.name + (d.socket ? ' in ' + socketName(d.socket) : ''));
      }
      if (live) for (const d of loose) if (d.state === 'unknown') row(list,d.key,{state:d.state,text:d.note},d.name);
      for (const {card,key,fact,name} of others) if (card.sockets.length) row(list,key,fact,name);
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
      const inMain = placed.filter(p => p !== disk && !others.some(o => o.items.includes(p)));
      // A front view does not show the board, so a board with drives has its own drawing.
      const apart = !chassis.mount && !!(board.sockets.length || board.cpu || board.memorySlots);
      const onBoardOnly = p => apart && board.sockets.some(s => s.id === p.socket);
      const parts = [['Case',chassis,inMain.filter(p => !onBoardOnly(p))],['Board',apart && board,inMain.filter(onBoardOnly)],
        ...others.map(o => [o.name,o.items.length && o.card,o.items,o.key]),['KVM',kvm,[disk]]].filter(([,part]) => part);
      const [shown,part] = parts.find(([name]) => name === tab) ??
        parts.findLast(([name,,items,key]) => name === 'Case' || key && key === selected || items.some(d => d.key === selected));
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
      const frame = node(view,'div',null,'drawing ' + (part === chassis ? 'case' : part === board ? 'board' : 'card'));
      let ratio = part.size[0] / part.size[1];
      if (part === chassis || part === board) {
        const {size,art,put} = mainDrawing(frame,part,{chassis,board,cards,placed},pen);
        ratio = size[0] / size[1];
        const drive = art.querySelector('.drive');
        for (const {key,x,y,w,h} of part === board || chassis.mount ? marks(part === chassis && chassis,board,cards) : []) {
          const other = others.find(o => o.key === key);
          const {state,text,note} = other ? other.fact : facts[machineParts[key][1]];
          const name = other ? other.card.short : machineParts[key][0];
          const button = document.createElement('button');
          button.className = 'mark ' + state + (h > w ? ' tall' : '') + (other ? ' card' : '');
          button.textContent = (signs[state] ?? '') + name;
          button.dataset.key = key;
          button.setAttribute('aria-pressed',String(selected === key));
          button.title = [other?.name ?? name,key === 'part:cpu' && board.socket,text,note].filter(Boolean).join(', ');
          button.setAttribute('aria-label',button.title);
          put(button,{x,y},[w,h]);
          button.onclick = () => choose(key);
          art.insertBefore(button,drive);
        }
        if ((part === board || chassis.mount) && config.dimms) {
          boardDetails(art,{...board,cpu:null},part === chassis && chassis,put,{dimms:config.dimms,slots:false});
        }
      } else cardDrawing(frame,part,placed,pen);
      // Room for a title of two lines above the drawing.
      frame.style.setProperty('--wide',Math.min(300,268 * ratio) + 'px');
    }
  }

  function details(parent, item, facts, others, cables) {
    const key = chosen;
    const box = node(parent,'div',null,'detail');
    box.tabIndex = -1;
    node(box,'button','Back to overview','back').onclick = () => choose(key);
    if (item && item.state !== 'empty') return void readings(box,item,cables[item.serial]);
    if (item) {
      node(box,'h3',socketName(item.socket));
      node(box,'p',item.note === 'Empty' ? 'No drive is assigned to this socket.' : 'This socket is in use, but Bayview does not know the drive.');
      return void reportLink(node(box,'div',null,'actions'),'Open Storage to place a drive','/ui/storage');
    }
    const other = others.find(o => o.key === key);
    if (other) {
      node(box,'h3',other.card.title + ' in ' + other.card.slot);
      return void node(box,'p',other.card.sockets.length ? other.fact.text : 'Bayview has no reading for this card.');
    }
    const [name,fact] = machineParts[key];
    node(box,'h3',name);
    for (const line of [facts[fact].text,facts[fact].slots,facts[fact].note]) if (line) node(box,'p',line);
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
