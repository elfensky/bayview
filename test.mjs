import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { configuration } from './web/map.js';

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
