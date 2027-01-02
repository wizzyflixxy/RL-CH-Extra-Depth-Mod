'use strict';
// Local CPU sampling, no listener, no raw profiles written. Only named source locations.
const path=require('node:path');
let active=null,dayCount=0,emptyCount=0;
function summary(profile){
 const nodes=new Map(profile.nodes.map(n=>[n.id,n])),parents=new Map(),totals=new Map();
 for(const n of nodes.values())for(const c of n.children||[])parents.set(c,n);
 function label(n){
  const f=n.callFrame,name=f.functionName||'anonymous';
  if(['(idle)','(garbage collector)','(program)'].includes(name))return name;
  const file=path.basename(f.url.replaceAll('\\','/'));
  const base=/^[\w.-]+\.(?:c?js|mjs)$/.test(file)?file:'runtime';
  return base+':'+(f.lineNumber+1)+' '+(/^[\w.$ ]{1,55}$/.test(name)?name:'anonymous');
 }
 for(const id of profile.samples||[]){
  const n=nodes.get(id);if(!n)continue;
  const p=parents.get(id);
  const k=label(n)+(p&&p.callFrame.url?' via '+label(p):'');
  totals.set(k,1+(totals.get(k)||0));
 }
 return [...totals].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>Math.round(100*v/profile.samples.length)+'% '+k).join(' / ');
}
function begin(ctx,days,inside=false){
 if(!ctx||active||!inside&&(days?dayCount>=3:emptyCount>=1))return;
 if(!inside){if(days)dayCount++;else emptyCount++;}
 try{
  const session=new (require('node:inspector').Session)();
  session.connect();active={ctx,session};
  session.post('Profiler.enable');
  session.post('Profiler.setSamplingInterval',{interval:2500});
  session.post('Profiler.start',err=>{if(err)ctx.error=true});
  ctx.timer=setTimeout(()=>end(ctx),12000);ctx.timer.unref();
 }catch{ctx.error=true;end(ctx)}
}
function end(ctx){
 if(!active||active.ctx!==ctx)return;
 const {session}=active;active=null;clearTimeout(ctx.timer);
 const close=()=>{try{session.disconnect()}catch{}};
 try{
  session.post('Profiler.stop',(err,data)=>{
   try{ctx.hot=err?'unavailable':summary(data.profile)}catch{ctx.error=true}finally{close()}
  });
 }catch{ctx.error=true;close()}
}
module.exports={begin,end,summary};
