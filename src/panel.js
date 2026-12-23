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
.parts {display:flex;gap:28px;align-items:flex-start}
.cards {display:grid;gap:22px;min-width:0}
.link {position:absolute;transform:translate(-50%,-50%);min-height:24px;padding:2px 7px;border:1px solid #7fd0f2;border-radius:3px;
  background:#14191ce6;color:#7fd0f2;font-size:11px;white-space:nowrap;cursor:pointer}
.link:hover,.link[aria-expanded=true] {background:#7fd0f2;color:#14191c}
.scroll {overflow-x:auto;padding:4px}
.ports .drive {padding:0;font-size:13px;min-width:24px;min-height:18px}
.stick svg {display:block;width:100%;height:100%}
.stick .body {fill:color-mix(in srgb,var(--led,#8a9094) 45%,#14191c);stroke:var(--led,#8a9094)}
.art .drive.stick {background:none;padding:0}
.art .stick svg {position:absolute;inset:0}
.art .stick span {position:absolute;display:flex;align-items:center;justify-content:center;color:#fff;text-shadow:0 0 3px #000}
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
.art .drive.behind {justify-content:flex-end;padding:0 0 4px;z-index:0;border:2px dashed var(--led,#6d777c)}
.art .drive.behind:not(.bad,.warn) {background:color-mix(in srgb,var(--led,#8a9094) 18%,transparent);box-shadow:none}
.drive.flat small {display:none}
@container(max-width:480px) {.drive.low small {display:none}}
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
.loose .drive.stick {padding-left:68px}
.loose .stick svg {position:absolute;left:15px;width:42px;height:15px}
.detail {flex:1 1 320px;min-width:0;display:grid;gap:14px;align-content:start}
.detail:focus {outline:none}
dl {display:flex;flex-wrap:wrap;gap:12px 34px}
dd {font-size:15px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.actions {display:flex;flex-wrap:wrap;gap:10px}
@container(max-width:640px) {
  section {padding:16px}
  .parts {flex-direction:column;align-items:stretch}
  header small {flex-basis:100%;order:1}
  h2 {flex:1}
}
`;

// The same drawing for each stick, in mm: 18 x 50 with the plug at the top. It turns to point away from the port.
const stickTurn = {bottom:'',top:'translate(18 50) rotate(180)',right:'translate(0 18) rotate(-90)',left:'translate(50 0) rotate(90)'};
const stickEnd = [54,24];
function stickArt(away) {
  const upright = ['top','bottom'].includes(away);
  return '<svg viewBox="0 0 ' + (upright ? '18 50' : '50 18') + '" aria-hidden="true"><g transform="' + stickTurn[away] + '">' +
    '<rect x="3" y=".5" width="12" height="13" rx=".5" fill="#aab4b9"/><path d="M5.5 4h2.5v3H5.5zM10 4h2.5v3H10z" fill="#30373b"/>' +
    '<rect class="body" x=".75" y="13" width="16.5" height="36.25" rx="3" stroke-width="1.5"/></g></svg>';
}

function savedLayout(storage) {
  let config, bindings = {}, cables = {}, problem = '';
  try {
    const saved = storage.get();
    if (saved) config = configuration(library,JSON.parse(saved));
  } catch { problem = 'The saved hardware could not be read.'; }
  const {chassis,board,cards} = hardware(library,config);
  const slots = positions(chassis,board,...cards);
  if (config) {
    try {
      bindings = storage.assignments(config,slots);
      cables = storage.cables(config,ports(board,cards));
    } catch { problem = 'The saved drive positions could not be read.'; }
  }
  return {config,chassis,board,cards,slots,bindings,cables,problem};
}

function readingNotes(latest, failed, problem) {
  return [problem,latest && (failed ? 'Last reading ' : 'Updated ') + new Date(latest.at).toLocaleTimeString(),
    latest && !latest.alerts && 'SMART and temperature warnings are not available to this account.'];
}

// `signs` go before the name, so that colour is not the only signal.
function driveButton(parent, item, {selected,choose,signs = {bad:'⚠ '}}, caption) {
  const {key,socket,state,name,note,temp} = item;
  const button = node(parent,'button',null,'drive ' + state);
  button.dataset.key = key;
  button.setAttribute('aria-pressed',String(selected === key));
  button.setAttribute('aria-label',[socketName(socket ?? ''),name,note,temp !== null && state !== 'empty' && temp + ' °C'].filter(Boolean).join(', '));
  const label = node(button,'span',(signs[state] ?? '') + (caption ?? (state === 'empty' ? socket.split('/').at(-1) : name)));
  label.title = socketName(socket ?? '') || name;
  node(button,'small',state === 'warn' ? 'Warning' : state === 'ok' && temp !== null ? temp + ' °C' : note);
  button.onclick = () => choose(key);
  return button;
}

// Gives a function that puts a node on the drawing. The size includes the space for sticks outside the case.
function surface(parent, [width,height]) {
  const art = node(parent,'div',null,'art');
  art.style.aspectRatio = width + '/' + height;
  return [art,(element,{x,y},size) => {
    Object.assign(element.style,{left:100 * x / width + '%',top:100 * y / height + '%'});
    if (size) Object.assign(element.style,{width:100 * size[0] / width + '%',height:100 * size[1] / height + '%'});
  }];
}
// The case with its board, or one of them. A front view has no mount, because the board is not visible there. `sides` opens the view of the USB ports.
function mainDrawing(parent, base, {chassis,board,cards,placed}, pen, sides) {
  const inCase = base === chassis, mounted = inCase && chassis.mount, turned = inCase && chassis.turned;
  const onBoardView = !inCase || mounted;
  const onBase = s => mounted ? onBoard(chassis,board.size,s) : s;
  const [width,height] = base.size;
  const panels = [onBoardView && board.panel,inCase && chassis.panel].filter(Boolean).map(panel => ({panel,
    away:panel.side === 'Rear' ? turned ? 'left' : 'top' : turned ? 'right' : 'bottom',
    along:s => panel.side === 'Rear' ? onBase({x:s.along,y:0})[turned ? 'y' : 'x'] : s.along,
    used:panel.sockets.filter(s => placed.some(p => p.socket === s.id && p.state !== 'empty'))}));
  const space = edge => panels.some(p => p.away === edge && p.used.length) ? 42 : 0;
  const [left,top] = [space('left'),space('top')];
  const total = [left + width + space('right'),top + height + space('bottom')];
  const figure = node(parent,'figure');
  const share = total[0] / height;
  figure.style.flex = share + ' 1 0';
  const [art,at] = surface(figure,total);
  const put = (element,{x,y},size) => at(element,{x:x + left,y:y + top},size);
  placeImage(art,total,base,[left,top,width,height]);
  let hidden = () => false;
  if (mounted) {
    const [x,y,w,h] = seat(chassis,board.size);
    hidden = s => s.x > x && s.x < x + w && s.y > y && s.y < y + h;
    placeImage(art,total,board,[x + left,y + top,w,h],turned);
  }
  // A drive place behind the board is larger than an M.2 socket on it. The smaller target comes last, so both can be selected.
  const own = (inCase ? chassis.sockets ?? [] : []).map(s => [s.id,s,s.drive ?? chassis.drive]);
  const spots = onBoardView ? board.sockets.map(s => [s.id,s,s.drive ?? board.drive]) : [];
  const kvm = onBoardView && cards.find(c => c.kind === 'kvm');
  const slotX = card => board.connectors.find(c => c.id === card.slot).x;
  if (kvm) {
    // The circuit board is in the slot. The parts are on the side away from the processor.
    const [w,h] = kvm.installed;
    spots.push(['KVM',{x:slotX(kvm) + 3.5 - w / 2,y:h / 2},[w,h],'KVM']);
  }
  for (const [id,s,size] of own) tile(id,s,size).classList.toggle('behind',hidden(s));
  for (const [socket,spot,size,caption] of spots) tile(socket,onBase(spot),turned ? [...size].reverse() : size,caption);
  function tile(socket, spot, [w,h], caption) {
    const button = driveButton(art,placed.find(p => p.socket === socket),pen,caption);
    if (caption) {
      button.dataset.key += ' in slot';
      button.lastChild.remove();
    }
    put(button,spot,[w,h]);
    if (h > w) button.classList.add('tall');
    // A low position has no room for two lines: an M.2 in a tower never, a tray not on a phone.
    else if (h < width * .06) button.classList.add(h < width * .045 ? 'flat' : 'low');
    return button;
  }
  if (sides && onBoardView) for (const card of cards) {
    if (card === kvm) continue;
    // The KVM covers the start of the next slot, so that label moves along its slot.
    const away = kvm ? slotX(kvm) - slotX(card) : -1;
    put(node(art,'span',card.short,'port'),onBase({x:slotX(card),y:away > 0 && away < kvm.installed[0] + 6 ? kvm.installed[1] + 14 : board.size[1] * .165}));
  }
  for (const {panel,away,along,used} of panels) {
    const places = spread(used.map(along),21,(turned ? height : width) - 11);
    // Of the 50 mm, 13 are the plug, which is in the port.
    const across = {top:-12,left:-12,bottom:height + 12,right:width + 12}[away];
    used.forEach((s,i) => {
      const item = placed.find(p => p.socket === s.id);
      const button = driveButton(art,item,pen,item.state === 'away' ? 'USB' : item.name);
      button.dataset.key += ' in slot';
      button.lastChild.remove();
      button.classList.add('stick');
      button.insertAdjacentHTML('afterbegin',stickArt(away));
      button.querySelector('span').style.inset = {top:'0 0 26%',bottom:'26% 0 0',left:'0 26% 0 0',right:'0 0 0 26%'}[away];
      put(button,turned ? {x:across,y:places[i]} : {x:places[i],y:across},turned ? [50,18] : [18,50]);
      if (!turned) button.classList.add('tall');
    });
    if (!sides) continue;
    const link = node(art,'button',panel.side + ' USB ›','link');
    link.dataset.key = panel.side + ' ports';
    link.setAttribute('aria-expanded',String(sides.side === panel.side));
    link.onclick = () => sides.toggle(panel.side);
    const centre = panel.sockets.reduce((sum,s) => sum + along(s),0) / panel.sockets.length;
    put(link,turned ? {x:away === 'left' ? 61 : width - 60,y:centre} : {x:centre,y:away === 'top' ? onBase({x:0,y:14}).y : height - 29});
    link.style.left = 'min(' + link.style.left + ',100% - 36px)';
  }
  node(figure,'figcaption',base.name);
  return {share,size:total,art,put};
}
function cardDrawing(parent, part, placed, pen) {
  const isKvm = part.kind === 'kvm';
  const figure = node(parent,'figure');
  // The KVM is one large target, so it leaves room for the others.
  if (isKvm) figure.style.width = '50%';
  const [art,at] = surface(figure,part.size);
  placeImage(art,part.size,part,[0,0,...part.size]);
  for (const s of part.sockets) {
    const button = driveButton(art,placed.find(p => p.socket === s.id),pen);
    at(button,s,s.drive ?? part.drive);
    if (isKvm) button.classList.add('whole');
  }
  node(figure,'figcaption',part.title + ' in ' + part.slot);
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

function readings(box, item, cable) {
  node(box,'h3',item.name + (item.socket ? ' in ' + socketName(item.socket) : ''));
  node(box,'p',item.note);
  if (item.socket === 'KVM' && !item.pool) node(box,'p','This is the virtual disk of the KVM. Do not add it to a pool.');
  const list = node(box,'dl');
  const [read,write,checksum] = item.errors ?? [];
  for (const [label,value] of [['Pool',item.pool],['Temperature',item.temp !== null && item.temp + ' °C'],
    ['Read errors',read],['Write errors',write],['Checksum errors',checksum],['Connection',item.usb && 'USB'],['Cable',cable && (cable === 'Board' ? 'Motherboard' : socketName(cable))],['Model',item.model],['Size',item.size],['Serial',item.serial]]) {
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
