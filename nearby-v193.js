'use strict';
// Birds recorded near a rounded position, from the Atlas of Living Australia.
(function(root){
  const RADIUS=10,STEP=.02;
  // Only this rounded cell (about 2 km) is ever sent.
  function areaCell(lat,lon){
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
    const round=x=>Number((Math.round(x/STEP)*STEP).toFixed(2))+0;
    lat=round(lat);lon=round(lon);
    return {lat,lon,key:lat.toFixed(2)+','+lon.toFixed(2)};
  }
  // The month either side of now, so early arrivals and late leavers count.
  const seasonMonths=month=>[-1,0,1].map(d=>String((month+d+11)%12+1).padStart(2,'0'));
  function atlasURL(area,month){
    const p=new URLSearchParams({q:'*:*',...(month?{fq:'month:('+seasonMonths(month).join(' OR ')+')'}:{}),lat:area.lat.toFixed(2),lon:area.lon.toFixed(2),radius:String(RADIUS),pageSize:'600',common:'true'});
    return 'https://api.ala.org.au/occurrences/explore/group/Birds?'+p;
  }
  // One row per species, most recorded first. Subspecies fold into their species.
  function atlasRows(data){
    if(!Array.isArray(data))throw new Error('Unexpected Atlas response');
    const species=new Map();
    for(const row of data){
      if(!['species','subspecies'].includes(row?.rank)||typeof row.name!=='string')continue;
      const words=row.name.replace(/\([^)]*\)/g,' ').trim().split(/\s+/);
      if(words.length<2)continue;
      const scientific=(words[0]+' '+words[1]).slice(0,120),key=scientific.toLowerCase();
      const count=Number.isFinite(+row.count)&&+row.count>0?Math.floor(+row.count):0;
      const common=String(row.commonName||'').trim().slice(0,120);
      const old=species.get(key);
      if(!old)species.set(key,{name:common||scientific,scientific,count,own:row.rank==='species'});
      else{
        old.count=Math.max(old.count,count);
        if(row.rank==='species'&&!old.own){old.own=true;if(common)old.name=common}
      }
    }
    return [...species.values()].sort((a,b)=>b.count-a.count).map(({name,scientific,count})=>({name,scientific,count}));
  }
  // The Atlas and BirdNET file some birds under different scientific names.
  const SAME={'himantopus himantopus':'Himantopus leucocephalus','ardea ibis':'Ardea coromanda','bubulcus ibis':'Ardea coromanda','bubulcus coromandus':'Ardea coromanda',
    'anthus novaeseelandiae':'Anthus australis','tyto javanica':'Tyto alba','tyto delicatula':'Tyto alba','tyto furcata':'Tyto alba','taeniopygia castanotis':'Taeniopygia guttata',
    'charadrius rubricollis':'Thinornis cucullatus','thinornis rubricollis':'Thinornis cucullatus','porphyrio melanotus':'Porphyrio porphyrio','ardea plumifera':'Ardea intermedia','pandion cristatus':'Pandion haliaetus'};
  const stem=s=>s.toLowerCase().split(' ')[1]?.replace(/(us|um|is|os|on|a|e)$/,'');
  const last=s=>String(s).toLowerCase().split(/[\s-]+/).pop().replace(/[^a-z]/g,'');
  function matcher(list){
    const exact=new Map(list.filter(s=>s.sci).map(s=>[s.sci.toLowerCase(),s]));
    const plain=s=>String(s).toLowerCase().replace(/gray/g,'grey').replace(/[^a-z]/g,'');
    const named=new Map(list.map(s=>[plain(s.name),s]));
    return row=>{
      const key=row.scientific.toLowerCase(),hit=exact.get(key)||exact.get((SAME[key]||'').toLowerCase())||named.get(plain(row.name));
      if(hit)return hit;
      // Same species in another genus: matching second name and matching kind of bird.
      const a=last(row.name),near=list.filter(s=>s.sci&&stem(s.sci)===stem(row.scientific)&&(b=>a&&b&&(a.endsWith(b)||b.endsWith(a)))(last(s.name)));
      return near.length===1?near[0]:null;
    };
  }
  // Leaves out strays and escaped pets: a handful of records among tens of thousands.
  function localCounts(rows,find){
    const min=Math.max(1,(rows[0]?.count||0)*.0005),out=new Map();
    for(const row of rows){
      if(row.count<min)continue;
      const sp=find(row);
      if(sp)out.set(sp.id,Math.max(out.get(sp.id)||0,row.count));
    }
    return out;
  }
  // 'here' or 'away' for the time of year, from three months of records against the whole year. Null when there are too few to say.
  function seasons(all,now){
    const out=new Map();
    if(!now?.size)return out;
    for(const [id,count] of all){
      if(count<20)continue;
      out.set(id,(now.get(id)||0)/count<.06?'away':'here');
    }
    return out;
  }
  // Usual timing in Australia. N northern hemisphere, O ocean, S northern Australia and beyond, T Tasmania, Z New Zealand, A mountains.
  const ROUTES={
    N:{text:'Breeds in the northern hemisphere. Usually here from about September to April.',arrive:[8,9,10],leave:[3,4],away:[5,6,7]},
    O:{text:'Breeds here over summer, then crosses the ocean for our winter.',arrive:[9,10],leave:[4,5],away:[6,7,8]},
    S:{text:'Comes south for spring and summer, then heads back north. Some go as far as New Guinea or Indonesia.',arrive:[8,9,10],leave:[3,4],away:[5,6,7]},
    T:{text:'Breeds in Tasmania over summer and crosses to the mainland for autumn and winter.',arrive:[3,4],leave:[9,10],away:[11,12,1,2]},
    Z:{text:'Breeds in New Zealand and crosses to Australia for autumn and winter.',arrive:[2,3],leave:[8,9],away:[10,11,12,1]},
    A:{text:'Breeds in the mountains and forests, then moves to lower, open country for autumn and winter.',arrive:[3,4],leave:[8,9],away:[10,11,12,1,2]}};
  // Local records win over the usual calendar.
  function migration(kind,month,local){
    const r=ROUTES[kind];if(!r)return null;
    let phase=r.arrive.includes(month)?'arriving':r.leave.includes(month)?'leaving':r.away.includes(month)?'away':'here';
    if(local==='away')phase='away';else if(local==='here'&&phase==='away')phase='here';
    return {phase,moving:phase==='arriving'||phase==='leaving',text:r.text,label:{arriving:'Migrating now: arriving',leaving:'Migrating now: leaving',here:'Migrant: here for the season',away:'Migrant: usually away now'}[phase]};
  }
  const api={seasonMonths,seasons,migration,ROUTES,RADIUS,areaCell,atlasURL,atlasRows,matcher,localCounts};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.BirdsNearby=api;
})(globalThis);
