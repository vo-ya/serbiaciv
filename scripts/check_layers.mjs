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
const {areaKm2, municipalLenses, metricColor, metricLabel} = await import('../dist/municipal-lenses.js');
const base = await (await fetch('data/atlas.json')).json();
const grid = makeGrid(base.grid);
const cityCell = city => grid.cellAt((city.lon-18)*79.9, (46.5-city.lat)*111.2);
const occupied = new Set(base.cities.map(cityCell));
for (const profile of atlas.profiles) {
  const model = cityModel(profile, profile, atlas.nationalJobs);
  for (const industry of model.industries) {
    assert.ok(hasIcon(industry.icon), industry.label);
  }
  const census = profile.occupations;
  assert.equal(Object.values(census.counts).reduce((sum,n)=>sum+n,0),census.total,profile.name);
  const figures = citizenRow(census);
  assert.equal((figures.match(/<svg class="citizen"/g) || []).length,31, profile.name);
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
const national = await (await fetch('data/occupations.json')).json();
for (const [key,count] of Object.entries(national.national.counts)) {
  const sum = atlas.profiles.filter(p=>!p.isAggregate).reduce((n,p)=>n+p.occupations.counts[key],0);
  assert.equal(sum,count,key);
}
const mitrovica=provinceForName(atlas.provinces,'Sremska Mitrovica');
assert.equal(mitrovica.occupations.total,27322);
assert.equal(mitrovica.occupations.counts.services_sales,4559);
const square = [[0,0],[1,0],[1,1],[0,1],[0,0]];
assert.ok(Math.abs(areaKm2({type:'Polygon',coordinates:[square]})-12363.7) < 1);
const inner = square.map(([x,y])=>[x/2,y/2]);
assert.ok(Math.abs(areaKm2({type:'MultiPolygon',coordinates:[[square,inner],[inner]]})-12363.7) < 1);
for (const [lens, definition] of Object.entries(municipalLenses)) {
  assert.equal(definition.colors.length,definition.bins.length,lens);
  assert.equal(metricColor(lens,definition.thresholds[0]),definition.colors[1]);
  for(const p of atlas.provinces) assert.ok(!metricLabel(lens,p).includes('NaN'),p.name);
}
assert.ok(mitrovica.metrics.density>90 && mitrovica.metrics.density<110);
assert.equal(mitrovica.metrics.professionals,100*mitrovica.occupations.counts.professionals/27322);
for(const name of ['Loznica','Pančevo','Prokuplje'])assert.ok(base.cities.some(c=>c.name===name&&c.locationSource));
console.log('Verified the 2022 census counts, 20-figure rosters, 28 city districts and municipal lens values.');
