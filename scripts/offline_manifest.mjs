import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const files=(await readdir(root,{recursive:true})).filter(path=>
  /\.(html|js|css|svg|json|geojson|webp|png|jpg|webmanifest)$/.test(path)
  && !['offline-files.json','worker.js'].includes(path)).sort();
const hash=createHash('sha256');
let bytes=0;
for(const path of files){
  const contents=await readFile(root+path);
  bytes+=contents.length;
  hash.update(path).update(contents);
}
const manifest=JSON.stringify({version:hash.digest('hex').slice(0,16),bytes,files},null,2)+'\n';
if(process.argv.includes('--check')){
  if(await readFile(root+'offline-files.json','utf8')!==manifest)throw Error('Run npm run offline after changing dist');
}else await writeFile(root+'offline-files.json',manifest);
console.log('Offline inventory verified for '+files.length+' assets.');
