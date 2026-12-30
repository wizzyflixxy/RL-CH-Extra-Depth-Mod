const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {monitor}=require('../src/engine/calendar-trace');
test('timed handlers preserve receiver, promise identity, failures and return values',async()=>{
 const log=[],measure=fn=>monitor(fn,'Advance request',(...x)=>log.push(x));
 assert.equal(measure(function(a){return this.x+a}).call({x:1},2),3);
 const promise=Promise.resolve(22);assert.equal(measure(()=>promise)(),promise);await promise;
 assert.throws(measure(()=>{throw Error('check')}),/check/);
 await assert.rejects(measure(async()=>{throw Error('async')})(),/async/);
 assert.equal(log.length,4);
});
test('date renders are timed once without exposing the save',()=>{
 const messages=[],ctx={window:{},document:{addEventListener(){}},console:{info:s=>messages.push(s)},C:()=>({currentDate:'secret'}),render:x=>x,requestAnimationFrame:f=>f()};
 const code=fs.readFileSync(__dirname+'/../src/ui/calendar-trace.js','utf8');
 vm.runInNewContext(code,ctx);vm.runInNewContext(code,ctx);
 assert.equal(ctx.render(123),123);ctx.render(1);
 assert.deepEqual(messages.map(x=>x.split(' ')[1]),['Ready','Render','Frame']);
 assert.ok(!messages.join('').includes('secret'));
});
test('profile summary excludes full source paths and raw arguments',()=>{
 const {summary}=require('../src/engine/post-engine');
 const s=summary({nodes:[{id:1,callFrame:{url:'C:\\private\\game.js',lineNumber:3,functionName:'calculate'},children:[2]},{id:2,callFrame:{url:'file:///private/league.js',lineNumber:7,functionName:'stats'}}],samples:[2,2,2,1]});
 assert.match(s,/75% league.js:8 stats via game.js:4 calculate/);assert.ok(!s.includes('private'));
});
test('both Electron console formats are accepted by the timing bridge',()=>{
 const file=fs.readFileSync(__dirname+'/../src/engine/calendar-trace.js','utf8');
 const lines=[],wc=new (require('events').EventEmitter)();
 const bridge=vm.runInNewContext('('+file.slice(file.indexOf('function bridge'),file.indexOf('module.exports'))+')',{record:k=>lines.push(k)});
 bridge(wc);bridge(wc);
 wc.emit('console-message',{},1,'CircuitTime Ready '+Date.now()+' 0');
 wc.emit('console-message',{message:'CircuitTime Frame '+Date.now()+' 10'});
 assert.deepEqual(lines,['Ready','Frame']);
});
test('frame detail counts only script time and layout tail, no script names or URLs',()=>{
 const messages=[],callbacks={};
 class Observer{
  static supportedEntryTypes=['long-animation-frame'];
  constructor(fn){this.fn=fn}
  observe(o){callbacks[o.type]=this.fn}
 }
 const ctx={window:{},document:{addEventListener(){}},console:{info:s=>messages.push(s)},PerformanceObserver:Observer,performance:{timeOrigin:1000000000000}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../src/ui/calendar-trace.js','utf8'),ctx);
 callbacks['long-animation-frame']({getEntries:()=>[{duration:510,startTime:100,styleAndLayoutStart:600,scripts:[{duration:20,sourceURL:'private'},{duration:15}]}]});
 assert.ok(messages.includes('CircuitTime ReportedScripts 1000000000100 35'));
 assert.ok(messages.includes('CircuitTime LayoutToFrameEnd 1000000000600 10'));
 assert.ok(!messages.join('').includes('private'));
});
