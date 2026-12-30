'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const lib=require('../src/engine/roster-lookups');
const state=()=>({players:Array.from({length:300},(_,id)=>({id,wage:id})),teams:[{id:2,playerIds:[201,77,260]}]});
const playerById=(s,id)=>s.players.find(p=>p.id===id);
const engine=()=>({playerById,squadPull(s,t){return t.playerIds.map(id=>playerById(s,id))},
 sponsorIncome(s,id){return s.players.find(p=>p.wage>=id)},
 teamWages(s,t){return t.playerIds.reduce((v,id)=>v+playerById(s,id).wage,0)}});
test('index uses original calculations, no state changes, ends after snapshot',()=>{
 const s=state(),before=JSON.stringify(s),e=engine(),t=s.teams[0];lib.install(e);
 const c=lib.begin(s);
 assert.equal(e.playerById(s,290),s.players[290]);assert.equal(e.playerById(s,400),undefined);
 assert.equal(e.teamWages(s,t),538);assert.deepEqual(e.squadPull(s,t),engine().squadPull(s,t));
 assert.equal(e.sponsorIncome(s,5),s.players[5]);assert.equal(c.fast,1);assert.equal(c.hits,6);
 assert.equal(Object.hasOwn(s.players,'find'),false);assert.equal(JSON.stringify(s),before);
 lib.end(c);s.players.reverse();assert.equal(e.playerById(s,290).id,290);assert.equal(c.fast,1);
});
test('duplicate IDs, exceptions, custom searches and changed order fall back safely',()=>{
 const s=state(),e=engine();e.teamWages=()=>{throw Error('test')};lib.install(e);
 s.players[299].id=0;assert.equal(lib.begin(s),undefined);s.players[299].id=299;
 const c=lib.begin(s);s.players.reverse();assert.equal(e.playerById(s,99).id,99);
 assert.throws(()=>e.teamWages(s,2),/test/);assert.equal(Object.hasOwn(s.players,'find'),false);lib.end(c);
 assert.equal(lib.simple(p=>p.id===id||p.wage>0),false);assert.equal(lib.simple(p=>p.id==id),false);
});
test('same predicate syntax on different teams and after transfers uses fresh IDs',()=>{
 const s=state(),e=engine(),t=s.teams[0];lib.install(e);
 for(let i=0;i<5;i++){
   const c=lib.begin(s);
   t.playerIds=[5+i,180+i,203+i];
   assert.deepEqual(e.squadPull(s,t),t.playerIds.map(id=>s.players[id]));
   assert.equal(c.hits,3);lib.end(c);
 }
});
test('batch index preserves unrelated searches, cloning, save JSON and cleanup after throw',()=>{
 const s=state(),before=JSON.stringify(s),e=engine();
 e.teamWages=()=>{throw Error('interrupted')};lib.install(e);
 const c=lib.begin(s,true);
 try{
  assert.equal(c.batch,true);
  assert.deepEqual(e.squadPull(s,s.teams[0]).map(p=>p.id),[201,77,260]);
  assert.throws(()=>e.teamWages(s,2),/interrupted/);
  assert.equal(s.players.find((p,i)=>i===73),s.players[73]);
  assert.equal(c.hits,3);assert.equal(c.misses,0);
  assert.equal(JSON.stringify(structuredClone(s)),before);
  assert.equal(JSON.stringify(s),before);
 }finally{lib.end(c)}
 assert.equal(Object.hasOwn(s.players,'find'),false);
});
