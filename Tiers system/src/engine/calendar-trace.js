'use strict';
// Relative timestamps only. Never log channel names, arguments, file paths or state.
const fs=require('node:fs'),path=require('node:path');
const outfile=path.resolve(__dirname,'../../../Calendar-Timing.txt');
const sampler=require('./post-engine');
const lookup=require('./roster-lookups');
const profile=fs.existsSync(path.resolve(__dirname,'../../../Profile-On.txt'));
const enabled=!fs.existsSync(path.resolve(__dirname,'../../../Standard-Lookups.txt'));
let scope;
const start=Date.now(),rows=[];
let timer,writing=false,dirty=false,previous;
const header='CIRCUIT 04.6 STUDIO | milliseconds since launch | overlapping intervals, do not add\r\nStart .. End | duration | activity\r\n';
function flush(){
 timer=null;
 if(writing||!dirty)return;
 writing=true;dirty=false;
 fs.writeFile(outfile,header+rows.slice().sort((a,b)=>a.t-b.t).map(r=>r.text).join('\r\n')+'\r\n',()=>{
   writing=false;if(dirty&&!timer)timer=setTimeout(flush,250);
 });
}
function record(kind,t,end=Date.now(),note=''){
 try{
  rows.push({t,text:(t-start)+' .. '+(end-start)+' | '+(end-t)+' | '+kind+note});
  if(rows.length>150)rows.shift();
  dirty=true;if(!timer&&!writing)timer=setTimeout(flush,300);
 }catch{}
}
function engine(t,ms,ranked,days,state){
 const note=' | ranked '+Math.round(ranked)+' | days '+days+(previous==null?'':' | gap since last engine end '+(t-previous));
 previous=t+Math.round(ms);record('Engine',t,previous,note);
 if(scope&&!scope.wall){
  scope.wall=Date.now();scope.cpu=process.cpuUsage();
  if(profile)sampler.begin(scope,days);
<<<<<<< HEAD
  if(enabled&&scope.advance&&!globalThis.__crLiveId)scope.lookup=lookup.begin(state,true);
=======
  if(enabled&&scope.advance)scope.lookup=lookup.begin(state,true);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 }
}
function monitor(fn,kind,log=record){
 return function(){
  const t=Date.now(),outer=scope,ctx={advance:kind==="Advance request"};
  if(ctx.advance){
   try{
    const wc=arguments[0]?.sender;
    if(wc?.__timeBridge)wc.executeJavaScript('window.__circuitPace?.request('+t+')').catch(()=>{});
   }catch{}
  }
  scope=ctx;
  function finish(){
    try{
      const end=Date.now();
      if(ctx.wall){
        const cpu=process.cpuUsage(ctx.cpu);
        sampler.end(ctx);
        log('After engine',ctx.wall,end,ctx.stats+' | process CPU ms '+Math.round((cpu.user+cpu.system)/1000)+' | synchronous ms '+Math.max(0,(ctx.syncEnd||end)-ctx.wall));
        if(ctx.hot||ctx.error)log('Samples',ctx.wall,end,' | '+(ctx.hot||'unavailable'));
      }
      if(kind!=='Other request'||end-t>=100)log(kind,t,end);
    }catch{}
  }
  let result;
<<<<<<< HEAD
  try{try{result=require('./compact-save')(fn,this,arguments)}
=======
  try{try{result=fn.apply(this,arguments)}
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
       finally{ctx.stats=lookup.end(ctx.lookup);ctx.lookup=null}}
  catch(err){finish();throw err}
  finally{ctx.syncEnd=Date.now();scope=outer}
  if(result instanceof Promise)result.then(finish,finish);
  else finish();
  return result;
 };
}
function install(ipc){
 const map=ipc?._invokeHandlers;
 if(!map||map.__circuitTrace)return;
 map.__circuitTrace=true;
 for(const [key,fn] of map){
  if(typeof fn!=='function')continue;
  const kind=/advance|next.?day|sim.?day/i.test(key)?'Advance request':/save/i.test(key)?'Save request':'Other request';
  map.set(key,monitor(fn,kind));
 }
 record('Request timing enabled',Date.now());
}
function bridge(wc){
 if(wc.__timeBridge)return;wc.__timeBridge=true;
 wc.on('console-message',(ev,m,legacy)=>{
  const hit=/^CircuitTime (Ready|Render|Frame|LongTask|AdvanceClick|PaceShort|PaceProbe|PaceMatch|FrameDetailReady|LongFrame|ReportedScripts|LayoutToFrameEnd) (\d{13}) (\d{1,6})$/.exec(ev?.message||m?.message||legacy||m);
  if(hit&&Math.abs(Date.now()-Number(hit[2]))<600000)record(hit[1],+hit[2],+hit[2]+Number(hit[3]));
 });
}
module.exports={install,bridge,engine,monitor};
