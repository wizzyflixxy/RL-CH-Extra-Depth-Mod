const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {layout}=require('../src/injector/arena');
const f={clubs:[{name:'Home',players:['A','B']},{name:'Away',players:['C']}],id:1,fixture:[1,10,20,''],leftHome:true,title:'FINAL',bo:5,wins:[0,0]};
const players=['A','B','C'].map((Name,i)=>({Name,TeamNum:i===2?1:0,Boost:25}));
const data=(a,b,t,ot=false)=>({Players:players,Game:{TimeSeconds:t,bOvertime:ot,bBallInPlay:true,Teams:[{TeamNum:0,Score:a},{TeamNum:1,Score:b}]}});
test('clock, event icons, speed, OT, clear and series rollover',()=>{
 const results=[],v=layout(f,x=>results.push(x));
 v.update('UpdateState',data(1,1,285),100);
 assert(v.frame(150).some(r=>r[6]==='4:45'&&r[3]===52&&r[0]+r[2]/2===960));
 v.update('UpdateState',data(1,1,76,true),200);
 assert(v.frame(210).some(r=>r[6]==='+1:16'&&r[3]===52&&r[4]===0xff4256));
 v.update('GoalScored',{GoalSpeed:123,Scorer:players[0],Assister:players[1]},260);
 const icons=v.frame(430).map(x=>x[6]);assert(icons.includes('\x01CT49ASSIST'));assert(icons.includes('\x01CT49GOAL'));
 v.update('GoalReplayStart',{},500);
 assert(v.frame(820).some(r=>r[6].includes('123 KPH')));
 v.update('MatchEnded',{WinnerTeamNum:0},850);v.update('MatchEnded',{WinnerTeamNum:0},890);
 v.update('UpdateState',data(2,1,76,true),950);
 assert.deepEqual(v.frame(980),[]);assert.equal(results.length,1);assert.deepEqual(results[0].score,[2,1]);assert.equal(results[0].ot,76);
 v.update('UpdateState',data(0,0,300),1100);assert(v.frame(1300).some(r=>r[6].includes('OT +1:16')));
 assert(v.frame(1300).some(r=>r[1]===113&&r[4]===0x29c6ac));
});
test('loading result respects away blue, persisted score and unknown OT duration',()=>{
 const fx={id:1,homeId:10,awayId:20,bestOf:5,homeWins:1,awayWins:0,games:[{homeGoals:3,awayGoals:2,overtime:true}]};
 const ctx={document:{querySelector:()=>null},C:()=>({fixtures:[fx],pendingMatch:1}),sideOf:()=>0,__circuitBlue:()=>20,teamById:()=>true,matchScreenHtml:()=>'<div class="ml-load"></div>'};
 ctx.window=ctx;vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../src/ui/native-loading.js'),'utf8'),ctx);
 let html=ctx.matchScreenHtml();assert.match(html,/2 – 3/);assert.match(html,/>OT</);assert.match(html,/class="orange"/);assert.equal((html.match(/<i class/g)||[]).length,5);
 ctx.__circuitFinal({fixture:f.fixture,score:[3,2],winner:0,ot:86,game:1});assert.match(ctx.matchScreenHtml(),/OT \+1:26/);
});
test('feed retains game speed and sends a blank frame on match end',()=>{
 const rows=[],events=[],sock={send:b=>rows.push(b),on(){}};
 const ctx={module:{},process:{},setInterval:()=>0,WebSocket:class{constructor(){ctx.socket=this}},require:k=>k==='./arena'?{encode:r=>r,layout:()=>({update:(...a)=>events.push(a)})}:k==='node:dgram'?{createSocket:()=>sock}:{}};
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../src/injector/arena-feed.js'),'utf8'),ctx);ctx.module.exports.start(f,'');
 for(const Event of ['GoalScored','MatchEnded'])ctx.socket.onmessage({data:JSON.stringify({Event,Data:{GoalSpeed:120}})});
 for(const Data of [{GoalSpeed:2500},{GoalSpeed:300,GoalSpeedUnit:'cm/s'},{GoalSpeed:30,GoalSpeedUnit:'m/s'},{GoalSpeed:26}])ctx.socket.onmessage({data:JSON.stringify({Event:'GoalScored',Data})});
 assert.deepEqual(events.filter(x=>x[0]==='GoalScored').map(x=>Math.round(x[1].GoalSpeed)),[120,90,11,108,26]);assert.equal(rows[0].length,0);
});
test('larger totals stay centered in each tile and clear with the clock',()=>{
 const v=layout(f);
 for(const [a,b] of [[0,0],[4,2],[10,12],[100,99]]){
  v.update('UpdateState',data(a,b,85),100);
  const rows=v.frame(350);
  for(const [x,score] of [[810,a],[1035,b]]){
   const r=rows.find(row=>row[0]===x+3&&row[6]===String(score));
   assert(r&&r[1]+r[3]/2===72&&r[2]===69);
   assert.equal(r[3],score<10?60:score<100?50:38);
  }
  assert(rows.some(r=>r[6]==='1:25'&&r[3]===52));
 }
 v.update('MatchEnded',{WinnerTeamNum:0},400);
 assert.deepEqual(v.frame(401),[]);
});
test('native label weight prioritises names and leaves score and clock alone',()=>{
 const {encode}=require('../src/injector/arena');
 const v=layout(f);v.update('UpdateState',data(4,3,179),100);
 const rows=v.frame(670),packet=encode(rows),labels=[];
 for(let i=4;i<packet.length;){const n=packet.readUInt16LE(i+12);labels.push(packet.toString('utf8',i+14,i+14+n));i+=14+n}
 assert(labels.length<=128);assert.equal(labels.filter(x=>x==='A').length,2);
 for(const label of ['4','3','2:59'])assert.equal(labels.filter(x=>x===label).length,1)
});
test('all six static roster names receive the second stroke',()=>{
 const {encode}=require('../src/injector/arena');
 const names=['ATOW','VATIRA','ZEN','GHAAZI511','NWPO','TRK511'];
 const v=layout({...f,clubs:f.clubs.map((c,i)=>({...c,players:names.slice(3*i,3*i+3)}))}),d=data(1,1,100);
 d.Players=names.map((Name,i)=>({Name,TeamNum:i<3?0:1,Boost:25}));v.update('UpdateState',d,0);
 const b=encode(v.frame(500)),labels=[];
 for(let i=4;i<b.length;){const n=b.readUInt16LE(i+12);labels.push(b.toString('utf8',i+14,i+14+n));i+=14+n}
 for(const name of names)assert.equal(labels.filter(x=>x===name).length,2);
});
