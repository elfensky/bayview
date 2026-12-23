import { boardDetails, componentStyle, frontView, memorySummary, configuration, find, hardware, matchPart, node, onBoard, percent, placeImage, ports, positions, seat, socketName, upgrade, usbOnly } from './map.js';

const wizardStyle = componentStyle + `
:host {display:block;container-type:inline-size;color:#eff6fa;background:#172734;font:15px/1.4 system-ui;color-scheme:dark;overflow-wrap:anywhere;border-radius:10px}
* {box-sizing:border-box;min-width:0}
[hidden] {display:none!important}
section {border:1px solid #425766;border-radius:10px}
h2,h3,h4,p,ol,figure {margin:0;padding:0}
h2,h3 {font-size:19px}
h3 {outline:0}
h4 {font-size:15px;margin-top:18px}
p,small {color:#bcd0dd}
p {margin:4px 0 12px}
small {display:block;font-size:13px;font-weight:400}
button,select,input {font:inherit;color:#eff6fa;background:#243c4d;border:1px solid #617c8f;border-radius:6px;min-height:44px;padding:8px 12px;max-width:100%}
button,select {cursor:pointer}
button:hover:enabled,select:hover {border-color:#91ddff}
button:disabled {opacity:.55;cursor:default}
:focus-visible {outline:3px solid #ffc977;outline-offset:2px}
.primary {background:#83d9ff;color:#092334;border-color:#83d9ff;font-weight:650}
header {display:flex;align-items:center;gap:18px;padding:10px 16px;border-bottom:1px solid #425766}
nav {flex:1}
ol {display:flex;list-style:none;justify-content:space-between}
ol button {display:flex;gap:7px;align-items:center;background:none;border:0;padding:4px 6px;color:#bcd0dd;font-size:14px}
ol i {font-style:normal;width:26px;height:26px;border-radius:50%;border:1px solid #617c8f;display:grid;place-items:center;font-size:13px}
ol .done i {color:#9be2ff;border-color:#83d9ff}
ol [aria-current] {color:#fff;font-weight:650}
ol [aria-current] i {background:#83d9ff;color:#092334;border-color:#83d9ff}
.work {display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,42%)}
article {background:#101d28;padding:16px 16px 42px}
.stay {position:sticky;top:16px}
aside {padding:16px;border-left:1px solid #425766}
.tabs {display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
[aria-pressed=true] {background:#83d9ff;color:#092334;border-color:#83d9ff}
figure {position:relative;margin:0 auto;width:100%}
img {position:absolute;display:block}
figcaption {position:absolute;top:100%;left:0;right:0;padding-top:8px;text-align:center;font-size:13px;color:#bcd0dd}
.box {position:absolute;transform:translate(-50%,-50%);border:2px solid #83d9ff;background:#83d9ff44;border-radius:3px}
.pin {position:absolute;transform:translate(-50%,-50%);min-height:24px;min-width:24px;padding:2px 6px;font-size:12px;line-height:1.2;border-radius:14px;
  background:#101d28;box-shadow:0 1px 4px #000;white-space:nowrap}
.pin.tall {writing-mode:vertical-rl;min-width:0;padding:6px 0}
.pin.bay {container-type:size;min-width:0;min-height:0;padding:0;overflow:hidden;border-radius:3px;box-shadow:none;font-size:clamp(9px,2.4cqw,12px)}
.pin.bay span {display:block;max-inline-size:100%;text-overflow:ellipsis;overflow:hidden}
@container (height < 12px) or (width < 12px) {.pin.bay span {visibility:hidden}}
.pin.bay:focus-visible {outline-offset:-3px}
.pin.slot:not(:hover,:focus-visible,.now) {color:transparent;box-shadow:none}
.pin.slot.used {background:#38708c;border:1px solid #9de1ff}
.pin.slot.free {background:#101d2888;border:1px dashed #83d9ff}
.pin.slot:focus-visible {outline-offset:0}
summary {cursor:pointer;padding:10px 0;color:#9be2ff}
.positions {display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:4px}
.pin.slot {padding:2px;min-width:0;min-height:0;border-radius:3px;z-index:1}
.pin.slot:is(:hover,:focus-visible,.now) {z-index:2}
figure {container-type:inline-size}
.ram {display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px}
.ram select {padding:6px}
.pin.free {border:2px solid #83d9ff}
.pin.used {background:#46647a;opacity:1}
.pin.now {background:#83d9ff;color:#092334;font-weight:650}
.panel .pin {padding:0 5px}
.list {display:grid;gap:8px;margin-top:10px}
.scroll {position:relative;max-height:330px;overflow-y:auto;padding:3px;scrollbar-width:thin}
.row {display:block;width:100%;text-align:left;font-weight:600}
.row[aria-pressed=true] {background:#1d4257;color:#eff6fa;box-shadow:0 0 0 1px #83d9ff}
.row[aria-pressed=true]::before {content:'✓ '}
.facts {gap:0}
.fact {display:flex;justify-content:space-between;gap:12px;width:100%;background:none;border:0;border-bottom:1px solid #34495a;border-radius:0;padding:8px 6px;text-align:left}
.fact:disabled {opacity:1}
.fact b {text-align:right}
.fact[aria-pressed=true] {background:#1d4257;color:#eff6fa}
.search {width:100%}
.item {border:1px solid #425766;border-radius:6px;padding:8px 10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.item > div:first-child {flex:1 1 130px}
.item.open {border-color:#83d9ff;box-shadow:0 0 0 1px #83d9ff}
.item > .list,.item > label,.item > .form {flex-basis:100%;margin:0}
.item > .row {background:none;border:0;padding:0}
.form {display:grid;gap:10px}
label {display:grid;gap:4px;font-size:14px}
label.check {display:flex;align-items:center;gap:8px;min-height:44px}
input[type=checkbox] {width:19px;height:19px;min-height:0;accent-color:#83d9ff}
.note {color:#ffc977}
.files {display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
footer {display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-top:1px solid #425766;
  position:sticky;bottom:0;z-index:2;background:#172734;border-radius:0 0 10px 10px}
output {flex:1;text-align:center;font-size:13px;color:#9be2ff}
@container(max-width:700px) {
  header {display:block;padding:10px 12px}
  nav {margin-top:6px}
  ol button {padding:4px;min-width:44px;justify-content:center}
  ol span {display:none}
  ol [aria-current] span {display:inline}
  .work {grid-template-columns:100%}
  article {padding:12px 12px 36px}
  .stay {position:static}
  .stay figure {max-height:none}
  aside {border:0;border-top:1px solid #425766;padding:14px 12px}
  footer {padding:10px 12px}
}
`;

const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const drivePlaces = part => positions(part).filter(id => !usbOnly(id));
const without = (record, drop) => Object.fromEntries(Object.entries(record).filter(entry => !drop(...entry)));

// `watch` gives the readings of the NAS. The website has none, so it has no step for drives.
export function mount(root, library, storage, watch) {
  const ui = root.attachShadow({mode:watch ? 'closed' : 'open'});
  node(ui,'style',wizardStyle);
  const section = node(ui,'section');
  const header = node(section,'header');
  node(header,'h2','Bayview');
  const nav = node(header,'nav');
  nav.setAttribute('aria-label','Steps');
  const trail = node(nav,'ol');
  const work = node(section,'div',null,'work');
  const [article,aside] = ['article','aside'].map(tag => node(work,tag));
  const footer = node(section,'footer');
  const back = node(footer,'button','Back');
  const message = node(footer,'output');
  message.setAttribute('aria-live','polite');
  const next = node(footer,'button',null,'primary');
  const file = node(section,'input');
  Object.assign(file,{type:'file',accept:'.json',hidden:true,onchange:() => receive()});

  const steps = ['Case','Motherboard','Cards',...watch ? ['Drives'] : [],'Check'];
  let draft = {version:2,chassis:null,board:null,cards:[],occupied:[]}, drives = {}, cables = {};
  let showPositions = false;
  let activeDimm, saved, last, latest, damaged = false, step = 0, view, slot, chosen, marked, search = '', serials = false;

  const parts = () => hardware(library,draft);
  const state = () => JSON.stringify([draft,drives,cables]);
  const clean = () => configuration(library,{...draft,cards:draft.cards.map(({name,...card}) => name?.trim() ? {...card,name:name.trim()} : card)});
  const boards = () => {
    const {chassis} = parts();
    return library.filter(p => p.kind === 'board' && chassis?.formFactors.includes(p.formFactor));
  };

  // All that is saved for this case and board. Drives on a card that is not in the layout stay out of sight until the card is there.
  function records(config) {
    const read = kind => {
      try { return watch ? {...storage[kind](config)} : {}; }
      catch {
        damaged = true;
        message.textContent = 'Some saved drive data could not be read. It stays as it is until you save.';
        return {};
      }
    };
    return {drives:read('assignments'),cables:read('cables')};
  }
  function use(config, found) {
    draft = structuredClone(config);
    drives = {...found.drives};
    cables = {...found.cables};
  }
  function keep(config, found) {
    use(config,found);
    saved = structuredClone({config,found});
    last = state();
  }
  function open() {
    try {
      const text = storage?.get();
      if (!text) return;
      const config = configuration(library,JSON.parse(text));
      step = steps.length - 1;
      keep(config,records(config));
    } catch {
      damaged = true;
      message.textContent = 'The saved layout could not be read. It stays as it is until you save.';
    }
  }

  // Drives keep their place only in the part that stays.
  function change(kind, id) {
    if (id === draft[kind === 'case' ? 'chassis' : 'board']) return;
    const before = parts();
    const setBoard = value => {
      if (value === draft.board) return;
      activeDimm = undefined;
      draft.board = value;
      delete draft.dimms;
      draft.cards = [];
      cables = {};
    };
    if (kind === 'case') {
      draft.chassis = id;
      const fits = boards();
      if (!fits.some(b => b.id === draft.board)) setBoard(fits.length === 1 ? fits[0].id : null);
    } else setBoard(id);
    if (saved && draft.chassis === saved.config.chassis && [null,saved.config.board].includes(draft.board)) return use(saved.config,saved.found);
    const {chassis,board,cards} = parts();
    const ids = positions(before.chassis === chassis && chassis,...before.board === board && board ? [board,...cards] : []);
    draft.occupied = draft.occupied.filter(id => ids.includes(id));
    drives = without(drives,id => !ids.includes(id));
    cables = without(cables,serial => !Object.values(drives).includes(serial));
    if (!board) return;
    // These parts can have drives from an earlier layout. They get only the places that are free.
    const found = records(clean());
    for (const [id,serial] of Object.entries(found.drives)) {
      if (!drives[id] && !Object.values(drives).includes(serial)) drives[id] = serial;
      const end = found.cables[serial];
      if (end && drives[id] === serial && !cables[serial] && (end === 'Board' || !Object.values(cables).includes(end))) cables[serial] = end;
    }
  }
  const told = kind => [...storage?.hints?.[kind] ?? [],latest?.once?.system_product].filter(Boolean);
  // A suggestion is not a change of the user.
  function suggest(kind) {
    const id = !parts()[kind === 'case' ? 'chassis' : 'board'] && matchPart(kind === 'board' ? boards() : library,kind,told(kind));
    if (!id) return;
    const fresh = state() === last;
    change(kind,id);
    if (fresh) last = state();
  }

  function button(parent, key, text, className, run) {
    const element = node(parent,'button',text,className);
    element.dataset.key = key;
    element.onclick = run;
    return element;
  }

  // `pin` gives the look of a position: class, words for a screen reader and what a press does.
  function drawing(base, {pin,boxes = [],slots} = {}) {
    const {chassis,board} = parts();
    const {size,front} = frontView(base);
    const [left,top,width,height] = base.crop ?? [0,0,...size];
    const figure = node(article.firstChild,'figure',null,base.side && 'panel');
    figure.style.aspectRatio = width + '/' + height;
    // A tall drawing must not fill more than one screen.
    figure.style.maxWidth = 'min(100%,' + Math.round(Math.min(640,520 * width / height)) + 'px)';
    if (base.crop) {
      const crop = node(figure,'div');
      Object.assign(crop.style,{position:'absolute',inset:0,overflow:'hidden'});
      placeImage(crop,[width,height],base,[-left,-top,...base.size]);
    } else placeImage(figure,size,base,[0,0,...base.size]);
    if (front) placeImage(figure,size,base.panel,front);
    const mounted = base === chassis && chassis.mount && board;
    if (mounted) placeImage(figure,size,board,seat(chassis,board.size),chassis.turned);
    const at = (element, {x,y}) => Object.assign(element.style,{left:percent(x-left,width),top:percent(y-top,height)});
    if (mounted || base === board) boardDetails(figure,board,mounted && chassis,(element,place,[w,h]) => {
      Object.assign(at(element,place),{width:percent(w,width),height:percent(h,height)});
    },{dimms:draft.dimms,active:marked === 'Memory slots' ? activeDimm : undefined,slots:!slots});
    for (const box of boxes) Object.assign(at(node(figure,'i',null,'box'),box),{width:percent(box.w,width),height:percent(box.h,height)});
    function add(id, place, text, tall, {className,note,run}) {
      const element = button(figure,'pin ' + id,text,'pin ' + className + (tall ? ' tall' : ''),run);
      element.disabled = !run;
      element.setAttribute('aria-label',socketName(id) + ', ' + note);
      at(element,place);
      element.title = socketName(id) + ' · ' + note;
      return element;
    }
    // The name follows the long side of an upright drive. Else the names in a row of trays cover each other.
    const own = (part, place, turned) => {
      for (const s of part.sockets ?? []) {
        const [w,h] = s.drive ?? part.drive ?? [1,1];
        const text = part.kind === 'kvm' ? 'SD' : s.id.split('/').at(-1).replace('_32G','').replace(/^.+-USB-/,'');
        const button = add(s.id,place(s),part.side ? text : '',turned ? w > 2 * h : h > 2 * w,pin(s.id));
        if (part.side) continue;
        button.classList.add('bay');
        node(button,'span',text);
        Object.assign(button.style,{width:percent(turned ? h : w,width),height:percent(turned ? w : h,height)});
      }
    };
    if (pin) own(base,s => s);
    if (pin && mounted) own(board,s => onBoard(chassis,board.size,s),chassis.turned);
    if (slots) for (const c of base.connectors) {
      const pin = add(c.id,{x:c.x,y:height * .34},c.id,true,slots(c.id));
      pin.classList.add('slot');
    }
    node(figure,'figcaption',(base.title ?? base.name) + (base.slot ? ' in ' + base.slot : ''));
  }

  function views() {
    const {chassis,board,cards} = parts();
    const drawn = cards.filter(c => c.sockets.length);
    return [['Case',chassis],['Motherboard',board.sockets.length && board],
      ...drawn.map(c => [c.short + (drawn.some(o => o !== c && o.short === c.short) ? ' ' + c.slot : ''),c]),
      ['Rear USB',board.panel],['Front USB',chassis.panel]].filter(([,part]) => part);
  }
  function drawViews(pin) {
    const all = views();
    const [name,base] = all.find(([name]) => name === view) ?? all.find(([,part]) => drivePlaces(part).length) ?? all[0];
    if (all.length > 1) {
      const tabs = node(article.firstChild,'div',null,'tabs');
      for (const [other] of all) {
        button(tabs,'view ' + other,other,'',() => { view = other; render(); }).setAttribute('aria-pressed',String(other === name));
      }
    }
    drawing(base,{pin});
    if (steps[step] !== 'Check') return;
    const {chassis,board} = parts();
    const ids = [...(base.sockets ?? []),...(base === chassis && chassis.mount ? board.sockets : [])].map(s => s.id);
    if (!ids.some(id => !drives[id])) return;
    const list = node(aside,'details');
    list.open = showPositions;
    list.ontoggle = () => { if (list.isConnected) showPositions = list.open; };
    node(list,'summary','Mark positions from a list');
    const choices = node(list,'div',null,'positions');
    for (const id of ids) {
      const {run,note} = pin(id);
      if (!run) continue;
      const control = button(choices,'mark ' + id,socketName(id),'',run);
      control.setAttribute('aria-pressed',String(draft.occupied.includes(id)));
      control.title = note;
    }
  }

  function heading(title, text) {
    node(aside,'h3',title).tabIndex = -1;
    if (text) node(aside,'p',text);
  }
  function picker(kind, items, current, detail) {
    const box = node(aside,'input',null,'search');
    Object.assign(box,{type:'search',value:search,placeholder:'Search'});
    box.setAttribute('aria-label',kind === 'case' ? 'Search cases' : 'Search motherboards');
    box.dataset.key = 'search';
    const list = node(aside,'div',null,'list scroll');
    const none = node(aside,'p');
    function option(parent, part) {
      const row = button(parent,part.id,part.name,'row',() => {
        change(kind,part.id);
        marked = undefined;
        render();
        // On a phone, the drawing and the parts of the board are above the list.
        if (aside.offsetTop > article.offsetTop) work.scrollIntoView({block:'start'});
      });
      node(row,'small',detail(part));
      row.setAttribute('aria-pressed',String(part.id === current));
      return row;
    }
    const plain = items.filter(p => p.id.startsWith('manual-'));
    function fill() {
      const words = search.toLowerCase().split(/\s+/);
      const found = items.filter(p => !plain.includes(p) && words.every(w => p.name.toLowerCase().includes(w)));
      list.replaceChildren();
      for (const part of found) {
        const row = option(list,part);
        if (part.id === current) list.scrollTop = row.offsetTop - 60;
      }
      list.hidden = !found.length;
      none.textContent = found.length ? '' : 'The catalog has no part with this name.';
      none.hidden = !!found.length;
    }
    box.oninput = () => {
      search = box.value;
      fill();
    };
    fill();
    if (!plain.length) return;
    node(aside,'h4',kind === 'case' ? 'My case is not in the list' : 'My motherboard is not in the list');
    const others = node(aside,'div',null,'list');
    for (const part of plain) option(others,part);
  }

  const pages = {
    Case() {
      suggest('case');
      heading('Which case do you have?','The drawing shows its drive positions.');
      picker('case',library.filter(p => p.kind === 'case'),draft.chassis,p =>
        [drivePlaces(p).length ? plural(drivePlaces(p).length,'drive position') : 'No drive positions',p.panel && plural(p.panel.sockets.length,'front USB port')].filter(Boolean).join(', '));
      const {chassis} = parts();
      if (chassis) drawing(chassis);
      else node(article.firstChild,'p','Choose a case to see its drawing here.');
    },
    Motherboard() {
      suggest('board');
      const fits = boards(), {chassis,board} = parts(), report = told('board')[0];
      if (fits.length === 1) heading('This system has its own motherboard','There is nothing to choose.');
      else heading('Which motherboard is in it?',report ? 'TrueNAS reports: ' + report + '. Check that you choose the same model.' : 'The list has the boards that fit in the ' + chassis.name + '.');
      if (board) inventory(board,chassis);
      if (fits.length > 1) {
        if (board) node(aside,'h4','Choose another motherboard');
        picker('board',fits,draft.board,p => [p.formFactor === 'manual' ? '' : p.formFactor,p.connectors.length && plural(p.connectors.length,'PCIe slot'),
          p.sockets.length && plural(p.sockets.length,p.formFactor === 'manual' ? 'numbered position' : 'M.2 socket')].filter(Boolean).join(', '));
      }
      if (board) drawing(board,{boxes:marked === 'Memory slots' && activeDimm !== undefined ? [] : places(board)[marked] ?? []});
      else node(article.firstChild,'p','Choose a motherboard to see its drawing here.');
    },
    Cards() {
      const {board,cards} = parts();
      heading('Which cards are in the PCIe slots?',board.connectors.length ? 'Select a dashed slot to add a card. Filled slots already have cards.' :
        'The catalog has no PCIe slots for this motherboard. Go to the next step.');
      const list = node(aside,'div',null,'list');
      for (const c of board.connectors) {
        const card = cards.find(k => k.slot === c.id), isOpen = slot === c.id && !card;
        const item = node(list,'div',null,'item' + (slot === c.id ? ' open' : ''));
        const text = node(item,'div');
        if (card) {
          text.dataset.key = 'installed ' + c.id;
          text.tabIndex = -1;
        }
        node(text,'b',card ? card.title : 'Empty');
        node(text,'small',[c.id,plural(c.lanes,'lane'),card && gives(card)].filter(Boolean).join(', '));
        if (card) button(item,'slot ' + c.id,'Remove','',() => remove(card)).setAttribute('aria-label','Remove ' + card.title + ' from ' + c.id);
        else {
          const add = button(item,'slot ' + c.id,isOpen ? 'Close' : 'Add card',isOpen ? '' : 'primary',() => toggle(c.id));
          add.setAttribute('aria-expanded',String(isOpen));
          add.setAttribute('aria-label',(isOpen ? 'Close the list for ' : 'Add a card to ') + c.id);
        }
        if (card?.id === 'other-card') {
          const entry = draft.cards.find(k => k.slot === c.id);
          const field = node(node(item,'label','Name of the card'),'input');
          Object.assign(field,{value:entry.name ?? '',maxLength:60,placeholder:'For example: sound card',oninput:() => { entry.name = field.value; }});
          field.dataset.key = 'name ' + c.id;
        }
        if (isOpen) choices(node(item,'div',null,'list'),c,cards);
      }
      drawing(board,{slots:id => {
        const card = cards.find(k => k.slot === id);
        return card ? {className:slot === id ? 'now' : 'used',note:card.title,run:() => {
          slot = id;
          render('installed ' + id);
          ui.activeElement?.scrollIntoView({block:'nearest'});
        }} : {className:slot === id ? 'now' : 'free',note:'empty',run:() => toggle(id)};
      }});
    },
    Drives() {
      const all = known(), left = all.filter(d => !placeOf(d.serial)), ends = shown().cables;
      if (!all.some(d => d.serial === chosen)) chosen = (left[0] ?? all[0])?.serial;
      heading('Where is each drive?',!all.length ? latest ? 'TrueNAS shows no drive with a serial.' : 'Waiting for TrueNAS.' : !left.length ? 'Each drive has a place.' :
        'Select a drive, then its place in the drawing or in the list. ' + left.length + ' of ' + all.length + (left.length === 1 ? ' has' : ' have') + ' no place.');
      const nameless = latest?.drives.filter(d => d.listed && !d.serial).length;
      if (nameless) node(aside,'p',plural(nameless,'drive') + ' without a serial of its own cannot get a place.');
      const list = node(aside,'div',null,'list');
      for (const d of all) {
        const isOpen = d.serial === chosen, place = placeOf(d.serial);
        const item = node(list,'div',null,'item' + (isOpen ? ' open' : ''));
        const row = button(item,'drive ' + d.serial,d.name,'row',() => select(d.serial));
        row.setAttribute('aria-expanded',String(isOpen));
        node(row,'small',[d.model,d.size,'serial ' + d.serial].filter(Boolean).join(', '));
        node(row,'small',place ? 'In ' + socketName(place) + (ends[d.serial] ? ', cable to ' + endName(ends[d.serial]) : '') : 'No place yet',place ? '' : 'note');
        if (isOpen) form(node(item,'div',null,'form'),d,place);
      }
      const current = all.find(d => d.serial === chosen);
      drawViews(id => {
        const serial = drives[id];
        if (serial) return {className:serial === chosen ? 'now' : 'used',note:all.find(d => d.serial === serial).name,run:() => select(serial)};
        return current && !!current.usb === usbOnly(id) ? {className:'free',note:'free',run:() => put(current,id,true)} : {className:'',note:'not for this drive'};
      });
    },
    Check() {
      const {chassis,board,cards} = parts();
      heading('Check and save','You can change each part later.');
      const list = node(aside,'div',null,'list');
      function line(name, texts, note) {
        const item = node(list,'div',null,'item'), text = node(item,'div');
        node(text,'small',name);
        for (const t of texts) node(node(text,'div'),'b',t);
        if (note) node(text,'small',note,name === 'Drives' ? 'note' : '');
        button(item,'change ' + name,'Change','',() => go(steps.indexOf(name))).setAttribute('aria-label','Change ' + name);
      }
      line('Case',[chassis.name]);
      line('Motherboard',[board.name],memorySummary(draft.dimms));
      line('Cards',cards.length ? cards.map(c => (c.title.trim() || c.name) + ' in ' + c.slot) : ['None']);
      if (watch) {
        const all = known(), left = all.filter(d => !placeOf(d.serial)).length;
        line('Drives',[!latest && !all.length ? 'Waiting for TrueNAS' : all.length - left + ' of ' + all.length + ' have a place'],left && 'You can save now and place the others later.');
      }
      if (views().some(([,part]) => positions(part).length)) {
        node(aside,'h4','Used positions');
        node(aside,'p',watch ? 'Select a free position in the drawing to mark it as used, when you do not know its drive.' :
          'Select a position in the drawing to mark it as used. This site cannot see your NAS.');
      }
      drawViews(id => {
        if (drives[id]) return {className:'used',note:'has a drive'};
        const on = draft.occupied.includes(id);
        return {className:on ? 'now' : 'free',note:on ? 'marked as used' : 'not marked',run() {
          draft.occupied = on ? draft.occupied.filter(other => other !== id) : [...draft.occupied,id];
          render();
        }};
      });
      node(aside,'h4','File');
      node(aside,'p',watch ? 'The file has your layout. With serials, it also has the place and the cable of each drive. Keep that file private.' :
        'Import this file on your NAS to place your drives. It has no serials.');
      if (watch) {
        const label = node(aside,'label',null,'check'), box = node(label,'input');
        Object.assign(box,{type:'checkbox',checked:serials,onchange:() => { serials = box.checked; }});
        box.dataset.key = 'serials';
        node(label,'span','Include serials (plain text)');
      }
      const files = node(aside,'div',null,'files');
      button(files,'download','Download JSON','',download);
      importer(files);
    },
  };
  const importer = parent => button(parent,'import','Import JSON','',() => file.click());

  const gives = part => [part.kind === 'kvm' ? 'remote screen and keyboard' : part.sockets?.length && plural(part.sockets.length,'M.2 socket'),
    part.ports && plural(part.ports,'SATA/SAS port')].filter(Boolean).join(', ') || 'no drives';
  function toggle(id) {
    slot = slot === id ? undefined : id;
    render('slot ' + id);
  }
  function choices(parent, c, cards) {
    // The general card without a type is the last choice.
    const all = ['card','carrier','kvm'].flatMap(kind => library.filter(p => p.kind === kind)).sort((a,b) => (a.id === 'other-card') - (b.id === 'other-card'));
    for (const part of all) {
      const {kind} = part, few = part.lanes > c.lanes;
      const no = kind === 'kvm' && cards.some(k => k.kind === kind) ? 'There is already a KVM' : kind !== 'card' && few ? 'Needs ' + plural(part.lanes,'lane') : '';
      const row = button(parent,'card ' + part.id,part.name,'row',() => {
        draft.cards.push({slot:c.id,id:part.id});
        slot = undefined;
        render((part.id === 'other-card' ? 'name ' : 'slot ') + c.id);
      });
      // The catalog has the lanes of a slot, not its length. A long slot can have few lanes.
      node(row,'small',no || gives(part) + (few ? '. Made for ' + plural(part.lanes,'lane') + ', so check that it fits.' : ''));
      row.disabled = !!no;
    }
  }
  function remove(card) {
    const ids = positions(card), ends = ports({sata:{count:0}},[card]);
    const count = new Set([...ids.map(id => drives[id]).filter(Boolean),...Object.keys(cables).filter(serial => ends.includes(cables[serial]))]).size;
    if (count && !confirm('Remove ' + card.title + '? ' + plural(count,'drive') + (count === 1 ? ' loses its' : ' lose their') + ' place or cable.')) return;
    if (slot === card.slot) slot = undefined;
    draft.cards = draft.cards.filter(c => c.slot !== card.slot);
    draft.occupied = draft.occupied.filter(id => !ids.includes(id));
    drives = without(drives,id => ids.includes(id));
    cables = without(cables,(serial,end) => ends.includes(end));
    render('slot ' + card.slot);
  }

  function shown() {
    const {chassis,board,cards} = parts(), places = positions(chassis,board,...cards), ends = ports(board,cards);
    return {drives:without(drives,id => !places.includes(id)),cables:without(cables,(serial,end) => !ends.includes(end))};
  }
  const placeOf = serial => Object.entries(shown().drives).find(([,other]) => other === serial)?.[0];
  const endName = end => end === 'Board' ? 'the motherboard' : end.includes('/') ? 'port ' + end.split('-').at(-1) + ' of the card in ' + end.split('/')[0] : end + ' on the motherboard';
  // A drive that is not connected now keeps its place, so it stays in the list.
  function known() {
    const found = (latest?.drives ?? []).filter(d => d.serial);
    const lost = Object.entries(shown().drives).filter(([,serial]) => !found.some(d => d.serial === serial));
    return [...found,...lost.map(([id,serial]) => ({serial,usb:usbOnly(id),name:latest ? 'Not connected' : 'Drive'}))];
  }
  function select(serial) {
    chosen = serial;
    const place = placeOf(serial);
    if (place && !(views().find(([name]) => name === view)?.[1].sockets ?? []).some(s => s.id === place)) {
      view = views().find(([,part]) => part.sockets?.some(s => s.id === place))?.[0];
    }
    render('drive ' + serial);
  }
  // Only a drive in the case has a cable to choose. An NVMe or USB drive never has.
  const cabled = (drive, id) => !drive.usb && !/^nvme/.test(drive.name) && positions(parts().chassis).includes(id);
  function put(drive, id, inDrawing) {
    const {serial} = drive;
    drives = without(drives,(place,other) => other === serial);
    if (id) drives[id] = serial;
    if (!cabled(drive,id)) delete cables[serial];
    // From the drawing, a drive without a cable is ready, so the next one opens.
    if (inDrawing && !cabled(drive,id)) chosen = known().find(d => !placeOf(d.serial))?.serial ?? chosen;
    render();
  }
  function form(parent, drive, place) {
    const {chassis,board,cards} = parts();
    function choice(text, key, none, current, groups, set) {
      const field = node(node(parent,'label',text),'select');
      field.dataset.key = key;
      node(field,'option',none).value = '';
      for (const [name,options] of groups) {
        if (!options.length) continue;
        const group = node(field,'optgroup');
        group.label = name;
        for (const [id,label,owner] of options) {
          const taken = !!owner && owner !== drive.serial;
          Object.assign(node(group,'option',label + (taken ? ' (used)' : '')),{value:id,disabled:taken,selected:id === current});
        }
      }
      field.onchange = () => set(field.value);
    }
    const groups = of => [['Case',of(chassis)],['Motherboard',of(board)],...cards.map(c => [c.title + ' in ' + c.slot,of(c)])];
    choice('Place','place','Choose a place',place,groups(part => positions(part).filter(id => usbOnly(id) === !!drive.usb).map(id => [id,id.split('/').at(-1),drives[id]])),id => put(drive,id));
    if (!cabled(drive,place)) return;
    const user = end => end !== 'Board' && Object.keys(cables).find(serial => cables[serial] === end);
    const ends = list => list.map(end => [end,end === 'Board' ? 'Any port' : end.split('/').at(-1).replace('-',' '),user(end)]);
    choice('Cable goes to (optional)','cable','Not set',cables[drive.serial],
      groups(part => part === chassis ? [] : ends(part === board ? ports(board,[]) : ports({sata:{count:0}},[part]))),end => {
        if (end) cables[drive.serial] = end;
        else delete cables[drive.serial];
        render();
      });
  }

  function places(board) {
    const box = ([x,y,w,h]) => ({x:x + w / 2,y:y + h / 2,w,h});
    const along = board.panel?.sockets.map(s => s.along);
    return {
      'Processor socket':board.cpu && [box(board.cpu)],
      'Memory slots':board.memory?.map(box),
      'PCIe slots':board.connectors.map(c => box([c.x - 6,board.size[1] * .1,12,board.size[1] * .5])),
      'M.2 sockets':board.sockets.map(s => ({...s,w:(s.drive ?? board.drive)[0],h:(s.drive ?? board.drive)[1]})),
      'SATA ports':board.sata?.area && [box(board.sata.area)],
      'Rear USB ports':along && [box([Math.min(...along) - 9,0,Math.max(...along) - Math.min(...along) + 18,24])],
    };
  }
  function inventory(board, chassis) {
    const counts = {};
    for (const {lanes} of board.connectors) counts[lanes] = (counts[lanes] ?? 0) + 1;
    const facts = [['Processor socket',board.socket],['Memory slots',board.memorySlots && [board.memorySlots.count,board.memorySlots.type].filter(Boolean).join(' × ')],
      ['PCIe slots',Object.entries(counts).reverse().map(([lanes,n]) => n + ' × x' + lanes).join(', ')],
      [board.formFactor === 'manual' ? 'Numbered positions' : 'M.2 sockets',board.sockets.length],['SATA ports',board.sata?.count],
      ['Rear USB ports',board.panel?.sockets.length],['Front USB ports',chassis.panel?.sockets.length]].filter(([,value]) => value);
    node(aside,'h4',board.name);
    if (!facts.length) return void node(aside,'p','The catalog has no slots or ports for this motherboard.');
    const list = node(aside,'div',null,'list facts');
    for (const [name,value] of facts) {
      const row = button(list,'fact ' + name,'','fact',() => {
        activeDimm = undefined;
        marked = marked === name ? undefined : name;
        render();
      });
      node(row,'span',name);
      node(row,'b',String(value));
      row.disabled = !places(board)[name]?.length;
      row.setAttribute('aria-pressed',String(marked === name));
    }
    if (places(board)[facts[0][0]]?.length) node(aside,'p','Select a line to see it in the drawing.');
    if (latest?.once?.model) node(aside,'p','CPU reported by TrueNAS: ' + latest.once.model);
    if (board.memorySlots) {
      if (marked === 'Memory slots') memoryEditor(board);
      else button(aside,'memory','Edit memory slots','',() => { marked = 'Memory slots'; render('dimm 0'); });
    }
  }

  function memoryEditor(board) {
    node(aside,'p','Select the capacity of each module. The drawing highlights the selected slot. Leave unverified slots as Unknown.');
    const grid = node(aside,'div',null,'ram');
    const values = draft.dimms ?? Array(board.memorySlots.count).fill(null);
    values.forEach((value,i) => {
      const field = node(node(grid,'label','Slot ' + (i+1)),'select');
      field.dataset.key = 'dimm ' + i;
      for (const n of new Set([null,0,1,2,4,8,12,16,24,32,48,64,96,128,192,256,512,1024,value])) {
        node(field,'option',n === null ? 'Unknown' : n === 0 ? 'Empty' : n + ' GiB').value = n ?? '';
      }
      field.value = value ?? '';
      field.onfocus = () => {
        if (activeDimm === i) return;
        activeDimm = i;
        article.firstChild.replaceChildren();
        drawing(board);
      };
      field.onchange = () => {
        activeDimm = i;
        values[i] = field.value === '' ? null : Number(field.value);
        if (values.every(n => n === null)) delete draft.dimms;
        else draft.dimms = values;
        render(field.dataset.key);
      };
    });
  }

  const ready = i => i === 0 || !!draft.chassis && (i === 1 || !!draft.board);
  function go(i) {
    if (!ready(i)) return;
    step = i;
    search = '';
    showPositions = false;
    slot = marked = view = undefined;
    render('heading');
    section.scrollIntoView({block:'start'});
  }
  // `focus` is the key of the part that gets the keyboard. Without it, the same part keeps it.
  function render(focus = ui.activeElement?.dataset.key) {
    if (state() !== last && message.textContent.startsWith('Saved')) message.textContent = '';
    const scrolled = aside.querySelector('.scroll')?.scrollTop;
    article.replaceChildren();
    aside.replaceChildren();
    node(article,'div',null,'stay');
    pages[steps[step]]();
    trail.replaceChildren();
    steps.forEach((name,i) => {
      const done = i < step;
      const element = button(node(trail,'li'),'step ' + name,'',done ? 'done' : '',() => go(i));
      node(element,'i',done ? '✓' : String(i + 1));
      node(element,'span',name);
      element.setAttribute('aria-label',name + (done ? ', done' : ''));
      if (i === step) element.setAttribute('aria-current','step');
      element.disabled = !ready(i);
    });
    if (!step) importer(node(aside,'div',null,'files'));
    const end = step === steps.length - 1;
    back.disabled = !step;
    back.onclick = () => go(step - 1);
    next.textContent = end ? 'Save layout' : 'Next: ' + steps[step + 1];
    next.disabled = !end && !ready(step + 1);
    next.onclick = end ? save : () => go(step + 1);
    if (!focus) return;
    const list = aside.querySelector('.scroll');
    if (list && scrolled !== undefined && focus !== 'heading') list.scrollTop = scrolled;
    const target = focus === 'heading' ? aside.querySelector('h3') : [...section.querySelectorAll('[data-key]')].find(e => e.dataset.key === focus && !e.disabled);
    target?.focus({preventScroll:true});
  }

  function save() {
    if (damaged && !confirm('Replace the saved data that Bayview could not read?')) return;
    try {
      const config = clean();
      if (watch) storage.save(config,{drives,cables});
      else storage?.set(JSON.stringify(config));
      damaged = false;
      keep(config,{drives,cables});
      message.textContent = watch ? 'Saved for this NAS.' : 'Saved in this browser.';
    } catch { message.textContent = 'Not saved. The browser storage is not available. Download the file.'; }
    render();
  }
  function download() {
    const full = watch && serials;
    if (full && damaged) return void (message.textContent = 'No file. Bayview could not read all saved drive data.');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify({...clean(),...full && {assignments:shown().drives,cables:shown().cables}},null,2)],{type:'application/json'}));
    link.download = full ? 'bayview-private.json' : 'enclosure.json';
    link.click();
    message.textContent = full ? 'The file has serials in plain text.' : 'The file has no serials.';
    setTimeout(() => URL.revokeObjectURL(link.href),30000);
    serials = false;
    render();
  }
  async function receive() {
    const chosenFile = file.files[0];
    file.value = '';
    if (!chosenFile) return;
    try {
      if (chosenFile.size > 65536) throw new Error('Oversized file');
      const input = upgrade(library,JSON.parse(await chosenFile.text()));
      const config = configuration(library,input);
      if (!Object.hasOwn(input,'assignments')) {
        message.textContent = 'Imported. Select Save layout to keep it.';
        use(config,records(config));
      } else if (!watch) {
        message.textContent = 'This file has serials. Import it in Bayview on your NAS.';
        return;
      } else {
        const found = {drives:input.assignments,cables:input.cables ?? {}};
        try {
          if (!storage.restore(config,found)) return void (message.textContent = 'Not restored.');
        } catch { return void (message.textContent = 'Not restored. The places in the file are not valid, or the storage is not available.'); }
        damaged = false;
        keep(config,found);
        message.textContent = 'Restored and saved. Compare the drives with their labels.';
      }
      step = steps.length - 1;
      view = undefined;
      render('heading');
    } catch { message.textContent = 'This file is not a valid layout, or this version of Bayview does not have its hardware.'; }
  }

  last = state();
  open();
  render();
  const facts = result => JSON.stringify([result?.once?.system_product,result?.once?.model,result?.drives.map(d => [d.serial,d.name,d.model,d.size,d.usb,d.listed])]);
  const stop = watch?.(result => {
    if (!result) return;
    const same = facts(result) === facts(latest);
    // Before the first reading, only drives with a place are in the list. Now the first one without a place opens.
    if (!latest) chosen = undefined;
    latest = result;
    if (!same) render();
  });
  return {changed:() => state() !== last,stop:() => stop?.()};
}
