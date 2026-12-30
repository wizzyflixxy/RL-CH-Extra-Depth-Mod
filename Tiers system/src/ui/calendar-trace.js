(function(){
 if(window.__calendarTime)return;
 window.__calendarTime=true;
 const log=(kind,t,end=Date.now())=>{try{console.info('CircuitTime '+kind+' '+Math.round(t)+' '+Math.max(0,Math.round(end-t)))}catch{}};
 log('Ready',Date.now());
 document.addEventListener('click',e=>{
   const action=e.target.closest?.('[data-action]')?.dataset.action;
   if(action&&/advance|next.?day/i.test(action))log('AdvanceClick',Date.now());
 },true);
 if(typeof render==='function'){
  const original=render;
  let previous,inside=false;
  render=function(){
   if(inside)return original.apply(this,arguments);
   const t=Date.now();inside=true;
   try{return original.apply(this,arguments)}
   finally{
    inside=false;
    try{
     const end=Date.now(),date=typeof C==='function'?C()?.currentDate:null;
     if(date&&(date!==previous||end-t>50)){
      if(date!==previous)window.__circuitPace?.render();
      previous=date;log('Render',t,end);
      requestAnimationFrame(()=>requestAnimationFrame(()=>log('Frame',end)));
     }
    }catch{}
   }
  };
 }
 try{
  new PerformanceObserver(list=>{
   for(const e of list.getEntries())if(e.duration>=100){
    const t=performance.timeOrigin+e.startTime;log('LongTask',t,t+e.duration);
   }
  }).observe({entryTypes:['longtask']});
 }catch{}
 // Report only durations. Script URLs, arguments and page content stay private.
 try{
  if(PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')){
   log('FrameDetailReady',Date.now());
   new PerformanceObserver(list=>{
    for(const f of list.getEntries()){
     if(f.duration<100)continue;
     const t=performance.timeOrigin+f.startTime;
     const scripts=(f.scripts||[]).reduce((n,s)=>n+(s.duration||0),0);
     log('LongFrame',t,t+f.duration);
     log('ReportedScripts',t,t+scripts);
     if(f.styleAndLayoutStart>0){
      const offset=f.styleAndLayoutStart-f.startTime;
      if(offset>=0&&offset<=f.duration)log('LayoutToFrameEnd',t+offset,t+f.duration);
     }
    }
   }).observe({type:'long-animation-frame'});
  }
 }catch{}
})();
