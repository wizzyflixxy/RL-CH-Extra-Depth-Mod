'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {configure}=require('../../Setup-Scoreboard');
const {create}=require('../src/cast/model');
const section='[TAGame.MatchStatsExporter_TA]\r\n';
test('enable only stats section and preserve comments and TCP',()=>{
 const raw=Buffer.from(section+'PacketSendRate=0 ; old\r\nPort=49123\r\nWebPort=0\r\n[Other]\r\nPacketSendRate=0');
 const {bytes,port}=configure(raw);
 assert.equal(port,49124);assert.equal(bytes.toString(),raw.toString().replace('=0 ;','=30 ;').replace('WebPort=0','WebPort=49124'));
 assert.deepEqual(configure(bytes).bytes,bytes);
});
test('preserve valid rates and custom ports, reject ambiguity',()=>{
 for(const enc of ['utf16le','utf8']){
 const raw=Buffer.from('\uFEFF'+section+'PacketSendRate=60.0\r\nWebPort=50100',enc);
 assert.equal(configure(raw).port,50100);assert.deepEqual(configure(raw).bytes,raw);
 }
 assert.throws(()=>configure(Buffer.from(section+section)));
 assert.equal(configure(Buffer.from(section+'Port=49124')).port,49125);
});
test('direct socket accepts native envelopes, filters actions, reconnects and shuts down',()=>{
 const sockets=[],events=[],label={};let retry,exit;
 class WebSocket{constructor(url){this.url=url;sockets.push(this)}close(){this.onclose()}}
 const window={castEvent:(...a)=>events.push(a),addEventListener:(name,f)=>exit=f};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../src/cast/live.js','utf8'),{window,WebSocket,location:{search:'?port=50100'},URLSearchParams,TextDecoder,console,document:{getElementById:()=>label},setTimeout:f=>retry=f,clearTimeout:()=>retry=null});
 let s=sockets[0];assert.equal(s.url,'ws://127.0.0.1:50100');
 const send=(Event,Data)=>s.onmessage({data:JSON.stringify({Event,Data})});
 send('Swap',{});send('UpdateState',JSON.stringify({Game:{Teams:[]}}));send('GoalScored',{GoalSpeed:2500});
 assert.equal(events.length,2);assert.equal(events[1][1].GoalSpeed,90);assert.equal(label.hidden,true);
 s.close();retry();assert.equal(sockets.length,2);exit();assert.equal(retry,null);
});
test('winner side maps to the away club even before final score tick',()=>{
 const tick=create({id:1,clubs:[{name:'Home',players:['A']},{name:'Away',players:['B']}],wins:[0,0],bo:5});
 tick('UpdateState',{Game:{Teams:[{TeamNum:0,Score:0},{TeamNum:1,Score:1}]},Players:[{Name:'B',TeamNum:0},{Name:'A',TeamNum:1}]});
 assert.deepEqual(tick('MatchEnded',{WinnerTeamNum:0}).wins,[1,0]);
 assert.deepEqual(tick('Swap').wins,[0,1]);
});
