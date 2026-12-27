// Keep the existing cache so users keep any previously downloaded assets.
const C='backyard-birds-live-v1';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||e.request.headers.has('range')||!(u.origin===location.origin||/(^|\.)jsdelivr\.net$/.test(u.hostname)))return;
  // Resources in this directory are pinned. A future model must use a new path.
  const immutable=u.origin===location.origin&&u.pathname.includes('/models/birdnet-v3/');
  const shell=u.origin===location.origin&&(e.request.mode==='navigate'||u.pathname.endsWith('.js'));
  const ready=caches.open(C).then(async cache=>({
    cache,hit:await cache.match(e.request,{ignoreSearch:u.pathname.endsWith('.js')&&u.origin===location.origin})
  })).catch(()=>({cache:null,hit:null}));
  async function network(cache){
    const r=await fetch(e.request);
    if(cache&&r.ok)try{
      // A new page may need new scripts. Store those first, so the page never waits offline without them.
      if(e.request.mode==='navigate'){
        const page=await r.clone().text();
        for(const [,src] of page.matchAll(/<script src="([^"]+)"/g)){
          const url=new URL(src,e.request.url).href;
          if(await cache.match(url,{ignoreSearch:true}))continue;
          const file=await fetch(url);if(!file.ok)throw new Error('Script missing');
          await cache.put(url,file);
        }
      }
      await cache.put(e.request,r.clone());
    }catch(_){}
    return r;
  }
  e.respondWith(ready.then(({cache,hit})=>hit||network(cache)));
  if(shell&&!immutable)e.waitUntil(ready.then(({cache,hit})=>hit?network(cache):null).catch(()=>{}));
});
