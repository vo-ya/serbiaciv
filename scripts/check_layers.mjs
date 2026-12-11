import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadLayers, provinceForName} from '../dist/provinces.js';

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

// Map placements, district symbols, and the 20-figure roster share the same municipal model.
const {cityModel, citizenRow} = await import('../dist/city-view.js');
const {districtHexes} = await import('../dist/city-plaques.js');
const {makeGrid} = await import('../dist/vendor/hex.js');
const {hasIcon} = await import('../dist/usaciv/icons.js');
const {citizenKind} = await import('../dist/usaciv/render/art/people.js');
const base = await (await fetch('data/atlas.json')).json();
const grid = makeGrid(base.grid);
const cityCell = city => grid.cellAt((city.lon-18)*79.9, (46.5-city.lat)*111.2);
const occupied = new Set(base.cities.map(cityCell));
for (const profile of atlas.profiles) {
  const model = cityModel(profile, profile, atlas.nationalJobs);
  for (const industry of model.industries) {
    assert.ok(hasIcon(industry.icon) && citizenKind(industry.figure), industry.label);
  }
  const figures = citizenRow(model.industries);
  assert.equal((figures.match(/class="citizen-slot"/g) || []).length, 20, profile.name);
  assert.ok(!figures.includes('NaN'), profile.name);
}
for (const city of base.cities) {
  const region = provinceForName(atlas.provinces, city.name);
  assert.ok(region?.sectorsList, city.name);
  const {districts} = cityModel(city, region, atlas.nationalJobs);
  const sites = districtHexes(grid, base.cells, cityCell(city), districts, occupied);
  assert.equal(new Set(sites.map(s => s.cell)).size, districts.length, city.name);
  for (const {district,cell} of sites) {
    assert.equal(base.cells[cell].o, 1, city.name);
    assert.ok(!occupied.has(cell) && district.lq>1 && district.share>=.05, city.name);
  }
  if (city.name === 'Bor') {
    assert.equal(sites[0].district.jobs, 5174);
    assert.equal(sites[0].district.lq.toFixed(1), '24.8');
  }
}
console.log('Verified workforce figures for all municipal profiles and district placements for all 25 atlas cities.');
