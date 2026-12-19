// cache-first so the page and BirdNET model keep working without signal
const C='backyard-birds-live-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!(u.origin===location.origin||/jsdelivr\.net$/.test(u.hostname)))return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:u.pathname.endsWith('.js')&&u.origin===location.origin});
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
    if(hit){if(/\.(html|js)$|\/$/.test(u.pathname))net.catch(()=>{});return hit}
    return net;
  }));
});
