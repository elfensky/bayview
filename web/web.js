import { mount, validId } from './map.js';

const root = document.querySelector('main');
const repo = 'elfensky/bayframe';

async function read(url, image = false) {
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('GitHub returned ' + response.status);
  if (!image) return response.json();
  return URL.createObjectURL(new Blob([await response.text()], { type: 'image/svg+xml' }));
}

async function start() {
  const { sha } = await read('https://api.github.com/repos/' + repo + '/commits/main');
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Unknown revision');
  const base = 'https://raw.githubusercontent.com/' + repo + '/' + sha + '/hardware/';
  const { components } = await read(base + 'index.json');
  const library = await Promise.all(components.map(async ({ id }) => {
    if (!validId(id)) throw new Error('Invalid component identifier');
    const url = base + id + '/';
    const profile = await read(url + 'profile.json');
    if (profile.id !== id) throw new Error('Mismatched component');
    return { ...profile, image: await read(url + 'view.svg', true) };
  }));
  root.replaceChildren();
  mount(root, library);
}

start().catch(() => {
  root.textContent = 'The GitHub library is unavailable. Retry later or use the bundled Tampermonkey version.';
});
