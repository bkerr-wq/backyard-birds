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
