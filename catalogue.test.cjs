const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const page=fs.readFileSync('index.html','utf8');
const labels=fs.readFileSync('models/birdnet-v3/labels.csv','utf8').trim().split(/\r?\n/).slice(1).map(r=>r.split(';')).filter(r=>r[4]==='Aves');
// Loads the real catalogue and saved-history code against a phone's stored data.
function load(saved={},scene='bush'){
  const data={'backyard-birds-v2':JSON.stringify({seen:{},...saved}),'backyard-birds-v2-scene':scene};
  const context=vm.createContext({localStorage:{getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=v}}});
  const code=page.slice(page.indexOf('const SPR='),page.indexOf("const cv=document.getElementById('c')"))+page.slice(page.indexOf('function record('),page.indexOf('function update(dt)'));
  vm.runInContext(code+';this.app={SP,SPR,SCI,store,findSp,addExtra,record,inScene,genericShape,isoDay}',context);
  return {...context.app,saved:()=>JSON.parse(data['backyard-birds-v2'])};
}
test('every catalogued bird is reachable from its BirdNET label',()=>{
  const {SP,findSp}=load(),app={'Ninox boobook':'Southern Boobook','Thalasseus bergii':'Crested Tern','Chenonetta jubata':'Australian Wood Duck'};
  assert.equal(new Set(SP.map(s=>s.id)).size,655);
  for(const sp of SP){
    if(sp.mute){assert.ok(!labels.some(r=>r[2]===sp.sci),sp.name+' can be heard');continue}
    const row=labels.find(r=>r[2]===sp.sci)||(sp.id==='boobook'&&['','','Ninox boobook','Southern Boobook'])||(sp.id==='tern'&&['','','Thalasseus bergii','Crested Tern']);
    assert.ok(row,sp.name+' '+sp.sci);
    assert.equal(findSp(app[row[2]]||row[3])?.id,sp.id,sp.name);
  }
});
test('a heard bird stays in the Birdex after the app is closed',()=>{
  const first=load();
  const extra=first.addExtra('Pacific Swallow','Hirundo javanica'),camp=first.findSp('Bell Miner');
  first.record(extra,new Date('2026-12-27T08:00:00'),80,true,null);
  first.record(camp,new Date('2026-12-27T08:01:00'),80,true,null);
  const next=load(first.saved());
  for(const name of ['Pacific Swallow','Bell Miner']){
    const sp=next.findSp(name);assert.ok(sp,name);
    assert.equal(next.inScene(sp,'bush',next.store),true,name);
    assert.equal(next.inScene(sp,'beach',next.store),false,name);
  }
});
test('birds that vanished before this version come back',()=>{
  const app=load({seen:{bell:'7:00AM 20/12/2026',x_pacificswallow:'7:05AM 20/12/2026'},extra:{x_pacificswallow:{name:'Pacific Swallow'}}});
  for(const name of ['Bell Miner','Pacific Swallow'])assert.equal(app.inScene(app.findSp(name),'yard',app.store),true,name);
  assert.equal(app.inScene(app.findSp('Common Bronzewing'),'yard',app.store),false);
});
test('history moves across when a generic bird gets its own drawing',()=>{
  const app=load({seen:{x_pacifickoel:'6:00AM 21/12/2026'},spot:{x_pacifickoel:'6:10AM 21/12/2026'},counts:{x_pacifickoel:2},last:{x_pacifickoel:{t:'6:00AM',ms:5}},extra:{x_pacifickoel:{name:'Pacific Koel'}},sightings:[{id:'x_pacifickoel',place:'Nattai',date:'2026-12-7'}]});
  const s=app.saved();
  assert.equal(s.seen.koel,'6:00AM 21/12/2026');assert.equal(s.spot.koel,'6:10AM 21/12/2026');assert.equal(s.counts.koel,2);assert.equal(s.last.koel.ms,5);
  assert.deepEqual(s.sightings,[{id:'koel',place:'Nattai',date:'2026-12-07'}]);
  assert.deepEqual(s.extra,{});assert.doesNotMatch(JSON.stringify(s),/x_pacifickoel/);
  assert.equal(app.SP.filter(x=>/Koel/.test(x.name)).length,1);
});
test('birds without a drawing get a shape from their own family',()=>{
  const {genericShape,SPR}=load();
  for(const [name,shape] of [['Brown Goshawk','art_raptor'],['Hoary-headed Grebe','art_dabbler'],['Western Gerygone','small'],['Eastern Reef-Egret','art_heron'],['Little Tern','art_tern'],['Australian Pipit','small'],['Varied Triller','med']])assert.equal(genericShape(name),shape,name);
  for(const m of page.matchAll(/\/i,'([a-z_]+)'\]/g))assert.ok(SPR[m[1]],m[1]);
});
test('location filter recognises birds whose scientific name changed',()=>{
  const worker=fs.readFileSync('birdnet3-v16.js','utf8');
  const rows=fs.readFileSync('models/birdnet/labels/en_us.txt','utf8').split(/\r?\n/).map(r=>r.split('_'));
  const context=vm.createContext({rows});
  vm.runInContext('let geoIndex,geoNames;'+worker.slice(worker.indexOf('const plain='),worker.indexOf('// Keep the wild-bird'))+'geoIndex=new Map(rows.map((r,i)=>[r[0],i]));geoNames=new Map(rows.map((r,i)=>[plain(r[1]),i]));this.slot=geoSlot',context);
  for(const [now,name,before] of [['Spilopelia chinensis','Spotted Dove','Streptopelia chinensis'],['Zanda funerea','Yellow-tailed Black-Cockatoo','Calyptorhynchus funereus'],['Icthyophaga leucogaster','White-bellied Sea Eagle','Haliaeetus leucogaster']])assert.equal(rows[context.slot(now,name)]?.[0],before,name);
  assert.equal(context.slot('Nothing here','Not A Bird'),undefined);
});
test('every scene has a landing spot for each bird allowed on screen',()=>{
  const max=+page.match(/const MAX_BIRDS=(\d+)/)[1];assert.equal(max,15);
  const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>(o[k]=v,true)});
  for(const [w,h] of [[390,844],[375,667],[1024,768]])for(const scene of ['yard','beach','bush']){
    const context=vm.createContext({scene,W:128,perches:[],windows:[],anim:{},fg:{getContext:()=>ctx},stars:[],clouds:[]});
    const H=Math.max(190,Math.min(300,Math.round(128*h/w))),G=H-78,F=G-26;Object.assign(context,{H,G,F,HZ:F-20});
    const helpers=page.slice(page.indexOf('function rng('),page.indexOf('function layout('))+page.slice(page.indexOf('function disc('),page.indexOf('// ---------- sprite drawing'));
    vm.runInContext(helpers+';buildFg();',context);
    assert.ok(context.perches.length>=max,scene+' '+context.perches.length);
    assert.equal(new Set(context.perches.map(p=>p.x+','+p.y)).size,context.perches.length,scene);
  }
});
