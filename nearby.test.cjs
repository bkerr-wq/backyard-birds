const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const near=require('./nearby-v193.js');
const page=fs.readFileSync('index.html','utf8');
const {SP}=vm.runInNewContext(page.slice(page.indexOf('const SPR='),page.indexOf('// ---------- state'))+';({SP})');
const find=near.matcher(SP);
const row=(name,commonName,count,rank='species')=>({name,commonName,count,rank});
test('only a rounded area is sent, with a 10 km radius',()=>{
  const cell=near.areaCell(-37.78461,144.98327);
  assert.equal(cell.key,'-37.78,144.98');
  const url=new URL(near.atlasURL(cell));
  assert.equal(url.searchParams.get('lat'),'-37.78');assert.equal(url.searchParams.get('lon'),'144.98');assert.equal(url.searchParams.get('radius'),'10');
  assert.equal(near.areaCell(NaN,1),null);assert.equal(near.areaCell(-91,1),null);
});
test('subspecies fold into their species and the list runs most recorded first',()=>{
  const rows=near.atlasRows([row('Porphyrio (Porphyrio) porphyrio','Purple Swamphen',207),row('Porphyrio (Porphyrio) porphyrio melanotus','Australasian Purple Swamphen',36103,'subspecies'),
    row('Trichoglossus moluccanus','Rainbow Lorikeet',83670),row('Trichoglossus moluccanus moluccanus','Eastern Rainbow Lorikeet',42005,'subspecies'),row('Himantopus himantopus leucocephalus',null,2860,'subspecies'),row('Anas','Ducks',9,'genus')]);
  assert.deepEqual(rows.map(r=>[r.name,r.count]),[['Rainbow Lorikeet',83670],['Purple Swamphen',36103],['Himantopus himantopus',2860]]);
  assert.throws(()=>near.atlasRows({error:1}));
});
test('Atlas names find the right bird where the two sources disagree',()=>{
  for(const [sci,name,want] of [['Threskiornis moluccus','Australian White Ibis','Australian White Ibis'],['Spilopelia chinensis','Spotted Turtle-dove','Spotted Dove'],['Turdus merula','Eurasian Blackbird','Common Blackbird'],
    ['Glossopsitta concinna','Musk Lorikeet','Musk Lorikeet'],['Parvipsitta pusilla','Little Lorikeet','Little Lorikeet'],['Accipiter fasciatus','Brown Goshawk','Brown Goshawk'],['Accipiter novaehollandiae','Grey Goshawk','Grey Goshawk'],['Accipiter cirrocephalus','Collared Sparrowhawk','Collared Sparrowhawk'],
    ['Haliaeetus leucogaster','White-bellied Sea-eagle','White-bellied Sea-Eagle'],['Hypotaenidia philippensis','Buff-banded Rail','Buff-banded Rail'],['Elseyornis melanops','Black-fronted Dotterel','Black-fronted Dotterel'],['Charadrius ruficapillus','Red-capped Plover','Red-capped Plover'],
    ['Himantopus himantopus','Himantopus himantopus','Pied Stilt'],['Bubulcus ibis','Cattle Egret','Eastern Cattle Egret'],['Ardea intermedia','Intermediate Egret','Medium Egret'],['Anthus novaeseelandiae','Australian Pipit','Australian Pipit'],['Tyto javanica','Eastern Barn Owl','Barn Owl'],
    ['Lophochroa leadbeateri',"Major Mitchell's Cockatoo",'Pink Cockatoo'],['Eudynamys orientalis','Eastern Koel','Eastern Koel'],['Stomiopera flava','Yellow Honeyeater','Yellow Honeyeater'],['Coracina novaehollandiae','Black-faced Cuckoo-shrike','Black-faced Cuckooshrike'],
    ['Nesoptilotis flavicollis','Yellow-throated Honeyeater','Yellow-throated Honeyeater'],['Rhipidura dryas','Arafura Fantail','Arafura Fantail'],['Ducula spilorrhoa','Torresian Imperial-pigeon','Torresian Imperial-Pigeon'],['Phylidonyris pyrrhopterus','Crescent Honeyeater','Crescent Honeyeater'],
    ['Neochmia ruficauda','Star Finch','Star Finch'],['Lathamus discolor','Swift Parrot','Swift Parrot'],['Cacatua galerita','Sulphur-crested Cockatoo','Sulphur-crested Cockatoo'],['Zanda latirostris','Short-billed Black-cockatoo','Carnaby’s Black-Cockatoo'],['Ninox boobook','Southern Boobook','Southern Boobook'],['Gallus gallus','Domestic Chicken','Chicken'],
    ['Tachybaptus novaehollandiae','Australasian Grebe','Australasian Grebe'],['Egretta novaehollandiae','White-faced Heron','White-faced Heron'],['Falco subniger','Black Falcon','Black Falcon'],['Apus pacificus','Fork-tailed Swift','Fork-tailed Swift'],['Psittacula krameri','Ring-necked Parakeet',undefined],['Stercorarius parasiticus','Arctic Skua','Parasitic Jaeger'],['Corvus splendens','House Crow',undefined]])
    assert.equal(find({scientific:sci,name})?.name,want,name);
});
test('scenes keep migrants but leave out strays and escaped pets',()=>{
  const rows=near.atlasRows([row('Trichoglossus moluccanus','Rainbow Lorikeet',83670),row('Eudynamys orientalis','Eastern Koel',900),row('Lathamus discolor','Swift Parrot',300),row('Polytelis swainsonii','Superb Parrot',4)]);
  const local=near.localCounts(rows,find);
  assert.ok(local.has('koel'));assert.ok(local.has('swiftparrot'));assert.ok(!local.has('superb'));
});
test('every catalogued bird belongs to at least one scene',()=>{for(const s of SP)assert.ok(Object.keys(s.sc).length,s.name)});
test('visiting birds are never logged as heard',()=>{
  const visit=page.slice(page.indexOf('function visit(dt)'),page.indexOf('function update(dt)'));
  assert.match(visit,/if\(live\|\|starting/);assert.doesNotMatch(visit,/record\(|store\./);
});

test('seasons come from three months of records against the year',()=>{
  assert.deepEqual(near.seasonMonths(12),['11','12','01']);assert.deepEqual(near.seasonMonths(1),['12','01','02']);
  assert.equal(new URL(near.atlasURL(near.areaCell(-37.78,144.98),12)).searchParams.get('fq'),'month:(11 OR 12 OR 01)');
  assert.equal(new URL(near.atlasURL(near.areaCell(-37.78,144.98))).searchParams.get('fq'),null);
  const s=near.seasons(new Map([['koel',500],['swiftparrot',900],['rare',5],['magpie',1000]]),new Map([['koel',420],['swiftparrot',10],['magpie',240]]));
  assert.equal(s.get('koel'),'here');assert.equal(s.get('swiftparrot'),'away');assert.equal(s.get('magpie'),'here');assert.ok(!s.has('rare'));
  assert.equal(near.seasons(new Map([['koel',500]]),new Map()).size,0);
});
test('migrants say whether they are arriving, here, leaving or away, and local records win',()=>{
  const phase=(k,m,l)=>near.migration(k,m,l).phase;
  assert.deepEqual([9,12,4,6].map(m=>phase('N',m)),['arriving','here','leaving','away']);
  assert.deepEqual([4,6,10,12].map(m=>phase('T',m)),['arriving','here','leaving','away']);
  assert.equal(phase('S',6,'here'),'here');assert.equal(phase('S',12,'away'),'away');assert.equal(near.migration(undefined,1),null);
  const kinds=SP.filter(s=>s.mig);assert.equal(kinds.length,80);for(const s of kinds)assert.ok(near.ROUTES[s.mig],s.name);
  assert.equal(SP.find(s=>s.id==='koel').mig,'S');assert.equal(SP.find(s=>s.id==='swiftparrot').mig,'T');assert.equal(SP.find(s=>s.id==='magpie').mig,undefined);
});
test('birds missing from the area model pass at the normal score only when recorded nearby',()=>{
  const w=fs.readFileSync('birdnet3-v16.js','utf8'),f=vm.runInNewContext(w.slice(w.indexOf('function allowedBird('),w.indexOf('self.onmessage='))+';allowedBird');
  assert.equal(f('Aquila audax',.6,null,false,new Set(['Aquila audax'])),true);assert.equal(f('Aquila audax',.6,null,false,new Set()),false);
  assert.equal(f('Aquila audax',.6,null,false),false);assert.equal(f('Aquila audax',.95,null,false),true);assert.equal(f('Aquila audax',.6,.01,false,new Set(['Aquila audax'])),false);
});
