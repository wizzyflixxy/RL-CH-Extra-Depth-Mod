const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const logos=require('../src/engine/kickoff-logos'),art=require('../../Club-Art/index.json');
test('C10 active regional overrides agree with the roster and exclude OCE and APAC',()=>{
 const rows=fs.readFileSync(path.join(logos.root,'All-Clubs.csv'),'utf8').split(/\r?\n/).map(x=>x.split(','));
 const map=logos.collect([]);
 for(const [name,e] of Object.entries(art)){
   assert(!['OCE','APAC'].includes(e.region));
   assert(!e.legacy);assert(rows.some(([r,n])=>n===name&&r===e.region),name);
   assert(map[name]?.image,name);
 }
 for(const [region,name] of rows)if(['OCE','APAC'].includes(region))assert(!map[name],name);
 assert(map['Nokar Esports']&&!map['Nokar Esports [OCE]']);
 assert(map['Gentle Mates [na-387]']&&!map['Gentle Mates']);
 const w=JSON.parse(fs.readFileSync(path.join(logos.root,'Kickoff-2027-Full.rlworld')));
 assert(!w.teams['Nokar Esports [OCE]']&&w.teams['Nokar Esports']);
});
test('White True Neutral crest resolves from SAM for the match overlay',()=>{
 const name='True Neutral';
 const team=logos.entries.find(t=>t.id==='sam-02');
 assert.equal(team.name,name);
 assert.equal(art[name].region,'SAM');
 const item=logos.collect([{id:'sam',teams:[{name,kickoffId:team.id}]}])[name];
 assert.equal(item.image,logos.picture(fs.readFileSync(path.join(logos.root,'Club-Art','sam-02.png'))));
 assert.equal(item.custom,true);
});
