import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadLayers} from '../dist/provinces.js';
import {loadTourism,applyTourism,tourismDetails} from '../dist/tourism.js';
import {naturalWonders,parkDetails} from '../dist/natural-wonders.js';

globalThis.fetch = async url => ({
  ok:true, json:async()=>JSON.parse(await readFile(new URL('../dist/'+url,import.meta.url),'utf8'))
});
globalThis.Path2D = class {moveTo(){} lineTo(){} closePath(){}};
const atlas=await (await fetch('data/atlas.json')).json();
await loadLayers(atlas,(x,y)=>[x,y]);
const data=await loadTourism(atlas);
const beograd=atlas.provinces.find(p=>p.name==='Belgrade');
const nova=atlas.provinces.find(p=>p.name==='Nova Varoš');
for(const group of ['total','foreign','domestic'])for(let month=1;month<=12;month++){
  applyTourism(atlas,data,month,group);
  const observed=atlas.provinces.filter(p=>Number.isFinite(p.metrics.tourism));
  assert.equal(observed.length,data.coverage[group][month-1]);
  if(group==='total')assert.equal(observed.reduce((s,p)=>s+p.metrics.tourism,0),data.national.total[month-1]);
  else assert.equal(observed.length,12);
}
applyTourism(atlas,data,1,'foreign');
assert.equal(beograd.metrics.tourism,199192);
assert.equal(nova.metrics.tourism,null);
assert.ok(tourismDetails(nova,data,1,'foreign').includes('Zlatar'));
assert.equal(data.national.total.reduce((a,b)=>a+b,0),12282212);
assert.equal(naturalWonders.length,5);
for(const p of naturalWonders){
  assert.ok(p.year>=1960 && p.areaHa>0 && Number.isFinite(p.lon) && Number.isFinite(p.lat));
  assert.ok(parkDetails(p).includes('RZS park figures'));
}
console.log('Verified 36 tourism map states, all 12 monthly totals, source coverage and five park cards.');
