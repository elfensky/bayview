import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { configuration } from './web/map.js';
import { inventory, resolveDisk, observe, isSignedIn, report, storageLines, readPage } from './src/monitor.js';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const library = json('hardware/index.json').components.map(p => json('hardware/'+p.id+'/profile.json'));
const sample = { version:1, chassis:'sliger-cx4150a', board:'gigabyte-x399-aorus-pro',
  carrier:'asus-hyper-m2-x16-v2',connector:'PCIEX16_1',occupied:['M2M_32G','M2_1'] };

test('export contains hardware selections only', () => {
  assert.deepEqual(configuration(library,{...sample,extra:'ignored'}),sample);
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
