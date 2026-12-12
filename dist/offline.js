const scope=new URL('./',location.href).href;
const prefix='serbia-civ:'+scope+'|';
async function cacheNames(){
  const valid=[];
  for(const name of await caches.keys()){
    if(!name.startsWith(prefix))continue;
    const cache=await caches.open(name);
    if(await cache.match(new URL('./offline-files.json',scope)))valid.push(name);
  }
  return valid;
}
export async function offlineControls(host){
  host.innerHTML='<h3>Offline atlas</h3><p role="status"></p><button class="hud-button" id="install-offline" hidden>Download atlas</button> <button class="hud-button" id="remove-offline" hidden>Remove download</button>';
  const status=host.querySelector('p'),save=host.querySelector('#install-offline'),remove=host.querySelector('#remove-offline');
  if(!('serviceWorker' in navigator&&'caches' in window)){
    status.textContent='Offline storage requires HTTPS or localhost.';return;
  }
  const inventory=()=>fetch('./offline-files.json',{cache:'no-store'}).then(r=>r.json());
  async function ready(){
    const names=await cacheNames();
    remove.hidden=!names.length;save.hidden=false;
    save.textContent=names.length?'Refresh download':'Download atlas';
    status.textContent=names.length?'Available offline on this device.':'Keep a local copy of the maps and data.';
  }
  try{await ready();}catch{status.textContent='Storage unavailable.';return;}
  save.onclick=async()=>{
    save.disabled=remove.disabled=true;
    let target;
    try{
      const {version,files}=await inventory();
      const name=prefix+version;
      const previous=await cacheNames();
      const registration=await navigator.serviceWorker.register('./worker.js',{scope});
      await navigator.serviceWorker.ready;
      if(!registration.active)throw Error('Worker unavailable');
      if(!previous.includes(name)){
        target=name;
        const cache=await caches.open(name);
        for(let i=0;i<files.length;i+=4){
          await cache.addAll(files.slice(i,i+4).map(path=>new Request(new URL(path,scope),{cache:'reload'})));
          status.textContent=Math.min(files.length,i+4)+' / '+files.length;
        }
        await cache.put(new URL('./offline-files.json',scope),Response.json({version,files}));
        target=null;
      }
      for(const old of previous)if(old!==name)await caches.delete(old);
      await ready();
    }catch(error){
      if(target)await caches.delete(target);
      console.warn(error);
      status.textContent='Download failed. Check storage and connection, then retry.';
    }finally{save.disabled=remove.disabled=false;}
  };
  remove.onclick=async()=>{
    const registration=await navigator.serviceWorker.getRegistration(scope);
    if(registration?.active?.scriptURL===new URL('./worker.js',scope).href)await registration.unregister();
    for(const name of await cacheNames())await caches.delete(name);
    await ready();
  };
}
