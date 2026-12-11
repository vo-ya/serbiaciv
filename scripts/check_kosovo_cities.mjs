import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {kosovoCities,drawKosovoCities} from '../dist/kosovo-cities.js';

const atlas=JSON.parse(await readFile(new URL('../dist/data/atlas.json',import.meta.url)));
const ring=atlas.countries.find(country=>country.name==='Kosovo').geometry.coordinates[0];
function inside(lon,lat) {
  let contained=false;
  for(let i=1;i<ring.length;i++){
    const [x1,y1]=ring[i-1],[x2,y2]=ring[i];
    if((y1>lat)!==(y2>lat) && lon<x1+(x2-x1)*(lat-y1)/(y2-y1))contained=!contained;
  }
  return contained;
}

const projection=(lon,lat)=>[(lon-19.7)*350,(43.1-lat)*450];
const context={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},
  fill(){},stroke(){},strokeText(){},fillText(){},measureText(s){return {width:s.length*7};}};
const hits=drawKosovoCities(context,projection,900,500,[],null);
assert.equal(kosovoCities.length,7);
assert.equal(new Set(kosovoCities.map(p=>p.id)).size,7);
for (const place of kosovoCities) {
  assert.ok(inside(place.lon,place.lat),place.name);
  assert.equal(place.hasStatistics,false);
  assert.equal(place.population,undefined);
  assert.ok(!atlas.cities.some(city=>city.name===place.name),place.name);
  const [x,y]=projection(place.lon,place.lat);
  const picked=hits.findLast(hit=>x>=hit.x && y>=hit.y && x<=hit.x+hit.w && y<=hit.y+hit.h);
  assert.equal(picked?.place,place,place.name);
  assert.ok(hits.some(hit=>hit.place===place && hit.h===15),place.name);
}
console.log('Verified seven independently located city markers and their labels inside Kosovo i Metohija.');
