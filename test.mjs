import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { configuration, upgrade, hardware, ports, socketName, matchPart, positions, onBoard, seat, marks, spread, usbOnly } from './web/map.js';
import { mount } from './web/wizard.js';
import { checkDrawing } from './rules.mjs';
import { serialReports, readVdevs } from './src/monitor.js';
import { driveHealth, placeDrives, faults, driveFact, machineFacts, hardwareLabels, inventory, resolveDisk, observe, isSignedIn, report, storageLines, readPage, checkedAssignments, checkedCables } from './src/monitor.js';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const library = json('hardware/index.json').components.filter(p => p.kind !== 'socket').map(p => json('hardware/'+p.id+'/profile.json'));
const sample = { version:1, chassis:'sliger-cx4150a', board:'gigabyte-x399-aorus-pro',
  carrier:'asus-hyper-m2-x16-v2',connector:'PCIEX16_1',occupied:['M2M_32G','M2_1'] };
const hyper = {slot:'PCIEX16_1',id:'asus-hyper-m2-x16-v2'}, nano = {slot:'PCIEX4',id:'sipeed-nanokvm-pcie'};
const layout = { version:2, chassis:sample.chassis, board:sample.board, cards:[hyper], occupied:['M2M_32G','PCIEX16_1/M2_1'] };

test('export contains hardware selections only', () => {
  assert.deepEqual(configuration(library,{...layout,assignments:{M2_1:'TEST-A'},extra:'ignored'}),layout);
});
test('a version 1 layout opens as version 2 with the same positions', () => {
  assert.deepEqual(configuration(library,sample),layout);
  assert.deepEqual(configuration(library,withKvm),{...layout,cards:[hyper,nano],occupied:['PCIEX16_1/M2_1','KVM']});
  assert.deepEqual(configuration(library,{...sample,carrier:null,connector:null,occupied:['M2Q_32G']}),{...layout,cards:[],occupied:['M2Q_32G']});
  assert.deepEqual(upgrade(library,{...sample,assignments:{M2_1:'TEST-A',M2Q_32G:'TEST-B'}}).assignments,{'PCIEX16_1/M2_1':'TEST-A',M2Q_32G:'TEST-B'});
  assert.equal(upgrade(library,{...sample,assignments:42}).assignments,42,'a bad backup is refused later, not repaired');
});
test('a layout has one card per slot, in the order of the board', () => {
  const second = {slot:'PCIEX16_2',id:hyper.id}, other = {slot:'PCIEX8_1',id:'other-card',name:'Sound card'};
  const full = {...layout,cards:[hyper,other,nano,second],occupied:['PCIEX16_1/M2_1','PCIEX16_2/M2_1']};
  assert.deepEqual(configuration(library,{...full,cards:[second,nano,other,hyper]}),full);
  configuration(library,{...layout,cards:[{slot:'PCIEX4',id:'hba-8-port'}],occupied:[]});
  const parts = hardware(library,full);
  assert.deepEqual(parts.cards.map(c=>[c.slot,c.title,c.short]),[['PCIEX16_1','ASUS Hyper M.2 X16 V2','Card'],['PCIEX8_1','Sound card','Card'],
    ['PCIEX4','Sipeed NanoKVM PCIe','KVM'],['PCIEX16_2','ASUS Hyper M.2 X16 V2','Card']]);
  assert.deepEqual(positions(...parts.cards).slice(0,5),['PCIEX16_1/M2_1','PCIEX16_1/M2_2','PCIEX16_1/M2_3','PCIEX16_1/M2_4','KVM']);
  assert.equal(socketName('PCIEX16_1/M2_1'),'M2_1 (PCIEX16_1)');
  assert.equal(socketName('Tray-1'),'Tray-1');
  for (const cards of [[hyper,{...nano,slot:hyper.slot}],[{...hyper,slot:'PCIEX8_1'}],[{...hyper,slot:'x'}],[{slot:'PCIEX4'}],[null],{},undefined,
    [nano,{...nano,slot:'PCIEX8_1'}],[{...other,name:' '}],[{...other,name:'x'.repeat(61)}],[{...other,name:7}],[{...hyper,id:sample.board}]]) {
    assert.throws(()=>configuration(library,{...layout,occupied:[],cards}));
  }
});
test('cable ends are the SATA ports of the board and the ports of the cards', () => {
  const {board,cards} = hardware(library,{...layout,cards:[{slot:'PCIEX8_1',id:'hba-8-port'}]});
  assert.deepEqual(ports({...board,sata:{count:2}},cards).slice(0,3),['SATA-1','SATA-2','PCIEX8_1/Port-1']);
  assert.deepEqual(ports({...board,sata:undefined},[]),['Board'],'a board without data has one name for all its ports');
  const ends = ['SATA-1','Board'];
  assert.deepEqual(checkedCables({'TEST-A':'SATA-1','TEST-B':'Board','TEST-C':'Board'},ends),{'TEST-A':'SATA-1','TEST-B':'Board','TEST-C':'Board'});
  for (const invalid of [null,[],42,{'TEST-A':'SATA-9'},{'TEST-A':'SATA-1','TEST-B':'SATA-1'},{'N/A':'Board'}]) {
    assert.throws(()=>checkedCables(invalid,ends));
  }
});
test('private backup accepts distinct assignments independent of manual occupancy', () => {
  const bindings = {M2_1:'TEST-A',M2_2:'TEST-B'};
  assert.deepEqual(checkedAssignments(bindings,['M2_1','M2_2']),bindings);
});
test('private restore rejects malformed assignments and ambiguous drive identities', () => {
  const slots = ['M2_1','M2_2'];
  for (const invalid of [null, [], 42, 'abc', {unknown:'TEST-A'}, {M2_1:'A',M2_2:'A'},
    {M2_1:null}, {M2_1:[]}, {M2_1:' '}, {M2_1:'N/A'}, {M2_1:'ABC...'}, {M2_1:'A\nB'},
    {M2_1:' A'}, {M2_1:'x'.repeat(257)}, JSON.parse('{"__proto__":"A"}')]) {
    assert.throws(()=>checkedAssignments(invalid,slots));
  }
});
test('a board can be used without a carrier', () => {
  configuration(library,{...sample,carrier:null,connector:null,occupied:['M2Q_32G']});
});
test('reject incompatible, unknown or duplicate choices', () => {
  for (const patch of [{connector:'PCIEX4'},{board:'unknown'},{version:3},{occupied:['x']},
    {occupied:['M2_1','M2_1']},{carrier:null,connector:null}]) {
    assert.throws(() => configuration(library,{...sample,...patch}));
  }
});
const withKvm = {...sample,kvm:'sipeed-nanokvm-pcie',kvmSlot:'PCIEX4',occupied:['M2_1','KVM']};
test('a KVM card of version 1 needs a slot of its own', () => {
  for (const patch of [{kvmSlot:'PCIEX16_1'},{kvmSlot:'unknown'},{kvmSlot:null},{kvm:null},{kvm:'unknown'},
    {kvm:sample.carrier},{carrier:'sipeed-nanokvm-pcie'}]) {
    assert.throws(()=>configuration(library,{...withKvm,...patch}));
  }
  assert.throws(()=>configuration(library,{...sample,occupied:['KVM']}));
});
test('USB ports come with the board and the case and take only USB disks', () => {
  const ports = positions(...['sliger-cx4150a','gigabyte-x399-aorus-pro'].map(id=>library.find(p=>p.id === id))).filter(usbOnly);
  assert.equal(ports.filter(id=>id.startsWith('Rear-USB-')).length,10);
  assert.equal(ports.filter(id=>id.startsWith('Front-USB-')).length,3);
  const used = {...layout,occupied:['PCIEX16_1/M2_1','Rear-USB-3','Front-USB-1']};
  assert.deepEqual(configuration(library,used),used);
  assert.throws(()=>configuration(library,{...layout,occupied:['Front-USB-4']}),'this case has three front ports');
  assert.equal(usbOnly('KVM'),true);
  assert.equal(usbOnly('M2_1'),false);
});
test('sticks in ports above each other stand side by side and stay on the drawing', () => {
  assert.deepEqual(spread([266,186,266],21,421),[266,186,287]);
  assert.deepEqual(spread([404,404,404],21,421),[379,400,421]);
  assert.deepEqual(spread([],21,421),[]);
});
test('unrelated UI pages remain untouched', () => {
  runInNewContext(readFileSync('truenas-enclosure-map.user.js','utf8'),
    {document:{querySelector:()=>null}});
});

const headers = ['Pool','Disk Size','Serial','Name'];
const row = (serial, name = 'sda') => ['example','1 TiB',serial,name];
test('visible columns, optional model, no fallback to device or row index', () => {
  const disks = inventory(headers,[row('TEST-A')]);
  assert.deepEqual(disks,[{serial:'TEST-A',name:'sda',pool:'example',size:'1 TiB',model:''}]);
  assert.deepEqual(inventory(['Name'],[['sda']]),[]);
  assert.deepEqual(inventory(headers,[row('TEST-A'),row('TEST-A').slice(0,3)]),[]);
  assert.equal(inventory([...headers,'Model'],[[...row('TEST-A'),'Demo']])[0].model,'Demo');
});
test('a serial survives renumbering but replacement, duplicates and placeholders cannot resolve', () => {
  const read = (...rows) => inventory(headers, rows);
  assert.equal(resolveDisk(read(row('TEST-A','sdb')),'TEST-A').name,'sdb');
  for (const disks of [[],read(row('TEST-B')),read(row('TEST-A'),row('TEST-A','sdb')),
    read(row('TEST-A'),row('TEST-B'))]) assert.equal(resolveDisk(disks,'TEST-A'),undefined);
  for (const serial of ['','N/A','—','unknown','0000']) assert.equal(resolveDisk(read(row(serial)),serial),undefined);
});
test('unchanged samples age and partial refreshes replace old rows', () => {
  const first = observe(null,['A','B'],10);
  assert.equal(observe(first,['A','B'],50).at,10);
  assert.deepEqual(observe(first,['B'],60),{data:['B'],at:60});
});
test('interval reports retain range, heading, units and statistic order', () => {
  const table = 'Max\tMean\tMin\nReads\t4 MiB/s\t2 MiB/s\t0 B/s';
  assert.match(report('Disk sda',table,'Last hour'),/Last hour.*Disk sda.*Max.*Mean.*Min.*4 MiB\/s/s);
  assert.equal(report('Disk sda','Reads 5','Last hour'),null);
});
test('storage keeps visible health, errors and temperatures', () => {
  const result = storageLines('Navigation\nTest pool A\nPool health\nONLINE\nAverage temperature\n32 °C\nsda ONLINE 0 0 0\nChecksum Errors\n2');
  assert.match(result,/Test pool A\nPool health/);
  assert.match(result,/ONLINE.*32 °C.*sda ONLINE 0 0 0.*Checksum Errors.*2/s);
  assert.doesNotMatch(result,/Navigation/);
});
test('login and unrelated pages cannot write even with stale page chrome', () => {
  const root = {querySelector:()=>null,querySelectorAll:()=>[]};
  assert.equal(isSignedIn(root,'/ui/storage/disks'),false);
  root.querySelector = s => s === 'ix-page-header h1' ? {checkVisibility:()=>true} : null;
  assert.equal(isSignedIn(root,'/ui/signin'),false);
  assert.equal(isSignedIn(root,'/ui/sessions/signin'),false);
  assert.equal(isSignedIn(root,'/ui/storage/disks'),true);
  root.querySelectorAll = () => [false,true].map(value=>({checkVisibility:()=>value}));
  assert.equal(isSignedIn(root,'/ui/storage/disks'),false);
});

test('installer follows SPA sign-in and clears the monitor on logout', () => {
  let tick;
  const location = {pathname:'/ui/sessions/signin'};
  const nodes = new Set();
  const title = {checkVisibility:()=>true};
  const root = {querySelector:s=>s === 'ix-page-header h1' ? title : null,querySelectorAll:()=>[]};
  const document = {
    querySelector:()=>root,
    createElement:()=>({style:{},setAttribute(){},remove(){ nodes.delete(this); }}),
    body:{append(...items){ for (const item of items) nodes.add(item); }},
  };
  runInNewContext(readFileSync('truenas-enclosure-map.user.js','utf8'),
    {document,location,setInterval:fn=>{tick=fn;}});
  assert.equal(nodes.size,0);
  location.pathname = '/ui/dashboard';
  tick();
  tick();
  assert.equal(nodes.size,2);
  location.pathname = '/ui/sessions/signin';
  tick();
  assert.equal(nodes.size,0);
});

test('one launcher follows the Storage menu, falls back and disappears at logout', () => {
  let tick, launcher, menu, width = 240;
  const location = {pathname:'/ui/dashboard'};
  const title = {checkVisibility:()=>true};
  const root = {querySelector:s=>s === 'ix-page-header h1' ? title : s === 'ix-dashboard' ? null : menu,querySelectorAll:()=>[]};
  const body = {append(...nodes){
    for (const n of nodes) n.parentElement = body;
    launcher = nodes.at(-1);
  }};
  const document = {body,querySelector:()=>root,createElement:()=>({
    style:{},setAttribute(){},remove(){this.parentElement=null;},
  })};
  runInNewContext(readFileSync('truenas-enclosure-map.user.js','utf8'),
    {document,location,window:{innerWidth:1280},setInterval:fn=>{tick=fn;}});
  const button = launcher;
  function sidebar() {
    const row = {after(node){
      row.nextElementSibling = node;
      node.parentElement = menu;
      node.previousElementSibling = row;
    }};
    return {storageRow:row,checkVisibility:()=>true,getBoundingClientRect:()=>({width,right:width,left:0}),
      closest:()=>null,querySelector:()=>({closest:()=>row}),append(node){node.parentElement=menu;}};
  }
  menu = sidebar();
  tick();
  assert.equal(button.parentElement,menu);
  assert.equal(button.previousElementSibling,menu.storageRow);
  assert.match(button.innerHTML,/<svg/);
  assert.match(button.innerHTML,/Bayview/);
  width = 60;
  tick();
  assert.match(button.innerHTML,/<svg/);
  assert.doesNotMatch(button.innerHTML,/Bayview/);
  assert.equal(button.title,'Bayview');
  menu = sidebar();
  tick();
  assert.equal(button.parentElement,menu);
  assert.equal(button.previousElementSibling,menu.storageRow);
  menu.checkVisibility = ()=>false;
  tick();
  assert.equal(button.parentElement,body);
  location.pathname='/ui/signin';
  tick();
  assert.equal(button.parentElement,null);
});

// The storage of the script on a NAS, with a map in place of Violentmonkey.
function nasStorage(saved = new Map()) {
  let launch, storage;
  const nas = {saved,approve:false,writes:0,location:{pathname:'/ui/dashboard',origin:'https://one.invalid',host:'one.invalid'}};
  const document = {
    querySelector:()=>({querySelector:()=>null}),
    createElement:()=>({style:{},setAttribute(){},replaceChildren(){},showModal(){}}),
    body:{append(...nodes){launch = nodes.at(-1); launch.parentElement = this;}},
  };
  const source = ['web/map.js','src/monitor.js','src/userscript.js'].map(file=>readFileSync(file,'utf8').replace(/^export |^import .*\n/gm,'')).join('\n');
  nas.open = () => {
    runInNewContext(source.replace(/^function (isSignedIn|readPage)/gm,'function real_$1'),{
      shareConnection(){},watchDrives(){},document,location:nas.location,library,setInterval(){},readPage(){},
      isSignedIn:()=>nas.location.pathname === '/ui/dashboard',
      mount(panel,parts,local){storage = local;},
      confirm:()=>nas.approve,
      GM_getValue:(key,fallback)=>saved.get(key) ?? fallback,
      GM_setValue:(key,value)=>saved.set(key,value),
      GM_setValues(values){
        nas.writes++;
        for (const [key,value] of Object.entries(values)) saved.set(key,value);
      },
    });
    launch.onclick();
    return nas.storage = storage;
  };
  nas.open();
  return nas;
}
const plain = value => JSON.parse(JSON.stringify(value));
const slotsOf = config => { const {chassis,board,cards} = hardware(library,config); return positions(chassis,board,...cards); };
const refuses = (run,text) => assert.throws(run,error=>text.test(error.message));
test('private restore requires confirmation, writes everything at once and respects the NAS origin', () => {
  const nas = nasStorage(), {storage} = nas, slots = slotsOf(layout);
  const backup = {drives:{'PCIEX16_1/M2_1':'TEST-A'},cables:{'TEST-A':'SATA-1'}};
  assert.equal(storage.restore(layout,backup),false);
  assert.equal(nas.writes,0);
  nas.approve = true;
  assert.equal(storage.restore(layout,backup),true);
  assert.equal(nas.writes,1);
  assert.deepEqual(JSON.parse(storage.get()),layout);
  assert.deepEqual(plain(storage.assignments(layout,slots)),backup.drives);
  assert.deepEqual(plain(storage.cables(layout,['SATA-1'])),backup.cables);
  assert.throws(()=>storage.restore(layout,{drives:{unknown:'TEST-A'},cables:{}}));
  assert.throws(()=>storage.restore(layout,{drives:{},cables:{'TEST-A':'SATA-99'}}));
  refuses(()=>storage.assign(layout,slots,'PCIEX16_1/M2_1','TEST-B'),/already has a drive/);
  refuses(()=>storage.assign(layout,slots,'M2M_32G','TEST-A'),/already in another socket/);
  assert.throws(()=>storage.assign(layout,slots,'unknown','TEST-B'));
  storage.assign(layout,slots,'M2M_32G','TEST-B');
  assert.deepEqual(plain(storage.assignments(layout,slots)),{...backup.drives,M2M_32G:'TEST-B'});
  storage.assign(layout,slots,'M2M_32G',null);
  assert.deepEqual(plain(storage.assignments(layout,slots)),backup.drives);
  nas.location.pathname = '/ui/signin';
  assert.equal(storage.restore(layout,backup),false);
  assert.throws(()=>storage.assignments(layout,slots));
  assert.throws(()=>storage.save(layout,backup));
  assert.equal(nas.writes,1);
  Object.assign(nas.location,{pathname:'/ui/dashboard',origin:'https://two.invalid',host:'two.invalid'});
  const other = nas.open();
  assert.equal(other.get(),'');
  assert.deepEqual(plain(other.assignments(layout,slots)),{});
});
test('assignments of version 1 stay in their positions, and the old record stays too', () => {
  const key = JSON.stringify([sample.chassis,sample.board,sample.carrier,sample.connector]), old = 'bindings:https://one.invalid:' + key;
  const record = JSON.stringify({M2_1:'TEST-A',M2M_32G:'TEST-B',KVM:'TEST-K'});
  const nas = nasStorage(new Map([['layout:https://one.invalid',JSON.stringify(sample)],[old,record]])), {storage} = nas;
  const slots = slotsOf(layout), found = {'PCIEX16_1/M2_1':'TEST-A',M2M_32G:'TEST-B'};
  assert.deepEqual(plain(storage.assignments(layout,slots)),found,'a KVM that is gone does not block the others');
  assert.equal(nas.saved.size,2,'reading writes nothing');
  storage.assign(layout,slots,'M2Q_32G','TEST-C');
  assert.equal(nas.saved.get(old),record);
  assert.deepEqual(plain(storage.assignments(layout,slots)),{...found,M2Q_32G:'TEST-C'});
});
test('another card keeps the drives elsewhere, and a drive has one place', () => {
  const nas = nasStorage(), {storage} = nas, slots = slotsOf(layout), bare = {...layout,cards:[],occupied:[]};
  storage.save(layout,{drives:{'PCIEX16_1/M2_1':'TEST-A',M2M_32G:'TEST-B'},cables:{}});
  assert.deepEqual(plain(storage.assignments(bare,slotsOf(bare))),{M2M_32G:'TEST-B'});
  storage.assign(bare,slotsOf(bare),'M2Q_32G','TEST-A');
  assert.deepEqual(plain(storage.assignments(layout,slots)),{M2M_32G:'TEST-B',M2Q_32G:'TEST-A'},'not on the old card too');
  assert.throws(()=>storage.save(layout,{drives:{M2M_32G:'TEST-A','PCIEX16_1/M2_1':'TEST-A'},cables:{}}));
  nas.saved.set('bindings:https://one.invalid:' + JSON.stringify([sample.chassis,sample.board]),'[]');
  assert.throws(()=>storage.assignments(layout,slots),'a damaged record is a problem, not an empty one');
});

test('report cards keep headings and ignore hidden tables', () => {
  const shown = innerText => ({innerText,checkVisibility:()=>true,closest:()=>null});
  const table = shown('Max Mean Min\nTemperature 40 °C 35 °C 30 °C');
  const hidden = {checkVisibility:()=>false};
  const card = {querySelectorAll:()=>[{...shown('Disk sda'),parentElement:card}],contains:()=>true};
  const root = {...shown('Last hour'),querySelector:()=>null,
    querySelectorAll:s=>s.startsWith('table') ? [table,hidden] : []};
  table.parentElement = card;
  card.parentElement = root;
  assert.equal(readPage(root,'/ui/reportsdashboard/disk')[1],'Last hour\nDisk sda\n'+table.innerText);
  root.innerText = 'Reads 12.34 MiB/s 11.22 MiB/s';
  assert.match(readPage(root,'/ui/reportsdashboard/disk')[1],/^Range unavailable/);
  const second = {...shown('Max Mean Min\nReads 5 4 3'),parentElement:card};
  root.querySelectorAll = s=>s.startsWith('table') ? [table,second] : [];
  assert.equal(readPage(root,'/ui/reportsdashboard/disk')[1].match(/Disk sda/g).length,2);
});

test('a trailing expansion control has no matching column header', () => {
  const cell = innerText => ({innerText,checkVisibility:()=>true,classList:{contains:()=>false}});
  const toggle = {...cell(''),classList:{contains:name=>name==='toggle-cell'}};
  const row = {...cell(''),querySelectorAll:() => [...['', 'sda','TEST-A','1 TiB','demo'].map(cell),toggle]};
  const list = {...cell(''),querySelectorAll:s=>s==='tr.row' ? [row] :
    ['', 'Name','Serial','Disk Size','Pool'].map(cell)};
  const root = {querySelector:()=>list};
  assert.equal(readPage(root,'/ui/storage/disks')[1][0].serial,'TEST-A');
});

test('each report uses its own wrapped heading and separate Start and End lines', () => {
  const tables = ['sda','sdb'].map((name,i)=>{
    const heading = {innerText:'Disk I/O '+name,checkVisibility:()=>true};
    const card = {innerText:'Start:2026-01-01 0'+i+':00:00\nEnd:2026-01-01 0'+(i+1)+':00:00',
      querySelectorAll:()=>[heading]};
    return {innerText:'Max Mean Min\nReads 3 2 1 MiB/s',checkVisibility:()=>true,closest:()=>card};
  });
  const root = {innerText:'',querySelector:()=>null,querySelectorAll:s=>s.startsWith('table') ? tables : []};
  const data = readPage(root,'/ui/reportsdashboard/disk')[1];
  assert.match(data,/Start:2026-01-01 00:00:00\nEnd:2026-01-01 01:00:00\nDisk I\/O sda/);
  assert.match(data,/Start:2026-01-01 01:00:00\nEnd:2026-01-01 02:00:00\nDisk I\/O sdb/);
});

test('drive statistics require an exact serial in a unique report heading', () => {
  const cards = ['Disk I/O sda | Serial: TEST-A','Temperature sdb | Serial: TEST-A',
    'Disk I/O sda | Serial: TEST-AB','Temperature sda','Disk I/O sda | Serial: TEST-A | Serial: TEST-B']
    .map(heading=>({heading}));
  assert.deepEqual(serialReports(cards,'TEST-A'),cards.slice(0,2));
  assert.deepEqual(serialReports(cards,''),[]);
  const pipe = [{heading:'Disk I/O sda | Serial: TEST-A|1'}];
  assert.deepEqual(serialReports(pipe,'TEST-A'),[]);
  assert.deepEqual(serialReports(pipe,'TEST-A|1'),pipe);
});

test('VDEV errors stay within their selected panel and require one visible serial', () => {
  const field = (label,value) => ({
    checkVisibility:()=>true,
    querySelectorAll:s=>[{checkVisibility:()=>true,innerText:s === '.label' ? label : value}],
  });
  const panel = (...fields)=>({checkVisibility:()=>true,querySelectorAll:()=>fields});
  const serial = field('Serial:','TEST-A');
  const errors = field('Read Errors:','0');
  const root = {querySelectorAll:()=>[
    panel(serial, errors, field('Checksum Errors:','2'),field('Model:','Example')),
    panel(field('Serial:','TEST-B')),panel(errors),panel(serial,serial,errors),
    {checkVisibility:()=>false},
  ]};
  assert.deepEqual(readVdevs(root),[{serial:'TEST-A',model:'Example',errors:['0',undefined,'2']}]);
});

test('sidebar opens a read-only page and restores TrueNAS on exit or route changes', () => {
  const location = {href:'https://demo.invalid/ui/dashboard',pathname:'/ui/dashboard'};
  let launch, tick, page, navigate, editor = 0, submenu = true, signedIn = true, stopped = 0;
  const main = {isConnected:true,inert:false,after(host){host.isConnected=true;}};
  const root = {querySelector:s=>s==='mat-sidenav-content main' ? main :
    s==='.overlay.isdark' && submenu ? {click(){submenu=false;}} : null,
    addEventListener(type,run,options){ if (type === 'click' && options.capture) navigate=run; }};
  const document = {
    querySelector:()=>root,
    body:{append(dialog,button){launch=button;button.parentElement=this;}},
    createElement:()=>({
      style:{},setAttribute(){},removeAttribute(){},focus(){},replaceChildren(){},
      addEventListener(){},showModal(){editor++;},remove(){this.isConnected=false;},
    }),
  };
  runInNewContext(readFileSync('src/userscript.js','utf8'),{
    shareConnection(){},document,location,library,AbortController,window:{addEventListener(){}},
    setInterval:fn=>{tick=fn;},isSignedIn:()=>signedIn,readPage(){},mount:()=>({changed:()=>false,stop(){stopped++;}}),pagePanel(){},
    overview(host,storage,configure,back){
      page={host,configure,back};
      return {age(){}};
    },
  });
  launch.onclick();
  assert.equal(editor,0);
  assert.equal(submenu,false,'an open TrueNAS submenu does not cover Bayview');
  assert.equal(main.inert,true);
  assert.equal(page.host.isConnected,true);
  assert.match(page.host.innerHTML,/mat-sidenav-content main \{isolation:isolate\}/);
  assert.match(page.host.innerHTML,/\.bayview-floating \{display:none\}/,'the floating button does not cover the open page');
  page.back();
  assert.equal(main.inert,false);
  assert.equal(page.host.isConnected,false);
  launch.onclick();
  location.href='https://demo.invalid/ui/storage';
  tick();
  assert.equal(main.inert,false);
  assert.equal(page.host.isConnected,false);
  launch.onclick();
  navigate({target:{closest:()=>({})}});
  assert.equal(page.host.isConnected,false,'submenu links close Bayview before TrueNAS removes them');
  launch.onclick();
  page.configure();
  assert.equal(editor,1);
  signedIn = false;
  tick();
  assert.equal(stopped,1,'the configurator reads nothing after the sign-out');
});

test('only unique exact model labels suggest parts and never a physical slot', () => {
  const name = 'ASUS Hyper M.2 X16 V2';
  const match = hints => matchPart(library,'carrier',hints);
  assert.equal(match([' ASUS  Hyper M.2 X16 v2 ', name]),sample.carrier);
  assert.equal(matchPart(library,'board',['X399 AORUS PRO']),sample.board,'TrueNAS gives the product name without the manufacturer');
  for (const hints of [[],['ASUS Hyper'],['PCIEX16_1'],[name,'Another card'],['sda']]) {
    assert.equal(match(hints),undefined);
  }
  assert.equal(matchPart([...library,{...library.find(p => p.id === sample.carrier),id:'alternative'}],'carrier',[name]),undefined);
  assert.equal(matchPart(library,'case',['Unlisted case']),undefined);
});

test('dashboard reads visible, labelled model pairs only', () => {
  const pair = (innerText, model, visible = true) => ({
    innerText, checkVisibility:()=>true, matches:t=>t==='dt',
    nextElementSibling:{innerText:model, matches:t=>t==='dd', checkVisibility:()=>visible},
  });
  const root = {querySelectorAll:s => s === 'dt, th' ?
    [pair('Motherboard:', 'Gigabyte X399 AORUS PRO'),pair('Model','Sliger CX4150a'),
     pair('Chassis model','Sliger CX4150a',false),pair('Serial','TEST-A')] : []};
  assert.deepEqual(hardwareLabels(root),{board:['Gigabyte X399 AORUS PRO'],case:[],carrier:[]});
});

test('numbered fallback works offline and still opens the first layout format', () => {
  const data = json('web/catalog.json');
  assert.equal(data.version,1);
  assert.deepEqual(data.components.map(({image,...p})=>p.panel ? {...p,panel:{...p.panel,image:undefined}} : p),
    library.map(p=>p.panel ? {...p,panel:{...p.panel,image:undefined}} : p));
  for (const part of data.components) assert.match(part.image,/^data:image\/svg\+xml;base64,[a-zA-Z0-9+/]+=*$/);
  for (const {panel} of data.components) if (panel) assert.match(panel.image,/^data:image\/svg\+xml;base64,[a-zA-Z0-9+/]+=*$/);
  const input = {version:1,chassis:'manual-case',board:'manual-board',carrier:null,connector:null,occupied:['Bay-8']};
  assert.deepEqual(configuration(data.components,input),{version:2,chassis:'manual-case',board:'manual-board',cards:[],occupied:['Bay-8']});
  assert.throws(()=>configuration(data.components,{...input,occupied:['Bay-9']}));
  assert.deepEqual(configuration(data.components,sample),layout);
});

test('the script talks only to this NAS and only with fixed read calls', () => {
  const script = readFileSync('truenas-enclosure-map.user.js','utf8');
  assert.doesNotMatch(script,/\b(fetch|XMLHttpRequest|GM_xmlhttpRequest|EventSource|sendBeacon|new WebSocket|localStorage|sessionStorage|login_ex)\b/);
  for (const file of ['src/dashboard.js','src/panel.js','src/userscript.js']) assert.doesNotMatch(readFileSync(file,'utf8'),/'[a-z_]+\.[a-z_]+'/,file);
  const calls = readFileSync('src/storage.js','utf8').match(/'[a-z_]+\.[a-z_]+'/g);
  assert.deepEqual(calls.sort(),["'alert.list'","'boot.get_state'","'disk.query'","'disk.temperatures'","'pool.query'","'system.info'"]);
});

test('Disks stays stale on the same page and refreshes on a return visit', () => {
  let tick, now = 0;
  const location = {pathname:'/ui/storage/disks'};
  const root = {querySelector:()=>null};
  const context = {
    shareConnection(){}, location, observe, storageSource:'Storage', isSignedIn:()=>true, Date:{now:()=>now},
    readPage:()=>location.pathname.endsWith('disks') ? ['Disks',[{serial:'TEST-A'}]] : undefined,
    setInterval:fn=>{tick=fn;},
    document:{
      querySelector:()=>root,
      createElement:()=>({style:{},setAttribute(){}}),
      body:{append(){}},
    },
  };
  runInNewContext(readFileSync('src/userscript.js','utf8') + '\nthis.sample = () => samples.get("Disks");',context);
  now = 310000;
  tick();
  assert.equal(context.sample().at,0);
  location.pathname = '/ui/dashboard';
  tick();
  location.pathname = '/ui/storage/disks';
  tick();
  assert.equal(context.sample().at,now);
});

const tower = {version:2,chassis:'antec-p100',board:'manual-atx-board',cards:[],occupied:['Tray-1','Tray-7']};
test('case trays are positions and stay tied to that case', () => {
  assert.deepEqual(configuration(library,tower),tower);
  assert.throws(()=>configuration(library,{...tower,occupied:['Tray-8']}));
  assert.throws(()=>configuration(library,{...tower,chassis:'sliger-cx4150a'}));
  const part = id => library.find(p => p.id === id);
  assert.equal(positions(part('antec-p100'),part('manual-atx-board'),undefined).filter(id=>!usbOnly(id)).length,7);
  assert.deepEqual(positions(part('sliger-cx4150a'),undefined,false),['Front-USB-1','Front-USB-2','Front-USB-3']);
  const trays = part('antec-p100').sockets;
  assert.ok(trays.every((s,i) => s.id === 'Tray-' + (i+1) && (!i || s.y > trays[i-1].y)));
});
test('a turned board puts its rear edge left and its processor edge up', () => {
  const at = (x,y,turned) => onBoard({mount:[16,67,244,305],turned},[305,244],{x,y});
  assert.deepEqual(at(305,0,true),{x:16,y:67});
  assert.deepEqual(at(0,244,true),{x:260,y:372});
  assert.deepEqual(onBoard({mount:[27,18,305,244]},[305,244],{x:124,y:105}),{x:151,y:123});
});
test('a smaller board keeps its real size at the rear corner of the processor side', () => {
  assert.deepEqual(seat({mount:[27,18,305,244]},[170,170]),[162,18,170,170]);
  assert.deepEqual(onBoard({mount:[27,18,305,244]},[170,170],{x:170,y:0}),{x:332,y:18});
  assert.deepEqual(seat({mount:[16,67,244,305],turned:true},[244,244]),[16,67,244,244]);
  assert.deepEqual(onBoard({mount:[16,67,244,305],turned:true},[244,244],{x:244,y:10}),{x:26,y:67});
});
test('a complete machine and a front view use the built-in board and keep the layout format', () => {
  const machine = {id:'test-nas',kind:'case',name:'Test NAS',size:[180,180],formFactors:['built-in'],drive:[30,120],sockets:[{id:'Tray-1',x:30,y:80}]};
  const layout = {version:2,chassis:'test-nas',board:'manual-system-board',cards:[],occupied:['Tray-1']};
  assert.deepEqual(configuration([...library,machine],layout),layout);
  assert.throws(()=>configuration([...library,machine],{...layout,board:'manual-atx-board'}));
});
test('the drawing checker finds a position, a size and a colour that break the rules', () => {
  const part = {id:'x',kind:'case',size:[50,50],sockets:[{id:'Tray-1',x:20,y:20}]};
  const bay = '<rect x="10" y="10" width="20" height="20" fill="#3d4a51" stroke="#93a1a8"/>';
  checkDrawing(part,bay);
  for (const svg of ['',bay + bay,bay.replace('x="10"','x="25"'),bay + '<rect width="2" height="9" fill="#0c0f11"/>',
    bay + '<rect width="9" height="9" fill="#ff0000"/>',bay + '<text font-size="7" fill="#e3e7e9">A</text>',bay + '<image/>']) {
    assert.throws(()=>checkDrawing(part,svg));
  }
});

const nas = (patch = {}) => {
  const leaf = (disk,extra) => ({disk,status:'ONLINE',stats:{read_errors:0,write_errors:0,checksum_errors:0},children:[],...extra});
  return {
    disks:[['a','A','tank'],['b','B','tank'],['c','C','boot-pool'],['d','D',null]]
      .map(([name,id,pool])=>({name,serial:'TEST-'+id,model:'Demo',size:1024**4,pool})),
    pools:[{name:'tank',topology:{data:[{type:'RAIDZ1',status:'ONLINE',children:[leaf('a',patch.a),leaf('b')]}],spare:[]}}],
    boot:{name:'boot-pool',topology:{data:[leaf('c')]}},temps:{a:33.85,b:null},alerts:[],...patch.nas,
  };
};
const states = data => driveHealth(data).map(d=>d.state).join();
test('a drive is healthy only with an online reading and zero errors', () => {
  assert.equal(states(nas()),'ok,ok,ok,unused');
  const [a] = driveHealth(nas());
  assert.deepEqual([a.name,a.serial,a.pool,a.temp,a.size,a.note],['a','TEST-A','tank',34,'1.0 TiB','Online, no errors']);
  assert.equal(states(nas({nas:{boot:null}})),'ok,ok,unknown,unused','a pool without a reading is not healthy');
  assert.equal(states(nas({a:{stats:null}})),'unknown,ok,ok,unused');
  assert.equal(states(nas({a:{status:'NEW'}})),'unknown,ok,ok,unused');
});
test('errors, bad states and lost drives are problems', () => {
  for (const status of ['DEGRADED','FAULTED','OFFLINE','UNAVAIL','REMOVED']) assert.equal(states(nas({a:{status}})),'bad,ok,ok,unused');
  const [a] = driveHealth(nas({a:{stats:{read_errors:0,write_errors:1,checksum_errors:2}}}));
  assert.deepEqual([a.state,a.note,a.errors],['bad','3 errors',[0,1,2]]);
  const lost = nas({a:{disk:null,status:'UNAVAIL',unavail_disk:{serial:'TEST-A',name:'a'}}});
  assert.equal(states(lost),'bad,ok,ok,unused');
  lost.disks.shift();
  const gone = driveHealth(lost).at(-1);
  assert.deepEqual([gone.state,gone.serial,gone.pool],['bad','TEST-A','tank']);
  const nameless = driveHealth(nas({a:{disk:null,status:'UNAVAIL'}}));
  assert.equal(nameless.at(-1).name,'Unidentified drive');
  assert.equal(nameless[0].state,'unknown');
});
test('an alert warns only for the drive with that exact serial and never hides a problem', () => {
  const alerts = [{level:'WARNING',formatted:'a (TEST-A) failed a <b>SMART</b> selftest.',args:{serial:'TEST-A'}},
    {level:'INFO',formatted:'TEST-B',args:{serial:'TEST-B'}},{level:'CRITICAL',formatted:'TEST-DD',args:{serial:'TEST-DD'}}];
  assert.equal(states(nas({nas:{alerts}})),'warn,ok,ok,unused');
  assert.equal(driveHealth(nas({nas:{alerts}}))[0].note,'a (TEST-A) failed a SMART selftest.');
  assert.equal(states(nas({a:{status:'FAULTED'},nas:{alerts}})),'bad,ok,ok,unused');
  alerts[0].formatted = null;
  assert.equal(driveHealth(nas({nas:{alerts}}))[0].note,'TrueNAS alert');
});
test('a pool that TrueNAS cannot open is a problem, also without its drives', () => {
  const data = nas();
  data.pools.push({name:'backup',status:'OFFLINE',topology:null});
  const lost = driveHealth(data).at(-1);
  assert.deepEqual([lost.name,lost.state,lost.note],['Pool backup','bad','Offline']);
  data.pools.at(-1).status = 'ONLINE';
  assert.equal(driveHealth(data).at(-1).state,'unknown');
});
test('a USB disk is known by its bus and keeps its pool errors', () => {
  const data = nas({a:{status:'FAULTED'}});
  data.disks[0].bus = data.disks[3].bus = 'USB';
  data.disks[1].bus = 'ATA';
  assert.deepEqual(driveHealth(data).map(d=>d.usb),[true,false,false,true]);
  assert.equal(states(data),'bad,ok,ok,unused');
});
test('drives keep a natural order', () => {
  const data = nas();
  data.disks[0].name = 'nvme10n1';
  data.disks[1].name = 'nvme2n1';
  assert.deepEqual(driveHealth(data).map(d=>d.name).slice(0,4),['c','d','nvme2n1','nvme10n1']);
});
test('repeated or placeholder serials cannot identify a drive', () => {
  const data = nas();
  data.disks[0].serial = data.disks[1].serial;
  data.disks[2].serial = 'N/A';
  assert.deepEqual(driveHealth(data).map(d=>d.serial),['','','','TEST-D']);
  assert.equal(states(data),'ok,ok,ok,unused');
});

const place = patch => placeDrives({slots:['S1','S2','S3'],bindings:{S1:'TEST-A',S2:'TEST-X'},occupied:['S3'],
  drives:driveHealth(nas()),live:true,...patch});
test('a placed drive keeps its reading and a lost one is a problem', () => {
  const {placed,loose} = place();
  assert.deepEqual(placed.map(p=>[p.socket,p.state,p.note]),
    [['S1','ok','Online, no errors'],['S2','bad','Not detected'],['S3','empty','Choose drive']]);
  assert.deepEqual(loose.map(d=>d.serial),['TEST-B','TEST-C','TEST-D']);
});
test('without a current reading nothing looks healthy or lost', () => {
  const {placed,loose} = place({live:false});
  assert.deepEqual(placed.map(p=>p.state),['unknown','unknown','empty']);
  assert.ok(loose.every(d=>d.state === 'unknown' && d.note === 'No reading'));
});
test('faults name every bad drive first, placed or not', () => {
  const list = [{key:'a',state:'warn'},{key:'b',state:'ok'},{key:'c',state:'bad'},{key:'d',state:'unknown'},{key:'e',state:'bad'}];
  assert.deepEqual(faults(list).map(f=>f.key),['c','e','a']);
  const {placed,loose} = placeDrives({slots:[],bindings:{},occupied:[],live:true,drives:driveHealth(nas({a:{status:'FAULTED'}}))});
  assert.deepEqual(faults([...placed,...loose]).map(f=>f.serial),['TEST-A']);
});
test('the drive fact counts only what is known', () => {
  const items = (...all) => all.map(state=>({state}));
  const fact = (placed,loose = []) => driveFact(placed,loose);
  assert.deepEqual(fact(items('ok','ok','empty')),{state:'ok',text:'2 of 2 online, no errors'});
  assert.deepEqual(fact(items('ok'),items('unused')),{state:'ok',text:'1 of 2 online, no errors. 1 not in a pool. 1 not placed.'});
  assert.deepEqual(fact(items('ok','bad','warn')),{state:'bad',text:'1 of 3 has a problem'});
  assert.deepEqual(fact(items('ok','warn','warn')),{state:'warn',text:'2 of 3 have a warning'});
  assert.deepEqual(fact(items('ok','unknown')),{state:'unknown',text:'1 of 2 has no reading'});
  assert.deepEqual(fact(items('unused')),{state:'unused',text:'0 of 1 online, no errors. 1 not in a pool.'},'not green without a pool drive');
  assert.deepEqual(fact([]),{state:'unknown',text:'No drives found'});
});
test('a USB disk outside a pool and an absent one do not count as drives of the NAS', () => {
  const ok = {state:'ok'}, stick = {state:'unused',usb:true};
  assert.deepEqual(driveFact([ok,{state:'away'},stick],[stick]),{state:'ok',text:'1 of 1 online, no errors'});
  assert.deepEqual(driveFact([ok],[{state:'bad',usb:true}]),{state:'bad',text:'1 of 2 has a problem'},'a USB disk in a pool counts');
});
test('memory and processor are found, never healthy', () => {
  const info = {physmem:134_900_000_000,ecc_memory:true,model:'Demo CPU',physical_cores:12};
  assert.deepEqual(machineFacts(info),{memory:{state:'found',text:'126 GiB found, ECC',note:'No health reading'},
    cpu:{state:'found',text:'Demo CPU, 12 cores',note:'No health reading'}});
  assert.deepEqual(machineFacts({physmem:2**33,ecc_memory:false,model:'Demo CPU'}),{memory:{state:'found',text:'8 GiB found',note:'No health reading'},
    cpu:{state:'found',text:'Demo CPU',note:'No health reading'}});
  for (const fact of Object.values(machineFacts({})).concat(Object.values(machineFacts(null)))) assert.deepEqual(fact,{state:'unknown',text:'No reading',note:''});
});
test('marks follow the board into a rack case and a turned tower', () => {
  const part = id => library.find(p=>p.id === id);
  const board = part('gigabyte-x399-aorus-pro');
  const cards = [{slot:'PCIEX16_2',kind:'carrier'},{slot:'PCIEX4',kind:'kvm'}];
  const find = (chassis,key) => marks(part(chassis),board,cards).filter(m=>m.key === key);
  assert.deepEqual(find('sliger-cx4150a','part:cpu'),[{key:'part:cpu',x:247,y:158.5,w:120,h:77}]);
  assert.deepEqual(find('antec-p100','part:cpu'),[{key:'part:cpu',x:156.5,y:152,w:77,h:120}]);
  assert.equal(find('sliger-cx4150a','part:memory').length,2);
  assert.deepEqual(find('sliger-cx4150a','card:PCIEX16_2'),[{key:'card:PCIEX16_2',x:92,y:140,w:20,h:244}]);
  assert.deepEqual(find('sliger-cx4150a','card:PCIEX4'),[],'the KVM is a drive position itself');
});
test('a board without processor or memory positions has no marks', () => {
  const board = {size:[305,244],connectors:[]};
  assert.deepEqual(marks({mount:[0,0,305,244]},board,[]),[]);
});

test('live readings use the open TrueNAS connection and never reuse an old answer', async () => {
  const timers = [], answers = [], refused = new Set(['alert.list']);
  class WebSocket {
    constructor(url) { this.url = url; this.readyState = 1; this.sent = []; this.listeners = new Set(); }
    addEventListener(type,run) { this.listeners.add(run); }
    removeEventListener(type,run) { this.listeners.delete(run); }
    send(text) {
      const {id,method} = JSON.parse(text);
      this.sent.push(method);
      const say = data => { for (const run of this.listeners) run({data:JSON.stringify(data)}); };
      queueMicrotask(()=>{ say({id:id + '0',result:'other'}); say(refused.has(method) ? {id,error:{}} : {id,result:[]}); });
    }
  }
  const {shareConnection,watchDrives} = runInNewContext(readFileSync('src/storage.js','utf8') + ';({shareConnection,watchDrives})',{
    location:{host:'nas.invalid'},driveHealth:data=>data,clearTimeout(){},
    setTimeout:(run,delay)=>timers.push({run,delay}),
  });
  shareConnection({WebSocket});
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const again = async () => { timers.findLast(t=>t.delay !== 8000).run(); await settle(); };
  const stop = watchDrives(answer => answers.push(answer));
  await settle();
  assert.equal(answers[0],null,'waits until TrueNAS uses its connection');
  new WebSocket('wss://nas.invalid/websocket/shell').send('{}');
  await again();
  assert.equal(answers[1],null,'ignores other connections');
  const main = new WebSocket('wss://nas.invalid/api/current');
  main.send('{"id":"page","method":"core.ping"}');
  await again();
  assert.deepEqual(main.sent,['core.ping','disk.query','pool.query','boot.get_state','disk.temperatures','alert.list']);
  assert.equal(answers[2].alerts,false);
  assert.equal(answers[2].drives.disks.length,0,'an answer for another id is not used');
  assert.equal(main.listeners.size,0);
  refused.add('pool.query');
  await again();
  assert.equal(answers[3],null);
  refused.clear();
  await again();
  assert.equal(answers[4].alerts,true);
  main.readyState = 3;
  await again();
  assert.equal(answers[5],null);
  const pending = timers.length;
  stop();
  await settle();
  assert.equal(timers.length,pending);
  assert.ok(!main.sent.includes('system.info'),'only a caller that wants it reads the machine');
  main.readyState = 1;
  const machine = [], sent = main.sent.length;
  const stopMachine = watchDrives(answer => machine.push(answer),['system.info',[]]);
  refused.add('system.info');
  await settle();
  assert.equal(main.sent.slice(sent).join(),'disk.query,pool.query,boot.get_state,disk.temperatures,alert.list,system.info');
  assert.equal(machine[0].drives.disks.length,0,'a refused machine reading keeps the drives');
  assert.equal(machine[0].once,null);
  refused.clear();
  await again();
  assert.equal(machine[1].once.length,0);
  await again();
  assert.equal(machine[2].once.length,0,'keeps the answer');
  assert.equal(main.sent.filter(m=>m === 'system.info').length,2,'and does not ask again');
  stopMachine();
  const before = main.sent.length;
  watchDrives(()=>{})();
  await settle();
  assert.deepEqual(main.sent.slice(before),['disk.query'],'a stopped watch sends no further calls');
});

test('each panel lives only on its own page and stops when it leaves', () => {
  let tick, dashboard, home, made = 0, stopped = 0, homes = 0, homesStopped = 0;
  const location = {pathname:'/ui/storage',origin:'https://nas.invalid'};
  const page = () => ({prepend(host){host.parentElement=this;},querySelector:()=>null});
  const grid = () => { const groups = page(); return {groups,querySelector:s=>s === ':scope > .groups' ? groups : null}; };
  const document = {
    querySelector:()=>({querySelector:s=>s === 'ix-pools-dashboard' ? dashboard : s === 'ix-dashboard' ? home : null}),
    createElement:()=>({style:{},setAttribute(){},remove(){this.parentElement=null;}}),
    body:{append(...nodes){for (const n of nodes) n.parentElement=this;}},
  };
  runInNewContext(readFileSync('src/userscript.js','utf8'),{shareConnection(){},document,location,library,readPage(){},
    isSignedIn:()=>location.pathname !== '/ui/signin',setInterval:run=>{tick=run;},
    dashboardMap:host=>{homes++;return {host,render(){},stop(){homesStopped++;}};},
    storageMap:host=>{made++;return {host,render(){},stop(){stopped++;}};}});
  assert.equal(made,0,'waits for the page');
  dashboard = page();
  tick();
  tick();
  assert.deepEqual([made,stopped],[1,0]);
  dashboard = page();
  tick();
  assert.deepEqual([made,stopped],[2,1],'follows a redrawn page');
  location.pathname = '/ui/storage/disks';
  tick();
  assert.deepEqual([made,stopped],[2,2]);
  location.pathname = '/ui/storage';
  tick();
  location.pathname = '/ui/signin';
  tick();
  assert.deepEqual([made,stopped],[3,3],'stops at sign-out');
  const counts = path => { location.pathname = path; tick(); tick(); return [made,stopped,homes,homesStopped]; };
  home = {querySelector:()=>null};
  assert.deepEqual(counts('/ui/dashboard'),[3,3,0,0],'waits for the widgets of TrueNAS');
  home = grid();
  assert.deepEqual(counts('/ui/dashboard'),[3,3,1,0],'opens once, between the widgets');
  assert.deepEqual(counts('/ui/storage'),[4,3,1,1]);
  assert.deepEqual(counts('/ui/dashboard/x'),[4,4,1,1]);
  assert.deepEqual(counts('/ui/dashboard'),[4,4,2,1]);
  home = grid();
  assert.deepEqual(counts('/ui/dashboard'),[4,4,3,2],'follows a redrawn grid');
  assert.deepEqual(counts('/ui/signin'),[4,4,3,3]);
});

// The parts of a page that the panels and the configurator use.
function fakeNode() {
  return class Node {
    constructor(tag) { Object.assign(this,{tag,kids:[],style:{setProperty(){}},dataset:{},attributes:{},className:'',textContent:'',classList:{add(){},toggle(){}}}); }
    append(...nodes) { for (const n of nodes) n.parent = this; this.kids.push(...nodes); }
    insertBefore(node,next) { node.parent = this; this.kids.splice(next ? this.kids.indexOf(next) : this.kids.length,0,node); }
    replaceChildren() { this.kids = []; }
    get firstChild() { return this.kids[0]; }
    get lastChild() { return this.kids.at(-1); }
    remove() { this.parent.kids = this.parent.kids.filter(k=>k !== this); }
    insertAdjacentHTML() {}
    setAttribute(name,value) { this.attributes[name] = value; }
    focus() { Node.active = this; }
    scrollIntoView() {}
    matches(selector) {
      return selector === '[data-key]' ? !!this.dataset.key : selector[0] === '.' ? this.className.split(' ').includes(selector.slice(1)) : this.tag === selector;
    }
    closest(selector) { return this.matches(selector) ? this : this.parent?.closest(selector) ?? null; }
    get all() { return this.kids.flatMap(k=>[k,...k.all]); }
    get text() { return [this.textContent,...this.kids.map(k=>k.text)].filter(Boolean).join(' '); }
    querySelectorAll(selector) {
      return this.all.filter(n=>n.matches(selector));
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  };
}
// Runs the Dashboard panel in a page with only the parts that it uses.
function dashboardPanel(layout, bindings = {}) {
  const Node = fakeNode();
  const fixed = {}, at = selector => fixed[selector] ??= new Node(selector);
  const shadow = {set innerHTML(value) {},get activeElement() { return [...at('.view').all,...at('.tabs').all].includes(Node.active) ? Node.active : null; },querySelector:selector=>selector === '.detail' ? at('.view').querySelector(selector) : at(selector)};
  let answer;
  const source = ['web/map.js','src/monitor.js','src/panel.js','src/storage.js','src/dashboard.js']
    .map(file=>readFileSync(file,'utf8').replace(/^export |^import .*\n/gm,'')).join('\n');
  runInNewContext(source + '\nwatchDrives = hook; dashboardMap(host,storage,()=>{});',{library,
    document:{createElement:tag=>new Node(tag)},host:{attachShadow:()=>shadow},hook:run=>{ answer = run; },
    storage:{get:()=>layout && JSON.stringify(layout),assignments:()=>({...bindings}),cables:()=>({})}});
  const view = at('.view');
  return {view,focused:()=>shadow.activeElement,title:()=>at('h2').textContent,detail:()=>view.querySelector('.detail')?.text,list:()=>view.querySelector('.faults')?.text,
    answer:(data,once = null)=>answer(data && {drives:driveHealth(data),at:0,alerts:true,once}),
    tabs:()=>at('.tabs').kids.map(n=>n.textContent + (n.attributes['aria-pressed'] === 'true' ? '*' : '')),
    tab:name=>{ const button = at('.tabs').kids.find(n=>n.textContent.endsWith(name)); button.focus(); button.onclick(); },
    side:()=>at('.view').kids.at(-1).text,
    press:key=>view.querySelectorAll('[data-key]').find(n=>n.dataset.key === key).onclick()};
}
const bound = {M2M_32G:'TEST-A','PCIEX16_1/M2_1':'TEST-B','PCIEX16_1/M2_2':'TEST-C'};
test('the Dashboard panel waits, fills and turns grey without calling a drive missing', () => {
  const panel = dashboardPanel(sample,bound);
  assert.equal(panel.title(),'Waiting for TrueNAS');
  assert.doesNotMatch(panel.view.text,/online|Not detected|No drives found/);
  panel.answer(nas(),{physmem:2**36,model:'Demo CPU'});
  assert.equal(panel.title(),'Drives: 3 of 4 online, no errors. 1 not in a pool. 1 not placed.');
  assert.match(panel.view.text,/64 GiB found/);
  assert.equal(panel.detail(),undefined,'stays short on a normal day');
  panel.answer(null);
  assert.equal(panel.title(),'No current reading');
  assert.doesNotMatch(panel.view.text,/online|Not detected/);
  assert.equal(panel.list(),undefined);
});
test('a front view shows its board apart, and a complete machine has no board to show', () => {
  const layout = {version:1,chassis:'supermicro-sc846',board:'asrock-rack-romed8-2t',carrier:null,connector:null,occupied:[]};
  const rack = dashboardPanel(layout,{R1C1:'TEST-A','Board-M2_1':'TEST-B'});
  rack.answer(nas());
  assert.deepEqual(rack.tabs(),['Case*','Board']);
  assert.equal(rack.view.querySelectorAll('.mark').length,0);
  rack.tab('Board');
  assert(rack.view.querySelectorAll('.mark').length > 1);
  const machine = dashboardPanel({...layout,chassis:'hpe-microserver-n54l',board:'manual-system-board'});
  machine.answer(nas());
  assert.deepEqual(machine.tabs(),[]);
});
test('two cards have their own drawings, and a card without drives has none', () => {
  const cards = [hyper,{slot:'PCIEX8_1',id:'hba-8-port'},{slot:'PCIEX16_2',id:hyper.id}];
  const panel = dashboardPanel({...layout,cards,occupied:[]},{'PCIEX16_1/M2_1':'TEST-B','PCIEX16_2/M2_1':'TEST-A'});
  const failed = nas({a:{status:'FAULTED'}});
  panel.answer(failed);
  assert.deepEqual(panel.tabs(),['Case','Card PCIEX16_1','⚠ Card PCIEX16_2*']);
  assert.match(panel.list(),/a in M2_1 \(PCIEX16_2\) Faulted/);
  assert.doesNotMatch(panel.view.querySelector('.facts').text,/HBA/,'a card without a reading takes no line');
  panel.tab('Case');
  panel.press('card:PCIEX8_1');
  assert.match(panel.detail(),/HBA, 8 ports in PCIEX8_1/);
});
test('each position has a name of its own in every case with every board that fits', () => {
  for (const c of library.filter(p => p.kind === 'case')) for (const b of library.filter(p => p.kind === 'board' && c.formFactors.includes(p.formFactor))) {
    const kvm = b.connectors.findLast(s => s.lanes);
    const cards = b.connectors.filter(s => s === kvm || s.lanes >= 16).map(s => ({slot:s.id,id:s === kvm ? nano.id : hyper.id}));
    const parts = hardware(library,configuration(library,{version:2,chassis:c.id,board:b.id,cards,occupied:[]}));
    const slots = positions(parts.chassis,parts.board,...parts.cards);
    assert.equal(new Set(slots).size,slots.length,c.id + ' ' + b.id);
  }
});
test('the widget names every fault, and a later one never moves the choice of the user', () => {
  const panel = dashboardPanel(sample,bound);
  panel.answer(nas());
  panel.answer(nas({a:{status:'FAULTED'}}));
  assert.match(panel.list(),/a in M2M_32G Faulted/);
  panel.press('part:memory');
  assert.match(panel.detail(),/Memory/);
  const both = nas({a:{status:'FAULTED'}});
  both.boot.topology.data[0].status = 'OFFLINE';
  panel.answer(both);
  assert.match(panel.detail(),/Memory/);
  assert.match(panel.title(),/2 of 4 have a problem/);
  panel.press('part:memory');
  assert.equal(panel.detail(),undefined,'a second press closes the details');
  assert.match(panel.list(),/M2M_32G.*M2_2/);
});
test('the widget shows one drawing, and opens the one with the choice or the worst fault', () => {
  const panel = dashboardPanel(sample,bound);
  const drawings = p => p.view.all.filter(n=>n.tag === 'figure').map(n=>n.kids.at(-1).textContent);
  panel.answer(nas());
  assert.deepEqual([drawings(panel),panel.tabs()],[['Sliger CX4150a'],['Case*','Card']]);
  panel.press('card:PCIEX16_1');
  assert.deepEqual([drawings(panel),panel.tabs()],[['ASUS Hyper M.2 X16 V2 in PCIEX16_1'],['Case','Card*']]);
  panel.tab('Case');
  assert.deepEqual(panel.tabs(),['Case*','Card']);
  assert.match(panel.detail(),/ASUS Hyper/,'another drawing keeps the choice');
  panel.answer({...nas(),temps:{a:50}});
  assert.deepEqual([panel.tabs(),panel.focused()?.textContent],[['Case*','Card'],'Case'],'a new reading keeps drawing and focus');
  const failed = dashboardPanel(sample,bound);
  failed.answer({...nas(),boot:{name:'boot-pool',topology:{data:[{disk:'c',status:'OFFLINE',children:[]}]}}});
  assert.match(failed.list(),/c in M2_2 \(PCIEX16_1\) Offline/);
  assert.deepEqual(failed.tabs(),['Case','⚠ Card*']);
  failed.tab('Case');
  assert.match(failed.view.all.find(n=>n.dataset.key === 'card:PCIEX16_1').text,/⚠/);
  const plain = dashboardPanel({...sample,carrier:null,connector:null,occupied:[]});
  assert.deepEqual(plain.tabs(),[],'one drawing needs no buttons');
});
test('the KVM has its own row and side view, and its disk may be absent', () => {
  const panel = dashboardPanel(withKvm,{...bound,KVM:'TEST-U'});
  panel.answer(nas());
  assert.match(panel.side(),/KVM Virtual disk not connected/);
  assert.equal(panel.list(),undefined,'not a problem');
  assert.match(panel.title(),/3 of 4 online/);
  panel.press('KVM');
  assert.match(panel.view.text,/Sipeed NanoKVM PCIe in /);
  assert.deepEqual(panel.tabs(),['Case','Card','KVM*']);
  panel.press('KVM');
  const data = nas();
  data.disks.push({name:'u',serial:'TEST-U',bus:'USB',size:2**35,pool:null});
  panel.answer(data);
  assert.match(panel.side(),/Virtual disk connected/);
  assert.match(panel.title(),/3 of 4 online/);
  const empty = dashboardPanel(withKvm,bound);
  empty.answer(nas());
  assert.match(empty.view.text,/KVM No disk assigned/);
  assert.doesNotMatch(dashboardPanel(sample,bound).view.text,/KVM/);
});
test('a fault is named without a layout, and a board without marks still has its facts', () => {
  const bare = dashboardPanel();
  bare.answer(nas({a:{status:'FAULTED'}}),{physmem:2**33});
  assert.match(bare.list(),/a.*Faulted/);
  assert.match(bare.view.text,/8 GiB found/);
  const plain = dashboardPanel({version:1,chassis:'manual-case',board:'manual-board',carrier:null,connector:null,occupied:[]});
  plain.answer(nas(),{physmem:2**33});
  assert.match(plain.view.text,/8 GiB found/);
  plain.press('part:memory');
  assert.match(plain.detail(),/No health reading/);
});
test('a lost drive never links to the report of the disk that has its old name now', () => {
  const lost = nas({a:{status:'REMOVED',disk:null,unavail_disk:{name:'a',serial:'TEST-LOST'}}});
  const panel = dashboardPanel(sample,bound);
  panel.answer(lost);
  assert.match(panel.list(),/^a Removed/);
  panel.press('TEST-LOST');
  assert.match(panel.detail(),/a Removed/);
  assert.doesNotMatch(panel.detail(),/Open disk report/);
  panel.press('M2M_32G');
  assert.match(panel.detail(),/Open disk report/);
});
test('every state in the drawing of the case has a sign besides its colour', () => {
  const panel = dashboardPanel({...sample,chassis:'antec-p100'},{'Tray-1':'TEST-A','Tray-2':'TEST-B','Tray-3':'TEST-C','Tray-4':'TEST-D'});
  const label = key => panel.view.all.find(n=>n.dataset.key === key).kids[0].textContent;
  panel.answer(nas({a:{status:'FAULTED'},nas:{alerts:[{level:'WARNING',args:{serial:'TEST-B'}}]}}));
  assert.deepEqual(['Tray-1','Tray-2','Tray-3','Tray-4'].map(label),['⚠ a','⚠ b','c','– d']);
  panel.answer(null);
  assert.deepEqual(['Tray-1','Tray-3'].map(label),['? a','? c']);
});
test('an unassigned socket or card is never called empty, and the card has its own row', () => {
  const panel = dashboardPanel({...sample,occupied:[]});
  panel.answer(nas());
  const row = panel.view.all.find(n=>n.dataset.row && n.dataset.key === 'card:PCIEX16_1');
  assert.match(row.text,/^Card No drives placed/);
  row.onclick();
  assert.match(panel.detail(),/No drives placed/);
  panel.press('PCIEX16_1/M2_1');
  assert.match(panel.detail(),/No drive is assigned to this socket/);
  assert.doesNotMatch(panel.view.text,/No drives found|has no drive/);
});
test('a new reading keeps the keyboard focus in the details', () => {
  const panel = dashboardPanel(sample,bound);
  panel.answer(nas());
  panel.press('M2M_32G');
  assert.ok(panel.focused().matches('.detail'));
  panel.answer(nas({nas:{temps:{a:40}}}));
  assert.ok(panel.focused()?.matches('.detail'));
  panel.view.querySelector('.detail').querySelector('a').focus();
  panel.answer(nas({nas:{temps:{a:41}}}));
  assert.equal(panel.focused()?.tag,'a');
});
test('a fault in another drawing marks its button while details are open', () => {
  const panel = dashboardPanel(sample,bound);
  panel.answer(nas());
  panel.press('card:PCIEX16_1');
  panel.answer(nas({a:{status:'FAULTED'}}));
  assert.deepEqual(panel.tabs(),['⚠ Case','Card*']);
});
test('the keyboard focus stays in the widget when its button is gone', () => {
  const panel = dashboardPanel(sample,{...bound,'Rear-USB-1':'TEST-D'});
  panel.answer(nas());
  panel.tab('Card');
  panel.press('PCIEX16_1/M2_1');
  panel.view.querySelector('.back').onclick();
  assert.ok(panel.focused()?.matches('.row'),'the case has no button for a drive on the card');
  panel.press('Rear-USB-1 in slot');
  panel.view.querySelector('.back').onclick();
  assert.equal(panel.focused()?.dataset.key,'Rear-USB-1 in slot');
  panel.view.all.find(n=>n.dataset.key === 'M2M_32G').focus();
  panel.answer({...nas(),boot:{name:'boot-pool',topology:{data:[{disk:'c',status:'OFFLINE',children:[]}]}}});
  assert.ok(panel.focused()?.matches('.row'),'a fault opened another drawing');
});
test('a drive without a socket and without a reading is named, and a new reading keeps the scroll position', () => {
  const panel = dashboardPanel(sample,{M2M_32G:'TEST-A'});
  panel.answer({...nas(),boot:null});
  assert.match(panel.side(),/c No reading/);
  assert.equal(panel.list(),undefined,'not a fault');
  panel.view.querySelector('.facts').scrollTop = 40;
  panel.answer({...nas(),boot:null,temps:{a:44}});
  assert.equal(panel.view.querySelector('.facts').scrollTop,40);
});

// The configurator, used by the texts and names that a person sees.
function wizard(storage, watched) {
  const Node = fakeNode(), root = new Node('main'), asked = [];
  let shadow, answer, stopped = 0;
  globalThis.document = {createElement:tag=>new Node(tag)};
  globalThis.confirm = text => { asked.push(text); return page.approve; };
  root.attachShadow = () => {
    shadow = new Node('shadow');
    Object.defineProperty(shadow,'activeElement',{get:()=>shadow.all.includes(Node.active) ? Node.active : null});
    return shadow;
  };
  const watch = watched && (run=>{ answer = run; return ()=>stopped++; });
  const control = mount(root,library,storage,watch);
  const byKey = key => shadow.all.find(n=>n.dataset.key === key);
  const buttons = () => shadow.all.filter(n=>n.tag === 'button');
  const page = {control,asked,field:shadow.all.find(n=>n.type === 'file'),approve:true,byKey,
    press(name) {
      const found = buttons().filter(b=>[b.attributes['aria-label'],b.dataset.key,b.textContent].includes(name));
      assert.equal(found.length,1,name + ': ' + found.length + ' buttons');
      assert(!found[0].disabled,name + ' is disabled');
      found[0].onclick();
    },
    choose(key,value) { const field = byKey(key); field.value = value; field.onchange(); },
    get title() { return shadow.all.find(n=>n.tag === 'h3').textContent; },
    get text() { return shadow.kids[1].text; },
    get step() { return shadow.all.find(n=>n.attributes['aria-current'] === 'step').attributes['aria-label']; },
    get focused() { return shadow.activeElement; },
    get stopped() { return stopped; },
    answer:(drives,product)=>answer(drives && {drives,once:{system_product:product}})};
  return page;
}
const browser = text => ({text,get() { return this.text; },set(value) { this.text = value; }});
const drive = (id,name,extra) => ({name,serial:'TEST-' + id,usb:false,model:'Demo',size:'1.0 TiB',listed:true,...extra});
test('the configurator goes from the case to a saved layout with several cards', () => {
  const store = browser(''), page = wizard(store);
  assert.equal(page.step,'Case');
  assert.equal(page.byKey('step Motherboard').disabled,true,'a step needs the one before it');
  page.byKey('search').value = 'p100 antec';
  page.byKey('search').oninput();
  assert.equal(page.byKey('sliger-cx4150a'),undefined);
  page.press('antec-p100');
  page.press('Next: Motherboard');
  assert.equal(page.focused.textContent,page.title,'a new step starts at its title');
  page.press(sample.board);
  assert.match(page.text,/Processor socket TR4 Memory slots 8 × DDR4 PCIe slots 2 × x16, 2 × x8, 1 × x4 M\.2 sockets 3 SATA ports 8 Rear USB ports 10 Front USB ports 4/);
  page.press('Next: Cards');
  page.press('Add a card to PCIEX8_1');
  assert.equal(page.byKey('card ' + hyper.id).disabled,true);
  assert.match(page.byKey('card ' + hyper.id).text,/Needs 16 lanes/);
  page.press('card hba-8-port');
  page.press('PCIEX4, empty');
  assert.match(page.byKey('card graphics-card').text,/Made for 16 lanes, so check that it fits/);
  page.press('card other-card');
  assert.equal(page.focused.dataset.key,'name PCIEX4');
  Object.assign(page.byKey('name PCIEX4'),{value:' Sound card '}).oninput();
  for (const slot of ['PCIEX16_1','PCIEX16_2']) {
    page.press('Add a card to ' + slot);
    page.press('card ' + hyper.id);
  }
  page.press('Next: Check');
  assert.equal(store.text,'','nothing is saved before Save');
  assert.equal(page.control.changed(),true);
  page.press('Card PCIEX16_2');
  page.press('M2_3 (PCIEX16_2), not marked');
  page.press('Save layout');
  assert.equal(page.control.changed(),false);
  const saved = JSON.parse(store.text);
  assert.deepEqual(saved,{version:2,chassis:'antec-p100',board:sample.board,occupied:['PCIEX16_2/M2_3'],
    cards:[hyper,{slot:'PCIEX8_1',id:'hba-8-port'},{slot:'PCIEX4',id:'other-card',name:'Sound card'},{slot:'PCIEX16_2',id:hyper.id}]});
  assert.deepEqual(configuration(library,saved),saved);
  assert.doesNotMatch(page.text,/Drives|serials \(/);
});
test('a complete system has its own board, and TrueNAS can suggest the parts', () => {
  const page = wizard(browser(''),true);
  page.press('hpe-microserver-n54l');
  page.press('Next: Motherboard');
  assert.equal(page.title,'This system has its own motherboard');
  const known = wizard(browser(''),true);
  known.answer([],'X399 AORUS PRO');
  assert.equal(known.control.changed(),false);
  known.press(sample.chassis);
  known.press('Next: Motherboard');
  assert.match(known.text,/TrueNAS reports: X399 AORUS PRO/);
  assert.equal(known.byKey(sample.board).attributes['aria-pressed'],'true');
  known.control.stop();
  assert.equal(known.stopped,1);
});
test('a drive gets a place and a cable, and a card that goes takes both after a question', () => {
  const nas = nasStorage(), {storage} = nas;
  storage.save({...layout,chassis:'antec-p100',cards:[hyper,{slot:'PCIEX8_1',id:'hba-8-port'}],occupied:[]},{drives:{'Tray-7':'TEST-GONE'},cables:{}});
  const page = wizard(storage,true);
  assert.equal(page.step,'Check','a saved layout opens at the end');
  assert.match(page.text,/Waiting for TrueNAS|0 of|1 of 1/);
  page.press('Change Drives');
  page.answer([drive('A','sda'),drive('N','nvme0n1'),drive('U','sdb',{usb:true}),drive('X','sdc',{serial:''})]);
  assert.match(page.text,/3 of 4 have no place/);
  assert.match(page.text,/1 drive without a serial/);
  assert.match(page.text,/Not connected serial TEST-GONE In Tray-7/);
  page.press('Tray-1, free');
  assert.match(page.text,/serial TEST-A In Tray-1/);
  assert.match(page.byKey('cable').text,/Any port|SATA 8/);
  page.choose('cable','PCIEX8_1/Port-3');
  assert.match(page.text,/cable to port 3 of the card in PCIEX8_1/);
  page.press('drive TEST-N');
  assert.equal(page.byKey('cable'),undefined,'an NVMe drive has no cable');
  page.choose('place','PCIEX16_1/M2_2');
  assert.match(page.text,/serial TEST-N In M2_2 \(PCIEX16_1\)/);
  page.press('drive TEST-U');
  assert.equal(page.byKey('pin Tray-2').disabled,true,'a USB disk is not in a tray');
  page.press('step Cards');
  for (const [slot,question] of [['PCIEX8_1',/1 drive loses its place or cable/],['PCIEX16_1',/1 drive loses/]]) {
    page.approve = false;
    page.press('slot ' + slot);
    assert.match(page.asked.at(-1),question);
    assert.equal(page.byKey('slot ' + slot).textContent,'Remove');
    page.approve = true;
    page.press('slot ' + slot);
    assert.equal(page.byKey('slot ' + slot).textContent,'Add card');
  }
  page.press('step Check');
  page.press('Save layout');
  const now = {...JSON.parse(storage.get())};
  assert.deepEqual(now.cards,[]);
  assert.deepEqual(plain(storage.assignments(now,slotsOf(now))),{'Tray-7':'TEST-GONE','Tray-1':'TEST-A'},'an absent drive keeps its place');
  assert.deepEqual(plain(storage.cables(now,['Board'])),{});
});
test('a layout of version 1 keeps its drives and is written only on Save', () => {
  const old = 'bindings:https://one.invalid:' + JSON.stringify([sample.chassis,sample.board,sample.carrier,sample.connector]);
  const nas = nasStorage(new Map([['layout:https://one.invalid',JSON.stringify(sample)],[old,JSON.stringify({M2_1:'TEST-A'})]])), {storage} = nas;
  const page = wizard(storage,true);
  assert.equal(page.control.changed(),false);
  page.press('Change Case');
  page.press('antec-p100');
  assert.equal(page.control.changed(),true);
  page.press(sample.chassis);
  assert.equal(page.control.changed(),false,'back to the saved parts');
  page.press('Next: Motherboard');
  page.press('step Check');
  assert.equal(nas.saved.size,2);
  page.press('Save layout');
  assert.deepEqual(JSON.parse(storage.get()),layout);
  assert.deepEqual(plain(storage.assignments(layout,slotsOf(layout))),{'PCIEX16_1/M2_1':'TEST-A'});
  assert.equal(nas.saved.get(old),JSON.stringify({M2_1:'TEST-A'}));
});
test('damaged data is replaced only after a question', () => {
  const store = browser('{"version":9}'), page = wizard(store);
  assert.match(page.text,/could not be read/);
  page.press('manual-case');
  page.press('Next: Motherboard');
  page.press('manual-board');
  page.press('step Check');
  page.approve = false;
  page.press('Save layout');
  assert.equal(store.text,'{"version":9}');
  page.approve = true;
  page.press('Save layout');
  assert.equal(JSON.parse(store.text).board,'manual-board');
  const nas = nasStorage(new Map([['layout:https://one.invalid',JSON.stringify(layout)],['bindings:https://one.invalid:' + JSON.stringify([layout.chassis,layout.board]),'broken']]));
  const other = wizard(nas.storage,true);
  assert.match(other.text,/drive data could not be read/);
  Object.assign(other.byKey('serials'),{checked:true}).onchange();
  other.press('Download JSON');
  assert.match(other.text,/No file/);
  other.approve = false;
  other.press('Save layout');
  assert.equal(nas.writes,0);
});
test('a file without serials waits for Save, and one with serials asks and restores', async () => {
  const load = async (page,data) => {
    const text = JSON.stringify(data);
    page.field.files = [{size:text.length,text:async()=>text}];
    await page.field.onchange();
  };
  const store = browser(''), site = wizard(store);
  await load(site,{...sample,assignments:{M2_1:'TEST-A'}});
  assert.match(site.text,/This file has serials/);
  assert.equal(site.step,'Case');
  await load(site,sample);
  assert.equal(site.step,'Check');
  assert.equal(store.text,'');
  await load(site,{version:2});
  assert.match(site.text,/not a valid layout/);
  const nas = nasStorage(), page = wizard(nas.storage,true);
  nas.approve = false;
  await load(page,{...sample,assignments:{M2_1:'TEST-A'}});
  assert.match(page.text,/Not restored/);
  nas.approve = true;
  await load(page,{...sample,assignments:{unknown:'TEST-A'}});
  assert.match(page.text,/places in the file are not valid/);
  await load(page,{...sample,assignments:{M2_1:'TEST-A'},cables:{}});
  assert.deepEqual(plain(nas.storage.assignments(layout,slotsOf(layout))),{'PCIEX16_1/M2_1':'TEST-A'});
});

test('a board has the processor socket and the memory slots of its drawing', () => {
  for (const {id,socket,memorySlots} of json('web/catalog.json').components.filter(p => p.kind === 'board')) {
    const drawing = readFileSync('hardware/' + id + '/view.svg','utf8');
    const group = title => drawing.split('<title>' + title + '</title>')[1]?.split('</g>')[0] ?? '';
    const name = group('Processor socket').match(/<text[^>]*>([^<]+)/)?.[1];
    assert.equal(socket,name === 'CPU' ? undefined : name,id);
    // Each slot in a drawing is one bar with two clips.
    assert.equal(memorySlots?.count ?? 0,group('Memory slots').split('<rect').slice(1).length / 3,id);
  }
});

const load = async (page,data) => {
  const text = JSON.stringify(data);
  page.field.files = [{size:text.length,text:async()=>text}];
  await page.field.onchange();
};
const p100 = {version:2,chassis:'antec-p100',board:sample.board,cards:[],occupied:[]};
const kept = (storage,config) => plain(storage.assignments(config,slotsOf(config)));
test('drives of version 1 stay when another card comes in', async () => {
  const old = {version:1,chassis:p100.chassis,board:p100.board,carrier:null,connector:null,occupied:[]};
  const key = 'bindings:https://one.invalid:' + JSON.stringify([old.chassis,old.board,null,null]);
  const nas = nasStorage(new Map([['layout:https://one.invalid',JSON.stringify(old)],[key,JSON.stringify({'Tray-1':'TEST-A'})]]));
  const page = wizard(nas.storage,true), config = {...p100,cards:[hyper]};
  await load(page,config);
  page.press('Save layout');
  assert.deepEqual(kept(nas.storage,config),{'Tray-1':'TEST-A'});
});
test('a record of version 1 for another slot is found, but not for a layout that had none', () => {
  const key = 'bindings:https://one.invalid:' + JSON.stringify([p100.chassis,p100.board,hyper.id,'PCIEX16_2']), record = JSON.stringify({'Tray-1':'TEST-A',M2_1:'TEST-B'});
  assert.deepEqual(kept(nasStorage(new Map([[key,record]])).storage,p100),{'Tray-1':'TEST-A'});
  const now = {version:1,chassis:p100.chassis,board:p100.board,carrier:null,connector:null,occupied:[]};
  assert.deepEqual(kept(nasStorage(new Map([[key,record],['layout:https://one.invalid',JSON.stringify(now)]])).storage,p100),{});
});
test('drives on a card that is not in an imported file wait for that card', async () => {
  const nas = nasStorage(), {storage} = nas, full = {...p100,cards:[hyper]};
  storage.save(full,{drives:{'Tray-1':'TEST-A','PCIEX16_1/M2_1':'TEST-B'},cables:{'TEST-A':'SATA-1'}});
  const page = wizard(storage,true);
  await load(page,p100);
  page.answer([drive('A','sda'),drive('B','nvme0n1')]);
  assert.match(page.text,/1 of 2 have a place/);
  page.press('Save layout');
  assert.deepEqual(kept(storage,p100),{'Tray-1':'TEST-A'});
  page.press('Change Cards');
  page.press('Add a card to PCIEX16_1');
  page.press('card ' + hyper.id);
  page.press('step Check');
  assert.match(page.text,/2 of 2 have a place/);
  page.press('Save layout');
  assert.deepEqual(kept(storage,full),{'Tray-1':'TEST-A','PCIEX16_1/M2_1':'TEST-B'});
  assert.deepEqual(plain(storage.cables(full,['SATA-1'])),{'TEST-A':'SATA-1'});
});
test('a press on the same part changes nothing', () => {
  const {storage} = nasStorage();
  storage.save(p100,{drives:{},cables:{}});
  const page = wizard(storage,true);
  page.press('Change Cards');
  page.press('Add a card to PCIEX16_1');
  page.press('card ' + hyper.id);
  page.press('step Motherboard');
  page.press(sample.board);
  page.press('step Cards');
  assert.equal(page.byKey('slot PCIEX16_1').textContent,'Remove');
  assert.equal(page.control.changed(),true);
});
test('a drive that leaves its tray leaves its cable', () => {
  const {storage} = nasStorage(), slots = slotsOf(p100), cables = () => plain(storage.cables(p100,['SATA-1','SATA-2']));
  storage.save(p100,{drives:{'Tray-1':'TEST-A','Tray-2':'TEST-GONE'},cables:{'TEST-A':'SATA-1','TEST-GONE':'SATA-2'}});
  storage.assign(p100,slots,'Tray-1',null);
  assert.deepEqual(cables(),{'TEST-GONE':'SATA-2'});
  const page = wizard(storage,true);
  page.answer([drive('A','sda')]);
  page.press('Change Drives');
  assert.equal(page.byKey('cable'),undefined,'a cable needs a place in the case');
  page.press('drive TEST-GONE');
  page.choose('place','');
  page.press('Tray-1, free');
  page.choose('cable','SATA-2');
  page.press('step Check');
  page.press('Save layout');
  assert.deepEqual(cables(),{'TEST-A':'SATA-2'});
  page.press('Change Cards');
  page.press('Add a card to PCIEX4');
  page.press('card graphics-card');
  assert.doesNotMatch(page.text,/Saved for/,'only an unchanged layout is saved');
});
test('current places win from an older layout of the new case', () => {
  const {storage} = nasStorage(), other = {...p100,chassis:'manual-case'};
  storage.save(p100,{drives:{'Tray-1':'TEST-B','Tray-2':'TEST-OLD'},cables:{'TEST-B':'SATA-1','TEST-OLD':'SATA-2'}});
  storage.save(other,{drives:{M2M_32G:'TEST-B'},cables:{}});
  const page = wizard(storage,true);
  page.press('Change Case');
  page.press(p100.chassis);
  page.press('step Check');
  page.press('Save layout');
  assert.deepEqual(kept(storage,p100),{M2M_32G:'TEST-B','Tray-2':'TEST-OLD'});
  assert.deepEqual(plain(storage.cables(p100,['SATA-1','SATA-2'])),{'TEST-OLD':'SATA-2'});
});
test('a damaged record of cables does not take the places', async () => {
  const pair = JSON.stringify([p100.chassis,p100.board]);
  const nas = nasStorage(new Map([['layout:https://one.invalid',JSON.stringify(p100)],['bindings:https://one.invalid:' + pair,JSON.stringify({'Tray-1':'TEST-A'})],['cables:https://one.invalid:' + pair,'broken']]));
  const page = wizard(nas.storage,true);
  page.answer([drive('A','sda')]);
  assert.match(page.text,/1 of 1 have a place/);
  nas.storage.assign(p100,slotsOf(p100),'Tray-1',null);
  nas.storage.assign(p100,slotsOf(p100),'Tray-1','TEST-A');
  await load(page,p100);
  assert.doesNotMatch(page.text,/not a valid layout/);
});
