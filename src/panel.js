// What the Storage and Dashboard panels share.
const panelStyle = `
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

function node(parent, tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function savedLayout(storage) {
  let config, bindings = {}, problem = '';
  try {
    const saved = storage.get();
    if (saved) config = configuration(library,JSON.parse(saved));
  } catch { problem = 'The saved hardware could not be read.'; }
  const [chassis,board,card] = [config?.chassis,config?.board,config?.carrier].map(id => library.find(p => p.id === id));
  const slots = positions(chassis,board,card);
  if (config) {
    try { bindings = storage.assignments(config,slots); }
    catch { problem = 'The saved drive positions could not be read.'; }
  }
  return {config,chassis,board,card,slots,bindings,problem};
}

function readingNote(latest, failed, problem) {
  return [problem,latest && (failed ? 'Last reading ' : 'Updated ') + new Date(latest.at).toLocaleTimeString(),
    latest && !latest.alerts && 'SMART and temperature warnings are not available to this account.'].filter(Boolean).join(' ');
}

function driveButton(parent, item, selected, choose, signs = {bad:'⚠ '}) {
  const {key,socket,state,name,note,temp} = item;
  const button = node(parent,'button',null,'drive ' + state);
  button.dataset.key = key;
  button.setAttribute('aria-pressed',String(selected === key));
  button.setAttribute('aria-label',[socket,name,note,temp !== null && state !== 'empty' && temp + ' °C'].filter(Boolean).join(', '));
  const label = node(button,'span',(signs[state] ?? '') + (state === 'empty' ? socket : name));
  label.title = socket || name;
  node(button,'small',state === 'warn' ? 'Warning' : state === 'ok' && temp !== null ? temp + ' °C' : note);
  button.onclick = () => choose(key);
  return button;
}

// One figure: the case with its board, a board, or a card, with the drives in their sockets.
function drawPart(parent, base, {chassis,board,card,connector,items,selected,choose,signs}) {
  const [width,height] = base.size;
  const figure = node(parent,'figure');
  figure.style.flex = width / height + ' 1 0';
  const art = node(figure,'div',null,'art');
  art.style.aspectRatio = width + '/' + height;
  placeImage(art,base.size,base,[0,0,width,height]);
  if (base === chassis) placeImage(art,base.size,board,chassis.mount,chassis.turned);
  const at = (element,{x,y}) => Object.assign(element.style,{left:100 * x / width + '%',top:100 * y / height + '%'});
  const spots = (base.sockets ?? []).map(s => [s,s,base.drive]);
  if (base === chassis) {
    const scale = chassis.mount[2] / board.size[chassis.turned ? 1 : 0];
    for (const s of board.sockets) spots.push([s,onBoard(chassis,board.size,s),
      (chassis.turned ? [...board.drive].reverse() : board.drive).map(n => n * scale)]);
  }
  for (const [socket,spot,[w,h]] of spots) {
    const button = driveButton(art,items.find(p => p.socket === socket.id),selected,choose,signs);
    at(button,spot);
    button.style.width = 100 * w / width + '%';
    button.style.height = 100 * h / height + '%';
    if (h > w) button.classList.add('tall');
  }
  if (card && base !== card) {
    const spot = {x:board.connectors.find(c => c.id === connector).x,y:board.size[1] * .165};
    at(node(art,'span','Card','port'),base === chassis ? onBoard(chassis,board.size,spot) : spot);
  }
  node(figure,'figcaption',base.name + (base.kind === 'carrier' ? ' in ' + connector : ''));
  return art;
}

function reportLink(parent, text, href) {
  const link = node(parent,'a',text,'plain');
  link.href = href;
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    history.pushState(null,'',link.href);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
}

function readings(box, item) {
  node(box,'h3',item.name + (item.socket ? ' in ' + item.socket : ''));
  node(box,'p',item.note);
  const list = node(box,'dl');
  const [read,write,checksum] = item.errors ?? [];
  for (const [label,value] of [['Pool',item.pool],['Temperature',item.temp !== null && item.temp + ' °C'],
    ['Read errors',read],['Write errors',write],['Checksum errors',checksum],['Model',item.model],['Size',item.size],['Serial',item.serial]]) {
    if (value === undefined || value === '' || value === false) continue;
    const pair = node(list,'div');
    node(pair,'dt',label);
    node(pair,'dd',String(value));
  }
  const actions = node(box,'div',null,'actions');
  // A lost drive keeps its old name in the pool, but another disk can have that name now.
  if (item.listed) reportLink(actions,'Open disk report','/ui/reportsdashboard/disk?disks=' + encodeURIComponent(item.name));
  return actions;
}
