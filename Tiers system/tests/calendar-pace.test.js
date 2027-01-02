const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/../src/ui/calendar-pace.js','utf8');
function setup(){
 let now=50000;
 const timers=[],listeners={},document={addEventListener:(k,v)=>listeners[k]=v};
 const window={setTimeout(fn,delay,...args){timers.push({fn,delay,args});return timers.length}};
 vm.runInNewContext(code,{document,window,Date:{now:()=>now},console:{info(){}}});
 function schedule(delay=1000){
  const id=window.setTimeout((n)=>n+1,delay,14);
  const t=timers[id-1];return {delay:t.delay,fire(){now+=t.delay;return t.fn(...t.args)}}
 }
 return {listeners,window,schedule,click:()=>listeners.click({target:{closest:()=>({dataset:{action:'advance'}})}}),ack:(offset=1)=>{now+=offset;window.__circuitPace.request(now);window.__circuitPace.render()}};
}
test('two confirmed dates required, native callback arguments preserved',()=>{
 const x=setup();x.click();
<<<<<<< HEAD
 for(const ms of [2000,1000,65,65]){
=======
 for(const ms of [2000,1000,220,220]){
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   const t=x.schedule(ms===2000?2000:1000);assert.equal(t.delay,ms);assert.equal(t.fire(),15);x.ack();
 }
 assert.equal(x.schedule(500).delay,500);
 x.listeners.keydown();assert.equal(x.schedule().delay,1000);
});
test('unmatched and late timers keep original pace',()=>{
 const x=setup();x.click();
 for(let i=0;i<5;i++){const t=x.schedule();assert.equal(t.delay,1000);t.fire();x.ack(100)}
});
test('a different callback and visibility change keep standard delays',()=>{
 const x=setup();x.click();
 for(let i=0;i<2;i++){x.schedule().fire();x.ack()}
 let count=0;
 x.window.setTimeout(()=>count++,1000);
 assert.equal(count,0);
 x.listeners.visibilitychange();assert.equal(x.schedule().delay,1000);
});
test('advance handler sends time only to the bridged window, no extra advance',()=>{
 const {monitor}=require('../src/engine/calendar-trace');
 const calls=[];let n=0;
 const advance=monitor(()=>++n,'Advance request',()=>{});
 const sender={__timeBridge:true,executeJavaScript(s){calls.push(s);return Promise.resolve()}};
 assert.equal(advance({sender}),1);
 assert.match(calls[0],/^window\.__circuitPace\?\.request\(\d+\)$/);
 assert.equal(n,1);
});
