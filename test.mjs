import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { configuration, matchPart, positions, onBoard } from './web/map.js';
import { serialReports, readVdevs } from './src/monitor.js';
import { hardwareLabels, inventory, resolveDisk, observe, isSignedIn, report, storageLines, readPage, checkedAssignments } from './src/monitor.js';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const library = json('hardware/index.json').components.map(p => json('hardware/'+p.id+'/profile.json'));
const sample = { version:1, chassis:'sliger-cx4150a', board:'gigabyte-x399-aorus-pro',
  carrier:'asus-hyper-m2-x16-v2',connector:'PCIEX16_1',occupied:['M2M_32G','M2_1'] };

test('export contains hardware selections only', () => {
  assert.deepEqual(configuration(library,{...sample,assignments:{M2_1:'TEST-A'},extra:'ignored'}),sample);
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
  for (const patch of [{connector:'PCIEX4'},{board:'unknown'},{version:2},{occupied:['x']},
    {occupied:['M2_1','M2_1']},{carrier:null,connector:null}]) {
    assert.throws(() => configuration(library,{...sample,...patch}));
  }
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
  const root = {querySelector:s=>s === 'ix-page-header h1' ? title : menu,querySelectorAll:()=>[]};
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

test('private restore requires confirmation, writes both values and respects the NAS origin', () => {
  let launch, storage, approve = false, writes = 0;
  const saved = new Map();
  const location = {pathname:'/ui/dashboard',origin:'https://one.invalid',host:'one.invalid'};
  const document = {
    querySelector:()=>({querySelector:()=>null}),
    createElement:()=>({style:{},setAttribute(){},replaceChildren(){},showModal(){}}),
    body:{append(...nodes){launch = nodes.at(-1); launch.parentElement = this;}},
  };
  const start = () => runInNewContext(readFileSync('src/userscript.js','utf8'),{
    checkedAssignments,document,location,library,setInterval(){},readPage(){},
    isSignedIn:()=>location.pathname === '/ui/dashboard',
    mount(panel,parts,local){storage = local;},
    confirm:()=>approve,
    GM_getValue:(key,fallback)=>saved.get(key) ?? fallback,
    GM_setValues(values){
      writes++;
      for (const [key,value] of Object.entries(values)) saved.set(key,value);
    },
  });
  start();
  launch.onclick();
  const slots = ['M2_1','M2_2'];
  const assignment = {M2_1:'TEST-A'};
  assert.equal(storage.restore(sample,slots,assignment),false);
  assert.equal(writes,0);
  approve = true;
  assert.equal(storage.restore(sample,slots,assignment),true);
  assert.equal(writes,1);
  assert.deepEqual(JSON.parse(storage.get()),sample);
  assert.equal(storage.assignments(sample,slots).M2_1,'TEST-A');
  location.pathname = '/ui/signin';
  assert.equal(storage.restore(sample,slots,assignment),false);
  assert.throws(()=>storage.assignments(sample,slots));
  assert.equal(writes,1);
  location.pathname = '/ui/dashboard';
  location.origin = 'https://two.invalid';
  location.host = 'two.invalid';
  start();
  launch.onclick();
  assert.equal(storage.get(),'');
  assert.equal(Object.keys(storage.assignments(sample,slots)).length,0);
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
  let launch, tick, page, navigate, editor = 0, submenu = true;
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
    document,location,library,AbortController,window:{addEventListener(){}},
    setInterval:fn=>{tick=fn;},isSignedIn:()=>true,readPage(){},mount(){},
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
});

test('only unique exact model labels suggest parts and never a physical slot', () => {
  const name = 'ASUS Hyper M.2 X16 V2';
  const match = hints => matchPart(library,'carrier',hints);
  assert.equal(match([' ASUS  Hyper M.2 X16 v2 ', name]).id,sample.carrier);
  for (const hints of [[],['ASUS Hyper'],['PCIEX16_1'],[name,'Another card'],['sda']]) {
    assert.equal(match(hints).id,undefined);
  }
  assert.equal(matchPart([...library,{...library.find(p => p.id === sample.carrier),id:'alternative'}],'carrier',[name]).id,undefined);
  assert.equal(matchPart(library,'case',['Unlisted case']).id,undefined);
  assert.equal(match([name]).connector,undefined);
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

test('numbered fallback works offline and retains the original layout format', () => {
  const data = json('web/catalog.json');
  assert.equal(data.version,1);
  assert.deepEqual(data.components.map(({image,...p})=>p),library);
  for (const part of data.components) assert.match(part.image,/^data:image\/svg\+xml;base64,[a-zA-Z0-9+/]+=*$/);
  const input = {version:1,chassis:'manual-case',board:'manual-board',carrier:null,connector:null,occupied:['Bay-8']};
  assert.deepEqual(configuration(data.components,input),input);
  assert.throws(()=>configuration(data.components,{...input,occupied:['Bay-9']}));
  assert.deepEqual(configuration(data.components,sample),sample);
  assert.doesNotMatch(readFileSync('truenas-enclosure-map.user.js','utf8'),/\b(fetch|XMLHttpRequest|GM_xmlhttpRequest|WebSocket)\b/);
});

test('Disks stays stale on the same page and refreshes on a return visit', () => {
  let tick, now = 0;
  const location = {pathname:'/ui/storage/disks'};
  const root = {querySelector:()=>null};
  const context = {
    location, observe, storageSource:'Storage', isSignedIn:()=>true, Date:{now:()=>now},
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

const tower = {version:1,chassis:'antec-p100',board:'manual-atx-board',carrier:null,connector:null,occupied:['Tray-1','Tray-7']};
test('case trays are positions and stay tied to that case', () => {
  assert.deepEqual(configuration(library,tower),tower);
  assert.throws(()=>configuration(library,{...tower,occupied:['Tray-8']}));
  assert.throws(()=>configuration(library,{...tower,chassis:'sliger-cx4150a'}));
  const part = id => library.find(p => p.id === id);
  assert.equal(positions(part('antec-p100'),part('manual-atx-board'),undefined).length,7);
  assert.deepEqual(positions(part('sliger-cx4150a'),undefined,false),[]);
  const trays = part('antec-p100').sockets;
  assert.ok(trays.every((s,i) => s.id === 'Tray-' + (i+1) && (!i || s.y > trays[i-1].y)));
});
test('a turned board puts its rear edge left and its processor edge up', () => {
  const at = (x,y,turned) => onBoard({mount:[16,67,244,305],turned},[305,244],{x,y});
  assert.deepEqual(at(305,0,true),{x:16,y:67});
  assert.deepEqual(at(0,244,true),{x:260,y:372});
  assert.deepEqual(onBoard({mount:[27,18,305,244]},[305,244],{x:124,y:105}),{x:151,y:123});
});
