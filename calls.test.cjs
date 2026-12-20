const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const page=readFileSync('index.html','utf8');
function pick(){
  const a=page.indexOf('function callName('), b=page.indexOf('function makeCallPlayer(');
  assert(a>=0&&b>a,'in-app recording selector is present');
  return vm.runInNewContext('const CALL_LICENSES={"cc0":"cc0","cc-by":"cc-by"};'+page.slice(a,b)+';pickCall', {URL});
}
const result=(name='Australian Magpie',license='cc-by',file_url='https://static.inaturalist.org/sounds/1.m4a', quality_grade='research')=>({
  id:99,quality_grade,taxon:{preferred_common_name:name},
  sounds:[{license_code:license,attribution:'Recordist',play_local:true,file_content_type:'audio/mp4',file_url}]
});
test('select only a matching, research-grade recording with a reusable license and trusted audio URL',()=>{
  const select=pick();
  const r=select([result('Eurasian Magpie'),result('Australian Magpie','cc-by-nc'),result('Australian Magpie','cc-by','https://untrusted.example/call.mp3'),result('Australian Magpie','cc-by',undefined,'casual'),result()],'Australian Magpie');
  assert.equal(r.src,'https://static.inaturalist.org/sounds/1.m4a');
  assert.equal(r.url,'https://www.inaturalist.org/observations/99');
  assert.equal(r.credit,'Recordist');
  assert.equal(select([result('Eurasian Magpie')],'Australian Magpie'),null);
});
test('playback is excluded from detection and closing the card stops the player',()=>{
  assert.match(page,/const thisRun=run,thisCall=callEpoch/);
  assert.match(page,/if\(thisRun!==run\|\|!live\|\|callPlaying\|\|thisCall!==callEpoch\)return/);
  assert.match(page,/if\(modal\.id==='mCard'\)disposeCall\(\)/);
  assert.match(page,/id="bCall"[^>]*>Play call<\/button>/);
});
function rig({online=true, rows=[]}={}){
  let requests=[],holds=[],events={};
  const audio={paused:true,duration:12,currentTime:0,canPlayType:()=>true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true;events.pause?.()},removeAttribute(){this.src=''},load(){},addEventListener(k,fn){events[k]=fn}};
  const button={disabled:true,textContent:'Play call'};
  const note={textContent:'',replaceChildren(...nodes){this.nodes=nodes},append(...nodes){this.nodes.push(...nodes)}};
  const status={textContent:''};
  const ctx=vm.createContext({URL,URLSearchParams,AbortController,setTimeout,clearTimeout,navigator:{onLine:online},
    document:{createElement:()=>({})},get callPlaying(){return holds.at(-1)===true},setCallPlaying:v=>holds.push(v),
    fetch:(u,opts)=>{requests.push({u,opts});return Promise.resolve({ok:true,json:()=>Promise.resolve({results:rows})})},
    $:k=>({bCall:button,callAudio:audio,callNote:note,callStatus:status})[k]});
  vm.runInContext(page.slice(page.indexOf('const LOCAL_CALLS='),page.indexOf('function openCard(')),ctx);
  return {audio,button,note,status,requests,holds,events,card:(id,name)=>vm.runInContext('makeCallPlayer('+JSON.stringify({id,name})+')',ctx),close:()=>vm.runInContext('disposeCall()',ctx)};
}
test('bundled calls play offline with credit, stop on close and never call the network',async()=>{
  const r=rig({online:false});
  for (const [id,name] of [['magpie','Australian Magpie'],['kooka','Laughing Kookaburra']]){
    r.card(id,name);
    assert.equal(r.button.disabled,false);
    const payload=r.audio.src.split(',')[1];
    assert.equal(Buffer.from(payload,'base64').subarray(4,8).toString(),'ftyp');
    assert.match(r.note.nodes[0].href,/commons.wikimedia.org/);
    r.button.onclick();
    await Promise.resolve();
    assert.equal(r.button.textContent,'Stop call');
    assert.equal(r.holds.at(-1),true);
    r.close();
    assert.equal(r.audio.paused,true);
    assert.equal(r.holds.at(-1),false);
  }
  assert.deepEqual(r.requests,[]);
});
test('online fetch only includes public species lookup terms and stays ready until tapped',async()=>{
  const r=rig({rows:[result('Noisy Miner')]});
  r.card('miner','Noisy Miner');
  await new Promise(setImmediate);
  assert.equal(r.button.disabled,false);
  assert.equal(r.audio.paused,true);
  const u=new URL(r.requests[0].u);
  assert.equal(u.searchParams.get('taxon_name'),'Noisy Miner');
  assert.deepEqual([...u.searchParams.keys()].sort(),['locale','per_page','quality_grade','sound_license','sounds','taxon_name']);
  assert.equal(r.requests[0].opts.credentials,'omit');
  assert.equal(r.requests[0].opts.referrerPolicy,'no-referrer');
  r.button.onclick();
  await Promise.resolve();
  r.events.ended();
  assert.equal(r.holds.at(-1),false);
  assert.equal(r.button.textContent,'Play call');
});
