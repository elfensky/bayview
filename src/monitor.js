function visible(node) {
  return node?.checkVisibility({visibilityProperty:true, opacityProperty:true}) ?? false;
}

export function isSignedIn(root, path) {
  return /^\/ui\//.test(path) && !/\/(sessions?|signin|signout|login|logout|auth|unlock)(\/|$)/i.test(path)
    && visible(root.querySelector('ix-page-header h1'))
    && !shown(root,'ix-signin, ix-login, input[type=password]').length;
}

export function inventory(headers, rows) {
  const keys = headers.map(h => h.trim().toLowerCase());
  if (!['name','serial','disk size','pool'].every(k => keys.filter(h => h === k).length === 1)) return [];
  if (rows.some(row => row.length !== keys.length)) return [];
  return rows.map(row => {
    const value = key => row[keys.indexOf(key)]?.trim() ?? '';
    return {name:value('name'),serial:value('serial'),size:value('disk size'),pool:value('pool'),model:value('model')};
  });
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

export function resolveDisk(disks, serial) {
  if (!validSerial(serial)) return;
  const matches = disks.filter(d => d.serial === serial);
  const disk = matches[0];
  if (matches.length === 1 && disk.name && disks.filter(d => d.name === disk.name).length === 1) return disk;
}

export function observe(previous, data, at) {
  return previous && JSON.stringify(previous.data) === JSON.stringify(data) ? previous : {data,at};
}

function shown(root, selector) {
  return [...root.querySelectorAll(selector)].filter(visible);
}

function readDisks(list) {
  const cells = (root, selector) => shown(root,selector)
    .filter(cell => !cell.classList.contains('toggle-cell')).map(cell => cell.innerText.trim());
  const headers = cells(list,'th, [role=columnheader]');
  const rows = shown(list,'tr.row').map(row => cells(row,'td, [role=cell], [role=gridcell]'));
  return inventory(headers, rows);
}

export function report(heading, table, range) {
  if (!['Max','Mean','Min'].every(key => new RegExp('\\b'+key+'\\b','i').test(table))) return null;
  if (!/reads?|writes?|temperature|°[CF]/i.test(heading + ' ' + table)) return null;
  return [range || 'Range unavailable', heading || 'Heading unavailable', table].join('\n');
}

export function serialReports(cards, serial) {
  if (!validSerial(serial)) return [];
  return cards.filter(({heading}) => {
    const labels = heading.split(/(?:^|\|)\s*serial\s*:/i);
    return labels.length === 2 && labels[1].trim() === serial;
  });
}

export function readVdevs(root) {
  const devices = [];
  for (const panel of shown(root,'ix-disk-details-panel')) {
    const fields = new Map();
    for (const item of shown(panel,'ix-disk-info-card .details-item, ix-zfs-info-card .details-item')) {
      const label = shown(item,'.label')[0]?.innerText.trim().replace(/:$/,'');
      if (!['Serial','Model','Read Errors','Write Errors','Checksum Errors'].includes(label)) continue;
      const value = shown(item,'.value')[0]?.innerText.trim();
      fields.set(label,fields.has(label) ? undefined : value);
    }
    const serial = fields.get('Serial');
    if (!validSerial(serial)) continue;
    const errors = ['Read Errors','Write Errors','Checksum Errors'].map(key => fields.get(key));
    if (errors.some(value => /^\d+$/.test(value))) devices.push({serial,model:fields.get('Model'),errors});
  }
  return devices;
}

const reportSource = 'Disk report · interval statistics';
const storageSource = 'Storage · visible excerpts';

function readReports(root) {
  const text = root.innerText.trim();
  const range = text.split('\n').find(line =>
    /\blast (?:\d+ )?(hour|day|week|month|year)|\b\d{1,2}:\d{2}\b.*\b\d{1,2}:\d{2}\b|\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b.*\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b/i.test(line));
  const tables = shown(root,'table, [role=table], mat-table');
  const reports = [];
  function record(heading, table, range) {
    const text = report(heading,table,range);
    if (text) reports.push({heading,table,range,text});
  }
  for (const table of tables) {
    const card = table.closest('ix-report');
    if (card) {
      const titles = shown(card,'h3');
      const lines = card.innerText.split('\n').map(line => line.trim());
      const start = lines.filter(line => /^Start:\s*\S/i.test(line));
      const end = lines.filter(line => /^End:\s*\S/i.test(line));
      const interval = start.length === 1 && end.length === 1 ? start[0] + '\n' + end[0] : '';
      record(titles.length === 1 ? titles[0].innerText : '', table.innerText, interval);
      continue;
    }
    const headings = new Set();
    for (let box = table.parentElement; box; box = box.parentElement) {
      const titles = shown(box,'h1,h2,h3,h4,h5,h6,mat-card-title,[role=heading],.title');
      const devices = titles.filter(title => /\b(sd[a-z]+|nvme\d+n\d+)\b/i.test(title.innerText));
      if (devices.length > 1) break;
      if (devices.length === 1) {
        const title = devices[0];
        if (title.parentElement === box || !tables.some(other => other !== table && box.contains(other))) {
          headings.add(title.innerText);
        }
        break;
      }
      if (titles.length === 1 && !tables.some(other => other !== table && box.contains(other))) {
        headings.add(titles[0].innerText);
      }
      if (box === root) break;
    }
    record([...headings].reverse().join('\n'), table.innerText, range);
  }
  return reports;
}

export function storageLines(text) {
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
  const label = /\b(?:health|status|temperature|temperatures|model|serial|read|write|checksum|errors|cksum|pool|vdevs?)\b/i;
  const relevant = line => label.test(line) ||
    /°[CF]|\b(?:sd[a-z]+|nvme\d+n\d+|online|offline|degraded|faulted|unavail|removed|healthy)\b/i.test(line);
  const result = [];
  let gap = false;
  for (const [i,line] of lines.entries()) {
    if (relevant(line) || label.test(lines[i-1]) || /^(pool health|health|online|degraded|faulted|healthy)\b/i.test(lines[i+1]) ||
        /^\d+(?:\s+\d+){0,2}$/.test(line)) {
      if (gap && result.length) result.push('…');
      result.push(line);
      gap = false;
    } else gap = true;
  }
  return result.join('\n');
}

export function readPage(root, path) {
  const list = root.querySelector('ix-disk-list');
  if (visible(list) && /^\/ui\/storage\/disks\/?$/.test(path)) return ['Disks',readDisks(list)];
  const page = shown(root,'main, [role=main], #page-content')[0] ?? root;
  if (/^\/ui\/reportsdashboard\/disk\/?$/.test(path)) {
    const cards = readReports(page);
    return [reportSource,cards.map(card => card.text).join('\n\n'),cards];
  }
  if (/^\/ui\/storage(?:\/|$)/.test(path) && !path.includes('/disks')) {
    return [storageSource,storageLines(page.innerText)];
  }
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
