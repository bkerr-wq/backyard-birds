const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
test('trip export contains only manually spotted species and their local day',()=>{
 const s=fs.readFileSync('index.html','utf8'); const make=vm.runInNewContext(s.slice(s.indexOf('function tripExportDay('),s.indexOf('function saveTripExport('))+';tripExport');
 const result=make({magpie:'1:08PM 20/12/2026',bad:'9:10AM 31/2/2026',unknown:'1:08PM 21/12/2026'},[{id:'magpie',name:'Australian Magpie'},{id:'bad',name:'Noisy Miner'}]);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),{format:'backyard-birds-trip-v1',spotted:[{name:'Australian Magpie',date:'2026-12-20'}]});
});
