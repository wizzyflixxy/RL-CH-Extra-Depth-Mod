'use strict';
const {begin}=require('../src/engine/match-lookups'),assert=require('node:assert/strict');
const teams=Array.from({length:1741},(_,i)=>({playerIds:[i,i+1741,i+3482]}));
const players=Array.from({length:5223},(_,id)=>({id,rating:40+id%60}));
const s={players,teams};
function read(id){return players.find(p=>p.id===id)}
function run(fast){
 const start=performance.now(),c=fast?begin(s):null;
 const goals=new Uint32Array(5223),scores=[];
 try{
  for(let i=0;i<512;i++){
   const a=teams[(i*71)%1741],b=teams[(i*131+40)%1741];
   const score=[0,0];
   for(let j=0;j<48;j++){
    const p=read(a.playerIds[j%3]),q=read(b.playerIds[(j+1)%3]);
    const side=Number((p.rating+j*11)%100<(q.rating+j*7)%100);
    score[side]++;goals[side?q.id:p.id]++;
   }
   scores.push(score);
  }
 }finally{c?.close()}
 return {time:performance.now()-start,goals,scores,stats:c?.stats};
}
const times=[[],[]];
for(let i=0;i<9;i++){
 const [b,a]=i%2?[run(true),run(false)].reverse():[run(false),run(true)];
 assert.deepEqual(a.goals,b.goals);assert.deepEqual(a.scores,b.scores);
 if(i===0)console.log(a.stats);
 if(i>=2){times[0].push(b.time);times[1].push(a.time)}
}
console.log('Synthetic 512 pairings, 49152 searches, 7 measured medians in ms (original, optimized)',times.map(t=>t.sort((a,b)=>a-b)[3]));
