import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {cityAreas,loadCityDetail,gridReading,payColor} from '../dist/city-detail.js';
import {loadNoviSadGrid} from './rzs_novi_sad_grid.mjs';

const read=name=>readFile(new URL('../dist/data/'+name,import.meta.url),'utf8').then(JSON.parse);
const [profiles,economy,census,boundaries]=await Promise.all(['municipalities.json','municipal-economy.json','novi-sad-settlements.json','city-municipalities.geojson'].map(read));
const coords=(lon,lat)=>[lon,lat];
globalThis.Path2D=class {moveTo(){}lineTo(){}closePath(){}};
globalThis.fetch=async name=>Response.json(await read(name.split('/').at(-1)));
const {groups,settlements}=await loadCityDetail({profiles},coords);
assert.deepEqual(cityAreas.map(name=>groups.get(name).places.length),[17,5,16,2,2,2]);
assert.equal(new Set(boundaries.features.map(f=>f.properties.id)).size,28);
const contains=(ring,x,y)=>ring.reduce((inside,[x1,y1],i)=>{
  const [x2,y2]=ring.at(i-1);
  return ((y1>y)!==(y2>y) && x<(x2-x1)*(y-y1)/(y2-y1)+x1)?!inside:inside;
},false);
for(const feature of boundaries.features){
  const {id,lon,lat}=feature.properties;
  const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
  assert.ok(polygons.some(([shell,...holes])=>contains(shell,lon,lat)&&!holes.some(ring=>contains(ring,lon,lat))),id);
  const row=economy.areas.find(r=>r.id===id);
  assert.equal(row.level,'city-municipality');
  assert.ok(row.net.every(Number.isFinite) && row.employed.every(Number.isFinite),id);
}
const palilulas=profiles.filter(p=>p.name.startsWith('Palilula'));
assert.equal(new Set(palilulas.map(p=>p.localParent)).size,2);
assert.equal(settlements.reduce((n,p)=>n+p.population,0),368967);
assert.equal(settlements.find(p=>p.name==='Novi Sad').population,260438);
for(const p of census.settlements){
  assert.equal(p.male+p.female,p.population,p.name);
  assert.ok(p.lon>19.55&&p.lon<20.1&&p.lat>45.05&&p.lat<45.5,p.name);
}
assert.notEqual(payColor(99999),payColor(100000));

const ring=[[19.84,45.25],[19.84,45.26],[19.85,45.26],[19.85,45.25],[19.84,45.25]];
// Small service-response fixtures exercise disclosure and geometry handling offline.
let fail=false;
globalThis.fetch=async(url,options)=>{
  if(url instanceof URL)return Response.json(await read('boundaries.geojson'));
  const q=options.body;
  assert.equal(q.get('where'),'idjezik = 3 AND idindikator = 1');
  if(q.get('returnIdsOnly')){
    assert.ok(JSON.parse(q.get('geometry')).rings[0].length>50);
    return Response.json({objectIds:[1,2,3],objectIdFieldName:'OBJECTID'});
  }
  const rows=[['F',0],['C',11],['F',null]].map(([flag,n],i)=>({attributes:{OBJECTID:i+1,idjezik:3,idindikator:1,grd_id:'TEST-'+i,idstatuspoverljivosti:flag,vrednost:n},geometry:{rings:[ring]}}));
  return Response.json({geometryType:'esriGeometryPolygon',spatialReference:{wkid:4326},features:fail?rows.slice(1):rows});
};
const cityBoundary=await read('boundaries.geojson');
const cells=await loadNoviSadGrid({boundaries:cityBoundary});
assert.deepEqual(cells.map(p=>p.population),[0,null,null]);
assert.deepEqual(cells.map(gridReading),['0 residents','Count withheld by RZS','No data']);
fail=true;await assert.rejects(loadNoviSadGrid({boundaries:cityBoundary}),/incomplete/);
console.log('Verified all 28 municipal boundary joins, 16 settlement census totals and grid confidentiality and completeness.');

const {loadPopulationLayer}=await import('../dist/novi-sad-grid.js');
const {prepareGrid,gridLegend}=await import('../dist/city-detail.js');
const localFiles=[];
globalThis.fetch=async url=>{
  assert.ok(url instanceof URL && url.protocol==='file:','The bundled grid requested a remote service');
  const name=url.pathname.split('/').at(-1);localFiles.push(name);
  return Response.json(await read(name));
};
const estimate=await loadPopulationLayer('estimate');
assert.deepEqual(localFiles,['novi-sad-grids.json','novi-sad-estimated-grid.json']);
assert.equal(estimate.length,794);
assert.equal(new Set(estimate.map(c=>c.id)).size,794);
assert.equal(estimate.filter(c=>c.population===0).length,323);
assert.ok(estimate.every(c=>c.status==='estimated'&&c.rings.length===1&&c.rings[0].length===5));
assert.equal(estimate.find(c=>c.id.endsWith('r632-c639')).population,20239.256567001343);
assert.equal(gridReading(estimate.find(c=>c.population===0)),'0 estimated residents');
assert.match(gridReading(estimate.find(c=>c.population>0&&c.population<1)),/Under 1/);
assert.equal(gridLegend('estimate').includes('Confidential'),false);
assert.equal(gridLegend('census').includes('Confidential'),true);
const sample=prepareGrid([estimate.find(c=>c.population===0),estimate.find(c=>c.population>0&&c.population<1)],coords);
assert.notEqual(sample[0].color,sample[1].color);
globalThis.fetch=async url=>{
  assert.ok(url instanceof URL && url.pathname.endsWith('novi-sad-grids.json'),'No RZS calls from visitors');
  return Response.json({census:{year:2022,file:null}});
};
await assert.rejects(loadPopulationLayer('census'),{code:'NO_SNAPSHOT'});
globalThis.fetch=async url=>url.pathname.endsWith('novi-sad-grids.json')
  ?Response.json({census:{year:2022,file:'test-grid.json'}}):Response.json({year:2022,cells});
assert.deepEqual(await loadPopulationLayer('census'),cells,'A saved official release works without the RZS service');
globalThis.fetch=async url=>url.pathname.endsWith('novi-sad-grids.json')
  ?Response.json({census:{year:2022,file:'test-grid.json'}}):Response.json({year:2022,cells:estimate});
await assert.rejects(loadPopulationLayer('census'),/Unexpected grid source/);
console.log('Verified the 794-cell offline estimate, sub-person estimates, census snapshot selection and source separation.');
