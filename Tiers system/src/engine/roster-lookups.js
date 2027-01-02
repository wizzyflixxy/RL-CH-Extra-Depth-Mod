'use strict';
// Only during synchronous post-advance snapshot work. Never retain a roster across requests.
let current;
const ident='[a-zA-Z_$][a-zA-Z0-9_$]*';
const arrow=new RegExp('^\\(?('+ident+')\\)?=>(?:\\{return)?(?:\\1(?:\\.id|\\[["\']id["\']\\])==='+ident+'|'+ident+'===\\1(?:\\.id|\\[["\']id["\']\\]))[;}]'+'*$');
// Cache syntax only. Never cache predicate results, closures or team data.
const syntax=new Map();
const simple=fn=>{
 if(typeof fn!=='function')return false;
 const s=Function.prototype.toString.call(fn);
 if(s.length>180||/async|\n|\r/.test(s))return false;
 if(syntax.has(s))return syntax.get(s);
 const ok=arrow.test(s.replace(/[ \t]/g,''));
 if(syntax.size>=64)syntax.clear();
 syntax.set(s,ok);
 return ok;
};
function begin(state,batch=false){
 if(!state||!Array.isArray(state.players)||state.players.length<120)return;
 const players=state.players,teams=state.teams;
 if(!Array.isArray(teams)||players.find!==Array.prototype.find||!Object.isExtensible(players)||Object.hasOwn(players,'find'))return;
 const indexes=new Map(),clubs=new Map();
 for(let i=0;i<players.length;i++){
  const p=players[i];if(!p||p.id==null||indexes.has(p.id))return;
  indexes.set(p.id,i);
 }
 for(const t of teams)if(t&&Array.isArray(t.playerIds))clubs.set(t.id,t);
 const ctx={state,players,indexes,clubs,size:players.length,calls:0,hits:0,misses:0,fast:0,active:null};
 const base=players.find;
 // Share one temporary function and descriptor, still installed only inside game calls.
 function lookup(fn,receiver){
  const ids=ctx.active;
  if(ids&&this===players&&players.length===ctx.size&&simple(fn)){
   for(let j=0;j<ids.length;j++){
    const pid=ids[j],i=indexes.get(pid);
    if(i===undefined||players[i]?.id!==pid)continue;
    if(fn.call(receiver,players[i],i,players)){
     if(ctx.direct)ctx.fast++;else ctx.hits++;
     return players[i];
    }
   }
  }
  if(ids)ctx.misses++;return base.apply(this,arguments);
 }
 ctx.descriptor={value:lookup,configurable:true,writable:true};
 // During the synchronous snapshot only. Inactive searches always use the native function.
 if(batch){
  try{Object.defineProperty(players,'find',ctx.descriptor);ctx.batch=true}catch{}
 }
 current=ctx;return ctx;
}
function end(ctx){
 if(ctx===current)current=undefined;
 if(ctx?.batch&&ctx.players.find===ctx.descriptor.value)Reflect.deleteProperty(ctx.players,'find');
 return ctx?' | roster calls '+ctx.calls+' | direct '+ctx.fast+' | squad hits '+ctx.hits+' | fallback '+ctx.misses:' | roster index off';
}
function install(engine){
 for(const name of ['squadPull','sponsorIncome','teamWages','playerById']){
  const original=engine[name];if(typeof original!=='function'||original.__circuitLookup)continue;
  const wrapped=function(state,id){
   const ctx=current;
   if(!ctx||ctx.state!==state||state.players!==ctx.players||ctx.players.length!==ctx.size)return original.apply(this,arguments);
   ctx.calls++;
   const a=ctx.players,club=typeof id==='object'?id:ctx.clubs.get(id);
   const ids=name==='playerById'?[id]:club?.playerIds;
   if(!Array.isArray(ids)||!ids.length||ids.length>32||ctx.active||(ctx.batch?a.find!==ctx.descriptor.value:(a.find!==Array.prototype.find||Object.hasOwn(a,'find')||!Object.isExtensible(a))))return original.apply(this,arguments);
   if(!ctx.batch)try{Object.defineProperty(a,'find',ctx.descriptor)}
   catch{return original.apply(this,arguments)}
   ctx.active=ids;ctx.direct=name==='playerById';
   try{return original.apply(this,arguments)}
   finally{ctx.active=null;if(!ctx.batch&&a.find===ctx.descriptor.value)delete a.find}
  };
  wrapped.__circuitLookup=true;
  engine[name]=wrapped;
 }
}
module.exports={begin,end,install,simple};
