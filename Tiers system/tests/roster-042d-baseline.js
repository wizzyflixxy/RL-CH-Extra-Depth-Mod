'use strict';
// Only during synchronous post-advance snapshot work. Never retain a roster across requests.
let current;
const ident='[a-zA-Z_$][a-zA-Z0-9_$]*';
const arrow=new RegExp('^\\(?('+ident+')\\)?=>(?:\\{return)?(?:\\1(?:\\.id|\\[["\']id["\']\\])==='+ident+'|'+ident+'===\\1(?:\\.id|\\[["\']id["\']\\]))[;}]'+'*$');
const simple=fn=>{
 if(typeof fn!=='function')return false;
 const s=Function.prototype.toString.call(fn);
 if(s.length>180||/async|\n|\r/.test(s))return false;
 return arrow.test(s.replace(/[ \t]/g,''));
};
function begin(state){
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
 current=ctx;return ctx;
}
function end(ctx){
 if(ctx===current)current=undefined;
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
   if(!Array.isArray(ids)||!ids.length||ids.length>32||ctx.active||a.find!==Array.prototype.find||Object.hasOwn(a,'find')||!Object.isExtensible(a))return original.apply(this,arguments);
   const base=a.find;
   // Use the game's own predicate. Only a strict, simple ID equality on unique IDs
   // can be resolved out of order. Unrecognized queries take the ordinary path.
   function lookup(fn,receiver){
    if(this===a&&a.length===ctx.size&&simple(fn)){
     for(const pid of ids){
      const i=ctx.indexes.get(pid);
      if(i===undefined||a[i]?.id!==pid)continue;
      if(fn.call(receiver,a[i],i,a)){
       if(name==='playerById')ctx.fast++;else ctx.hits++;
       return a[i];
      }
     }
    }
    ctx.misses++;return base.apply(this,arguments);
   }
   try{Object.defineProperty(a,'find',{value:lookup,configurable:true,writable:true})}
   catch{return original.apply(this,arguments)}
   ctx.active=true;
   try{return original.apply(this,arguments)}
   finally{ctx.active=false;if(a.find===lookup)delete a.find}
  };
  wrapped.__circuitLookup=true;
  engine[name]=wrapped;
 }
}
module.exports={begin,end,install,simple};
