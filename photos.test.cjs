const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const page=fs.readFileSync('index.html','utf8');
const cut=(a,b)=>page.slice(page.indexOf(a),page.indexOf(b));
const pick=vm.runInNewContext(cut('function callName(','function pickCall(')+cut('const PHOTO_LICENSES=','let closePhotos=')+';pickPhotos',{URL});
const obs=(id,{sci='Merops ornatus',common='Rainbow Bee-eater',license='cc-by-nc',url='https://inaturalist-open-data.s3.amazonaws.com/photos/'+id+'/square.jpg',grade='research'}={})=>({id,quality_grade:grade,taxon:{name:sci,preferred_common_name:common},photos:[{id,license_code:license,attribution:'(c) Someone',url}]});
test('only matching, licensed, credited photos from trusted hosts are shown',()=>{
  const got=pick([obs(1,{sci:'Merops apiaster',common:'European Bee-eater'}),obs(2,{license:null}),obs(3,{url:'https://untrusted.example/square.jpg'}),obs(4,{grade:'needs_id'}),obs(5),obs(6,{sci:'Merops ornatus subspecies',common:'x'})],'Rainbow Bee-eater','Merops ornatus');
  assert.deepEqual([...got].map(x=>x.url),['https://www.inaturalist.org/observations/5','https://www.inaturalist.org/observations/6']);
  assert.equal(got[0].src,'https://inaturalist-open-data.s3.amazonaws.com/photos/5/large.jpg');assert.equal(got[0].credit,'(c) Someone');
  assert.equal(pick(Array.from({length:20},(_,i)=>obs(i+1)),'Rainbow Bee-eater','Merops ornatus').length,8);
  assert.equal(pick(null,'a','b').length,0);
});
test('photos are fetched only from the photo button',()=>{
  assert.equal(page.split('openPhotos(').length-1,2);assert.match(page,/\$\('bPhoto'\)\.onclick=\(\)=>openPhotos\(sp\)/);
  assert.match(page,/if\(modal\.id==='mPhoto'\)closePhotos\(\)/);
});
test('spotted pictures carry the latest place and how many more',()=>{
  const f=vm.runInNewContext(cut('const sayDate=','function renderSightings(')+';spottedPlaces');
  const got=f([{id:'a',place:'Nattai',date:'2026-12-20'},{id:'a',place:'Bellingen',date:'2026-12-22'},{id:'a',place:'bellingen',date:'2026-12-23'},{id:'b',place:'',date:'2026-12-20'}]);
  assert.equal(got.get('a'),'bellingen +1');assert.equal(got.has('b'),false);
});
test('the page may only contact the services it uses',()=>{
  const page=require('node:fs').readFileSync('index.html','utf8'),policy=page.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(policy,/^default-src 'none';/);assert.doesNotMatch(policy,/ \*[ ;]|https:[ ;]|unsafe-eval/);
  for(const host of ['static.inaturalist.org','inaturalist-open-data.s3.amazonaws.com','inaturalist-open-data.s3.us-west-2.amazonaws.com'])
    for(const kind of ['img-src','media-src','connect-src'])assert.ok(policy.split('; ').find(p=>p.startsWith(kind)).includes('https://'+host),kind+' '+host);
});
