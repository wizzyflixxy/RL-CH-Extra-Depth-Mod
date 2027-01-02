const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../src/engine/engine-focus');
const api={begin(i){i.hot='fake CPU sample'},end(){}};
test('focus captures two spikes and a comparison, then stops',async()=>{
 let text='';
 const f=create(api,s=>text=s);
 for(const ms of [3,1300,400,1500])f.finish(f.start(),ms,111,ms>3?1:0);
 assert.equal(f.start(),undefined);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(text.match(/fake CPU sample/g).length,3);assert.match(text,/Stopped 3/);
});
test('bounded sampling when no slow days and when unavailable',()=>{
 for(const a of [api,{begin(){},end(){}}]){
  const f=create(a,()=>{});
  for(let i=0;i<8;i++)f.finish(f.start(),401,100,1);
  assert.equal(f.start(),undefined);
 }
 assert.equal(create(api,()=>{},false).start(),undefined);
});
