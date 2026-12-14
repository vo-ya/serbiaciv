import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadIndicators,indicators} from '../dist/indicators.js';
import {ranking,measures,related,trends,growth} from '../dist/profile-data.js';
import {regionOf,regions,neighbours} from '../dist/profile-regions.js';
import {loadLayers} from '../dist/provinces.js';
import {loadEconomicGeography} from '../dist/economic-geography.js';
import {loadTourism} from '../dist/tourism.js';

globalThis.Path2D=class {moveTo(){}lineTo(){}closePath(){}};
globalThis.fetch=async url=>Response.json(JSON.parse(await readFile(new URL('../dist/'+url,import.meta.url),'utf8')));
const atlas=await (await fetch('data/atlas.json')).json();
await loadLayers(atlas,(x,y)=>[x,y]);
await loadEconomicGeography(atlas);
await loadTourism(atlas);
await loadIndicators(atlas);
const areas=atlas.provinces;
const census=await (await fetch('data/population-history.json')).json();
assert.equal(areas.length,145);
for(const p of areas){
  p.census=census.areas[p.id].census;
  assert.ok(regionOf[p.id]);
  assert.equal(trends(p,atlas.municipalEconomy,'net')[0].index[0],100);
  const {borders,similar}=related(p,areas);
  assert.ok(borders.length && borders.every(q=>neighbours[q.id].includes(p.id)));
  assert.ok(similar.length===3 && !similar.includes(p));
}
for(const [name,series] of Object.entries(regions)){
  const members=areas.filter(p=>regionOf[p.id]===name);
  assert.deepEqual(series.employed,atlas.municipalEconomy.years.map((_,i)=>
    members.reduce((s,p)=>s+p.annual.employed[i],0)));
}
assert.equal(growth(200,150),-25);
assert.equal(growth(0,1),null);
assert.equal(growth(1,null),null);
for(const key of Object.keys(measures)){
  const rows=ranking(areas,key);
  assert.ok(rows.length>(indicators[key]?0:100),key);
  assert.ok(rows.every((r,i)=>r.rank===1+rows.filter(q=>q.value>r.value).length && (!i||rows[i-1].value>=r.value)));
}
assert.equal(ranking(areas,'censusChange').length,145);
assert.deepEqual(ranking([{name:'A',population:4},{name:'B',population:4},{name:'C',population:2}],'population')
  .map(r=>r.rank),[1,1,3]);
assert.equal(ranking(areas,'population')[0].place.name,'Belgrade');
assert.equal(ranking(areas,'tourism').length,areas.filter(p=>p.tourism?.total.every(Number.isFinite)).length);
console.log('Verified regional series, rank ties, full-year tourism and neighbours for 145 areas.');
