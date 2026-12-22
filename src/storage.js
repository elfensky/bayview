const reads = {
  disks:['disk.query',[[],{extra:{pools:true}}]], pools:['pool.query',[]],
  boot:['boot.get_state',[]], temps:['disk.temperatures',[]], alerts:['alert.list',[]],
};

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

function watchDrives(answer) {
  let timer, stopped;
  async function read() {
    let result = null;
    try {
      const data = {};
      // One at a time: the page shares a limit on simultaneous calls.
      for (const key of Object.keys(reads)) {
        data[key] = await ask(reads[key]);
        if (!data.disks || key === 'pools' && !data.pools) throw new Error('No reading');
      }
      result = {drives:driveHealth(data),at:Date.now(),alerts:!!data.alerts};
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

const storageStyle = `
:host {display:block;margin-bottom:30px;container-type:inline-size;color:var(--fg1,#fff);
  --ok:var(--green,#71bf44);--warn:var(--orange,#e68d37);--bad:var(--red,#ce2929);--unused:var(--blue,#0095d5)}
* {box-sizing:border-box}
section {background:var(--bg2,#282828);padding:20px 24px 24px}
header {display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 16px;margin-bottom:20px}
h2,h3,p,dl,dd,figure {margin:0}
h2 {font-size:20px;font-weight:500}
h2::before {content:'';display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:11px;background:var(--led,#8a9094)}
h3 {font-size:16px;font-weight:500}
header small {flex:1;font-variant-numeric:tabular-nums}
small,p,dt,figcaption {font-size:13px;opacity:.8}
button,a {font:inherit;color:inherit}
.plain {display:inline-block;min-height:36px;padding:7px 14px;border:1px solid var(--lines,#8886);border-radius:3px;
  background:transparent;cursor:pointer;text-decoration:none;font-size:14px}
.plain:hover {background:#8882}
:focus-visible {outline:2px solid var(--fg1,#fff);outline-offset:2px}
.ok {--led:var(--ok)} .warn {--led:var(--warn)} .bad {--led:var(--bad)} .unused {--led:var(--unused)}
.view {display:flex;flex-wrap:wrap;gap:24px 40px}
.map {display:grid;gap:22px;align-content:start;min-width:0;width:980px;max-width:100%}
.parts {display:flex;gap:28px}
figure {min-width:0}
.art {position:relative;container-type:inline-size}
.art img {position:absolute;display:block;filter:saturate(.5) brightness(.82)}
figcaption {margin-top:9px}
.port {position:absolute;transform:translate(-50%,-100%);font-size:11px;line-height:1.3;color:#7fd0f2;border-bottom:2px solid #7fd0f2}
.drive {position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;justify-content:center;align-items:center;
  overflow:hidden;padding:0 4px 0 8px;border:0;border-radius:3px;cursor:pointer;color:#fff;line-height:1.25;white-space:nowrap;
  font-size:clamp(9.5px,3.3cqw,14px);
  background:linear-gradient(90deg,var(--led,#8a9094) 5px,transparent 5px),color-mix(in srgb,var(--led,#8a9094) 34%,#14191c)}
.drive small {font-size:.86em;opacity:.9}
.drive.tall {writing-mode:vertical-rl;padding:0 0 6px;font-size:clamp(9px,3cqw,12px);
  background:linear-gradient(0deg,var(--led,#8a9094) 5px,transparent 5px),color-mix(in srgb,var(--led,#8a9094) 34%,#14191c)}
.drive.tall span {transform:rotate(180deg)}
.drive.tall small {display:none}
.drive:hover {filter:brightness(1.2)}
.drive.empty {background:#14191ccc;color:#c3cacd;box-shadow:inset 0 0 0 1px #6d777c}
.drive.warn {background:var(--warn);color:#1c1206;font-weight:600}
.drive.bad {background:var(--bad);font-weight:600;overflow:visible;z-index:1}
.drive.bad::after {content:'';position:absolute;inset:0;border-radius:3px;box-shadow:0 0 0 3px var(--bad),0 0 20px 6px var(--bad);
  animation:alarm 1.6s ease-in-out infinite}
@keyframes alarm {50% {opacity:.12}}
@media(prefers-reduced-motion:reduce) {.drive.bad::after {animation:none}}
.art .drive.whole {background:color-mix(in srgb,var(--led,#8a9094) 26%,transparent);box-shadow:inset 0 0 0 3px var(--led,#8a9094);
  padding:0;gap:3px;color:#fff;font-size:14px;white-space:normal}
.drive.whole > * {background:#14191ce6;padding:1px 8px;border-radius:3px;opacity:1}
.art .drive:focus-visible,.drive[aria-pressed=true] {outline:2px solid #fff;outline-offset:2px}
.loose {display:flex;flex-wrap:wrap;gap:10px;margin-top:9px}
.loose .drive {position:relative;transform:none;font-size:14px;min-height:46px;padding:5px 14px 5px 18px;align-items:flex-start;outline-color:var(--fg1,#fff)}
.detail {flex:1 1 320px;min-width:0;display:grid;gap:14px;align-content:start}
.detail:focus {outline:none}
dl {display:flex;flex-wrap:wrap;gap:12px 34px}
dd {font-size:15px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.actions {display:flex;flex-wrap:wrap;gap:10px}
@container(max-width:640px) {
  section {padding:16px}
  .parts {flex-direction:column}
  header small {flex-basis:100%;order:1}
  h2 {flex:1}
}
`;

function storageMap(host, storage, configure) {
  const ui = host.attachShadow({mode:'closed'});
  ui.innerHTML = '<style>' + storageStyle + '</style><section aria-label="Drives in this NAS"><header><h2 role="status"></h2>' +
    '<small></small><button class="plain"></button></header><div class="view"></div></section>';
  const [title,seen,setup,view] = ['h2','header small','header button','.view'].map(s => ui.querySelector(s));
  setup.onclick = configure;
  let latest, failed = false, selected, message = '', drawn;

  function add(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }
  function choose(key) {
    selected = key;
    message = '';
    render();
    ui.querySelector('.detail').focus({preventScroll:true});
    ui.querySelector('.detail').scrollIntoView({block:'nearest'});
  }
  function drive(parent, item, caption) {
    const {key,socket,state,name,note,temp} = item;
    const button = add(parent,'button',null,'drive ' + state);
    button.dataset.key = key;
    button.setAttribute('aria-pressed',String(selected === key));
    button.setAttribute('aria-label',[socket,name,note,temp !== null && state !== 'empty' && temp + ' °C'].filter(Boolean).join(', '));
    const label = add(button,'span',(state === 'bad' ? '⚠ ' : '') + (caption ?? (state === 'empty' ? socket : name)));
    label.title = socket || name;
    add(button,'small',state === 'warn' ? 'Warning' : state === 'ok' && temp !== null ? temp + ' °C' : note);
    button.onclick = () => choose(key);
    return button;
  }

  function render() {
    let config, bindings = {}, problem = '';
    try {
      const saved = storage.get();
      if (saved) config = configuration(library,JSON.parse(saved));
    } catch { problem = 'The saved hardware could not be read.'; }
    const part = id => library.find(p => p.id === id);
    const [chassis,board,card,kvm] = [config?.chassis,config?.board,config?.carrier,config?.kvm].map(part);
    const slots = positions(chassis,board,card,kvm);
    if (config) {
      try { bindings = storage.assignments(config,slots); }
      catch { problem = 'The saved drive positions could not be read.'; }
    }
    const drives = (latest?.drives ?? []).map((d,i) => ({...d,key:d.serial || d.name + i,...failed && {state:'unknown',note:'No reading'}}));
    const placed = slots.map(socket => {
      const serial = bindings[socket];
      if (!serial) return {key:socket,socket,state:'empty',name:'',temp:null,
        note:config.occupied.includes(socket) ? 'Choose drive' : 'Empty'};
      // The KVM can turn its virtual disk off, so an absent one is not a problem.
      const away = socket === 'KVM' && latest && !failed && {serial,name:'Virtual disk',temp:null,errors:null,state:'away',note:'Not connected'};
      return {...drives.find(d => d.serial === serial) ?? (away || {serial,name:latest && !failed ? 'Missing' : 'Drive',temp:null,errors:null,
        state:latest && !failed ? 'bad' : 'unknown',note:latest && !failed ? 'Not detected' : 'No reading'}),key:socket,socket};
    });
    const loose = drives.filter(d => !d.serial || !Object.values(bindings).includes(d.serial));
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
    seen.textContent = [problem,latest && (failed ? 'Last reading ' : 'Updated ') + new Date(latest.at).toLocaleTimeString(),
      latest && !latest.alerts && 'SMART and temperature warnings are not available to this account.'].filter(Boolean).join(' ');
    setup.textContent = config ? 'Edit hardware' : 'Set up hardware';

    selected ??= (all.find(d => d.state === 'bad') ?? all.find(d => d.state === 'warn'))?.key;
    const next = JSON.stringify([config,placed,loose,selected,message]);
    if (next === drawn) return;
    drawn = next;
    const focused = ui.activeElement?.closest('[data-key]')?.dataset.key;
    view.replaceChildren();
    const map = add(view,'div',null,'map');

    if (config) {
      const parts = add(map,'div',null,'parts');
      const inCase = !!chassis.sockets?.length;
      const shown = [inCase ? chassis : (board.sockets.length || kvm) && board,card,kvm].filter(Boolean);
      // The KVM is a small card without small targets, so it leaves room for the others.
      const share = p => p.size[0] / p.size[1] * (p === kvm ? .6 : 1);
      if (shown.length) map.style.width = shown.reduce((sum,p) => sum + share(p),0) * (inCase ? 480 : 300) + 'px';
      const onMainboard = board.sockets.map(s => [s.id,s,board.drive]);
      if (kvm) {
        // The circuit board is in the slot. The parts are on the side away from the processor.
        const [w,h] = kvm.installed;
        onMainboard.push(['KVM',{x:board.connectors.find(c => c.id === config.kvmSlot).x + 3.5 - w / 2,y:h / 2},[w,h],'KVM']);
      }
      for (const base of shown) {
        const [width,height] = base.size;
        const figure = add(parts,'figure');
        figure.style.flex = share(base) + ' 1 0';
        const art = add(figure,'div',null,'art');
        art.style.aspectRatio = width + '/' + height;
        placeImage(art,base.size,base,[0,0,width,height]);
        if (base === chassis) placeImage(art,base.size,board,chassis.mount,chassis.turned);
        const at = (node,{x,y}) => Object.assign(node.style,{left:100 * x / width + '%',top:100 * y / height + '%'});
        const spots = base === board ? onMainboard : base.sockets.map(s => [s.id,s,base.drive]);
        if (base === chassis) {
          const scale = chassis.mount[2] / board.size[chassis.turned ? 1 : 0];
          for (const [id,s,size,caption] of onMainboard) spots.push([id,onBoard(chassis,board.size,s),
            (chassis.turned ? [...size].reverse() : size).map(n => n * scale),caption]);
        }
        for (const [socket,spot,[w,h],caption] of spots) {
          const button = drive(art,placed.find(p => p.socket === socket),caption);
          if (caption) {
            button.dataset.key += ' in slot';
            button.lastChild.remove();
          }
          at(button,spot);
          button.style.width = 100 * w / width + '%';
          button.style.height = 100 * h / height + '%';
          if (base === kvm) button.classList.add('whole');
          else if (h > w) button.classList.add('tall');
        }
        if (card && base !== card && base !== kvm) {
          const spot = {x:board.connectors.find(c => c.id === config.connector).x,y:board.size[1] * .165};
          at(add(art,'span','Card','port'),base === chassis ? onBoard(chassis,board.size,spot) : spot);
        }
        add(figure,'figcaption',base.name + (base === card ? ' in ' + config.connector : base === kvm ? ' in ' + config.kvmSlot : ''));
      }
    }
    for (const [items,text] of [
      [loose.filter(d => !d.usb),config && slots.length ? 'Not placed. Select a free socket to say where a drive sits.' :
        'Set up your hardware to see where each drive sits.'],
      [loose.filter(d => d.usb),'USB devices' + (kvm && !bindings.KVM ? '. Select the KVM to assign its disk.' : '')]]) {
      if (!items.length) continue;
      const rest = add(map,'div');
      add(rest,'p',text);
      const row = add(rest,'div',null,'loose');
      for (const item of items) drive(row,item);
    }
    details([...placed,...loose].find(d => d.key === selected),loose,config,slots);
    [...view.querySelectorAll('[data-key]')].find(b => b.dataset.key === focused)?.focus({preventScroll:true});
  }

  function details(item, loose, config, slots) {
    const box = add(view,'div',null,'detail');
    box.tabIndex = -1;
    if (message) add(box,'p',message).setAttribute('role','alert');
    if (!item) return void add(box,'p','Select a drive to see its readings.');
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
      const known = loose.filter(d => d.serial && !failed && (d.usb || !isKvm));
      add(box,'h3',isKvm ? 'Which disk belongs to the KVM?' : 'Which drive is in ' + item.socket + '?');
      add(box,'p',isKvm ? known.length ? 'Select the USB disk that disappears when you turn off the virtual disk in the KVM.' :
        'There is no USB disk with a unique serial. Turn on the virtual disk in the KVM.' :
        known.length ? 'Compare the serial with the label on the drive.' : 'There is no drive left to place.');
      const row = add(box,'div',null,'actions');
      for (const d of known) {
        const button = add(row,'button',d.name + ', ' + d.serial,'plain');
        button.title = [d.model,d.size].filter(Boolean).join(', ');
        button.onclick = () => place(d.serial);
      }
      return;
    }
    add(box,'h3',item.name + (item.socket ? ' in ' + item.socket : ''));
    add(box,'p',item.note);
    if (item.socket === 'KVM' && !item.pool) add(box,'p','This is the virtual disk of the KVM. Do not add it to a pool.');
    const list = add(box,'dl');
    const [read,write,checksum] = item.errors ?? [];
    for (const [label,value] of [['Pool',item.pool],['Temperature',item.temp !== null && item.temp + ' °C'],
      ['Read errors',read],['Write errors',write],['Checksum errors',checksum],['Connection',item.usb && 'USB'],['Model',item.model],['Size',item.size],['Serial',item.serial]]) {
      if (value === undefined || value === '' || value === false) continue;
      const pair = add(list,'div');
      add(pair,'dt',label);
      add(pair,'dd',String(value));
    }
    const actions = add(box,'div',null,'actions');
    if (item.state !== 'away' && (item.state !== 'bad' || item.pool)) {
      const link = add(actions,'a','Open disk report','plain');
      link.href = '/ui/reportsdashboard/disk?disks=' + encodeURIComponent(item.name);
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        history.pushState(null,'',link.href);
        window.dispatchEvent(new PopStateEvent('popstate'));
      };
    }
    if (item.socket) add(actions,'button','Remove from ' + item.socket,'plain').onclick = () => place(null);
  }

  render();
  const stop = watchDrives(result => {
    failed = !result;
    if (result) latest = result;
    render();
  });
  return {host,render,stop};
}
