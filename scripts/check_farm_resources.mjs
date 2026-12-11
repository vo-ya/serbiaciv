import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {farmCategories,farmDetails,loadFarmResources} from '../dist/farm-resources.js';

const read = async path => JSON.parse(await readFile(new URL('../dist/'+path,import.meta.url),'utf8'));
globalThis.fetch = async path => ({ok:true,json:()=>read(path)});
const [base,seats] = await Promise.all([read('data/atlas.json'),read('data/municipal-seats.json')]);
const places = await loadFarmResources({centres:[...base.cities,...seats]});
assert.equal(new Set(places.map(p=>p.regionId)).size,145);
assert.deepEqual(new Set(places.map(p=>p.category)),new Set(Object.keys(farmCategories)));
for(const p of places){
  assert.ok(Number.isFinite(p.lon) && Number.isFinite(p.lat),p.name);
  const largest=Math.max(...Object.entries(p.values).map(([k,v])=>100*v/p.national[k]));
  assert.equal(p.priority,largest,p.name);
}
const arilje=places.find(p=>p.municipality==='Arilje');
assert.equal(arilje.category,'raspberries');
assert.equal(arilje.values.raspberries,1567.28);
assert.match(farmDetails(arilje),/8\.41%/);
assert.match(farmDetails(arilje),/Ariljska malina/);
assert.equal(places.find(p=>p.municipality==='Prijepolje').values.raspberries,957.62);
console.log('Verified 145 agricultural resource emblems, municipal seats and the nine census categories.');
