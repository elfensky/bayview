import { readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { validId } from './web/map.js';

const read = file => readFileSync(file, 'utf8');
const data = file => JSON.parse(read(file));
const ids = new Set();
const library = data('hardware/index.json').components.map(({id, name, kind}) => {
  assert(validId(id) && !ids.has(id));
  ids.add(id);
  const path = 'hardware/' + id + '/';
  const p = data(path + 'profile.json');
  assert.equal(p.id, id);
  assert.equal(p.kind, kind);
  assert.equal(p.name, name);
  assert(['case','board','carrier'].includes(kind));
  assert(p.size.length === 2 && p.size.every(n => Number.isFinite(n) && n > 0));
  const slots = new Set();
  for (const s of [...(p.sockets ?? []), ...(p.connectors ?? [])]) {
    assert(/^[A-Za-z0-9_-]+$/.test(s.id) && !slots.has(s.id));
    slots.add(s.id);
    assert(Number.isFinite(s.x) && s.x >= 0 && s.x <= p.size[0]);
    if ('y' in s) assert(Number.isFinite(s.y) && s.y >= 0 && s.y <= p.size[1]);
  }
  if (p.sockets?.length) assert(p.drive?.length === 2 && p.drive.every(n => Number.isFinite(n) && n > 0));
  for (const r of [...(p.cpu ? [p.cpu] : []), ...(p.memory ?? [])]) {
    assert(r.length === 4 && r.every(Number.isFinite) && r[2] > 0 && r[3] > 0);
    assert(r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= p.size[0] && r[1] + r[3] <= p.size[1]);
  }
  const svg = read(path + 'view.svg');
  assert(svg.includes('viewBox="0 0 ' + p.size.join(' ') + '"'));
  assert(!/<script|foreignObject|\son\w+\s*=|href\s*=|<style|@import/i.test(svg));
  return {...p,image:'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')};
});
const boards = library.filter(p => p.kind === 'board');
for (const c of library.filter(p => p.kind === 'case')) {
  assert(boards.some(b => c.formFactors.includes(b.formFactor)));
  assert(c.mount.length === 4 && c.mount.every(Number.isFinite));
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
// @version      0.7.0
// @description  Map drive bays, PCIe cards and M.2 sockets inside TrueNAS SCALE.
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
const code = ['web/map.js','src/monitor.js','src/overview.js','src/panel.js','src/storage.js','src/dashboard.js'].map(file => read(file).replace(/^export /gm, '')).join('\n');
const script = [header,license,"(() => {\n'use strict';",code,
  'const library = '+JSON.stringify(library)+';',read('src/userscript.js'), '})();',''].join('\n');
const target = slug + '.user.js';
const catalog = JSON.stringify({version:1,components:library}, null, 2) + '\n';
for (const [file, contents] of [[target, script], ['web/catalog.json', catalog]]) {
  if (process.argv.includes('--check')) assert(read(file) === contents, 'Run node build.mjs');
  else writeFileSync(file, contents);
}
