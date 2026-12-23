export function validId(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,80}$/.test(id);
}

export function find(library, kind, id) {
  return library.find(p => p.kind === kind && p.id === id);
}

const cardKinds = ['carrier','kvm','card'];
const cardPart = (library, id) => library.find(p => cardKinds.includes(p.kind) && p.id === id);

export function positions(...parts) {
  return parts.flatMap(p => [...p?.sockets ?? [],...p?.panel?.sockets ?? []]).map(s => s.id);
}

// Two cards can have the same socket names, so the slot goes before them. There is one KVM, which keeps its name.
export function hardware(library, config) {
  const cards = (config?.cards ?? []).map(({slot,id,name}) => {
    const part = cardPart(library,id);
    const isKvm = part.kind === 'kvm';
    return {...part,slot,title:name ?? part.name,short:part.short ?? (isKvm ? 'KVM' : 'Card'),
      sockets:(part.sockets ?? []).map(s => isKvm ? s : {...s,id:slot + '/' + s.id})};
  });
  return {chassis:find(library,'case',config?.chassis),board:find(library,'board',config?.board),cards};
}

export function socketName(id) {
  const [slot,name] = id.split('/');
  return name ? name + ' (' + slot + ')' : id;
}

// Where the cable of a drive can end. Without data, the board has one name for all its ports.
export function ports(board, cards) {
  const count = (n,name) => Array.from({length:n ?? 0},(_,i) => name + (i + 1));
  return [...board.sata ? count(board.sata.count,'SATA-') : ['Board'],...cards.flatMap(c => count(c.ports,c.slot + '/Port-'))];
}

export function usbOnly(id) {
  return id === 'KVM' || id.includes('-USB-');
}

// Ports above each other have the same place in the main drawing. Their sticks move next to each other.
export function spread(places, step, end) {
  const order = places.map((_,i) => i).sort((a,b) => places[a] - places[b]);
  const result = [];
  let last = -Infinity;
  for (const i of order) last = result[i] = Math.max(places[i],last + step);
  for (const i of order.reverse()) {
    result[i] = Math.min(result[i],end);
    end = result[i] - step;
  }
  return result;
}

// Board drawings have the rear edge at the top. A turned mount puts it on the left, for tower side views.
// Cases and boards use mm. Every board size shares the rear corner at the processor side.
export function seat({mount:[x,y,w],turned}, [width,height]) {
  return turned ? [x,y,height,width] : [x + w - width,y,width,height];
}
export function onBoard(chassis, size, s) {
  const [x,y] = seat(chassis,size);
  return chassis.turned ? {x:x + s.y, y:y + size[0] - s.x} : {x:x + s.x, y:y + s.y};
}

// Where memory, processor and cards sit in a drawing of the case, or of the board alone. A card strip shows the slot, not the size of the card.
export function marks(chassis, board, cards) {
  const parts = [...(board.memory ?? []).map(r => ['part:memory',r]),...(board.cpu ? [['part:cpu',board.cpu]] : []),
    ...cards.filter(c => c.kind !== 'kvm').map(c => ['card:' + c.slot,[board.connectors.find(s => s.id === c.slot).x-10,0,20,board.size[1]]])];
  return parts.map(([key,[x,y,w,h]]) => {
    const [a,b] = [{x,y},{x:x+w,y:y+h}].map(p => chassis ? onBoard(chassis,board.size,p) : p);
    return {key,x:(a.x+b.x)/2,y:(a.y+b.y)/2,w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};
  });
}

// Version 1 had one card with drives and one KVM, and the names of the card's sockets had no slot.
export function upgrade(library, input) {
  if (input?.version !== 1) return input;
  const {chassis,board,carrier = null,connector = null,kvm = null,kvmSlot = null,occupied} = input;
  const rename = id => find(library,'carrier',carrier)?.sockets.some(s => s.id === id) ? connector + '/' + id : id;
  const cards = [[carrier,connector],[kvm,kvmSlot]].filter(pair => pair.some(v => v !== null)).map(([id,slot]) => ({slot,id}));
  const result = {version:2,chassis,board,cards,occupied:Array.isArray(occupied) ? occupied.map(rename) : occupied};
  if (Object.hasOwn(input,'assignments')) result.assignments = renamed(input.assignments,rename);
  return result;
}

function renamed(record, rename) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return record;
  return Object.fromEntries(Object.entries(record).map(([id,value]) => [rename(id),value]));
}

export function configuration(library, input) {
  const {version,chassis,board,cards,occupied} = upgrade(library,input);
  const c = find(library, 'case', chassis);
  const b = find(library, 'board', board);
  if (version !== 2 || !c || !b || !c.formFactors.includes(b.formFactor)) throw new Error('Unsupported case or board');
  if (!Array.isArray(cards)) throw new Error('Unsupported cards');
  const place = ({slot}) => b.connectors.findIndex(s => s.id === slot);
  const sorted = cards.map(card => {
    const {slot,id,name} = card ?? {};
    const part = cardPart(library,id);
    // The catalog has the lanes of a slot, not its length. A general card also works with fewer lanes.
    if (!part || !b.connectors.some(s => s.id === slot && (part.kind === 'card' || s.lanes >= part.lanes))) throw new Error('Unsupported card or slot');
    if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.length > 60)) throw new Error('Unsupported card name');
    return {slot,id,...name !== undefined && {name}};
  }).sort((x,y) => place(x) - place(y));
  if (new Set(sorted.map(s => s.slot)).size !== sorted.length) throw new Error('Two cards in one slot');
  if (sorted.filter(s => find(library,'kvm',s.id)).length > 1) throw new Error('More than one KVM');
  const result = {version,chassis,board,cards:sorted,occupied};
  if (input.dimms !== undefined) {
    const {dimms} = input;
    if (!Array.isArray(dimms) || dimms.length !== b.memorySlots?.count ||
        !dimms.every(n => n === null || Number.isInteger(n) && n >= 0 && n <= 4096)) throw new Error('Unsupported memory layout');
    if (dimms.some(n => n !== null)) result.dimms = [...dimms];
  }
  const slots = positions(c,b,...hardware(library,result).cards);
  if (!Array.isArray(occupied) || new Set(occupied).size !== occupied.length ||
      !occupied.every(id => slots.includes(id))) throw new Error('Unknown or repeated socket');
  return result;
}

// Labels are texts from TrueNAS. The product name in them often has no manufacturer.
export function matchPart(library, kind, labels = []) {
  const clean = text => text.trim().replace(/\s+/g,' ').toLowerCase();
  const values = [...new Set(labels.map(clean).filter(Boolean))];
  const matches = library.filter(p => p.kind === kind && !p.id.startsWith('manual-') && values.length &&
    values.every(v => (' ' + clean(p.name)).endsWith(' ' + v)));
  return matches.length === 1 ? matches[0].id : undefined;
}

export const percent = (v, max) => (100*v/max) + '%';

// Front panels use three drawing units per mm. Leave the space for USB sticks between the views.
export function frontView(part, gap = 12) {
  const [w,h] = part.size;
  if (part.panel?.side !== 'Front' || !part.panel.crop) return {size:part.size};
  const [a,b] = part.panel.size.map(n => n/3);
  return part.turned ? {size:[w+gap+a,h],front:[w+gap,0,a,h]} : {size:[w,h+gap+b],front:[0,h+gap,w,b]};
}

export function memorySummary(dimms) {
  return dimms?.map((size,i) => size === null ? '' : 'Slot ' + (i+1) + ': ' + (size ? size + ' GiB' : 'empty')).filter(Boolean).join(' · ');
}

export const componentStyle = `
.component {position:absolute;transform:translate(-50%,-50%);border:0;padding:0;background:none;color:white;cursor:help}
.component:focus-visible,.component:hover {outline:1px solid #91ddff;outline-offset:-1px;z-index:3}
.component:is(:hover,:focus-visible)::after {content:attr(aria-label);position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
  font:12px/1.3 system-ui;white-space:normal;width:max-content;max-width:min(170px,42cqw);overflow-wrap:anywhere;background:#101d28;border:1px solid #617c8f;padding:3px 6px;border-radius:4px;pointer-events:none}
.module {position:absolute;transform:translate(-50%,-50%);background:#69bfdf;box-shadow:inset 0 0 0 1px #bde9ff;pointer-events:none}
.module.empty {background:transparent;box-shadow:inset 0 0 0 1px #94a4aa}
.module.active {background:#ffc977;box-shadow:none}
`;

// Slot numbers follow the drawing, independent of how the case turns the board.
export function boardDetails(art, board, chassis, put, {dimms,active,cpu,slots = true} = {}) {
  function area(element,[x,y,w,h]) {
    const middle = {x:x+w/2,y:y+h/2};
    put(element,chassis ? onBoard(chassis,board.size,middle) : middle,chassis?.turned ? [h,w] : [w,h]);
  }
  function label(box,name) {
    const hint = node(art,'span',null,'component');
    hint.tabIndex = 0;
    hint.setAttribute('role','img');
    hint.setAttribute('aria-label',name);
    area(hint,box);
  }
  if (board.cpu) label(board.cpu,[board.socket,cpu].filter(Boolean).join(' · ') || 'CPU');
  if (slots) for (const c of board.connectors) label([c.x-5,board.size[1]*.17,10,board.size[1]*.36],c.id);
  for (const [i,box] of (board.dimms ?? []).entries()) {
    const size = dimms?.[i];
    if (size == null && i !== active) continue;
    const mark = node(art,'i',null,'module' + (i === active ? ' active' : size ? '' : ' empty'));
    area(mark,box);
    if (slots) label(box,'Slot ' + (i+1) + ' · ' + (size == null ? 'Unknown' : size ? size + ' GiB' : 'Empty'));
  }
}

export function placeImage(figure, [width,height], profile, [x,y,w,h], turned) {
  if (turned) [x,y,w,h] = [x+(w-h)/2,y+(h-w)/2,h,w];
  const img = document.createElement('img');
  img.src = profile.image;
  img.alt = profile.name;
  Object.assign(img.style, {left:percent(x,width),top:percent(y,height),width:percent(w,width),height:percent(h,height),
    transform:turned ? 'rotate(-90deg)' : ''});
  figure.append(img);
}

export function node(parent, tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}
