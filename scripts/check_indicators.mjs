import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hasIcon} from '../dist/usaciv/icons.js';
import {cityBadges,indicators,indicatorGroups,loadIndicators,indicatorDetails,indicatorSummary} from '../dist/indicators.js';
import {metricLabel,metricColor} from '../dist/municipal-lenses.js';
import {ranking} from '../dist/profile-data.js';

const read=async path=>JSON.parse(await readFile(new URL('../dist/'+path,import.meta.url)));
globalThis.fetch=async url=>Response.json(await read(url));
const history=await read('data/population-history.json');
const provinces=Object.entries(history.areas).map(([id,h])=>({id,name:h.name,metrics:{}}));
await loadIndicators({provinces});
assert.equal(provinces.length,145);
const get=name=>provinces.find(p=>p.name.replace(/^Grad /,'')===name).indicators;
assert.equal(get('Čajetina').balance,341);
assert.equal(get('Belgrade').internet,95.5);
assert.equal(get('Belgrade').abandonedCount,10021);
assert.equal(get('Preševo').heatingFuel,null);
assert.equal(get('Tutin').moves,-475);
assert.equal(get('Tutin').fertility,2.2);
assert.equal(get('Sremski Karlovci').villageLoss,null);
assert.equal(provinces.filter(p=>p.metrics.populationBalance>0).length,5);
assert.equal(provinces.filter(p=>p.metrics.ageing<100).length,5);
assert.equal(get('Belgrade').budget,96820);
assert.equal(get('Belgrade').price,307297);
assert.equal(ranking(provinces,'affordability').length,49);
assert.equal(provinces.filter(p=>p.metrics.commuterShare>50).length,34);
assert.equal(get('Nova Varoš').realPay.toFixed(1),'21.5');
assert.equal(get('Doljevac').topThree.toFixed(1),'84.0');
assert.equal(get('Tutin').hospitalBeds,51.734);
assert.equal(get('Sremski Karlovci').physicians,null);
assert.equal(get('Belgrade').degree,391745);
assert.equal(get('Užice').alone,4143);
assert.equal(get('Kladovo').outputGwh,4737.75);
assert.equal(ranking(provinces,'generation').length,6);
assert.equal(ranking(provinces,'renewables').length,28);
assert.equal(ranking(provinces,'particles').length,145);
assert(get('Sjenica').meanElevation>900);
assert.equal(get('Bujanovac').grain,null);
assert.equal(get('Belgrade').monuments,18);
assert.equal(get('Čajetina').peakGuests.toFixed(2),'37.85');
assert.equal(get('Bela Crkva').seasonality.toFixed(1),'80.0');
assert.equal(ranking(provinces,'intensity').length,131);
assert.equal(get('Novi Sad').hub,0);
assert.equal(indicators.monuments.format(1),'1 site');
assert.equal(indicators.intensity.format(null),'—');
assert.equal(get('Prijepolje').access.toFixed(1),'45.2');
assert.equal(get('Belgrade').motorway,11.078);
assert.equal(provinces.filter(p=>p.metrics.hub===0).length,13);
assert.equal(provinces.reduce((n,p)=>n+p.metrics.monuments,0),158);
assert.equal(cityBadges.length,6);
for(const [id,icon] of cityBadges)assert(indicators[id] && hasIcon(icon),id);
const coverage={villageLoss:144,heatingFuel:143,woodHeat:143,affordability:49,physicians:144,
  renewables:28,generation:6,grain:143,intensity:131,peakGuests:131,seasonality:131};
assert.deepEqual(indicatorGroups.flatMap(g=>g[2].map(a=>a[0])),Object.keys(indicators));
for(const [id,m] of Object.entries(indicators)){
  const valid=provinces.filter(p=>Number.isFinite(p.metrics[id]));
  assert.equal(valid.length,coverage[id]??145,id);
  if(!m.categorical&&!m.regional)assert.equal(ranking(provinces,id).length,valid.length);
  assert(m.sources.length && m.note && m.unit && m.year,id);
  assert.equal(m.colors.length,m.thresholds.length+1,id);
  if(!m.regional&&!m.categorical){
    const used=new Set(valid.map(p=>metricColor(id,p.metrics[id])));
    assert.equal(used.size,m.colors.length,id+' has an unused colour band');
  }
  assert(m.thresholds.every((v,i,a)=>!i||a[i-1]<v),id);
  for(const p of provinces){
    const v=p.metrics[id];
    assert(v===null||Number.isFinite(v),id);
    assert(metricColor(id,v));
    assert.doesNotMatch(metricLabel(id,p)+indicatorDetails(id,p),/undefined|NaN|Infinity/);
    for(const field of Object.keys(m.fields))assert(Object.hasOwn(p.indicators,field),field);
  }
}
assert.match(indicatorSummary(provinces[0]),/data-map="ageing"/);
console.log('Verified '+Object.keys(indicators).length+' municipal indicators.');
