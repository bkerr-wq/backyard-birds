const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
function setup() {
 const context={store:{seen:{},day:'',counts:{},last:{},log:[]},dayKey:d=>d.toISOString().slice(0,10),fmt:()=> '7:30AM',save(){},scene:'camp',ac:null};
 vm.createContext(context);
 const section=html.slice(html.indexOf('function record('),html.indexOf('function update(dt)'));
 vm.runInContext(section,context);return context;
}
test('has no simulated sightings or artificial timestamp controls',()=>{assert.doesNotMatch(html,/function detect\(|id="bWhistle"|\$\('clock'\)\.onclick/);});
test('logs actual listening coordinates and measurement accuracy, or null if unavailable',()=>{
 const c=setup();const d=new Date('2026-12-20T07:30:00Z'),sp={id:'magpie',name:'Magpie',sc:{}};
 c.record(sp,d,80,true,{latitude:-35,longitude:149,accuracy:12});c.record(sp,new Date(+d+60000),80,true,null);
 assert.equal(c.store.log[1].location.latitude,-35);assert.equal(c.store.log[1].location.accuracy,12);assert.equal(c.store.log[0].location,null);
});
test('does not count repeated hits of the same call every 1.5 seconds',()=>{
 const c=setup();const d=new Date('2026-12-20T07:30:00Z'),sp={id:'magpie',name:'Magpie',sc:{}};
 c.record(sp,d,80,true,null);c.record(sp,new Date(+d+1500),80,true,null);
 assert.equal(c.store.counts.magpie,1);assert.equal(c.store.log.length,1);
});
test('cleans up microphone tracks when initialization errors',()=>{assert.match(html,/function fail\(msg\)\{releaseMic\(\)/);});
