'use strict';
const before=require('./roster-042e-baseline'),after=require('../src/engine/roster-lookups'),assert=require('node:assert/strict');
const players=[],teams=Array.from({length:1627},(_,id)=>{
 const playerIds=[];
 for(let i=0;i<(id%10===0?4:3);i++){
  playerIds.push(players.length);players.push({id:players.length,value:id+i});
 }
 return {id,playerIds};
});
const state={players,teams};
function query(s,t){let sum=0;for(const id of t.playerIds)sum+=s.players.find(p=>p.id===id).value;return sum}
function build(lib){
 const api={squadPull:query,sponsorIncome:query,teamWages:query};lib.install(api);
 return ()=>{
  const start=performance.now(),ctx=lib.begin(state,true);
  let result=0;
  try{
   for(let n=0;n<8;n++)for(const t of teams)result+=api.squadPull(state,t)+api.sponsorIncome(state,t)+api.teamWages(state,t);
  }finally{lib.end(ctx)}
  return [performance.now()-start,{result,hits:ctx.hits,calls:ctx.calls,misses:ctx.misses}];
 };
}
const a=build(before),b=build(after),times=[[],[]];
for(let i=0;i<15;i++){
 const pair=i%2?[a(),b()]:[b(),a()].reverse();
 assert.deepEqual(pair[0][1],pair[1][1]);
 if(i===0)console.log(pair[0][1]);
 if(i>=4)pair.forEach(([ms],j)=>times[j].push(ms));
}
console.log('11-run synthetic medians E vs F ms',times.map(t=>t.sort((a,b)=>a-b)[5]));
