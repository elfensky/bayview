import { usbOnly } from '../web/map.js';

function visible(node) {
  return node?.checkVisibility({visibilityProperty:true, opacityProperty:true}) ?? false;
}

export function isSignedIn(root, path) {
  return /^\/ui\//.test(path) && !/\/(sessions?|signin|signout|login|logout|auth|unlock)(\/|$)/i.test(path)
    && visible(root.querySelector('ix-page-header h1'))
    && !shown(root,'ix-signin, ix-login, input[type=password]').length;
}

function validSerial(serial) {
  return typeof serial === 'string' && serial.length > 0 && serial.length <= 256 && serial.trim() === serial
    && !/^(?:[-–—?]+|0+|n\/?a|none|null|unknown|unavailable|not available)$/i.test(serial)
    && !/[\x00-\x1f\x7f]|…|\.\.\./.test(serial);
}

export function checkedAssignments(bindings, slots) {
  if (!bindings || typeof bindings !== 'object' || Array.isArray(bindings)) throw new Error('Invalid assignments');
  const serials = new Set();
  for (const [slot,serial] of Object.entries(bindings)) {
    if (!slots.includes(slot) || !validSerial(serial) || serials.has(serial)) throw new Error('Invalid assignment');
    serials.add(serial);
  }
  return bindings;
}

// A cable goes from a drive to one port. Only a board without data has one name for several ports.
export function checkedCables(cables, ends) {
  if (!cables || typeof cables !== 'object' || Array.isArray(cables)) throw new Error('Invalid cables');
  const used = Object.values(cables).filter(end => end !== 'Board');
  if (!Object.entries(cables).every(([serial,end]) => validSerial(serial) && ends.includes(end)) ||
      new Set(used).size !== used.length) throw new Error('Invalid cable');
  return cables;
}

function shown(root, selector) {
  return [...root.querySelectorAll(selector)].filter(visible);
}

export function hardwareLabels(root) {
  const hints = {case:[], board:[], carrier:[]};
  const kinds = new Map([
    ['chassis model','case'], ['case model','case'], ['motherboard','board'],
    ['motherboard model','board'], ['baseboard product','board'], ['expansion card model','carrier'],
  ]);
  const add = (label,value) => {
    const kind = kinds.get(label.trim().replace(/:$/, '').toLowerCase());
    if (kind && value.trim() && value.length <= 160) hints[kind].push(value.trim());
  };
  for (const label of shown(root,'dt, th')) {
    const value = label.nextElementSibling;
    if (value?.matches(label.matches('dt') ? 'dd' : 'td') && visible(value)) add(label.innerText,value.innerText);
  }
  for (const card of shown(root,'ix-system-info, ix-widget-system-info, ix-system-information')) {
    for (const line of card.innerText.split('\n')) {
      const pair = line.split(':');
      if (pair.length === 2) add(...pair);
    }
  }
  return hints;
}

const badStates = ['DEGRADED','FAULTED','OFFLINE','UNAVAIL','REMOVED'];

// Input is what TrueNAS answers. A missing answer (null) must never look healthy.
export function driveHealth({disks,pools,boot,temps,alerts}) {
  const leaves = [...pools,...(boot ? [boot] : [])].flatMap(pool => {
    const flat = item => item.children?.length ? item.children.flatMap(flat) : [{...item,pool:pool.name}];
    const found = Object.values(pool.topology ?? {}).flat().flatMap(flat);
    // TrueNAS gives no drives for a pool that it cannot open.
    return found.length ? found : [{pool:pool.name,status:pool.status,unavail_disk:{name:'Pool ' + pool.name}}];
  });
  const used = new Set();
  function drive(disk, found) {
    const serial = validSerial(disk.serial) && disks.filter(d => d.serial === disk.serial).length < 2 ? disk.serial : '';
    const counts = found.map(l => l.stats && [l.stats.read_errors,l.stats.write_errors,l.stats.checksum_errors]);
    const errors = counts.length && counts.every(c => c?.every(Number.isFinite)) ?
      counts.reduce((sum,c) => sum.map((n,i) => n + c[i])) : null;
    const total = errors?.reduce((a,b) => a + b);
    const failed = found.find(l => badStates.includes(l.status));
    const alert = serial && alerts?.find(a => ['WARNING','ERROR','CRITICAL','ALERT','EMERGENCY'].includes(a.level) && a.args?.serial === serial);
    const pool = found[0]?.pool ?? disk.pool ?? '';
    const [state,note] = failed ? ['bad',failed.status[0] + failed.status.slice(1).toLowerCase()] :
      total ? ['bad',total + (total === 1 ? ' error' : ' errors')] :
      alert ? ['warn',(alert.formatted || 'TrueNAS alert').replace(/<[^>]*>/g,'')] :
      !pool ? ['unused','Not in a pool'] :
      errors && found.every(l => ['ONLINE','AVAIL','INUSE'].includes(l.status)) ? ['ok','Online, no errors'] : ['unknown','No reading'];
    const temp = temps?.[disk.name];
    const unit = Math.min(4,Math.floor(Math.log2(disk.size || 1) / 10));
    return {name:disk.name || 'Unidentified drive',serial,usb:disk.bus === 'USB',model:disk.model || '',pool,state,note,errors,
      size:disk.size ? (disk.size / 1024**unit).toFixed(1) + ' ' + ['B','KiB','MiB','GiB','TiB'][unit] : '',
      temp:Number.isFinite(temp) ? Math.round(temp) : null};
  }
  const byName = (a,b) => String(a.name).localeCompare(b.name,undefined,{numeric:true});
  const drives = [...disks].sort(byName).map(disk => {
    const found = leaves.filter(l => l.disk ? l.disk === disk.name : l.unavail_disk?.serial && l.unavail_disk.serial === disk.serial);
    for (const l of found) used.add(l);
    return {...drive(disk,found),listed:true};
  });
  return drives.concat(leaves.filter(l => !used.has(l)).map(l => drive(l.unavail_disk ?? {},[l])));
}

// `live` is false without a current reading. Then nothing looks healthy, and no drive counts as missing.
export function placeDrives({slots,bindings,occupied,drives,live}) {
  const known = drives.map((d,i) => ({...d,key:d.serial || d.name + i,...!live && {state:'unknown',note:'No reading'}}));
  const placed = slots.map(socket => {
    const serial = bindings[socket];
    if (!serial) return {key:socket,socket,state:'empty',name:'',temp:null,note:occupied.includes(socket) ? 'Choose drive' : 'Empty'};
    // A stick can be pulled out and a KVM can turn its virtual disk off, so an absent one is not a problem.
    const away = live && usbOnly(socket) && {serial,name:socket === 'KVM' ? 'Virtual disk' : 'USB stick',temp:null,errors:null,state:'away',note:'Not connected'};
    return {...known.find(d => d.serial === serial) ?? (away || {serial,name:live ? 'Missing' : 'Drive',temp:null,errors:null,
      state:live ? 'bad' : 'unknown',note:live ? 'Not detected' : 'No reading'}),key:socket,socket};
  });
  return {placed,loose:known.filter(d => !d.serial || !Object.values(bindings).includes(d.serial))};
}

export function faults(items) {
  return ['bad','warn'].flatMap(state => items.filter(i => i.state === state));
}

// A USB disk outside a pool, such as an installer stick, is not a drive of the NAS.
export function driveFact(placed, loose) {
  const counts = d => !['empty','away'].includes(d.state) && !(d.usb && d.state === 'unused');
  loose = loose.filter(counts);
  const all = [...placed.filter(counts),...loose];
  if (!all.length) return {state:'unknown',text:'No drives found'};
  const count = state => all.filter(d => d.state === state).length;
  const [ok,unused] = ['ok','unused'].map(count);
  const worst = ['bad','warn','unknown'].find(count);
  if (worst) {
    const n = count(worst);
    return {state:worst,text:n + ' of ' + all.length + (n === 1 ? ' has ' : ' have ') +
      {bad:'a problem',warn:'a warning',unknown:'no reading'}[worst]};
  }
  return {state:ok ? 'ok' : 'unused',text:[ok + ' of ' + all.length + ' online, no errors',
    unused && '. ' + unused + ' not in a pool',loose.length && '. ' + loose.length + ' not placed'].filter(Boolean).join('') +
    (unused || loose.length ? '.' : '')};
}

// TrueNAS reports no health for memory and processor, so `found` never looks healthy.
export function machineFacts(info) {
  const fact = text => text ? {state:'found',text,note:'No health reading'} : {state:'unknown',text:'No reading',note:''};
  const {physmem,ecc_memory,model,physical_cores} = info ?? {};
  return {memory:fact(physmem > 0 && Math.round(physmem / 1024**3) + ' GiB found' + (ecc_memory ? ', ECC' : '')),
    cpu:fact(model && model + (physical_cores > 0 ? ', ' + physical_cores + ' cores' : ''))};
}
