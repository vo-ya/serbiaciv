// Publish a complete census extract, then replace the catalogue atomically.
import {readFile, writeFile, rename, mkdir, access} from 'node:fs/promises';
import {createHash, randomUUID} from 'node:crypto';
import {loadNoviSadGrid} from './rzs_novi_sad_grid.mjs';

const dataDir=new URL('../dist/data/',import.meta.url);
const cacheDir=new URL('../.cache/',import.meta.url);
const retryPath=new URL('novi-sad-rzs-retry-after',cacheDir);
const cataloguePath=new URL('novi-sad-grids.json',dataDir);

async function archive(){
  const catalogue=JSON.parse(await readFile(cataloguePath));
  if(catalogue.census.file&&!process.argv.includes('--refresh')){
    await access(new URL(catalogue.census.file,dataDir));
    console.log('Using archived '+catalogue.census.file);
    return;
  }
  let retryAt=0;
  try{retryAt=Number(await readFile(retryPath,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
  if(Date.now()<retryAt)throw Error('Next RZS request allowed after '+new Date(retryAt).toISOString());
  const boundaries=JSON.parse(await readFile(new URL('boundaries.geojson',dataDir)));
  let cells;
  try{cells=await loadNoviSadGrid({boundaries});}
  catch(error){
    const waitUntil=Math.max(Date.now()+15*60_000,error.retryAt||0);
    await mkdir(cacheDir,{recursive:true});
    await writeFile(retryPath,String(waitUntil));
    throw error;
  }
  cells.sort((a,b)=>a.id.localeCompare(b.id,'en'));
  const record=JSON.stringify({year:catalogue.census.year,sourceUrl:catalogue.census.sourceUrl,cells})+'\n';
  const digest=createHash('sha256').update(record).digest('hex').slice(0,12);
  const file='novi-sad-rzs-2022-'+digest+'.json';
  const temp=new URL('.snapshot-'+randomUUID(),dataDir);
  await writeFile(temp,record);
  await rename(temp,new URL(file,dataDir));
  catalogue.census.file=file;
  await writeFile(temp,JSON.stringify(catalogue,null,2)+'\n');
  await rename(temp,cataloguePath);
  console.log('Archived '+cells.length+' RZS census cells in '+file);
}
try{await archive();}catch(error){console.error(error.message);process.exitCode=1;}
