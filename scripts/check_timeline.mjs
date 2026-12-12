import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setupTimeline,timelinePeriod,timelineState,timelineDetails,timelineLenses} from '../dist/timeline.js';
import {municipalLenses,metricColor,metricLabel} from '../dist/municipal-lenses.js';

const json=async file=>JSON.parse(await readFile(new URL('../dist/data/'+file,import.meta.url),'utf8'));
const municipalEconomy=await json('municipal-economy.json');
const provinces=municipalEconomy.areas.filter(r=>!r.parent).map(annual=>({annual,id:annual.id,metrics:{}}));
const atlas={municipalEconomy,provinces};
assert.equal(provinces.length,145);
globalThis.fetch=async file=>Response.json(await json(file.slice(5)));
async function visit(hash){
  globalThis.location={hash:'#'+hash};
  await setupTimeline(atlas,municipalLenses);
}

const belgrade=provinces.find(p=>p.annual.name==='Belgrade');
await visit('lens=census&year=2011&compare=population-change&base=2011&otherYear=2022');
assert.equal(timelinePeriod('census'),'2011');
assert.equal(timelinePeriod('population-change'),'2011–2022');
assert.deepEqual(timelineState('census','population-change'),{year:2011,base:2011,otherYear:2022});
assert.equal(belgrade.metrics.census,1659440);
assert.equal(provinces.filter(p=>p.metrics.census===null).length,2);
for(const p of provinces.filter(p=>p.metrics.census===null)){
  assert.ok(['Preševo','Bujanovac'].includes(p.annual.name));
  assert.equal(p.metrics['population-change'],null);
  assert.match(timelineDetails('census',p),/incomplete/);
}
await visit('lens=migration&year=2022&compare=census&otherYear=2002');
assert.equal(timelinePeriod('migration'),'2022');
assert.equal(timelinePeriod('census'),'2002');
assert.equal(belgrade.metrics.migration,3707);
assert.equal(belgrade.metrics['pay-history'],94808);
assert.equal(belgrade.metrics['employment-history'],677869);
for(const year of municipalEconomy.years){
  await visit('lens=pay-history&year='+year);
  assert.equal(timelinePeriod('employment-history'),String(year));
  assert.equal(provinces.reduce((sum,p)=>sum+p.metrics.migration,0),0);
  assert.equal(provinces.every(p=>Number.isFinite(p.metrics['population-change'])),true);
  for(const [id,m] of Object.entries(timelineLenses)){
    assert.equal(m.bins.length,m.thresholds.length+1);
    assert.equal(m.bins.length,m.colors.length);
    assert.ok(m.colors.includes(metricColor(id,belgrade.metrics[id])));
    assert.ok(metricLabel(id,belgrade).endsWith(m.unit));
    assert.match(timelineDetails(id,belgrade),/https:\/\//);
  }
}
await visit('lens=population-change&base=2019&year=1800');
assert.equal(timelinePeriod('population-change'),'2002–2022');
assert.equal(timelinePeriod('terrain'),'');
assert.deepEqual(timelineState('terrain'),{});
assert.equal(timelineDetails('occupation',belgrade),'');
console.log('Verified census exclusions, migration balances, time-series labels and shared calendar state.');
