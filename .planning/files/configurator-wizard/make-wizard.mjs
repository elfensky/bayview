// Clickable mockup of the configurator wizard. Real drawings, invented drives.
// node make-wizard.mjs [step 0-4] [phone] > wizard.html
import {readFileSync} from 'node:fs';
const lib = JSON.parse(readFileSync(new URL('../../../web/catalog.json',import.meta.url))).components;
const pick = id => lib.find(p => p.id === id);
const parts = {cases:['antec-p100','sliger-cx4150a'].map(pick), board:pick('gigabyte-x399-aorus-pro'), m2:pick('asus-hyper-m2-x16-v2'), kvm:pick('sipeed-nanokvm-pcie')};
const [start='0',phone=''] = process.argv.slice(2);
const app = String.raw`
const {cases,board,m2,kvm} = P, $ = s => document.querySelector(s);
const STEPS = ['Case','Motherboard','Cards','Drives','Check'];
const range = (n,f) => Array.from({length:n},(_,i) => f(i+1));
const CARDS = [
  {id:'m2',name:m2.name,type:'M.2 card',lanes:16,m2:4,text:'4 M.2 sockets'},
  {id:'gpu',name:'Graphics card',type:'Graphics',lanes:16,text:'no drives'},
  {id:'hba',name:'HBA, 8 ports',type:'Storage controller',lanes:8,ports:8,text:'8 SATA/SAS ports'},
  {id:'net',name:'Network card',type:'Network',lanes:4,text:'no drives'},
  {id:'kvm',name:kvm.name,type:'KVM',lanes:1,text:'remote screen and keyboard'},
  {id:'other',name:'Other card',type:'Other',lanes:1,text:'give it your own name'}];
const DRIVES = [...range(4,i => ({id:'hdd'+i,name:'8 TB hard disk',end:'100'+i,bus:'SATA'})),
  ...range(2,i => ({id:'ssd'+i,name:'1 TB SSD',end:'200'+i,bus:'SATA'})),
  ...range(3,i => ({id:'nvme'+i,name:'2 TB NVMe SSD',end:'300'+i,bus:'NVMe'}))];
const INV = [['Processor socket','TR4','cpu'],['Memory slots','8 × DDR4','memory'],['PCIe slots','5: two x16, two x8, one x4','pcie'],
  ['M.2 sockets','3','m2'],['SATA ports','8','sata'],['Rear USB ports','10','usb']];
const BOXES = {cpu:[board.cpu],memory:board.memory,pcie:board.connectors.map(c => [c.x-6,38,12,104]),m2:board.sockets.map(s => [s.x-12,s.y-41,24,82]),
  sata:[[57,226,59,18]],usb:[[148,0,152,29]]};
const S = {step:START,case:'antec-p100',board:true,cards:START>2?{PCIEX16_1:'gpu',PCIEX16_2:'m2',PCIEX8_1:'hba'}:START===2?{PCIEX16_2:'m2'}:{},
  open:START===2?'PCIEX16_1':null,mark:START===1?'pcie':null,q:'',drive:'hdd1',view:'Case',
  place:START>2?{hdd1:'Tray-1',hdd2:'Tray-2',nvme1:'PCIEX16_2/M2_1'}:{},cable:START>2?{hdd1:'PCIEX8_1/1'}:{}};
if (START===3) S.drive = 'hdd3';
const chassis = () => cases.find(c => c.id === S.case), card = id => CARDS.find(c => c.id === id);
const esc = t => t.replace(/[<&"]/g,c => '&#'+c.charCodeAt(0)+';');
const short = id => id.replace('_32G','').replace('PCIEX','x').replace('Tray-','');
const taken = (map,id) => Object.keys(map).find(d => map[d] === id);
const pc = (v,m) => (100*v/m)+'%';
const at = (x,y,w,h,[W,H]) => 'left:'+pc(x,W)+';top:'+pc(y,H)+';width:'+pc(w,W)+';height:'+pc(h,H);
function onBoard(s) { const c = chassis(), [x,y,w,h] = c.mount, [W,H] = board.size;
  return c.turned ? {x:x+s.y*w/H,y:y+(W-s.x)*h/W} : {x:x+s.x*w/W,y:y+s.y*h/H}; }
function fig(part,inner) { return '<figure style="aspect-ratio:'+part.size.join('/')+'"><img alt="'+esc(part.name)+'" src="'+part.image+'" style="inset:0;width:100%;height:100%">'+inner+'</figure>'; }
function boardInCase() { const c = chassis(); let [x,y,w,h] = c.mount; if (c.turned) [x,y,w,h] = [x+(w-h)/2,y+(h-w)/2,h,w];
  return '<img alt="" src="'+board.image+'" style="'+at(x,y,w,h,c.size)+(c.turned?';transform:rotate(-90deg)':'')+'">'; }
const pin = (s,size,id,label,cls,act) => '<button class="pin '+cls+'" style="left:'+pc(s.x,size[0])+';top:'+pc(s.y,size[1])+'" data-act="'+act+'" data-id="'+id+'" aria-label="'+esc(label)+'">'+short(id.split('/').pop())+'</button>';
function placePin(s,size,id,label) { const d = taken(S.place,id), a = DRIVES.find(d => d.id === S.drive), fits = id.startsWith('Tray') ? a.bus === 'SATA' : a.bus === 'NVMe';
  return pin(s,size,id,label+(d?', used':', free'),d === S.drive ? 'now' : d ? 'used' : fits ? 'free' : 'no',d || !fits ? 'none' : 'place'); }
function slotLabel(id) { const [slot,sub] = id.split('/'); return sub ? card(S.cards[slot]).name+', '+sub+' (slot '+slot+')' : id.startsWith('Tray') ? 'Case, tray '+id.slice(5) : 'Motherboard, '+id; }
const VIEWS = {
  0:() => fig(chassis(),''),
  1:() => fig(board,(BOXES[S.mark]||[]).map(b => '<i class="box" style="'+at(...b,board.size)+'"></i>').join('')),
  2:() => fig(board,board.connectors.map((c,i) => pin({x:c.x,y:i%2?56:34},board.size,c.id,'Slot '+c.id,S.open===c.id?'now':S.cards[c.id]?'used':'free','slot')).join('')),
  3:() => { const slots = Object.entries(S.cards).filter(([,c]) => c === 'm2');
    const tabs = ['Case','Motherboard',...slots.map(([s]) => 'M.2 card')], c = chassis();
    const v = tabs.includes(S.view) ? S.view : 'Case';
    const draw = v === 'Case' ? fig(c,boardInCase()+(c.sockets||[]).map(s => placePin(s,c.size,s.id,'Tray '+s.id)).join('')+board.sockets.map(s => placePin(onBoard(s),c.size,s.id,s.id)).join('')) :
      v === 'Motherboard' ? fig(board,board.sockets.map(s => placePin(s,board.size,s.id,s.id)).join('')) :
      fig(m2,m2.sockets.map(s => placePin(s,m2.size,slots[0][0]+'/'+s.id,s.id)).join(''));
    return '<div class="tabs">'+[...new Set(tabs)].map(t => '<button data-act="view" data-id="'+t+'" aria-pressed="'+(t===v)+'">'+t+'</button>').join('')+'</div>'+draw; },
  4:() => { const c = chassis(); return fig(c,boardInCase()+[...(c.sockets||[]).map(s => [s,s]),...board.sockets.map(s => [s,onBoard(s)])].map(([s,p]) => pin(p,c.size,s.id,s.id,taken(S.place,s.id)?'used':'no','none')).join('')); }};
const opt = (id,text,sel,dis) => '<option value="'+id+'"'+(sel?' selected':'')+(dis?' disabled':'')+'>'+esc(text)+'</option>';
const group = (name,html) => html ? '<optgroup label="'+esc(name)+'">'+html+'</optgroup>' : '';
function driveForm(d) {
  const o = (map,id,text) => { const by = taken(map,id); return opt(id,text+(by && by !== d.id?' (used)':''),by === d.id,by && by !== d.id); };
  const cards = kind => Object.entries(S.cards).filter(([,c]) => card(c)[kind]);
  if (d.bus === 'NVMe') return '<label>Socket<select data-set="place"><option value="">Choose a socket</option>'+
    group('Motherboard',board.sockets.map(s => o(S.place,s.id,s.id)).join(''))+
    cards('m2').map(([s,c]) => group(card(c).name+' in '+s,m2.sockets.map(k => o(S.place,s+'/'+k.id,k.id)).join(''))).join('')+'</select></label>';
  return '<label>Place in the case<select data-set="place"><option value="">Choose a tray</option>'+(chassis().sockets||[]).map(s => o(S.place,s.id,'Tray '+s.id.slice(5))).join('')+'</select></label>'+
    '<label><span>Cable goes to (optional)</span><select data-set="cable"><option value="">Not set</option>'+
    group('Motherboard',range(8,i => o(S.cable,'SATA '+i,'SATA port '+i)).join(''))+
    cards('ports').map(([s,c]) => group(card(c).name+' in '+s,range(8,i => o(S.cable,s+'/'+i,'Port '+i)).join(''))).join('')+'</select></label>';
}
const cableText = id => !id ? '' : id.startsWith('SATA') ? 'motherboard '+id : 'HBA port '+id.split('/')[1];
const PANES = {
  0:() => ['Which case do you have?','Choose the model. The drawing shows its drive trays.','<input type="search" placeholder="Search cases" aria-label="Search cases" value="'+esc(S.q)+'"><div class="list">'+
    cases.filter(c => c.name.toLowerCase().includes(S.q.toLowerCase())).map(c => '<button class="row" data-act="case" data-id="'+c.id+'" aria-pressed="'+(S.case===c.id)+'"><b>'+c.name+'</b><small>'+((c.sockets||[]).length?c.sockets.length+' drive trays':'No drive trays in the drawing')+', '+c.panel.sockets.length+' front USB</small></button>').join('')+
    '<button class="row" data-act="none"><b>My case is not in the list</b><small>Use a plain case and numbered trays</small></button></div>'],
  1:() => ['Which motherboard is in it?','TrueNAS reports this board. Check that it is right.','<div class="list"><button class="row" aria-pressed="true" data-act="none"><b>'+board.name+'</b><small>ATX, fits '+chassis().name+'</small></button><button class="row" data-act="none"><b>Choose another board</b><small>Search the list</small></button></div>'+
    '<h4>What this board has</h4><p>Select a line to see it in the drawing.</p><div class="list inv">'+INV.map(([n,v,k]) => '<button class="line" data-act="mark" data-id="'+k+'" aria-pressed="'+(S.mark===k)+'"><span>'+n+'</span><b>'+v+'</b></button>').join('')+'</div>'],
  2:() => ['Which cards are in the PCIe slots?','Add a card to each slot you use. Leave the others empty.','<div class="list">'+board.connectors.map(c => { const k = card(S.cards[c.id]), open = S.open === c.id;
    return '<div class="slot'+(open?' open':'')+'"><div><b>'+(k?k.name:'Empty')+'</b><small>'+c.id+', x'+c.lanes+(k?', '+k.text:'')+'</small></div>'+
      (k?'<button data-act="remove" data-id="'+c.id+'" aria-label="Remove card from '+c.id+'">Remove</button>':'<button class="'+(open?'':'main')+'" data-act="slot" data-id="'+c.id+'" aria-expanded="'+open+'">'+(open?'Close':'Add card')+'</button>')+
      (open?'<div class="pick">'+CARDS.map(k => '<button class="row" data-act="add" data-id="'+k.id+'"'+(k.lanes>c.lanes?' disabled':'')+'><b>'+k.name+'</b><small>'+(k.lanes>c.lanes?'Needs an x'+k.lanes+' slot':k.type+', '+k.text)+'</small></button>').join('')+'</div>':'')+'</div>'; }).join('')+'</div>'],
  3:() => { const left = DRIVES.filter(d => !S.place[d.id]).length;
    return ['Where is each drive?',left?'Select a drive, then select its place in the drawing or in the list. '+left+' of '+DRIVES.length+' have no place.':'All '+DRIVES.length+' drives have a place.','<div class="list">'+DRIVES.map(d => { const on = S.drive === d.id, p = S.place[d.id];
      return '<div class="drive'+(on?' open':'')+'"><button class="row" data-act="drive" data-id="'+d.id+'" aria-expanded="'+on+'"><b>'+d.name+' <span>'+d.bus+'</span></b><small>Serial ends '+d.end+'. '+(p?slotLabel(p)+(S.cable[d.id]?', cable to '+cableText(S.cable[d.id]):''):'No place yet')+'</small></button>'+(on?'<div class="form">'+driveForm(d)+'</div>':'')+'</div>'; }).join('')+'</div>']; },
  4:() => { const left = DRIVES.filter(d => !S.place[d.id]).length, n = Object.keys(S.cards).length;
    const rows = [[0,'Case',chassis().name],[1,'Motherboard',board.name],[2,'Cards',n?Object.entries(S.cards).map(([s,c]) => card(c).name+' in '+s).join('<br>'):'None'],[3,'Drives',(DRIVES.length-left)+' of '+DRIVES.length+' have a place'+(left?'<br><em>'+left+' without a place. You can save and do this later.</em>':'')]];
    return ['Check and save','You can change each part later.','<div class="list">'+rows.map(([i,n,v]) => '<div class="slot"><div><small>'+n+'</small><b>'+v+'</b></div><button data-act="go" data-id="'+i+'" aria-label="Change '+n+'">Change</button></div>').join('')+'</div>']; }};
function draw(focus) {
  const [title,text,body] = PANES[S.step](), last = S.step === 4;
  $('#app').innerHTML = '<header><strong>Bayview</strong><ol>'+STEPS.map((n,i) => '<li><button data-act="go" data-id="'+i+'"'+(i===S.step?' aria-current="step"':'')+' class="'+(i<S.step?'done':'')+'"><i>'+(i<S.step?'✓':i+1)+'</i><span>'+n+'</span></button></li>').join('')+'</ol></header>'+
    '<div class="work"><article>'+VIEWS[S.step]()+'</article><aside><h3 tabindex="-1">'+title+'</h3><p>'+text+'</p>'+body+'</aside></div>'+
    '<footer><button data-act="go" data-id="'+(S.step-1)+'"'+(S.step?'':' disabled')+'>Back</button><small role="status">'+(S.saved?'Saved (mockup only)':'Step '+(S.step+1)+' of 5')+'</small><button class="main" data-act="'+(last?'save':'go')+'" data-id="'+(S.step+1)+'">'+(last?'Save layout':'Next: '+STEPS[S.step+1])+'</button></footer>';
  const f = focus && $(focus); if (f) f.focus({preventScroll:true});
}
const next = () => { const d = DRIVES.find(d => !S.place[d.id]); if (d) S.drive = d.id; };
const ACT = {go:i => { S.step = +i; S.open = null; S.saved = false; if (S.step===3) next(); },case:id => { S.case = id; for (const d in S.place) if (S.place[d].startsWith('Tray')) delete S.place[d]; },mark:k => S.mark = S.mark===k?null:k,
  slot:id => { if (!S.cards[id]) S.open = S.open===id?null:id; },add:id => { S.cards[S.open] = id; S.open = null; },
  remove:id => { delete S.cards[id]; for (const m of [S.place,S.cable]) for (const d in m) if (m[d].startsWith(id+'/')) delete m[d]; },
  drive:id => S.drive = id,view:v => S.view = v,place:id => { S.place[S.drive] = id; if (DRIVES.find(d => d.id===S.drive).bus==='NVMe') next(); },save:() => S.saved = true,none:() => {}};
document.addEventListener('click',e => { const b = e.target.closest('[data-act]'); if (!b) return;
  const {act,id} = b.dataset; ACT[act](id); draw(act==='go' ? 'h3' : '[data-act="'+act+'"][data-id="'+id+'"]'); });
document.addEventListener('change',e => { const k = e.target.dataset.set; if (!k) return; if (e.target.value) S[k][S.drive] = e.target.value; else delete S[k][S.drive]; draw('[data-set="'+k+'"]'); });
document.addEventListener('input',e => { if (e.target.type !== 'search') return; S.q = e.target.value; const n = e.target.selectionStart; draw('input[type=search]'); $('input[type=search]').setSelectionRange(n,n); });
for (const b of document.querySelectorAll('[data-width]')) b.onclick = () => { $('#app').className = b.dataset.width; for (const o of document.querySelectorAll('[data-width]')) o.setAttribute('aria-pressed',String(o===b)); };
draw();`;
const css = `
.size{display:flex;gap:6px;margin:0 0 10px;align-items:center;font:14px var(--font-sans,system-ui);color:var(--foreground)}
.size button{font:inherit;padding:7px 12px;border:1px solid var(--border,#888);border-radius:6px;background:transparent;color:inherit;cursor:pointer}
.size button[aria-pressed=true]{background:var(--foreground,#222);color:var(--background,#fff)}
#app{container-type:inline-size;color:#eff6fa;background:#172734;border:1px solid #425766;border-radius:10px;overflow:hidden;font:15px/1.4 system-ui;color-scheme:dark;overflow-wrap:anywhere}
#app.phone{max-width:375px;margin:auto}
#app *{box-sizing:border-box;min-width:0}
#app h3,#app h4,#app p,#app ol{margin:0;padding:0}
#app h3{font-size:19px;outline:0}#app h4{font-size:15px;margin-top:16px}
#app p,#app small{color:#bcd0dd}#app p{margin:4px 0 12px}#app small{display:block;font-size:13px}
#app button,#app select,#app input{font:inherit;color:#eff6fa;background:#243c4d;border:1px solid #617c8f;border-radius:6px;min-height:44px;padding:8px 12px;cursor:pointer;max-width:100%}
#app button:disabled{opacity:.5;cursor:default}
#app :focus-visible{outline:3px solid #ffc977;outline-offset:2px}
#app .main{background:#83d9ff;color:#092334;border-color:#83d9ff;font-weight:650}
#app header{display:flex;align-items:center;gap:18px;padding:10px 16px;border-bottom:1px solid #425766}
#app header strong{font-size:19px}
#app ol{display:flex;flex:1;list-style:none;justify-content:space-between}
#app ol button{display:flex;gap:7px;align-items:center;background:none;border:0;padding:4px 6px;color:#bcd0dd;font-size:14px}
#app ol i{font-style:normal;width:26px;height:26px;border-radius:50%;border:1px solid #617c8f;display:grid;place-items:center;font-size:13px}
#app ol [aria-current]{color:#fff;font-weight:650}#app ol [aria-current] i{background:#83d9ff;color:#092334;border-color:#83d9ff}
#app ol .done i{color:#9be2ff;border-color:#83d9ff}
.work{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,44%)}
.work article{background:#101d28;padding:16px}.work aside{padding:16px;border-left:1px solid #425766}
#app figure{position:relative;margin:0 auto;width:100%;max-width:560px}#app figure img{position:absolute;display:block}
.box{position:absolute;border:2px solid #83d9ff;background:#83d9ff44;border-radius:3px}
#app .pin{position:absolute;transform:translate(-50%,-50%);min-height:26px;min-width:30px;padding:2px 6px;font-size:12px;border-radius:14px;background:#101d28;box-shadow:0 1px 4px #000;white-space:nowrap}
#app .pin.free{border:2px solid #83d9ff}#app .pin.used{background:#46647a}#app .pin.now{background:#83d9ff;color:#092334;font-weight:650}#app .pin.no{opacity:.55;cursor:default}
.tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}#app .tabs [aria-pressed=true]{background:#83d9ff;color:#092334;border-color:#83d9ff}
.list{display:grid;gap:8px;margin-top:10px}
#app .row{display:block;width:100%;text-align:left}#app .row[aria-pressed=true]{border:2px solid #83d9ff;background:#1d4257}
#app .inv{gap:0}#app .line{display:flex;justify-content:space-between;gap:12px;width:100%;background:none;border:0;border-bottom:1px solid #34495a;border-radius:0;padding:8px 6px;text-align:left}
#app .line b{text-align:right}#app .line[aria-pressed=true]{background:#1d4257}
#app input[type=search]{width:100%;cursor:text}
.slot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border:1px solid #425766;border-radius:6px;padding:8px 10px}
.slot>div:first-child{flex:1}.slot.open,.drive.open{border:2px solid #83d9ff}
.pick{flex-basis:100%;display:grid;gap:6px}
.drive{border:1px solid #425766;border-radius:6px}#app .drive .row{background:none;border:0}
.drive b span{font-weight:400;font-size:12px;border:1px solid #617c8f;border-radius:4px;padding:0 5px}
.form{display:grid;gap:10px;padding:2px 12px 12px}.form label{display:grid;gap:4px;font-size:14px}#app .form label small{display:inline}
#app em{font-style:normal;font-weight:400;color:#ffc977;font-size:14px}
#app footer{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-top:1px solid #425766}
@container(max-width:640px){
 #app header{display:block;padding:10px 12px}#app ol{margin-top:6px}#app ol button{padding:4px}
 #app ol button span{display:none}#app ol [aria-current] span{display:inline}
 .work{grid-template-columns:100%}.work article{padding:12px}.work aside{border:0;border-top:1px solid #425766;padding:14px 12px}
 #app figure{max-width:340px}#app footer{padding:10px 12px;position:sticky;bottom:0;background:#172734}
}`;
process.stdout.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Configurator wizard</title><style>${css}</style></head><body>
<div class="size"><button data-width="" aria-pressed="${!phone}">Desktop</button><button data-width="phone" aria-pressed="${!!phone}">Phone</button></div>
<div id="app" class="${phone}"></div><script>const START=${+start};const P=${JSON.stringify(parts).replace(/</g,'\\u003c')};${app}</script></body></html>`);
