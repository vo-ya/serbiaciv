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

const {collection,licenseUrl,periodOf}=await import('../dist/art-collection.js');
assert.equal(licenseUrl('CC BY-SA 3.0 rs'),'https://creativecommons.org/licenses/by-sa/3.0/rs/');
assert.equal(periodOf('XVIII–XIX'),'modern');
assert.equal(periodOf('~1890'),'nineteenth');
assert.equal(periodOf('II–III'),'ancient');
for(const w of works)if(w.date)assert.notEqual(periodOf(w.date),'unknown',w.date);
const art=collection({venues,works,artists},seats);
assert.equal(art.groups(art.works,true).length,29);
assert.equal(art.groups(art.works,false).length,35);
assert.equal(art.select({artist:'Sava Šumanović'}).length,8);
assert.equal(art.select({saved:true},new Set([23599441])).length,1);
const photos=new Set(await readdir(dist('places')));
for(const lens of ['brutalism','memorials']){
  const records=JSON.parse(await readFile(dist('data/'+lens+'.json')));
  const catalogue=collection(records,seats,lens);
  assert.equal(catalogue.index.size,records.length);
  assert.equal(catalogue.groups(catalogue.works,false).length,records.length);
  assert(records.length>=16);
  for(const w of records){
    assert(w.sr&&w.title&&w.note&&w.noteSr&&w.credit&&w.type&&w.city);
    assert.match(w.license,/^(Public domain|CC BY(-SA)? [234]\.0)$/);
    assert.equal(new URL(w.url).protocol,'https:');
    assert(Number.isInteger(w.id)&&photos.delete(w.id+'.webp'));
    const bytes=await readFile(dist('places/'+w.id+'.webp'));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
    assert(w.lat>42&&w.lat<46.3&&w.lon>18.8&&w.lon<23.1);
    const seat=seats.find(s=>s.name===w.city);
    if(w.city!=='Sopot')assert(seat&&Math.hypot((seat.lon-w.lon)*80,(seat.lat-w.lat)*111)<24,w.city);
    if(lens==='memorials')assert(w.artist&&Number(w.date)>=1945);
    else assert(['Brutalism','Related modernism'].includes(w.style));
  }
  if(lens==='memorials')assert.equal(catalogue.select({artist:'Miodrag Živković'}).length,3);
  else assert.equal(catalogue.select({style:'Brutalism'}).length,13);
  console.log('Checked '+records.length+' '+lens+' locations, references, metadata and local images.');
}
assert.equal(photos.size,0);
