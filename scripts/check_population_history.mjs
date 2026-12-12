import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read = async name => JSON.parse(await readFile(new URL('../dist/data/'+name+'.json', import.meta.url),'utf8'));
const {areas, censusYears, migrationYears, incomplete2011} = await read('population-history');
const municipal = (await read('municipalities')).filter(p=>!p.parentCity);
assert.equal(municipal.length,145);
assert.deepEqual(Object.keys(areas).sort(),municipal.map(p=>p.id).sort());
assert.deepEqual(censusYears,[2002,2011,2022]);
assert.deepEqual(migrationYears,[2022,2023,2024,2025]);
assert.deepEqual(incomplete2011.map(id=>areas[id].name).sort(),['Bujanovac','Preševo']);

// Raw published counts include the partial enumerations. Filter those two
// observations in the interface only, keeping the national check reproducible.
for(const p of municipal){
  const row=areas[p.id];
  assert.equal(row.name,p.name);
  for(const key of ['census','arrivals','departures']){
    assert.equal(row[key].length,key==='census'?3:4);
    assert.ok(row[key].every(n=>Number.isSafeInteger(n) && n>=0));
  }
  assert.ok(Math.abs(row.census[2]-p.population)/p.population < .05,p.name);
}
const totals=key=>Object.values(areas).reduce((sum,r)=>r[key].map((v,i)=>v+(sum[i]||0)),[]);
assert.deepEqual(totals('census'),[7498001,7186862,6647003]);
for(const key of ['arrivals','departures'])assert.deepEqual(totals(key),[149511,145843,134903,134611]);
assert.deepEqual(areas['rzs-name-beogradska-oblast'].census,[1576124,1659440,1681405]);
assert.equal(Object.values(areas).find(p=>p.name==='Grad Novi Sad').census[2],368967);
console.log('Verified 145 RZS historical area joins, three census counts and four years of internal migration.');
