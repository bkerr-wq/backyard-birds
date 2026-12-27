// BirdNET+ v3 inference, entirely on-device. Model and runtime licences: models/birdnet-v3/.
import * as ort from './models/birdnet-v3/ort.wasm.min.mjs';
ort.env.wasm.wasmPaths = new URL('./models/birdnet-v3/', import.meta.url).href;
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;
let acoustic,labels,geo,tf,geoModel,geoIndex,geoNames,busy=false;
const root='./models/birdnet-v3/';
const appNames={'Ninox boobook':'Southern Boobook','Thalasseus bergii':'Crested Tern','Chenonetta jubata':'Australian Wood Duck'};
function tell(message,fields={}){self.postMessage({message,...fields})}
async function read(url,method){const res=await fetch(url);if(!res.ok)throw new Error('Model file unavailable: '+url);return res[method]()}
async function setup(){
  tell('load_model',{progress:0});
  const rows=await read(root+'labels.csv','text');
  labels=rows.trim().split(/\r?\n/).slice(1).map(row=>row.split(';'));
  const manifest=await read(root+'acoustic-parts.json','json');
  const model=new Uint8Array(manifest.size);
  let offset=0;
  for(const part of manifest.parts){
    const bytes=new Uint8Array(await read(root+part.name,'arrayBuffer'));
    if(bytes.length!==part.size)throw new Error('An audio model part is incomplete');
    model.set(bytes,offset);offset+=bytes.length;
    tell('load_model',{progress:Math.round(offset/model.length*65)});
  }
  if(offset!==model.length)throw new Error('Audio model is incomplete');
  tell('warmup',{progress:70});
  acoustic=await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  if(acoustic.inputNames[0]!=='input'||!acoustic.outputNames.includes('predictions'))throw new Error('Unexpected audio model');
  tell('loaded');
}
async function locationScores(latitude,longitude){
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude))return;
  if(!geoModel){
    await import('./tf.min.js');
    tf=globalThis.tf;
    await tf.setBackend('cpu');
    const [model,text]=await Promise.all([tf.loadGraphModel('models/birdnet/area-model/model.json'),read('models/birdnet/labels/en_us.txt','text')]);
    geoModel=model;
    const rows=text.split(/\r?\n/).map(row=>row.split('_'));
    geoIndex=new Map(rows.map((row,i)=>[row[0],i]));
    geoNames=new Map(rows.map((row,i)=>[plain(row[1]),i]));
  }
  const date=new Date();
  const week=date.getMonth()*4+Math.min(4,Math.ceil(date.getDate()/7));
  const scores=tf.tidy(()=>geoModel.predict(tf.tensor2d([[latitude,longitude,week]])));
  try{geo=await scores.data()}finally{scores.dispose()}
}
// The area model uses older scientific names. Fall back to the common name for renamed species.
const plain=s=>String(s||'').toLowerCase().replace(/gray/g,'grey').replace(/[^a-z]/g,'');
function geoSlot(scientific,name){return geoIndex?.get(scientific)??geoNames?.get(plain(name))}
// Keep the wild-bird region test unchanged, with a narrow opt-in for chickens.
function allowedBird(scientific,confidence,geoscore,includeChickens,local){
  if(!Number.isFinite(confidence)||confidence<=.1)return false;
  // No entry in the area model, but the Atlas has it nearby: treat it like any other likely bird.
  if(geoscore===null&&local?.has(scientific))return true;
  return (includeChickens===true&&scientific==='Gallus gallus'&&confidence>=.90)
    ||(geoscore===null?confidence>=.90:geoscore>.1);
}
self.onmessage=async({data})=>{
  try{
    if(data.message==='area-scores'){
      try{await locationScores(data.latitude,data.longitude)}
      catch(_){geo=null}
      tell('area-scores',{regionalFilter:!!geo});return;
    }
    if(data.message!=='predict'||busy)return;
    busy=true;
    try{
      const pcm=data.pcmAudio;
      if(pcm.length!==96000)throw new Error('Unexpected audio window');
      let sum=0;for(const x of pcm)sum+=x*x;
      if(sum/pcm.length<0.00000002){tell('predict',{prediction:[]});return}
      const input=new ort.Tensor('float32',pcm,[1,96000]);
      const out=await acoustic.run({input},['predictions']);
      const y=out.predictions.data;
      const prediction=[],local=new Set(data.local||[]);
      for(const [index,, scientific,name,category] of labels){
        if(category!=='Aves'||!name)continue;
        const confidence=y[+index], gi=geoSlot(scientific,name);
        const geoscore=geo?(gi!==undefined?geo[gi]:null):1;
        if(allowedBird(scientific,confidence,geoscore,data.includeChickens,local))prediction.push({name:appNames[scientific]||name,scientific,confidence,geoscore});
      }
      prediction.sort((a,b)=>b.confidence-a.confidence);
      out.predictions.dispose();input.dispose();
      tell('predict',{prediction:prediction.slice(0,8)});
    } finally {busy=false}
  } catch(e){tell('worker-error',{detail:String(e?.message||e)})}
};
setup().catch(e=>tell('worker-error',{detail:String(e?.message||e)}));
