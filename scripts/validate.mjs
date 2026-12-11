import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeGrid} from '../dist/vendor/hex.js';
const d=JSON.parse(fs.readFileSync(new URL('../dist/data/atlas.json',import.meta.url)));
const grid=makeGrid(d.grid);
assert.equal(d.cells.length,grid.size);
assert.equal(d.cities.length,28);
assert.equal(new Set(d.cities.map(c=>c.name)).size,28);
for(let i=0;i<grid.size;i++){
 assert.equal(grid.cellAt(grid.cx(i),grid.cy(i)),i);
 assert.ok(Number.isFinite(d.cells[i].e));
 assert.ok(d.cells[i].e >= (d.cells[i].o ? -100 : -12000) && d.cells[i].e < 3500);
}
for(const c of d.cities){
 assert.equal(c.population,c.men+c.women,c.name);
 assert.equal(c.year,2022);
 assert.ok(c.sourceUrl.startsWith('https://publikacije.stat.gov.rs/'));
 const i=grid.cellAt((c.lon-18)*79.9,(46.5-c.lat)*111.2);
 assert.ok(i>=0,c.name);assert.equal(d.cells[i].o,1,c.name);
}
assert.equal(d.cities.find(c=>c.name==='Belgrade').population,1684259);
assert.equal(d.cities.find(c=>c.name==='Novi Sad').population,368743);
assert.equal(d.wonders.length,3);
assert.ok(d.rivers.length>0);
console.log(`Validated ${grid.size} hex round trips, elevation bounds, ${d.cities.length} RZS city joins and population totals, rivers and heritage.`);
for(const [key,s] of Object.entries(d.economy.series)){
 assert.equal(s.records.length,4,key);
 assert.deepEqual(s.records.map(r=>r.year),[2022,2023,2024,2025]);
 assert.ok(s.records.every(r=>Number.isFinite(r.value)));
 assert.equal(s.records.at(-1).flag,'p');
}
assert.equal(d.economy.series.gdp.records.at(-1).value,90087.1);
assert.equal(d.economy.series['per-capita'].records.at(-1).value,13750);
console.log('Validated Eurostat observations, units in importer, year alignment and provisional flags.');
