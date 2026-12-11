import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadLayers} from '../dist/provinces.js';
import {change,changeLabel,loadEconomicGeography,setGrowthPeriod,workplaceDetails} from '../dist/economic-geography.js';
import {metricColor,municipalLenses} from '../dist/municipal-lenses.js';

globalThis.fetch = async url => ({
  ok: true,
  json: async () => JSON.parse(await readFile(new URL('../dist/'+url,import.meta.url),'utf8'))
});
globalThis.Path2D = class {moveTo(){} lineTo(){} closePath(){}};
const atlas = await (await fetch('data/atlas.json')).json();
await loadLayers(atlas,(x,y)=>[x,y]);
await loadEconomicGeography(atlas);
assert.equal(atlas.provinces.length,145);
assert.equal(new Set(atlas.provinces.map(p=>p.id)).size,145);
for(const p of atlas.provinces){
  assert.ok(p.annual && p.commuting,p.name);
  assert.ok(Number.isFinite(p.metrics.workplace),p.name);
}
assert.equal(change(0,1),null);
assert.equal(change(null,5),null);
assert.equal(change(10,0),-100);
assert.equal(changeLabel(null),'No data');
const nova=atlas.provinces.find(p=>p.name==='Nova Varoš');
assert.deepEqual(atlas.growthPeriod,[2022,2025]);
assert.equal(changeLabel(nova.metrics['salary-growth']),'+48.6%');
assert.equal(changeLabel(nova.metrics['employment-growth']),'-2.2%');
assert.equal(atlas.provinces.filter(p=>p.metrics['salary-growth']>0 && p.metrics['employment-growth']<0).length,65);
const years=atlas.municipalEconomy.years;
for(const start of years)for(const end of years.filter(y=>y>start)){
  setGrowthPeriod(atlas,start,end);
  const i=years.indexOf(start),j=years.indexOf(end);
  for(const p of atlas.provinces){
    for(const [metric,k] of [['salary-growth','net'],['employment-growth','employed']]){
      assert.ok(Math.abs(p.metrics[metric]-100*(p.annual[k][j]/p.annual[k][i]-1))<1e-9,p.name);
    }
  }
  assert.equal(new Set(atlas.provinces.map(p=>metricColor('salary-growth',p.metrics['salary-growth']))).size,5);
}
assert.equal(municipalLenses['salary-growth'].bins.length,5);
setGrowthPeriod(atlas,2025,2022);
assert.deepEqual(atlas.growthPeriod,[2022,2025]);
const commute=await (await fetch('data/commuting.json')).json();
const units=atlas.profiles.filter(p=>!p.isAggregate);
assert.equal(units.length,168);
for(const group of ['workers','students']){
  const total=units.reduce((a,p)=>a+commute.areas[p.id][group][0],0);
  assert.equal(total,commute[group].national[0]);
}
assert.equal(commute.workers.national[0],795779);
assert.equal(commute.students.national[0],253046);
const prijepolje=atlas.provinces.find(p=>p.name==='Prijepolje');
assert.deepEqual(prijepolje.commuting.workers,[3541,3022,196,282,41]);
assert.ok(workplaceDetails(atlas,prijepolje).includes('8,895'));
console.log('Verified all six growth periods, five map bands, 145 municipal joins and census commuting totals.');
