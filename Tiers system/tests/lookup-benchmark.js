'use strict';
const lib=require('../src/engine/roster-lookups'),assert=require('node:assert/strict');
const teams=[],players=[];
for(let i=0;i<1613;i++){
 const t={id:i,playerIds:[]};teams.push(t);
 for(let j=0;j<3;j++){const id=players.length;t.playerIds.push(id);players.push({id,wage:id%400,rating:40+id%60})}
}
const s={players,teams};
function playerById(s,id){return s.players.find(p=>p.id===id)}
function squadPull(s,t){return t.playerIds.reduce((v,id)=>v+playerById(s,id).rating,0)}
function teamWages(s,t){return t.playerIds.reduce((v,id)=>v+playerById(s,id).wage,0)}
const raw={playerById,squadPull,teamWages},fast={...raw};lib.install(fast);
function run(api){
 const time=performance.now(),c=api===fast&&lib.begin(s);
 const out=teams.map(t=>[api.squadPull(s,t),api.teamWages(s,t),api.playerById(s,t.playerIds[0]).rating]);
 if(c)lib.end(c);
 return [performance.now()-time,out];
}
const a=[],b=[];
for(let i=0;i<9;i++){
 const pair=i%2?[run(fast),run(raw)].reverse():[run(raw),run(fast)];
 assert.deepEqual(pair[0][1],pair[1][1]);if(i>1){a.push(pair[0][0]);b.push(pair[1][0])}
}
console.log('Synthetic 1613 clubs, 4839 players, 7 runs after warmup, identical outputs, median ms:',...[a,b].map(v=>v.sort((x,y)=>x-y)[3].toFixed(2)));
