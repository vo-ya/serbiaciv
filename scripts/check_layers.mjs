import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadLayers} from '../dist/provinces.js';

// Exercise the same data loading and name join used by the browser.
globalThis.fetch = async url => ({
  ok: true,
  json: async () => JSON.parse(await readFile(new URL('../dist/'+url, import.meta.url),'utf8'))
});
globalThis.Path2D = class { moveTo(){} lineTo(){} closePath(){} };
const atlas={};
await loadLayers(atlas,(x,y)=>[x,y]);
assert.equal(atlas.provinces.length,145);
assert.ok(atlas.provinces.filter(p=>p.employment!=null).length>=140);
assert.equal(atlas.settlements.length,492);
assert.equal(new Set(atlas.wonders.filter(p=>p.designation==='inscribed').map(p=>p.propertyId)).size,5);
for(const kind of ['plant','mine'])assert.ok(atlas.industry.some(p=>p.kind===kind));
for(const record of [...atlas.settlements,...atlas.industry,...atlas.wonders,...atlas.provinces]){
 assert.ok(record.name && Number.isFinite(record.lon) && Number.isFinite(record.lat),record.name);
}
console.log('Verified settlement, industry, heritage and municipality layers.');
