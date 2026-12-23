const assert=require('node:assert/strict');
const fs=require('fs');
const {entries,picture,collect}=require('../src/engine/kickoff-logos');
const {extract,urls}=require('../fetch-logos');
const q=require('../src/engine/question-mark.json');
const json=require('../src/engine/kickoff-data');
const check=new Map(entries.filter(t=>t.entrantId).map(t=>[t.entrantId,t.id]));
assert.equal(check.size,1436);
assert.equal(check.get('25136889'),'eu-668');
assert(!entries.some(t=>t.logo?.startsWith('data:')));
const page=entries.filter(t=>t.entrantId).map(t=>'<a class="link" href="https://www.start.gg/tournament/demo/event/test/entrant/'+t.entrantId+'"><div><img alt="example" src="https://images.start.gg/images/team/12/image-'+t.id+'.png?width=17&amp;height=17"></div></a>').join('');
const {found}=extract(page);
assert.equal(found.size,check.size);
for(const [id,src] of found)assert.equal(src,'https://images.start.gg/images/team/12/image-'+check.get(id)+'.png');
assert.equal(extract('<a href="/entrant/25136889"><img src="https://images.start.gg/images/user/123/image.png"></a>').found.size,0);
assert.equal(urls('https://liquipedia.net/commons/images/thumb/a/a1/Test.png/33px-Test.png')[0],'https://liquipedia.net/commons/images/a/a1/Test.png');
const p=Buffer.from(q.split(',')[1],'base64');
assert(picture(p));
for(const n of [16,17,18,32,64,96,127]){
 const b=Buffer.from(p);b.writeUInt32BE(n,16);b.writeUInt32BE(n,20);assert.equal(picture(b),null);
}
if(process.argv[2]){
 const old=JSON.parse(fs.readFileSync(process.argv[2])).eu.filter(t=>t.logo?.startsWith('data:'));
 assert.equal(old.length,153);
 for(const t of old){
  assert.equal(picture(Buffer.from(t.logo.split(',')[1],'base64')),null);
  const updated=json.eu.find(row=>row.id===t.id);
  assert(updated.entrantId&&!updated.logo);
 }
 console.log('All 153 old thumbnails rejected, all mapped to entrant IDs');
}
console.log('Passed ID matching, URL selection and PNG checks');
