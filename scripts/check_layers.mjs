import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadLayers, provinceForName} from '../dist/provinces.js';

// Exercise the same data loading and name join used by the browser.
globalThis.fetch = async url => ({
  ok: true,
  json: async () => JSON.parse(await readFile(new URL('../dist/'+url, import.meta.url),'utf8'))
});
globalThis.Path2D = class { moveTo(){} lineTo(){} closePath(){} };
const base = await (await fetch('data/atlas.json')).json();
const atlas={cities:base.cities};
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
const grid = makeGrid(base.grid);
const cityCell = city => grid.cellAt((city.lon-18)*79.9, (46.5-city.lat)*111.2);
const {mapDetail,placeCentres} = await import('../dist/map-detail.js');
const occupied = placeCentres(atlas.centres,grid,base.cells,(lon,lat)=>[(lon-18)*79.9,(46.5-lat)*111.2]);
assert.equal(atlas.towns.length,117);
assert.equal(occupied.size,145);
assert.equal(new Set(atlas.centres.map(p=>p.name)).size,145);
for (const c of atlas.centres) {
  assert.equal(base.cells[c.cell].o,1,c.name);
  assert.equal(occupied.get(c.cell),c);
  if (c.kind==='town') {
    assert.equal(c.region.id,c.regionId,c.name);
    assert.ok(c.region.occupations.total>0,c.name);
    assert.ok(!atlas.otherSettlements.some(p=>p.id===c.id),c.name);
  } else assert.equal(c.cell,cityCell(c),c.name);
}
for (const [name,pop] of Object.entries({'Prijepolje':32315,'Nova Varoš':13626,'Gornji Milanovac':39125,'Negotin':28467,'Požarevac':68871})) {
  const matches=atlas.centres.filter(p=>p.name===name);
  assert.equal(matches.length,1,name);
  assert.equal(matches[0].population,pop,name);
}
assert.deepEqual([9,10,22,44].map(r=>mapDetail(r).lod),['far','mid','near','close']);
assert.ok(mapDetail(10).roadRank>0 && mapDetail(10).railRank===0);
assert.ok(mapDetail(22).railRank>0 && mapDetail(22).resources);
assert.equal(mapDetail(44).settlementRank,0);
for(const paths of [atlas.transport.roads,atlas.transport.rail]){
  assert.ok(paths.length>100);
  assert.ok(paths.every(path=>path.points.length>=2 && Number.isFinite(path.rank)));
}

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
for (const city of atlas.centres) {
  const region = provinceForName(atlas.provinces, city.name);
  assert.ok(region?.sectorsList, city.name);
  const {districts} = cityModel(city, region, atlas.nationalJobs);
  const sites = districtHexes(grid, base.cells, city.cell, districts, occupied);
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
console.log('Verified the 2022 census counts, 20-figure rosters, 145 city and town seats, district placements, municipal lenses and four map detail levels.');
const cover=await (await fetch('data/landcover.json')).json();
assert.equal(cover.version,'v200');
assert.equal(cover.year,2021);
assert.equal(cover.hexes.length,grid.size);
for(let i=0;i<grid.size;i++){
  const item=cover.hexes[i];
  if(base.cells[i].o)assert.ok(item,'Land cover missing for hex '+i);
  if(item){
    assert.ok(Math.abs(Object.values(item.shares).reduce((a,b)=>a+b,0)-100)<.05);
    assert.ok(item.shares[item.dominant]>0);
  }
}
for(const t of [cover.overview,...cover.tiles]){
  const png=await readFile(new URL('../dist/data/'+t.image,import.meta.url));
  assert.equal(png.readUInt32BE(16),t.width,t.image);
  assert.equal(png.readUInt32BE(20),t.height,t.image);
}
for(const [name,pct] of [['Prijepolje',74.86],['Nova Varoš',63.83]]){
  const p=atlas.towns.find(t=>t.name===name);
  assert.equal(cover.hexes[cityCell(p)].shares['10'],pct,name);
}
const {territoryEdges}=await import('../dist/territory.js');
const edges=territoryEdges(base.countries);
assert.equal(edges.disputed.length,1);
assert.ok(edges.disputed[0].length>120);
const seen=new Set();
for(const line of [...edges.outer,...edges.disputed]){
  for(let i=1;i<line.length;i++){
    const key=[line[i-1].join(','),line[i].join(',')].sort().join('|');
    assert.ok(!seen.has(key),'Boundary segment drawn twice');seen.add(key);
  }
}
const extra=await (await fetch('data/economy-indicators.json')).json();
for(const [key,value] of Object.entries({inflation:4.1,employment:71.6,unemployment:8.7,investment:22.8})){
  const s=extra.series[key];assert.deepEqual(s.records.map(r=>r.year),extra.years);
  assert.equal(s.records.at(-1).value,value,key);assert.equal(s.filters.geo,'RS');
}
assert.equal(extra.series.investment.records.at(-1).flag,'p');
assert.equal(extra.series.employment.filters.age,'Y20-64');
assert.equal(extra.series.unemployment.filters.age,'Y15-74');
console.log('Verified WorldCover coverage, local forest shares, boundary topology and four extra Eurostat series.');
const {loadMunicipalEconomy} = await import('../dist/municipal-economy.js');
const comparison = await loadMunicipalEconomy();
assert.deepEqual(comparison.years,extra.years);
assert.deepEqual(new Set(comparison.areas.map(a=>a.id)),new Set(atlas.profiles.map(p=>p.id)));
assert.equal(comparison.areas.filter(a=>!a.aggregate).length,168);
for(const a of comparison.areas){
  for(const field of ['net','gross','employed']){
    assert.equal(a[field].length,4,a.name);
    assert.ok(a[field].every(v=>Number.isInteger(v)&&v>0),a.name);
  }
  assert.ok(a.net.every((v,i)=>v<a.gross[i]),a.name);
}
for(const [name,net,gross,employed] of [['Prijepolje',81878,113198,8863],['Nova Varoš',85760,118811,3752]]){
  const row=comparison.areas.find(a=>a.name===name);
  assert.deepEqual([row.net.at(-1),row.gross.at(-1),row.employed.at(-1)],[net,gross,employed]);
}
assert.deepEqual(comparison.national.net,[74933,86007,98143,109462]);
assert.deepEqual(comparison.national.employed,[2310035,2360588,2368948,2364301]);
console.log('Verified four years of RZS salaries and resident employment for 173 local areas.');
