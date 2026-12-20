const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test');
const page=fs.readFileSync('index.html','utf8');
test('landing sprites are enlarged with a contrast edge without changing Birdex sprite sizes',()=>{
 const pixels=[];const c={fillRect:(...rect)=>pixels.push(rect),set fillStyle(value){}};
 const s=['....H.......','....H.......'];s.foot=1;
 const context=vm.createContext({c,SPR:{tiny:s},sp:{shape:'tiny',pal:{H:'black',W:'black'}}});
 vm.runInContext(page.slice(page.indexOf('function drawBird('),page.indexOf('function spriteCanvas(')),context);
 vm.runInContext('drawBird(c,sp,20,20,false,false,false,true)',context);
 assert.ok(pixels.every(r=>r[2]===1&&r[3]===1));const small=pixels.length;pixels.length=0;
 vm.runInContext("drawBird(c,sp,20,20,false,false,false,true,1.35,'#fff8e7')",context);
 assert.ok(pixels.length>small);assert.ok(pixels.some(r=>r[2]>1&&r[3]>1));
});
test('perched bird labels are readable and stay longer',()=>{
 assert.ok(page.includes('},7200)'));assert.ok(page.includes('font-size:clamp(10px,2.8vw,13px)'));
});
test('Help identifies the currently loaded build and what changed',()=>{
 assert.match(page,/id="mHelp"[\s\S]*?HOW IT WORKS<\/h2>[\s\S]*?<p class="build-info"><strong>v1\.5\.0<\/strong> · <time datetime="2026-12-20">20 Dec 2026<\/time><br>Birdex now shows confirmed sightings across all stops\. Add an optional place when you mark a bird\.<\/p>/);
});
test('three familiar birds have distinct, valid 12-pixel silhouettes',()=>{
 const source=page.slice(page.indexOf('const SPR='),page.indexOf('const SP='));
 const shapes=vm.runInNewContext(source+';SPR');
 const pairs=[['magpie','magpie'],['lori','lorikeet'],['kooka','kook']];
 for(const [id,key] of pairs){
   assert.match(page,new RegExp("id:'"+id+"'[^\\n]+shape:'"+key+"'"));
   assert.equal(shapes[key].length,11);
   assert.ok(shapes[key].every(row=>row.length===12&&/^[.A-Z]+$/.test(row)));
 }
 assert.equal(new Set(pairs.map(([,k])=>shapes[k].map(row=>row.replace(/[A-Z]/g,'#')).join('/'))).size,3);
});
test('every catalogued bird resolves to a valid refreshed grid',()=>{
 const shapes=vm.runInNewContext(page.slice(page.indexOf('const SPR='),page.indexOf('const SP='))+';SPR');
 const rows=[...page.matchAll(/\{id:'([^']+)',name:'([^']+)',shape:'([^']+)'/g)];
 assert.equal(rows.length,57);
 for(const [,id,name,key] of rows){
   assert.ok(shapes[key],name);
   assert.ok(shapes[key].every(row=>row.length===12&&/^[.A-Z]+$/.test(row)),name);
   assert.ok(key.startsWith('art_')||['lori','magpie','kooka','pied','sooty','pelican','penguin','lyre'].includes(id),name);
 }
});
