const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const maps=require('./maps-v196.js'),page=fs.readFileSync('index.html','utf8');
test('the map puts cities on land and open sea off it',()=>{
  const on=(lat,lon)=>maps.land(...maps.place(lat,lon).map(Math.floor));
  for(const [name,lat,lon] of [['Alice Springs',-23.7,133.9],['Ballarat',-37.56,143.86],['Kalgoorlie',-30.75,121.47],['Longreach',-23.44,144.25],['Hobart inland',-42.3,146.8],['Katherine',-14.46,132.26]])assert.ok(on(lat,lon),name);
  for(const [name,lat,lon] of [['Tasman Sea',-38,153],['Bight',-35,130],['Gulf',-14,139]])assert.ok(!on(lat,lon),name);
});
test('seasonal records are asked for by month in one-degree squares',()=>{
  const u=new URL(maps.recordsURL('Eudynamys orientalis',[12,1,2]));
  assert.equal(u.searchParams.get('fq'),'month:(12 OR 01 OR 02)');assert.equal(u.searchParams.get('q'),'taxa:"Eudynamys orientalis"');assert.equal(u.searchParams.get('facets'),'point-1');
  assert.deepEqual([12,1,4,8,11].map(maps.seasonOf),[0,0,1,2,3]);
  assert.deepEqual(maps.squares({facetResults:[{fieldName:'point-1',fieldResult:[{label:'-34,151',count:11619},{label:'-6,147',count:3},{label:'Not supplied',count:23},{label:'-20,140',count:1}]}]}),[[-34,151,11619]]);
  assert.throws(()=>maps.squares({}));
});
test('names are shown only when marked as traditional knowledge with a known language',()=>{
  const n=(nameString,status,language,more={})=>({nameString,status,language,infoSourceName:'List',infoSourceURL:'https://collections.ala.org.au/public/show/dr1',...more});
  const got=maps.firstNames({commonNames:[n('Emu','preferred','en'),n('Weitj','traditionalKnowledge','W41'),n('Weitj','traditionalKnowledge','W41'),n('Barrgay','traditionalKnowledge','D23',{lifeStage:'chick'}),n('Mystery','traditionalKnowledge','xul'),n('Unsafe','traditionalKnowledge','D23',{infoSourceURL:'javascript:alert(1)'})]});
  assert.deepEqual(got.map(x=>[x.name,x.language,x.note]),[['Barrgay','Gamilaraay / Gamilaroi / Kamilaroi','chick'],['Unsafe','Gamilaraay / Gamilaroi / Kamilaroi',''],['Weitj','Noongar / Nyoongar','']]);
  assert.equal(got[1].source,'');assert.deepEqual(maps.firstNames(null),[]);
});
test('names and maps load only on a tap, and names are never saved',()=>{
  for(const f of ['openNames','openSeasons'])assert.match(page,new RegExp("onclick=\\(\\)=>"+f+"\\(sp\\)"));
  const fn=page.slice(page.indexOf('async function openNames('),page.indexOf('const seasonMemory='));
  assert.doesNotMatch(fn,/localStorage|localWrite|caches|store\./);assert.match(fn,/are not stored in this app/);
});
test('language points come through whole, on the map, with a name each',()=>{
  const codes=Object.keys(maps.POINTS);assert.equal(codes.length,840);assert.equal(Object.keys(maps.LANGUAGES).length,1209);
  for(const c of codes){assert.ok(maps.LANGUAGES[c],c);const [x,y]=maps.place(...maps.POINTS[c]);assert.ok(x>=0&&x<maps.W&&y>-2&&y<maps.H,c)}
  for(const n of Object.values(maps.LANGUAGES))assert.doesNotMatch(n,/\^/);
  for(const [c,n] of [['S36','Woiwurrung'],['E19','Jandai'],['C8','Arrernte'],['Y3','Meriam Mir']])assert.equal(maps.LANGUAGES[c],n);
});
test('tapping finds the nearest points and search finds languages without one',()=>{
  assert.equal(maps.nearestLanguages(...maps.place(-27.77,153.4))[0].name,'Jandai');assert.equal(maps.nearestLanguages(60,60).length,8);
  const [g]=maps.findLanguages('gumatj');assert.equal(g.name,'Gumatj');assert.equal(g.spot,null);
  assert.ok(maps.findLanguages('nyoongar')[0].spot);assert.deepEqual(maps.findLanguages('x'),[]);assert.deepEqual(maps.findLanguages('qqqq'),[]);
  assert.match(page,/are not boundaries/);assert.match(page,/doesn’t tell you whose Country/);
});
test('the opening map starts clean, with languages as a remembered option',()=>{
  assert.match(page,/if\(dots\)BirdMaps\.drawLanguages/);assert.match(page,/localWrite\(langOpt,localRead\(langOpt\)!==true\)/);assert.match(page,/id="landLang" aria-pressed="false"/);
});
