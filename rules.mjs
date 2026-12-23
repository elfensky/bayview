// Checks the drawing rules that a machine can check. One part: node rules.mjs hardware/<id>
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';

const drive = '#3d4a51', gold = '#b0986a';
const greys = new Set(('#0c0f11 #0f1213 #0f1315 #121618 #15191c #171b1e #1b1f22 #1b2024 #1f282c #22272a #2a2f33 #2c3033 #30373b ' +
  '#3a4145 #454b50 #4b5357 #4e565a #525b60 #535b60 #5a6266 #5e666a #6d7579 #81888a #93a1a8 #e3e7e9 none').split(' '));

const attributes = tag => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1],m[2]]));

export function checkDrawing(part, svg) {
  const say = text => part.id + ': ' + text;
  const drawn = [];
  assert(!/&|<!|<\?|\\/.test(svg), say('no entities, comments or declarations'));
  for (const [tag,name] of svg.matchAll(/<([a-zA-Z]+)[^>]*>/g)) {
    const a = attributes(tag);
    assert(['svg','g','title','rect','circle','path','text'].includes(name), say('tag ' + name));
    for (const colour of [a.fill,a.stroke].filter(Boolean)) {
      assert(greys.has(colour) || colour === drive || colour === gold && ['carrier','kvm','card'].includes(part.kind), say('colour ' + colour));
    }
    if (a.fill === '#e3e7e9' || a.stroke === '#e3e7e9') assert(name === 'text', say('only text is bright'));
    if (name === 'text') assert(a['font-size'] >= 8, say('text is at least 8 units'));
    if (name === 'rect') assert(Math.min(a.width,a.height) >= 3, say('marks are at least 3 units: ' + tag));
    if (name === 'circle') assert(a.r >= 1.5, say('marks are at least 3 units: ' + tag));
    if (name === 'path' && a.fill === 'none') assert(a['stroke-width'] >= 3, say('lines are at least 3 units: ' + tag));
    if (a.fill === drive) {
      assert(name === 'rect' && a.stroke === '#93a1a8', say('a drive position is a rect with outline #93a1a8'));
      drawn.push(['x','y','width','height'].map(key => Number(a[key])));
    }
  }
  const sockets = part.sockets ?? [];
  assert.equal(drawn.length, sockets.length, say('drive colour is for the ' + sockets.length + ' positions in the profile'));
  return sockets.map(s => {
    const matches = drawn.filter(([x,y,w,h]) => Math.abs(x + w / 2 - s.x) <= 8 && Math.abs(y + h / 2 - s.y) <= 8);
    assert.equal(matches.length,1,say(s.id + ' needs one drawn position'));
    return matches[0];
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const folder of process.argv.slice(2)) {
    const part = JSON.parse(readFileSync(folder + '/profile.json','utf8'));
    const svg = readFileSync(folder + '/view.svg','utf8');
    assert(folder.replace(/[\\/]+$/,'').endsWith(part.id), folder + ': the folder name is the id');
    assert(svg.includes('viewBox="0 0 ' + part.size.join(' ') + '"'), part.id + ': viewBox and size differ');
    checkDrawing(part,svg);
    console.log(part.id + ': ok');
  }
}
