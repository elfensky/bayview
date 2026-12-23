// What the Storage and Dashboard panels share.
const panelStyle = componentStyle + `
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
.view {display:flex;flex-wrap:wrap;gap:24px 32px}
.view > .map {flex:1 1 660px}
.readings {display:grid;align-content:start;flex:1 1 310px;min-width:0;gap:14px;max-width:440px}
.readings .detail {padding:14px;border:1px solid var(--lines,#8885);border-radius:5px;line-height:1.35;gap:10px}
.readings dl {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(103px,100%),1fr));gap:10px}
.readings dd {font-size:14px}
.readings .wide {grid-column:span 2}
@container(max-width:325px) {.readings .wide {grid-column:1/-1}}
.readings .actions {gap:6px}
.readings .plain {font-size:13px;padding:7px 10px}
.drive-list {max-height:378px;overflow:auto;scrollbar-width:thin;font-variant-numeric:tabular-nums}
.drive-list > * {display:grid;grid-template-columns:minmax(0,1fr) 24% 26%;align-items:center;gap:6px;padding:5px 9px;width:100%;font-size:13px;line-height:1.35;text-align:right}
.drive-list > div {position:sticky;top:0;background:var(--bg2,#282828);border-bottom:1px solid var(--lines,#8885);color:var(--fg2,#bfc9cd)}
.drive-list button {background:none;border:0;border-bottom:1px solid #8882;cursor:pointer}
.drive-list :is(button:hover,button[aria-pressed=true]) {background:color-mix(in srgb,var(--led,#a0acb2) 18%,transparent)}
.drive-list span:first-child {text-align:left;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.drive-list button span:first-child::before {content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--led,#999);margin-right:8px}
.drive-list button:focus-visible {outline-offset:-2px}
@container(max-width:1060px) {.readings {max-width:none}.view > .map {flex-basis:100%}}

.machine {font-size:13px;line-height:1.55;display:grid;gap:4px;overflow-wrap:anywhere}
.machine b {font-weight:500;color:var(--fg1,#fff);margin-right:8px}
.machine p {opacity:.95}
.machine small {opacity:.85}
.ports .art {overflow:hidden}
.ports .drive {border-radius:2px}

.map {display:grid;gap:22px;align-content:start;min-width:0;width:980px;max-width:100%}
.parts {display:flex;gap:20px;align-items:flex-start}
.cards {display:grid;gap:18px;min-width:0}
.kvm-slot {position:absolute;transform:translate(-50%,-50%);padding:0;font-size:clamp(8px,2cqw,12px);background:#12191f;color:#ade1f6;border:1px solid #749bad;border-radius:2px;cursor:pointer;overflow:hidden}
.kvm-slot[aria-pressed=true],.kvm-slot:focus-visible {outline:1px solid white;outline-offset:-1px}
.kvm-slot.tall {writing-mode:vertical-rl}
.ports-links {display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.link {min-height:30px;padding:4px 10px;border:1px solid #7fd0f2;border-radius:3px;
  background:#14191ce6;color:#7fd0f2;font-size:13px;white-space:nowrap;cursor:pointer}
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
figcaption {margin-top:8px;line-height:1.4;overflow-wrap:anywhere}
.drive {position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;justify-content:center;align-items:center;
  min-width:0;min-height:0;overflow:hidden;padding:0 5px;border:0;border-radius:3px;cursor:pointer;color:#fff;line-height:1.15;
  font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;box-shadow:inset 4px 0 var(--led,#8a9094);
  background:color-mix(in srgb,var(--led,#8a9094) 27%,#14191c)}
.drive > * {max-inline-size:100%;overflow:hidden;text-overflow:ellipsis;flex:none}
.drive small {font-size:11px;opacity:.95}
.art .drive,.art .kvm-slot {z-index:1}
.art .drive:not(.stick) {container-type:size;padding:0}
@container (width < 44px) and (height < 32px) {
  .art .drive:not(.stick,.sd) span {font-size:0;padding:0}
  .art .drive:not(.stick,.sd) span::after {content:attr(data-short);font-size:9px}
}
@container (width < 14px) or (height < 12px) {
  .art .drive:not(.stick,.sd) span {visibility:hidden}
  .art .drive:is(.warn,.bad) span {visibility:visible}
}
.art .drive > span {font-size:clamp(10px,min(17cqw,70cqh),14px);padding-inline:3px}
.art .drive.tall {writing-mode:vertical-rl;box-shadow:inset 0 -3px var(--led,#8a9094)}
.art .drive.tall span {transform:rotate(180deg);font-size:clamp(10px,min(17cqh,70cqw),13px)}
.art .drive.tall small,.art .drive.empty small,.art .drive.sd small {display:none}
@container (height < 30px) or (width < 93px) {.drive small {display:none}}
.art .drive.behind {border:1px dashed var(--led,#6d777c);justify-content:flex-end}
.art .drive.behind:not(.bad,.warn) {background:color-mix(in srgb,var(--led,#8a9094) 18%,transparent);box-shadow:none}
.drive:hover {filter:brightness(1.3)}
.drive.empty {background:#151b20b3;color:#b6c1c6;box-shadow:inset 0 0 0 1px #6d777c}
.art .drive.empty:not(.ports *,.sd,:hover,:focus-visible,[aria-pressed=true]) span {visibility:hidden}
.drive.warn {background:var(--warn);color:#1c1206}
.drive.bad {background:var(--bad);color:white}
.art .drive.bad,.art .drive.warn,.art .drive.stick {box-shadow:none}
.art .drive:focus-visible,.drive[aria-pressed=true] {outline:2px solid #fff;outline-offset:-2px}
.art .drive.stick {padding:0}
.art .drive.stick span {font-size:clamp(9px,2.1cqw,12px);padding:0}
.art .drive.sd span {padding:0;font-size:clamp(9px,26cqw,13px)}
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
const driveSigns = {bad:'⚠ ',warn:'⚠ ',unknown:'? ',unused:'– ',away:'– '};
function driveButton(parent, item, {selected,choose,signs = {bad:'⚠ ',warn:'⚠ '}}, caption) {
  const {key,socket,state,name,note,temp} = item;
  const button = node(parent,'button',null,'drive ' + state);
  button.dataset.key = key;
  button.setAttribute('aria-pressed',String(selected === key));
  const stats = [item.size?.replace('.0 ', ' '),temp != null && temp + ' °C'].filter(Boolean).join(' · ');
  button.title = [socketName(socket ?? ''),name,stats,note].filter(Boolean).join(', ');
  button.setAttribute('aria-label',button.title);
  const label = node(button,'span',(signs[state] ?? '') + (caption ?? (state === 'empty' ? socket.split('/').at(-1) : name)));
  label.title = button.title;
  label.dataset.short = state === 'empty' ? caption ?? '' : signs[state]?.trim() || (label.textContent.length <= 3 ? label.textContent : '');
  node(button,'small',stats || note);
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
function mainDrawing(parent, base, {chassis,board,cards,placed,dimms,cpu}, pen, sides) {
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
  const gap = turned ? space('right') : space('bottom');
  // In the small Dashboard tile the front matters only when a stick is attached there.
  const {size,front} = sides || gap ? frontView(base,gap + 12) : {size:base.size};
  const total = [left + size[0],top + size[1]];
  if (!front) total[turned ? 0 : 1] += gap;
  const figure = node(parent,'figure');
  const share = total[0] / total[1];
  figure.style.flex = share + ' 1 0';
  const [art,at] = surface(figure,total);
  const put = (element,{x,y},size) => at(element,{x:x + left,y:y + top},size);
  placeImage(art,total,base,[left,top,width,height]);
  if (front) placeImage(art,total,base.panel,[left+front[0],top+front[1],...front.slice(2)]);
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
    const marker = node(art,'button','KVM','kvm-slot');
    marker.dataset.key = 'KVM in slot';
    const disk = placed.find(p => p.socket === 'KVM');
    marker.title = [kvm.title,kvm.slot,disk.note].join(' · ');
    marker.setAttribute('aria-pressed',String(pen.selected === 'KVM'));
    marker.setAttribute('aria-label',marker.title);
    marker.onclick = () => pen.choose('KVM');
    put(marker,onBase({x:slotX(kvm)+3.5-w/2,y:h/2}),turned ? [h,w] : [w,h]);
    if (!turned) marker.classList.add('tall');
  }
  for (const [id,s,size] of own) tile(id,s,size).classList.toggle('behind',hidden(s));
  for (const [socket,spot,size] of spots) tile(socket,onBase(spot),turned ? [...size].reverse() : size);
  function tile(socket, spot, [w,h]) {
    const button = driveButton(art,placed.find(p => p.socket === socket),pen);
    put(button,spot,[w,h]);
    if (h > w) button.classList.add('tall');
    return button;
  }
  node(figure,'figcaption',base.name);
  const links = panels.length && sides && node(figure,'div',null,'ports-links');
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
    const link = node(links,'button',panel.side + ' USB ›','link');
    link.dataset.key = panel.side + ' ports';
    link.setAttribute('aria-expanded',String(sides.side === panel.side));
    link.onclick = () => sides.toggle(panel.side);
  }
  if (onBoardView && sides) boardDetails(art,board,mounted && chassis,put,{dimms,cpu});
  return {share,size:total,art,put};
}
function cardDrawing(parent, part, placed, pen) {
  const isKvm = part.kind === 'kvm';
  const figure = node(parent,'figure');
  if (isKvm) figure.style.width = 'min(80%,220px)';
  const [art,at] = surface(figure,part.size);
  placeImage(art,part.size,part,[0,0,...part.size]);
  for (const s of part.sockets) {
    const button = driveButton(art,placed.find(p => p.socket === s.id),pen,isKvm ? 'SD' : undefined);
    at(button,s,s.drive ?? part.drive);
    if (isKvm) button.classList.add('sd');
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
    const pair = node(list,'div',null,['Model','Serial'].includes(label) ? 'wide' : '');
    node(pair,'dt',label);
    node(pair,'dd',String(value));
  }
  const actions = node(box,'div',null,'actions');
  // A lost drive keeps its old name in the pool, but another disk can have that name now.
  if (item.listed) {
    reportLink(actions,'Open disk report','/ui/reportsdashboard/disk?disks=' + encodeURIComponent(item.name));
    actions.lastChild.dataset.key = 'report ' + item.key;
  }
  return actions;
}
