'use strict';
// Each worker owns snapshots only. No career object, file edits or game APIs.
const {parentPort}=require('node:worker_threads');
const {simulateRegion}=require('./ux-ranked');
parentPort.on('message',({port,flag,date,batch,detail})=>{
  const done=new Int32Array(flag);
  try{
    const rows=batch.map(({region,players,ratings})=>{
      const state={currentDate:date,uxRanked:{version:3,players:ratings}};
      const {stats,errors}=simulateRegion(state,region,players,undefined,detail);
      return {region,players,ratings,stats,errors};
    });
    port.postMessage({rows});
  }catch(e){port.postMessage({error:e.message});}
  finally{Atomics.store(done,0,1);Atomics.notify(done,0);port.close();}
});
