// Keep the existing cache so users keep any previously downloaded assets.
const C='backyard-birds-live-v1';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// The host lets browsers reuse a page for 10 minutes. 'no-cache' asks it for the current one.
async function load(request,cache,fresh,page){
  const latest=(r)=>fetch(r,{cache:'no-cache'}),r=await(fresh?latest(page?request.url:request):fetch(request));
  if(cache&&r.ok)try{
    // A new page may need new scripts. Store those first, so the page never waits offline without them.
    if(page){
      const text=await r.clone().text();
      for(const [,src] of text.matchAll(/<script src="([^"]+)"/g)){
        const url=new URL(src,request.url).href;
        if(await cache.match(url,{ignoreSearch:true}))continue;
        const file=await fetch(url);if(!file.ok)throw new Error('Script missing');
        await cache.put(url,file);
      }
    }
    await cache.put(page?request.url:request,r.clone());
  }catch(_){if(page==='check')throw _}
  return r;
}
// The open page asks for the current version. It is stored before the page hears about it.
self.addEventListener('message',e=>{
  if(e.data!=='check-version'||!e.source?.url||!e.ports[0])return;
  const url=e.source.url.split('#')[0];if(new URL(url).origin!==location.origin)return;
  e.waitUntil((async()=>{const r=await load({url},await caches.open(C),true,'check');if(r.ok)e.ports[0].postMessage((await r.text()).match(/<p class="build-info"><strong>(v[^<]+)</)?.[1]||'')})().catch(()=>{}));
});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||e.request.headers.has('range')||!(u.origin===location.origin||/(^|\.)jsdelivr\.net$/.test(u.hostname)))return;
  // Resources in this directory are pinned. A future model must use a new path.
  const immutable=u.origin===location.origin&&u.pathname.includes('/models/birdnet-v3/');
  const shell=u.origin===location.origin&&(e.request.mode==='navigate'||u.pathname.endsWith('.js'));
  const ready=caches.open(C).then(async cache=>({
    cache,hit:await cache.match(e.request,{ignoreSearch:u.pathname.endsWith('.js')&&u.origin===location.origin})
  })).catch(()=>({cache:null,hit:null}));
  const network=cache=>load(e.request,cache,shell&&!immutable,e.request.mode==='navigate');
  e.respondWith(ready.then(({cache,hit})=>hit||network(cache)));
  if(shell&&!immutable)e.waitUntil(ready.then(({cache,hit})=>hit?network(cache):null).catch(()=>{}));
});
