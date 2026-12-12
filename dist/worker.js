// Stay network-first so a prior offline snapshot never pins a new release.
const scope=self.registration.scope;
const prefix='serbia-civ:'+scope+'|';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(scope))return;
  event.respondWith(fetch(request).catch(async()=>{
    const url=new URL(request.url);
    url.search='';url.hash='';
    if(url.href===scope)url.pathname+='index.html';
    for(const name of await caches.keys()){
      if(!name.startsWith(prefix))continue;
      const cache=await caches.open(name);
      if(!await cache.match(new URL('offline-files.json',scope)))continue;
      const response=await cache.match(url);
      if(response)return response;
    }
    return Response.error();
  }));
});
