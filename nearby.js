'use strict';
(function(root){
  function areaCell(lat,lon){
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
    const round=x=>Number((Math.round(x*10)/10).toFixed(1));
    lat=round(lat);lon=round(lon);
    return {lat,lon,key:lat.toFixed(1)+','+lon.toFixed(1)};
  }
  function atlasURL(area){
    const p=new URLSearchParams({q:'*:*',lat:area.lat.toFixed(1),lon:area.lon.toFixed(1),radius:'25',pageSize:'35',common:'true'});
    return 'https://api.ala.org.au/occurrences/explore/group/Birds?'+p;
  }
  function atlasRows(data){
    if(!Array.isArray(data))throw new Error('Unexpected Atlas response');
    const rows=[],seen=new Set();
    for(const row of data){
      if(row?.rank!=='species'||typeof row.name!=='string'||!row.name.trim())continue;
      const scientific=row.name.trim().slice(0,160);
      const key=scientific.toLowerCase();
      if(seen.has(key))continue;
      seen.add(key);
      const name=String(row.commonName||scientific).trim().slice(0,140)||scientific;
      rows.push({name,scientific});
      if(rows.length===20)break;
    }
    return rows;
  }
  const api={areaCell,atlasURL,atlasRows};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.BirdsNearby=api;
})(globalThis);
