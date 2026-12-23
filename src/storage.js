const reads = {
  disks:['disk.query',[[],{extra:{pools:true}}]], pools:['pool.query',[]],
  boot:['boot.get_state',[]], temps:['disk.temperatures',[]], alerts:['alert.list',[]],
};
const machine = ['system.info',[]];

// Reads travel over the connection that TrueNAS already has open. Opening a second one with the page's
// token would sign the user out: TrueNAS destroys a token when a connection that used it closes.
let connection, asked = 0;
function shareConnection(page) {
  const socket = page.WebSocket?.prototype;
  if (!socket) return;
  const send = socket.send;
  socket.send = function (...data) {
    if (this.url === 'wss://' + location.host + '/api/current') connection = this;
    return send.apply(this,data);
  };
}

// Gives null without an answer. A rejection would fill the console, because TrueNAS logs each one.
function ask([method,params]) {
  return new Promise(resolve => {
    const socket = connection;
    if (socket?.readyState !== 1) return resolve(null);
    const id = 'bayview-' + ++asked;
    const late = setTimeout(() => done(null),8000);
    function done(value) {
      clearTimeout(late);
      socket.removeEventListener('message',hear);
      resolve(value);
    }
    function hear({data}) {
      if (typeof data !== 'string' || !data.includes(id)) return;
      const answer = JSON.parse(data);
      if (answer.id === id) done(answer.result ?? null);
    }
    socket.addEventListener('message',hear);
    socket.send(JSON.stringify({jsonrpc:'2.0',id,method,params}));
  });
}

// `once` is one more read. It follows the drives until it has an answer.
function watchDrives(answer, once) {
  let timer, stopped, found = null;
  async function read() {
    let result = null;
    try {
      const data = {};
      // One at a time: the page shares a limit on simultaneous calls.
      for (const key of Object.keys(reads)) {
        data[key] = await ask(reads[key]);
        if (stopped) return;
        if (!data.disks || key === 'pools' && !data.pools) throw new Error('No reading');
      }
      if (once) found ??= await ask(once);
      result = {drives:driveHealth(data),at:Date.now(),alerts:!!data.alerts,once:found};
    } catch { /* The panel shows that there is no reading. */ }
    if (stopped) return;
    answer(result);
    timer = setTimeout(read,result ? 10000 : 2000);
  }
  read();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

function storageMap(host, storage, configure) {
  const ui = host.attachShadow({mode:'closed'});
  ui.innerHTML = '<style>' + panelStyle + '</style><section aria-label="Drives in this NAS"><header><h2 role="status"></h2>' +
    '<small></small><button class="plain"></button></header><div class="view"></div></section>';
  const [title,seen,setup,view] = ['h2','header small','header button','.view'].map(s => ui.querySelector(s));
  setup.onclick = configure;
  let latest, failed = false, selected, side, message = '', drawn;

  function choose(key) {
    selected = key;
    side = key.match(/^(Rear|Front)-USB-/)?.[1] ?? side;
    message = '';
    render();
    ui.querySelector('.detail').focus({preventScroll:true});
    ui.querySelector('.detail').scrollIntoView({block:'nearest'});
  }
  // An empty port shows its number. A stick is seen from its end and is larger than its port.
  function portView(parent, panel, placed, pen) {
    const figure = node(parent,'figure',null,'ports');
    const [x,y,w,h] = panel.crop ?? [0,0,...panel.size];
    const [art,at] = surface(node(figure,'div',null,'scroll'),[w,h]);
    art.style.width = w * 1.3 + 'px';
    art.style.maxWidth = '100%';
    art.style.minWidth = w * .95 + 'px';
    placeImage(art,[w,h],panel,[-x,-y,...panel.size]);
    for (const s of panel.sockets) {
      const item = placed.find(p => p.socket === s.id);
      const button = driveButton(art,item,pen,item.state === 'empty' ? s.id.split('-').at(-1) : item.name);
      button.lastChild.remove();
      at(button,{x:s.x-x,y:s.y-y},panel.upright ? [...stickEnd].reverse() : stickEnd);
    }
    node(figure,'figcaption',panel.name + (panel.side === 'Rear' ? ', seen from behind' : ''));
  }

  function render() {
    const {config,chassis,board,cards,slots,bindings,cables,problem} = savedLayout(storage);
    const {placed,loose} = placeDrives({slots,bindings,occupied:config?.occupied,drives:latest?.drives ?? [],live:!!latest && !failed});
    const all = [...placed.filter(p => p.state !== 'empty'),...loose];
    const count = state => all.filter(d => d.state === state).length;
    const worst = ['bad','warn','unknown'].find(count) ?? 'ok';
    const n = count(worst);
    const text = !latest ? 'Waiting for TrueNAS' : failed ? 'No current reading' :
      !all.length ? 'No drives found' : worst === 'ok' ? 'All pool drives are healthy' :
      n + (n === 1 ? ' drive ' : ' drives ') + {bad:n === 1 ? 'has a problem' : 'have a problem',
        warn:n === 1 ? 'has a warning' : 'have a warning',unknown:n === 1 ? 'has no reading' : 'have no reading'}[worst];
    if (title.textContent !== text) title.textContent = text;
    title.className = latest && !failed && all.length ? worst : '';
    seen.textContent = readingNotes(latest,failed,problem).filter(Boolean).join(' ');
    setup.textContent = config ? 'Edit hardware' : 'Set up hardware';

    selected ??= (all.find(d => d.state === 'bad') ?? all.find(d => d.state === 'warn'))?.key;
    const facts = machineFacts(latest?.once);
    const next = JSON.stringify([config,placed,loose,cables,selected,side,message,facts]);
    if (next === drawn) return;
    drawn = next;
    const focused = ui.activeElement?.closest('[data-key]')?.dataset.key;
    const inDetail = ui.activeElement?.closest('.detail');
    const scroll = view.querySelector('.drive-list')?.scrollTop;
    view.replaceChildren();
    const map = node(view,'div',null,'map');
    const pen = {selected,choose};
    const sides = {side,toggle(name) {
      side = side === name ? null : name;
      render();
      ui.querySelector('.ports')?.scrollIntoView({block:'nearest'});
    }};

    if (config) {
      const inCase = !!(chassis.sockets?.length || chassis.panel);
      const own = (board.sockets.length || cards.length || board.panel || board.cpu || board.memorySlots) && board;
      const bases = [inCase && chassis,(!inCase || !chassis.mount) && own].filter(Boolean);
      // A front view is wide, so its board and cards go in a row below it.
      const rows = bases.length > 1 ? 2 : 1;
      const [first,parts = first] = Array.from({length:rows},() => node(map,'div',null,'parts'));
      const shares = bases.map((base,i) => mainDrawing(i ? parts : first,base,{chassis,board,cards,placed,dimms:config.dimms,cpu:latest?.once?.model},pen,sides).share);
      const share = shares.at(-1) ?? 0;
      const drawn = cards.filter(c => c.sockets.length).sort((a,b) => (a.kind === 'kvm') - (b.kind === 'kvm'));
      if (drawn.length) {
        const column = node(parts,'div',null,'cards');
        column.style.flex = '.85 1 0';
        for (const part of drawn) cardDrawing(column,part,placed,pen);
      }
      map.style.width = Math.max(rows > 1 ? shares[0] : 0,share + (drawn.length ? .85 : 0),.85) * 480 + 'px';
      const panel = [board.panel,chassis.panel].find(p => p?.side === side);
      if (panel) portView(map,panel,placed,pen);
      const info = node(map,'div',null,'machine');
      for (const [label,fact] of [['CPU',facts.cpu],['Memory',facts.memory]]) {
        if (fact.state !== 'found') continue;
        const line = node(info,'p');
        node(line,'b',label);
        node(line,'span',fact.text);
      }
      if (config.dimms) node(info,'small','Memory slots (manual) · ' + memorySummary(config.dimms));
    }
    for (const [items,text] of [
      [loose.filter(d => !d.usb),slots.some(id => !usbOnly(id)) ? 'Not placed. Select a free socket to say where a drive sits.' :
        'Set up your hardware to see where each drive sits.'],
      [loose.filter(d => d.usb),'USB devices' + (slots.some(usbOnly) ? '. Select the KVM or a USB port to say where a disk sits.' : '')]]) {
      if (!items.length) continue;
      const rest = node(map,'div');
      node(rest,'p',text);
      const row = node(rest,'div',null,'loose');
      for (const item of items) {
        const button = driveButton(row,item,pen);
        if (!item.usb) continue;
        button.classList.add('stick');
        button.insertAdjacentHTML('afterbegin',stickArt('right'));
      }
    }
    const sidebar = node(view,'div',null,'readings');
    const assigned = placed.filter(d => d.state !== 'empty');
    if (assigned.length) {
      const table = node(sidebar,'div',null,'drive-list');
      const heading = node(table,'div');
      for (const text of ['Drive','Size','Temp.']) node(heading,'span',text);
      for (const d of assigned) {
        const row = node(table,'button',null,d.state);
        row.dataset.key = 'reading ' + d.key;
        row.title = socketName(d.socket) + ' · ' + d.note;
        row.setAttribute('aria-label',[d.name,row.title,d.size,d.temp != null && d.temp + ' °C'].filter(Boolean).join(', '));
        row.setAttribute('aria-pressed',String(selected === d.key));
        row.onclick = () => choose(d.key);
        const warning = ['bad','warn'].includes(d.state) ? '⚠ ' : '';
        node(row,'span',warning + d.name);
        node(row,'span',d.size || '—');
        node(row,'span',d.temp == null ? '—' : d.temp + ' °C');
      }
      if (scroll) table.scrollTop = scroll;
    }
    details(sidebar,[...placed,...loose].find(d => d.key === selected),loose,config,slots,cables);
    const target = focused && [...view.querySelectorAll('[data-key]')].find(b => b.dataset.key === focused);
    (target || inDetail && view.querySelector('.detail'))?.focus({preventScroll:true});
  }

  function details(sidebar, item, loose, config, slots, cables) {
    const box = node(sidebar,'div',null,'detail');
    box.tabIndex = -1;
    if (message) node(box,'p',message).setAttribute('role','alert');
    if (!item) return void node(box,'p','Select a drive to see its readings.');
    function place(serial) {
      try {
        storage.assign(config,slots,item.socket,serial);
        message = '';
      } catch (error) { message = error.message; }
      render();
      ui.querySelector('.detail').focus({preventScroll:true});
    }
    if (item.state === 'empty') {
      const isKvm = item.socket === 'KVM';
      const isPort = usbOnly(item.socket) && !isKvm;
      const known = loose.filter(d => d.serial && !failed && (d.usb || !usbOnly(item.socket)));
      node(box,'h3',isKvm ? 'Which disk belongs to the KVM?' : 'Which ' + (isPort ? 'USB disk' : 'drive') + ' is in ' + socketName(item.socket) + '?');
      node(box,'p',isKvm ? known.length ? 'Select the USB disk that disappears when you turn off the virtual disk in the KVM.' :
        'There is no USB disk with a unique serial. Turn on the virtual disk in the KVM.' :
        isPort ? known.length ? 'Compare the model and size with the stick.' : 'There is no USB disk with a unique serial left to place.' :
        known.length ? 'Compare the serial with the label on the drive.' : 'There is no drive left to place.');
      const row = node(box,'div',null,'actions');
      for (const d of known) {
        const button = node(row,'button',[d.name,isPort && d.model,d.size,d.serial].filter(Boolean).join(', '),'plain');
        button.dataset.key = 'assign ' + d.serial;
        button.title = [d.model,d.size].filter(Boolean).join(', ');
        button.onclick = () => place(d.serial);
      }
      return;
    }
    const actions = readings(box,item,cables[item.serial]);
    if (item.socket) {
      const remove = node(actions,'button','Remove from ' + socketName(item.socket),'plain');
      remove.dataset.key = 'remove ' + item.key;
      remove.onclick = () => place(null);
    }
  }

  render();
  const stop = watchDrives(result => {
    failed = !result;
    if (result) latest = result;
    render();
  },machine);
  return {host,render,stop};
}
