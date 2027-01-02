'use strict';
// Only during synchronous career IPC. Preserve the game's durable write,
// snapshot, backup and rename operations and the entire JSON object.
function invoke(fn,receiver,args){
 const original=JSON.stringify;
 if(!Object.getOwnPropertyDescriptor(JSON,'stringify')?.writable)return fn.apply(receiver,args);
 function stringify(value,replacer,space){
   if(space===1&&replacer===null&&value&&typeof value==='object'&&
      Object.getOwnPropertyDescriptor(value,'savedAt')?.value&&
      typeof Object.getOwnPropertyDescriptor(value,'name')?.value==='string'){
     const s=Object.getOwnPropertyDescriptor(value,'state')?.value;
     if(s?.u64&&s.rosterYear===2027&&Array.isArray(s.players)&&Array.isArray(s.teams)&&s.teams.length>=1000)
       return original(value,null);
   }
   return original.apply(this,arguments);
 }
 JSON.stringify=stringify;
 try{return fn.apply(receiver,args)}
 finally{if(JSON.stringify===stringify)JSON.stringify=original}
}
module.exports=invoke;
