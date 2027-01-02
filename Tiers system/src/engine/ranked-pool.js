'use strict';
const os=require('node:os'),path=require('node:path'),fs=require('node:fs');
const pool=[];
let disabled=false,previous='';
function report(msg){
  if(previous===msg)return;
  previous=msg;
  try{fs.writeFileSync(path.resolve(__dirname,'../../../Parallel-Status.txt'),new Date().toISOString()+'\r\n'+msg+'\r\n');}catch{}
}
function stop(){
  for(const w of pool.splice(0))w.terminate().catch(()=>{});
}
function disable(reason){
  disabled=true;stop();report('Single-thread regional fallback. '+reason);
}
function getWorker(wt,i){
  if(!pool[i]){
    const w=new wt.Worker(path.join(__dirname,'ranked-worker.js'),{execArgv:[]});
    w.on('error',e=>{if(pool.includes(w))disable(e.message);});
    w.on('exit',code=>{if(pool.includes(w))disable('Worker exited '+code);});
    w.unref();pool[i]=w;
  }
  return pool[i];
}
function snapshot(s,[region,players]){
  const ratings=Object.create(null);
  const copies=players.map(p=>{
    const {id,rating,ratingExact,age,potential,uxFitness}=p;
    const prev=s.uxRanked.players[id];
    if(prev)ratings[id]={...prev};
    return {id,rating,ratingExact,age,potential,uxFitness};
  });
  return {region,players:copies,ratings};
}
function submit(wt,i,s,group,detail){
  const w=getWorker(wt,i),{port1,port2}=new wt.MessageChannel();
  const flag=new SharedArrayBuffer(4),done=new Int32Array(flag);
  try{
    w.postMessage({detail,date:s.currentDate,batch:group.map(r=>snapshot(s,r)),flag,port:port2},[port2]);
    return {port:port1,done,group};
  }catch(e){port1.close();port2.close();throw e;}
}
function collect(wt,{port,done,group},deadline){
  // The host's advance() is synchronous. Wait only for work still in progress.
  while(!Atomics.load(done,0)){
    const left=deadline-Date.now();
    if(left<=0)throw Error('Worker timed out');
    Atomics.wait(done,0,0,left);
  }
  const msg=wt.receiveMessageOnPort(port)?.message;
  if(!msg?.rows || msg.rows.length!==group.length)throw Error(msg?.error||'Missing result');
  for(const [i,row] of msg.rows.entries()){
    const [key,original]=group[i];
    if(row.region!==key||row.players.length!==original.length||
       row.players.some((p,j)=>p.id!==original[j].id||!Number.isFinite(p.rating)))throw Error('Invalid regional result');
    for(const result of row.stats){
      if(result.players.length!==original.length)throw Error('Incomplete playlist');
      result.players.forEach((entry,j)=>{entry.player=original[j];});
    }
  }
  return msg.rows;
}
function run(s,regions,simulate,enabled,detail=true){
  const results=new Map();
  if(!enabled||disabled)return results;
  const capacity=os.availableParallelism?.()||os.cpus().length;
  const sorted=[...regions].sort((a,b)=>b[1].length-a[1].length);
  // One main simulation lane plus at most two workers, reserving a logical CPU.
  const large=sorted.filter(r=>r[1].length>=120).length;
  const lanes=sorted.length ? Math.ceil(sorted.reduce((sum,r)=>sum+r[1].length,0)/sorted[0][1].length) : 0;
<<<<<<< HEAD
  // A second independent worker can cover the smaller regions while the
  // two largest run. Avoid a new lane if it would handle only a handful of players.
  const rest=sorted.slice(2).reduce((sum,r)=>sum+r[1].length,0);
  const extra=capacity>=5&&rest>=400?2:1;
  const n=Math.min(2,capacity-2,large-1,Math.max(extra,lanes-1));
=======
  const n=Math.min(2,capacity-2,large-1,lanes-1);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  if(n<1){report('Single-thread regional mode. Small workload or limited CPU capacity.');return results;}
  const jobs=[];
  let rows,localRunning=false;
  try{
    const wt=require('node:worker_threads');
    const groups=Array.from({length:n},()=>[]),loads=groups.map(()=>0);
    for(const r of sorted.slice(1)){
      const i=loads.indexOf(Math.min(...loads));groups[i].push(r);loads[i]+=r[1].length;
    }
    for(let i=0;i<n;i++)jobs.push(submit(wt,i,s,groups[i],detail));
    const [key,players]=sorted[0];
    localRunning=true;
    results.set(key,simulate(s,key,players,undefined,detail));
    localRunning=false;
    const deadline=Date.now()+3500;
    rows=jobs.flatMap(j=>collect(wt,j,deadline));
  }catch(e){
    // The local region is already complete. The caller runs only uncommitted regions.
    disable(e.message);if(localRunning)throw e;return results;
  }finally{for(const j of jobs)j.port.close();}
  for(const row of rows){
    const originals=regions.get(row.region);
    row.players.forEach((p,i)=>{
      const target=originals[i];
      if(p.uxFitness!==undefined){
        target.rating=p.rating;
        if(p.ratingExact!==undefined)target.ratingExact=p.ratingExact;
        target.uxFitness=p.uxFitness;
      }
      if(row.ratings[p.id])Object.assign(s.uxRanked.players[p.id]||={},row.ratings[p.id]);
    });
    results.set(row.region,{stats:row.stats,errors:row.errors});
  }
  report('Parallel ranked active. '+n+' background worker(s) plus main thread. Full ranked targets.');
  return results;
}
module.exports={run,stop};
