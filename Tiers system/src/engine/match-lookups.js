'use strict';
// During a single synchronous advance, predict the next ID using recent rosters.
// No copies of player records. Never change array order or cache calculated stats.
const {simple}=require('./roster-lookups');
function begin(s){
 const a=s?.players;
 if(!Array.isArray(a)||a.length<120||!Array.isArray(s.teams)||a.find!==Array.prototype.find||
    Object.hasOwn(a,'find')||!Object.isExtensible(a))return;
 const size=a.length,at=new Map(),group=new Map(),recent=new Int32Array(24);
 let n=0,last=-1,previous;
 for(let i=0;i<size;i++){
  const p=a[i];
  if(!p||!Number.isSafeInteger(p.id)||at.has(p.id))return;
  at.set(p.id,i);
 }
 for(const t of s.teams){
  const ids=t?.playerIds;
  if(!Array.isArray(ids)||ids.length>12)continue;
  for(const id of ids)group.set(id,ids);
 }
 const native=a.find,stats={hits:0,scans:0,other:0};
 function push(i){
  if(i===undefined||i===last)return;
  recent[n++%24]=i;
 }
 function remember(p,i){
  last=i;
  const ids=group.get(p.id);
  if(ids&&ids!==previous){
   previous=ids;
   for(const id of ids)push(at.get(id));
  }
  recent[n++%24]=i;
 }
 function fastFind(fn){
  if(this!==a||a.length!==size||!simple(fn)){
   stats.other++;return native.apply(this,arguments);
  }
  // Strict equality against one ID can match only one player. The original
  // predicate tests live entries, even if a roster or the player order changed.
  const limit=Math.max(0,n-24);
  for(let j=n-1;j>=limit;j--){
   const i=recent[j%24],p=a[i];
   if(p&&fn(p)){
    if(j<n-12)remember(p,i);
    stats.hits++;return p;
   }
  }
  // Sequential team scans frequently move to the next player in database order.
  for(let i=last+1;i<size&&i<=last+5;i++){
   const p=a[i];
   if(p&&fn(p)){remember(p,i);stats.hits++;return p;}
  }
  stats.scans++;
  const p=native.apply(this,arguments);
  if(p){
   const i=at.get(p.id);
   if(a[i]===p)remember(p,i);
  }
  return p;
 }
 Object.defineProperty(a,'find',{value:fastFind,configurable:true,writable:true});
 return {stats,close(){if(a.find===fastFind)Reflect.deleteProperty(a,'find')}};
}
module.exports={begin};
