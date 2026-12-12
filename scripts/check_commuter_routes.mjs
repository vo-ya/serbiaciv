import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {drawCommuters,toBelgrade} from '../dist/commuter-routes.js';

const read=async file=>JSON.parse(await readFile(new URL('../dist/data/'+file+'.json',import.meta.url),'utf8'));
const [atlas,towns,areas,commuting]=await Promise.all(['atlas','municipal-seats','municipalities','commuting'].map(read));
atlas.centres=[...atlas.cities,...towns];
for(const place of atlas.centres)place.region=areas.find(p=>p.name===place.name&&!p.parentCity);
assert.equal(toBelgrade.size,6);
for(const [name,value] of toBelgrade){
  const {region}=atlas.centres.find(c=>c.name===name);
  const [, , ,outsideDistrict]=commuting.areas[region.id].workers;
  assert.ok(value>0 && value<=outsideDistrict,name);
}
const markers=[];
const ctx=new Proxy({},{get:()=>()=>{}});
drawCommuters(ctx,atlas,(x,y)=>[x*100,y*100],(lon,lat)=>[lon,lat],markers,null);
assert.equal(markers.length,7);
assert.ok(markers.every(m=>m.place.kind==='flow' && m.place.origin && Number.isFinite(m.x+m.y)));
assert.equal(markers.find(m=>m.place.origin.name==='Pančevo').place.name,'Pančevo → Belgrade · 10,326');
console.log('Verified six worker links to Belgrade against 2022 out-of-district totals.');
