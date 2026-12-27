const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
test('first model fetch awaits cache write and later model hits do not fetch again',async()=>{
 let handle,stored=null,numFetch=0,put;
 const response={ok:true,clone(){return this}};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{URL,location:{origin:'https://example.test'},
 self:{addEventListener(type,fn){if(type==='fetch')handle=fn}},
 caches:{open:async()=>({match:async()=>stored,put:async(_k,r)=>new Promise(resolve=>{put=()=>{stored=r;resolve()}})})},
 fetch:async()=>{numFetch++;return response}});
 const input={url:'https://example.test/models/birdnet-v3/acoustic-0.bin',method:'GET',headers:{has:()=>false}};
 let pending;handle({request:input,respondWith:p=>pending=p,waitUntil(){throw Error('must not revalidate pinned model')}});
 let firstDone=false;pending.then(()=>firstDone=true);
 await new Promise(setImmediate);
 assert.equal(firstDone,false);assert.equal(numFetch,1);put();
 assert.equal(await pending,response);
 handle({request:input,respondWith:p=>pending=p,waitUntil(){throw Error('unexpected network refresh')}});
 assert.equal(await pending,response);assert.equal(numFetch,1);
});

test('a new page is stored only after the scripts it needs',async()=>{
 for(const scriptOK of [true,false]){
  let handle;const saved=[],kept=[];
  const page={ok:true,clone(){return this},text:async()=>'<script src="maps-v2.js"></script>'};
  vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{URL,location:{origin:'https://example.test'},self:{addEventListener(type,fn){if(type==='fetch')handle=fn}},
   caches:{open:async()=>({match:async()=>undefined,put:async k=>{saved.push(typeof k==='string'?k:k.url)}})},
   fetch:async(u,o)=>{if(String(u).endsWith('.js'))return {ok:scriptOK};assert.equal(o.cache,'no-cache');return page}});
  let pending;handle({request:{url:'https://example.test/app/',method:'GET',mode:'navigate',headers:{has:()=>false}},respondWith:p=>pending=p,waitUntil:p=>kept.push(p)});
  assert.equal(await pending,page);await Promise.all(kept);
  assert.deepEqual(saved,scriptOK?['https://example.test/app/maps-v2.js','https://example.test/app/']:[]);
 }
});

test('the page hears about a new version only once it is stored',async()=>{
 for(const works of [true,false]){
  let handle,kept;const saved=[],told=[];
  const page={ok:true,clone(){return this},text:async()=>'<p class="build-info"><strong>v2.0.0</strong><script src="new.js"></script>'};
  vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{URL,location:{origin:'https://example.test'},self:{addEventListener(type,fn){if(type==='message')handle=fn}},
   caches:{open:async()=>({match:async()=>undefined,put:async k=>{saved.push(k)}})},
   fetch:async u=>u.endsWith('.js')?{ok:works}:page});
  handle({data:'check-version',source:{url:'https://example.test/app/#x'},ports:[{postMessage:v=>told.push([v,saved.length])}],waitUntil:p=>kept=p});await kept;
  assert.deepEqual(told,works?[['v2.0.0',2]]:[]);
 }
});
