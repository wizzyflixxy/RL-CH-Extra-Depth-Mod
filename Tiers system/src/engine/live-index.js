'use strict';
// Each array owns a weakly held index of offsets only. Always read live objects.
// On additions extend the index, on removals rebuild, and on a moved ID defer to the game.
const caches=new WeakMap();
function lookup(rows,id){
 if(!Array.isArray(rows)||rows.length<80||!Number.isSafeInteger(id))return;
 let c=caches.get(rows);
 if(!c||rows.length<c.length){
   c={length:0,offsets:new Map()};caches.set(rows,c);
 }
 for(;c.length<rows.length;c.length++){
   const k=rows[c.length]?.id;
   if(!c.offsets.has(k))c.offsets.set(k,c.length);
 }
 const i=c.offsets.get(id);
 if(i===undefined)return;
 const item=rows[i];
 if(item?.id===id)return item;
 caches.delete(rows);
}
module.exports=lookup;
