const test=require('node:test'),assert=require('node:assert/strict');
const seed=require('../src/engine/depth-seeds'),ct=require('../src/engine/ct-engine');
const ev={seed:seed=>({seed}),winnerOf:from=>({from,take:'winner'}),loserOf:from=>({from,take:'loser'})};
const regional=['eu','na','eu','mena','na','eu','sam','mena','na','eu','oce','ssa','apac'];
function draw(n,entries=new Map()){
 const field=Array.from({length:n},(_,i)=>i);
 const m=new Map(field.map(i=>[i,{t:{region:regional[i]||'eu'}}]));
 return seed(field,m,entries,true,true);
}
test('APAC1 at overall 13 starts in R1, EU3 at overall 6 gets a bye',()=>{
 const d=draw(24);
 assert.equal(d.labels[12],'APAC1');assert.equal(d.labels[5],'EU3');
 assert.deepEqual(d.field,Array.from({length:24},(_,i)=>i));
});
test('qualifier stays below direct entrants in its region',()=>{
 const d=draw(24,new Map([[0,{qualifier:true,priority:1}]]));
 assert.equal(d.field.at(-1),0);assert.equal(d.labels[2],'EU1');
});
test('byes go only to highest overall seeds in both elimination formats',()=>{
 for(const type of ['single','double'])for(const n of [12,16,20,24,28,32,48]){
  const d=draw(n),st=ct.buildStage(ev,{type,advance:1,bestOf:5},d.field);
  const byes=[],played=[];
  for(const s of st.slots.filter(s=>s.r===0)){
   const ids=[s.a.seed,s.b.seed].filter(i=>i<n);
   (ids.length===1?byes:played).push(...ids);
  }
  const count=2**Math.ceil(Math.log2(n))-n;
  assert.deepEqual(byes.sort((a,b)=>a-b),d.field.slice(0,count));
  assert.deepEqual(played.sort((a,b)=>a-b),d.field.slice(count));
 }
});
test('published Kick-Off seeds override reversed ratings for this edition only',()=>{
 const drawLAN=require('../src/engine/kickoff-lan-draw');
 const event={name:'Kick Off',startDate:'2026-12-09',plan:[{type:'double'}]};
 const names=['Team Falcons','FUT Esports','Gentle Mates','Gen.G Mobil1 Racing','Team Vitality','Shopify Rebellion','All Gamers Global','Ninjas in Pyjamas','Spacestation Gaming','FURIA','Twisted Minds','Man City Esports','FaZe Clan','PWR','NRG','Wolves Esports','Pioneers','PCS Stride','Team Heretics','Team Vision','Karmine Corp','M80','Wildcard','Geekay Esports'];
 const regions='mena na eu na eu na eu eu na sam mena eu sam oce na apac ssa sam eu mena eu na oce eu_b'.split(' ');
 const byId=new Map(names.map((name,i)=>[i,{t:{name,region:regions[i]}}]));
 const entries=new Map([17,19,21,23].map(id=>[id,{qualifier:true}]));
 const field=[...byId.keys()].reverse();
 assert.deepEqual(drawLAN(event,field,byId,entries).field,[...byId.keys()]);
 assert.equal(drawLAN({...event,startDate:'2027-12-09'},field,byId,entries),null);
 byId.get(0).t.name='Replacement';
 assert.equal(drawLAN(event,field,byId,entries),null);
});
