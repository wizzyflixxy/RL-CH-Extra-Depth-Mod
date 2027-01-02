(function(){
 'use strict';
 if(window.__circuitPace||window.__standardPace||typeof window.setTimeout!=='function')return;
 const native=window.setTimeout,seen=new Map(),pending=[];
 let running=false,lastTrigger=0,lastRequest=0,epoch=0,day=0;
 function stop(){running=false;pending.length=0;epoch++}
 function trigger(){lastTrigger=Date.now();day++}
 document.addEventListener('click',e=>{
   stop();
   if(/advance|next.?day/i.test(e.target?.closest?.('[data-action]')?.dataset.action||'')){
    running=true;lastRequest=0;trigger();
   }
 },true);
 document.addEventListener('keydown',stop,true);
 document.addEventListener('visibilitychange',stop,true);
 window.__circuitPace={
   render(){
    if(running&&lastRequest&&Date.now()-lastRequest<30000)trigger();
   },
   request(t){
    if(!running||!Number.isSafeInteger(t)||t<lastTrigger||t<=lastRequest)return;
    lastRequest=t;
    const matches=pending.filter(p=>p.epoch===epoch&&t>=p.at&&t-p.at<=35);
    pending.length=0;
    if(matches.length!==1)return;
    const p=matches[0];
    const prior=seen.get(p.key);
    if(prior?.day===p.day)return;
    if(seen.size>=24&&!prior)seen.clear();
    seen.set(p.key,{day:p.day,count:(prior?.count||0)+1});
    console.info('CircuitTime PaceMatch '+p.at+' '+(t-p.at));
   }
 };
 window.setTimeout=function(fn,delay,...args){
  if(!running||typeof fn!=='function'||(delay!==1000&&delay!==2000)||Date.now()-lastTrigger>100||document.hidden)
    return native.apply(this,arguments);
  let key;
  try{
   const site=new Error().stack.split('\n')[2]?.trim();
   const source=Function.prototype.toString.call(fn);
   if(!site||source.length>24000)return native.apply(this,arguments);
   key=site+'|'+source;
  }catch{return native.apply(this,arguments)}
  const cycle=epoch,d=day,at=Date.now(),fast=(seen.get(key)?.count||0)>=2;
  return native.call(this,function(...values){
   const now=Date.now();
   if(running&&cycle===epoch&&day===d){
    pending.push({at:now,epoch,day:d,key});
    if(pending.length>12)pending.shift();
    console.info('CircuitTime '+(fast?'PaceShort':'PaceProbe')+' '+at+' '+Math.min(999999,Math.max(0,now-at)));
   }
   return Reflect.apply(fn,this,values);
<<<<<<< HEAD
  },fast?65:delay,...args);
=======
  },fast?220:delay,...args);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 };
})();
