'use strict';
// Run with node tests/parallel.test.js, in the default parallel build.
const assert=require('node:assert/strict');
const path=require('node:path');
const R=require('../src/engine/ux-ranked'),pool=require('../src/engine/ranked-pool');
const wt=require('node:worker_threads'),os=require('node:os');
const {performance}=require('node:perf_hooks');
const initial={startDate:'2027-01-01',currentDate:'2027-01-01',players:[],teams:[],userTeamId:0};
for(const [region,count] of Object.entries({eu:929,na:519,sam:64,mena:64,ssa:37,oce:64,apac:64})){
  for(let i=0;i<count;i++){
    const teamId=initial.teams.length,playerIds=[];
    initial.teams.push({id:teamId,region:i>=32?region+'_b':region,playerIds});
    for(let n=0;n<3;n++){
      const id=initial.players.length;playerIds.push(id);
      initial.players.push({id,teamId,name:'P'+id,age:18+id%13,potential:70+id%19,rating:50+id%30,ratingExact:50+id%30+0.1});
    }
  }
}
function day(s,d){
 s.currentDate='2027-01-'+String(d).padStart(2,'0');
 const t=performance.now();R.daily(s);
 return performance.now()-t;
}
const cpu=os.availableParallelism, a=structuredClone(initial),b=structuredClone(initial);
let para=0,serial=0;
function run(s,i,n){
 os.availableParallelism=()=>n;
 return day(s,i);
}
for(let i=1;i<=7;i++){
 const prev=para,old=serial;
 if(i%2){para+=run(a,i,6);serial+=run(b,i,2);}
 else{serial+=run(b,i,2);para+=run(a,i,6);}
 console.log(i,Math.round(para-prev),Math.round(serial-old)); assert.deepEqual(a,b);
}
console.log('7 days, 1741 clubs, 5223 players. Parallel',Math.round(para),'ms, serial regional',Math.round(serial),'ms');
const c=structuredClone(initial),d=structuredClone(initial);
os.availableParallelism=()=>3;
const stats=R.worldDaily(c);
assert(stats.length===21);
for(const row of stats)for(const x of row.players)assert.equal(x.player,c.players[x.player.id]);
os.availableParallelism=()=>2;
assert.deepEqual(stats,R.worldDaily(d));assert.deepEqual(c,d);
const receive=wt.receiveMessageOnPort;
let forced=false;
os.availableParallelism=()=>6;
wt.receiveMessageOnPort=()=>{forced=true;return {message:{error:'Simulated worker failure'}};};
try{day(a,8);}finally{wt.receiveMessageOnPort=receive;}
assert(forced,'Worker was unavailable before forced failure');day(b,8);
assert.deepEqual(a,b);assert.equal(a.uxRanked.worldDay,a.currentDate);
os.availableParallelism=cpu;pool.stop();
console.log('Identical daily states, player references and mid-day fallback verified.');
