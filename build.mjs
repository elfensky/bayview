import { readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { usbOnly, validId } from './web/map.js';
import { checkDrawing } from './rules.mjs';

const read = file => readFileSync(file, 'utf8');
const data = file => JSON.parse(read(file));
const ids = new Set();
function drawing(file, size, svg = read(file)) {
  assert(svg.includes('viewBox="0 0 ' + size.join(' ') + '"'));
  assert(!/<[!?]|&|\\/.test(svg), file + ': the website refuses entities, comments and declarations');
  assert(!/<script|foreignObject|\son\w+\s*=|href\s*=|<style|@import/i.test(svg));
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}
const all = data('hardware/index.json').components.map(({id, name, kind}) => {
  assert(validId(id) && !ids.has(id));
  ids.add(id);
  const path = 'hardware/' + id + '/';
  const p = data(path + 'profile.json');
  assert.equal(p.id, id);
  assert.equal(p.kind, kind);
  assert.equal(p.name, name);
  assert(['case','board','carrier','kvm','card','socket'].includes(kind));
  assert(p.size.length === 2 && p.size.every(n => Number.isFinite(n) && n > 0));
  const slots = new Set();
  for (const s of [...(p.sockets ?? []), ...(p.connectors ?? [])]) {
    assert(/^[A-Za-z0-9_-]+$/.test(s.id) && !slots.has(s.id));
    slots.add(s.id);
    assert(Number.isFinite(s.x) && s.x >= 0 && s.x <= p.size[0]);
    if ('y' in s) assert(Number.isFinite(s.y) && s.y >= 0 && s.y <= p.size[1]);
    assert(kind === 'kvm' || !usbOnly(s.id));
  }
  if (p.panel) {
    const {side,name,size,sockets} = p.panel;
    assert(side === {board:'Rear',case:'Front'}[kind] && name && sockets.length);
    assert(size.length === 2 && size.every(n => Number.isFinite(n) && n > 0));
    for (const s of sockets) {
      assert(s.id.startsWith(side + '-USB-') && /^[A-Za-z0-9_-]+$/.test(s.id) && !slots.has(s.id));
      slots.add(s.id);
      assert(s.x >= 0 && s.x <= size[0] && s.y >= 0 && s.y <= size[1]);
      assert(s.along >= 0 && s.along <= p.size[p.turned ? 1 : 0]);
    }
    if (p.panel.crop) {
      const [x,y,w,h] = p.panel.crop;
      assert(x >= 0 && y >= 0 && x+w <= size[0] && y+h <= size[1]);
      assert(sockets.every(s => s.x >= x && s.x <= x+w && s.y >= y && s.y <= y+h));
      assert.equal(size[p.turned ? 1 : 0],3*p.size[p.turned ? 1 : 0]);
    }
    p.panel.image = drawing(path + 'panel.svg',size);
  }
  for (const s of p.sockets ?? []) {
    const drive = s.drive ?? p.drive;
    assert(drive?.length === 2 && drive.every(n => Number.isFinite(n) && n > 0));
  }
  for (const r of [...(p.cpu ? [p.cpu] : []), ...(p.memory ?? [])]) {
    assert(r.length === 4 && r.every(Number.isFinite) && r[2] > 0 && r[3] > 0);
    assert(r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= p.size[0] && r[1] + r[3] <= p.size[1]);
  }
  const count = n => Number.isInteger(n) && n > 0 && n <= 64;
  if (kind === 'card') assert(p.lanes > 0 && p.short && !p.sockets && (p.ports === undefined || count(p.ports)));
  if (p.socket !== undefined) assert(typeof p.socket === 'string' && p.socket);
  if (p.memorySlots) assert(count(p.memorySlots.count) && p.memorySlots.type !== '');
  if (p.sata) assert(count(p.sata.count) && (!p.sata.area || p.sata.area.length === 4 && p.sata.area.every(Number.isFinite)));
  if (kind === 'kvm') {
    assert(p.lanes > 0 && p.sockets.length === 1 && p.sockets[0].id === 'KVM');
    assert(p.installed.length === 2 && p.installed.every(n => Number.isFinite(n) && n > 0));
  }
  const file = path + 'view.svg';
  let svg = read(file);
  if (!id.startsWith('manual-')) {
    const bays = checkDrawing(p,svg);
    // Keep storage overlays inside the actual recess, even when the profile describes the full drive.
    bays.forEach(([x,y,w,h],i) => {
      const slot = p.sockets[i], [width,height] = slot.drive ?? p.drive;
      if (width !== w || height !== h) slot.drive = [w,h];
      slot.x = x + w/2;
      slot.y = y + h/2;
    });
  }
  if (kind === 'board') {
    const slots = svg.split('<title>Memory slots</title>')[1]?.split('</g>')[0] ?? '';
    const rects = [...slots.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)];
    // The first rectangle of each set is the slot. The next two are its clips.
    if (p.memorySlots) {
      p.dimms = rects.filter((_,i) => i % 3 === 0).map(m => m.slice(1).map(Number));
      assert.equal(p.dimms.length,p.memorySlots.count,id);
    }
    svg = svg.replace(/<text [^>]+>[^<]+<\/text>/g,'');
  }
  return {...p,image:drawing(file,p.size,svg)};
});
// Sockets are a reference for board drawings. The app does not use them.
const library = all.filter(p => p.kind !== 'socket');
const boards = library.filter(p => p.kind === 'board');
for (const c of library.filter(p => p.kind === 'case')) {
  assert(boards.some(b => c.formFactors.includes(b.formFactor)));
  assert(!c.mount || c.mount.length === 4 && c.mount.every(Number.isFinite));
}
for (const a of library) {
  for (const b of library.filter(p => p.kind !== a.kind)) {
    assert(!a.sockets?.some(s => b.sockets?.some(t => s.id === t.id)));
  }
}
const slug = 'truenas-enclosure-map';
const url = 'https://raw.githubusercontent.com/elfensky/bayview/main/' + slug + '.user.js';
const header = `// ==UserScript==
// @name         Bayview
// @namespace    https://github.com/elfensky/bayview
// @version      0.12.0
// @description  Map drive bays, PCIe cards, M.2 sockets and USB ports of TrueNAS SCALE.
// @author       elfensky
// @license      LicenseRef-MITNC-1.0
// @match        https://*/ui/*
// @noframes
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_setValues
// @grant        unsafeWindow
// @updateURL    ${url}
// @downloadURL  ${url}
// ==/UserScript==`;
const license = read('LICENSE').trim().split('\n').map(line => line ? '// ' + line : '//').join('\n');
const code = ['web/map.js','web/wizard.js','src/monitor.js','src/panel.js','src/storage.js','src/dashboard.js'].map(file => read(file).replace(/^export |^import .*\n/gm, '')).join('\n');
const script = [header,license,"(() => {\n'use strict';",code,
  'const library = '+JSON.stringify(library)+';',read('src/userscript.js'), '})();',''].join('\n');
const target = slug + '.user.js';
const catalog = JSON.stringify({version:1,components:library}, null, 2) + '\n';
for (const [file, contents] of [[target, script], ['web/catalog.json', catalog]]) {
  if (process.argv.includes('--check')) assert(read(file) === contents, 'Run node build.mjs');
  else writeFileSync(file, contents);
}
