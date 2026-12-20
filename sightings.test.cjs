const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const source=fs.readFileSync('index.html','utf8');
test('old locations remain unknown; one species counts once but is seen at both stops',()=>{
 const start=source.indexOf('function tripExportDay('), end=source.indexOf('function tripExport(');
 const {sightingEntries,recordSighting,sightingGroups}=vm.runInNewContext(source.slice(start,end)+';({sightingEntries,recordSighting,sightingGroups})');
 const db={spot:{magpie:'9:00AM 20/12/2026'}};
 assert.equal(sightingEntries(db)[0].place,'');
 recordSighting(db,'magpie','  Nattai  ','2026-12-20');
 recordSighting(db,'magpie','nattai','2026-12-20');
 recordSighting(db,'magpie','Bellingen','2026-12-21');
 recordSighting(db,'kooka','Bellingen','2026-12-21');
 const rows=sightingEntries(db);
 assert.equal(rows.length,4);
 assert.equal(new Set(rows.map(x=>x.id)).size,2);
 assert.deepEqual(Array.from(sightingGroups(rows).keys()),['Bellingen','Nattai','Location not recorded']);
 assert.equal(db.spot.magpie,'9:00AM 20/12/2026');
});
test('only the three habitat modes are selectable and place is independent of habitat',()=>{
 assert.deepEqual([...source.matchAll(/data-v="([^"]+)"/g)].map(m=>m[1]),['yard','beach','bush']);
 assert.match(source,/id="currentPlace"/);
 assert.doesNotMatch(source,/CAMP NATTAI|Records near camp/);
});
