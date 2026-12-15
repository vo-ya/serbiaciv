import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const dist=path=>new URL('../dist/'+path,import.meta.url);
const {venues,artists,works}=JSON.parse(await readFile(dist('data/museums.json')));
const ids=new Set(venues.map(v=>v.id));
const seats=[...JSON.parse(await readFile(dist('data/atlas.json'))).cities,
  ...JSON.parse(await readFile(dist('data/municipal-seats.json')))];
assert.equal(ids.size,venues.length);
assert(venues.length>=30 && works.length>=300);
for(const v of venues){
  assert(v.name && v.sr && v.locationSource);
  assert.equal(new URL(v.url).protocol,'https:');
  const seat=seats.find(s=>s.name===v.city);
  assert(seat && Math.hypot(80*(seat.lon-v.lon),111*(seat.lat-v.lat))<10,v.city);
  assert(works.some(w=>w.museum===v.id),v.name);
}
const files=new Set(await readdir(dist('art')));
const titles=new Set();
for(const w of works){
  assert(ids.has(w.museum) && Number.isInteger(w.id) && w.title);
  assert(['Public domain','CC0','CC BY-SA 4.0','CC BY-SA 3.0','CC BY-SA 3.0 rs','CC BY 3.0 rs'].includes(w.license));
  if(w.license!=='Public domain')assert(w.credit && w.credit.length<130,w.id);
  if(w.permanent)assert(w.catalogue);
  const key=[w.museum,w.artist,w.title].join('/');
  assert(!titles.has(key),key);titles.add(key);
  const name=w.id+'.webp';
  assert(files.delete(name),name);
  const bytes=await readFile(dist('art/'+name));
  assert.equal(bytes.toString('ascii',8,12),'WEBP',name);
  assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
}
assert(!files.size);
for(const url of Object.values(artists))assert.match(url,/^https:\/\/(en|sr)\.wikipedia\.org\/\?curid=\d+$/);
console.log('Verified '+works.length+' attributed files and '+venues.length+' museum locations.');
