import { usbOnly, validId } from './map.js';
import { mount } from './wizard.js';
import bundled from './catalog.json' with {type:'json'};

const root = document.querySelector('main');
const status = document.querySelector('#source');
const retry = document.querySelector('#retry');
const repo = 'elfensky/bayview';
const storage = {
  get: () => localStorage.getItem('bayview:layout'),
  set: value => localStorage.setItem('bayview:layout', value),
};

async function read(url, signal) {
  const response = await fetch(url, { signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error' });
  if (!response.ok) throw new Error('Catalog unavailable');
  return response.json();
}

function safeDrawing(image) {
  const prefix = 'data:image/svg+xml;base64,';
  if (typeof image !== 'string' || !image.startsWith(prefix) || image.length > 500000) return false;
  const svg = atob(image.slice(prefix.length));
  if (/<[!?]|&|\\/i.test(svg)) return false;
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const tags = 'svg defs linearGradient stop pattern circle rect path g title text'.split(' ');
  const attrs = ('xmlns viewBox font-family id x2 y2 stop-color offset width height patternUnits cx cy r fill x y ' +
    'stroke rx transform stroke-dasharray class font-size text-anchor font-weight d stroke-width').split(' ');
  return doc.documentElement.localName === 'svg' && [...doc.querySelectorAll('*')].every(el =>
    tags.includes(el.tagName) && [...el.attributes].every(a => attrs.includes(a.name) &&
      (!/url|:|\/\*/i.test(a.value) || /^url\(#[\w-]+\)$/.test(a.value) ||
       (a.name === 'xmlns' && a.value === 'http://www.w3.org/2000/svg'))));
}

function validPanel({kind,size,turned,panel}, names) {
  const inside = (n,max) => Number.isFinite(n) && n >= 0 && n <= max;
  const {side,name,sockets} = panel;
  if (side !== {board:'Rear',case:'Front'}[kind] || typeof name !== 'string' || !name.trim() || !Array.isArray(panel.size) ||
      panel.size.length !== 2 || !panel.size.every(n => Number.isFinite(n) && n > 0) || !safeDrawing(panel.image) ||
      !Array.isArray(sockets) || !sockets.length) return false;
  if (panel.crop) {
    if (!Array.isArray(panel.crop) || panel.crop.length !== 4 || !panel.crop.every(Number.isFinite)) return false;
    const [x,y,w,h] = panel.crop;
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x+w > panel.size[0] || y+h > panel.size[1]) return false;
  }
  return sockets.every(s => {
    const valid = typeof s.id === 'string' && /^[\w-]+$/.test(s.id) && s.id.startsWith(side + '-USB-') && !names.has(s.id) &&
      inside(s.x,panel.size[0]) && inside(s.y,panel.size[1]) && inside(s.along,size[turned ? 1 : 0]);
    names.add(s.id);
    return valid;
  });
}

function validate({version,components}) {
  const ids = new Set();
  const slots = new Set();
  const positive = n => Number.isFinite(n) && n > 0;
  if (version !== 1 || !Array.isArray(components) || components.length > 500) throw new Error('Unknown catalog');
  for (const p of components) {
    if (!validId(p.id) || ids.has(p.id) || typeof p.name !== 'string' || !p.name.trim() ||
        !Array.isArray(p.size) || p.size.length !== 2 || !p.size.every(positive) || !safeDrawing(p.image)) {
      throw new Error('Invalid profile');
    }
    ids.add(p.id);
    const isCase = p.kind === 'case' && Array.isArray(p.formFactors) && (p.mount === undefined || Array.isArray(p.mount) &&
        p.mount.length === 4 && p.mount.every(Number.isFinite) && p.mount.slice(2).every(positive));
    if (p.panel && !validPanel(p,new Set())) throw new Error('Invalid port panel');
    const count = n => Number.isInteger(n) && n > 0 && n <= 64;
    const text = value => typeof value === 'string' && value.trim() && value.length <= 40;
    const area = r => Array.isArray(r) && r.length === 4 && r.every(Number.isFinite);
    if (p.dimms !== undefined && !(Array.isArray(p.dimms) && p.dimms.length === p.memorySlots?.count && p.dimms.every(area))) throw new Error('Invalid memory slots');
    if (p.cpu !== undefined && !area(p.cpu) || p.memory !== undefined && !(Array.isArray(p.memory) && p.memory.every(area))) throw new Error('Invalid area');
    if (p.kind === 'card' ? !positive(p.lanes) || !text(p.short) || p.sockets || p.ports !== undefined && !count(p.ports) :
        p.kind === 'board' && (p.socket !== undefined && !text(p.socket) || p.memorySlots && !(count(p.memorySlots.count) && (p.memorySlots.type === undefined || text(p.memorySlots.type))) ||
          p.sata && !(count(p.sata.count) && (p.sata.area === undefined || area(p.sata.area))))) {
      throw new Error('Invalid part data');
    }
    if (p.kind === 'card' || isCase && !p.sockets) continue;
    if (!isCase && !(p.kind === 'board' && typeof p.formFactor === 'string' && Array.isArray(p.connectors)) &&
        !(['carrier','kvm'].includes(p.kind) && positive(p.lanes))) throw new Error('Invalid part');
    const names = new Set();
    if (!Array.isArray(p.sockets)) throw new Error('Missing sockets');
    if (!p.sockets.map(s => s.drive ?? p.drive).every(d => Array.isArray(d) && d.length === 2 && d.every(positive))) {
      throw new Error('Invalid drive size');
    }
    for (const s of [...p.sockets, ...(p.connectors ?? [])]) {
      if (typeof s.id !== 'string' || !/^[\w-]+$/.test(s.id) || s.id in Object.prototype || names.has(s.id) ||
          usbOnly(s.id) && p.kind !== 'kvm' ||
          !Number.isFinite(s.x) || s.x < 0 || s.x > p.size[0] ||
          (p.sockets.includes(s) ? !Number.isFinite(s.y) || s.y < 0 || s.y > p.size[1] : !positive(s.lanes))) {
        throw new Error('Invalid position');
      }
      names.add(s.id);
      if (p.sockets.includes(s)) {
        if (['case','board','carrier','kvm'].some(kind => kind !== p.kind && slots.has(s.id + kind))) throw new Error('Duplicate socket');
        slots.add(s.id + p.kind);
      }
    }
  }
  if (!bundled.components.every(b => components.some(p => p.id === b.id && p.kind === b.kind))) {
    throw new Error('Missing built-in profiles');
  }
  return components;
}

async function start() {
  let library = bundled.components;
  try {
    const signal = AbortSignal.timeout(4500);
    const {sha} = await read('https://api.github.com/repos/' + repo + '/commits/main', signal);
    if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Unknown revision');
    library = validate(await read('https://raw.githubusercontent.com/' + repo + '/' + sha + '/web/catalog.json', signal));
    status.textContent = 'GitHub catalog · ' + sha.slice(0,7);
  } catch {
    status.textContent = 'Using the built-in catalog. GitHub update unavailable.';
    retry.hidden = false;
    retry.onclick = () => location.reload();
  }
  root.replaceChildren();
  mount(root, library, storage);
}
start();
