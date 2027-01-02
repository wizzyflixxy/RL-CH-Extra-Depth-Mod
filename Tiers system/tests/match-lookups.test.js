const test=require('node:test'),assert=require('node:assert/strict'),{begin}=require('../src/engine/match-lookups');
function state(){
 return {players:Array.from({length:600},(_,id)=>({id,rating:40+id%60})),
 teams:Array.from({length:200},(_,i)=>({playerIds:[i,i+200,i+400]}))};
}
function get(a,id){return a.find(p=>p.id===id)}
test('find remains exact for repeated, absent, moved and newly added players',()=>{
 const s=state(),a=s.players,c=begin(s);
 for(let i=0;i<2000;i++){
  const id=(i*17)%650;
  if(i===900)a.reverse();
  if(i===1500)a.push({id:600});
  assert.equal(get(a,id),Array.prototype.find.call(a,p=>p.id===id));
 }
 assert.ok(c.stats.scans>0);c.close();assert.ok(!Object.hasOwn(a,'find'));
});
test('non-ID predicates keep order, receiver, side effects and errors',()=>{
 const s=state(),a=s.players,c=begin(s);get(a,408);
 const order=[];const target={n:3};
 assert.equal(a.find(function(p,i,list){order.push(i);return this.n===i&&list===a},target),a[3]);
 assert.deepEqual(order,[0,1,2,3]);assert.throws(()=>a.find(()=>{throw Error('test')}),/test/);
 assert.equal(a.find(p=>p.id===408||p.id===0),a[0]);c.close();
});
test('live player updates and changed teams are respected, no saved methods',()=>{
 const s=state(),c=begin(s);get(s.players,17);
 s.players[217].rating=99;s.teams[17].playerIds[1]=248;
 assert.equal(get(s.players,217).rating,99);
 assert.equal(get(s.players,248),s.players[248]);
 assert.deepEqual(structuredClone(s),JSON.parse(JSON.stringify(s)));
 c.close();assert.equal(s.players.find,Array.prototype.find);
});
test('duplicate IDs, custom find methods and frozen lists retain standard behavior',()=>{
 const s=state();s.players[0].id=1;assert.equal(begin(s),undefined);
 s.players[0].id=0;s.players.find=()=>42;assert.equal(begin(s),undefined);
 delete s.players.find;Object.freeze(s.players);assert.equal(begin(s),undefined);
});
test('simulated matches preserve player identities, scores and total goals',()=>{
 const s=state();
 function run(){
  const goals=Array(600).fill(0),scores=[];
  for(let i=0;i<120;i++){
   const sides=[s.teams[i],s.teams[199-i]],score=[0,0];
   for(let j=0;j<20;j++){
    const p=sides.map(t=>get(s.players,t.playerIds[j%3]));
    const win=Number(p[1].rating>p[0].rating);goals[p[win].id]++;score[win]++;
   }
   scores.push(score);
  }
  return {goals,scores};
 }
 const before=run(),c=begin(s);assert.deepEqual(run(),before);
 assert.ok(c.stats.hits>4000);c.close();
});
