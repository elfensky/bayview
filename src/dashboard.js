const dashboardStyle = `
.found {--led:var(--unused)}
.map {width:auto;flex:0 1 auto}
figure:first-child .drive {line-height:1}
figure:first-child .drive small {display:none}
.facts {flex:1 1 220px;min-width:0;display:grid;gap:4px;align-content:start}
.faults {display:grid;gap:4px;margin-bottom:8px}
.row {display:grid;grid-template-columns:11px minmax(0,1fr);gap:0 11px;align-items:center;width:100%;min-height:44px;padding:6px 10px;
  border:0;border-radius:3px;background:transparent;text-align:left;line-height:1.35}
button.row {cursor:pointer}
button.row:hover {background:#8882}
.row::before {content:'';width:11px;height:11px;border-radius:50%;background:var(--led,#8a9094)}
.row b {font-size:14px;font-weight:500}
.row span,.row small {grid-column:2;font-size:13px;opacity:.8;overflow-wrap:anywhere}
.faults .row {background:color-mix(in srgb,var(--led) 22%,transparent)}
.faults .row::before {content:'⚠';width:auto;height:auto;border-radius:0;background:none;line-height:1}
.mark {position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;padding:0;overflow:hidden;border-radius:3px;cursor:pointer;
  border:1.5px solid var(--led,#8a9094);background:color-mix(in srgb,var(--led,#8a9094) 20%,#14191c);color:#fff;
  font-size:clamp(9px,3cqw,12px);line-height:1.1;white-space:nowrap}
.mark.card {background:#14191c}
.mark.bad,.mark.warn {border-width:3px;font-weight:600}
.mark.tall {writing-mode:vertical-rl}
.mark:hover {filter:brightness(1.2)}
.art .mark:focus-visible,.mark[aria-pressed=true],.row[aria-pressed=true] {outline:2px solid var(--fg1,#fff);outline-offset:2px}
.art .mark:focus-visible,.mark[aria-pressed=true] {outline-color:#fff}
.cards figure {width:auto!important}
@container(max-width:640px) {.map {width:100%!important}}
`;

// The drawing of the case has no room for words, so each state has a sign besides its colour.
const signs = {bad:'⚠ ',warn:'⚠ ',unknown:'? ',unused:'– ',away:'– '};
const machineParts = {'part:memory':['Memory','memory'],'part:cpu':['CPU','cpu']};

function dashboardMap(host, storage, configure) {
  const ui = host.attachShadow({mode:'closed'});
  ui.innerHTML = '<style>' + panelStyle + dashboardStyle + '</style><section aria-label="Hardware in this NAS"><header><h2 role="status"></h2>' +
    '<small></small><button class="plain"></button></header><div class="view"></div></section>';
  const [title,seen,setup,view] = ['h2','header small','header button','.view'].map(s => ui.querySelector(s));
  setup.onclick = configure;
  let latest, failed = false, chosen, drawn;

  // A second press closes the details, or gives the choice back to the worst fault.
  function choose(key) {
    chosen = chosen === key ? undefined : key;
    render();
    const box = ui.querySelector('.detail');
    box?.focus({preventScroll:true});
    box?.scrollIntoView({block:'nearest'});
  }
  function row(parent, key, selected, {state,text,note}, name) {
    const line = node(parent,key ? 'button' : 'div',null,'row ' + state);
    if (key) {
      line.dataset.key = key;
      line.dataset.row = parent.className;
      line.setAttribute('aria-pressed',String(selected === key));
      line.onclick = () => choose(key);
    }
    node(line,'b',name);
    node(line,'span',text);
    if (note) node(line,'small',note);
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
    seen.textContent = readingNote(latest,failed,problem);
    setup.textContent = config ? 'Edit hardware' : 'Set up hardware';

    const keys = [...all.map(d => d.key),...Object.keys(machineParts),card && 'part:card'];
    if (!keys.includes(chosen)) chosen = undefined;
    const selected = chosen ?? wrong[0]?.key;
    const next = JSON.stringify([config,placed,loose,facts,drives,selected]);
    if (next === drawn) return;
    drawn = next;
    const place = element => element && element.dataset.key + ' ' + element.dataset.row;
    const focused = place(ui.activeElement?.closest('[data-key]'));
    const [inDetail,onLink] = ['.detail','a'].map(s => ui.activeElement?.closest(s));
    view.replaceChildren();

    const onCard = placed.filter(p => card?.sockets.some(s => s.id === p.socket));
    const cardFact = onCard.some(p => p.state !== 'empty') ? driveFact(onCard,[]) : {state:'empty',text:'No drives placed'};
    if (config) {
      const map = node(view,'div',null,'map');
      const parts = node(map,'div',null,'parts');
      const pen = {selected,choose,signs};
      const {share,art,put} = mainDrawing(parts,chassis,{config,chassis,board,kvm,placed},pen);
      const side = selected === 'KVM' ? kvm : (selected === 'part:card' || onCard.some(p => p.key === selected)) && card;
      const ratio = side ? side.size[0] / side.size[1] : 0;
      if (side) {
        const cards = node(parts,'div',null,'cards');
        cards.style.flex = ratio + ' 1 0';
        cardDrawing(cards,side,config,placed,pen);
      }
      map.style.width = (share + ratio) * 300 + 'px';
      const drive = art.querySelector('.drive');
      for (const {key,x,y,w,h} of marks(chassis,board,config.connector)) {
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
    }
    const list = node(view,'div',null,'facts');
    if (wrong.length) {
      const box = node(list,'div',null,'faults');
      for (const d of wrong) row(box,d.key,selected,{state:d.state,text:d.note},d.name + (d.socket ? ' in ' + d.socket : ''));
    }
    row(list,null,selected,drives,'Drives');
    if (card) row(list,'part:card',selected,cardFact,'Card');
    const disk = placed.find(p => p.socket === 'KVM');
    if (disk) row(list,'KVM',selected,{state:disk.state,text:{empty:'No disk assigned',away:'Virtual disk not connected',
      unused:'Virtual disk connected'}[disk.state] ?? disk.note},'KVM');
    for (const [key,[name,fact]] of Object.entries(machineParts)) row(list,key,selected,facts[fact],name);
    if (selected) details(selected,all.find(d => d.key === selected),facts,config,card,cardFact);
    [...view.querySelectorAll('[data-key]')].find(b => place(b) === focused)?.focus({preventScroll:true});
    const box = inDetail && ui.querySelector('.detail');
    (onLink && box?.querySelector('a') || box)?.focus({preventScroll:true});
  }

  function details(key, item, facts, config, card, cardFact) {
    const box = node(view,'div',null,'detail');
    box.tabIndex = -1;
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
