'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {layout,encode,match}=require('../src/injector/arena');
const f={title:'CLUB KICK-OFF | GRAND FINAL',rlcs:true,clubs:[{name:'Gentle Mates',abbr:'M8',seed:'EU1',players:['Zen']},{name:'Twisted Minds',abbr:'TWIS',seed:'MENA2',players:['Nwpo']}],wins:[1,1],bo:7};
function data(g={},a=2,b=2){return {Game:{Teams:[{TeamNum:0,Score:a},{TeamNum:1,Score:b}],TimeSeconds:0,bBallInPlay:true,Target:{Name:'Zen'},...g},Players:[{Name:'Zen',TeamNum:0,Boost:65},{Name:'Nwpo',TeamNum:1,Boost:22}]}}
const labels=(v,t)=>v.frame(t).map(r=>r[6]).join(' ');
test('match gating, regulation at zero and overtime countdown',()=>{
 const v=layout(f);v.update('UpdateState',{...data(),Players:[]},0);assert.deepEqual(v.frame(1),[]);
 v.update('UpdateState',data(),100);assert.doesNotMatch(labels(v,110),/OVERTIME|RLCS/);
 v.update('UpdateState',data({bCountdown:true,bOvertime:true}),200);
 assert.match(labels(v,460),/RLCS .*EU1.*MENA2.*OVERTIME/);
 v.update('RoundStarted',{},500);assert.doesNotMatch(labels(v,900),/RLCS/);
 assert.deepEqual(v.frame(1800),[]);
});
test('goal, animated wings and replay, loss of feed',()=>{
 const v=layout(f);v.update('UpdateState',data(),100);v.update('GoalScored',{Scorer:{Name:'Nwpo',TeamNum:1},Assister:{Name:'TRK511'},GoalSpeed:26},120);
 assert.equal(v.frame(240)[0][2],691);
 assert.equal(v.frame(360)[0][2],930);
 v.update('GoalReplayStart',{},400);assert.match(labels(v,410),/REPLAY.*NWPO.*26 KPH.*TRK511/);
 const buf=encode(v.frame(410));assert.equal(buf.toString('ascii',0,4),'RC46');
 if(process.env.RC_PACKET)require('fs').writeFileSync(process.env.RC_PACKET,buf);
 v.update('MatchDestroyed',{},600);assert.equal(v.frame(620).length,0);
});
test('no RLCS branding on independent events, mirrored demos',()=>{
 const v=layout({...f,title:'FROST MONTHLY | NA | UPPER ROUND 2',rlcs:false});v.update('UpdateState',data({bCountdown:true}),0);
 v.update('StatfeedEvent',{Type:'Demo',MainTarget:{Name:'Zen',TeamNum:0},SecondaryTarget:{Name:'Nwpo',TeamNum:1}},20);
 const s=labels(v,300);assert.doesNotMatch(s,/RLCS/);assert.match(s,/BURST0 NWPO ZEN/);assert.match(s,/BURST1 ZEN NWPO/);
});
test('maps seeds by team id, handles away-blue',()=>{
 const s={teams:[{id:2,name:'B'},{id:1,name:'A'}],events:[{id:77,regionalSeeds:{1:'EU1',2:'NA1'}}]};
 const info=match(s,{homeId:1,awayId:2,eventId:77},{left:{name:'B'},right:{name:'A'},header:['CLUB LEAGUE | EU | ROUND 5']});
 assert.deepEqual(info.clubs.map(c=>c.seed),['NA1','EU1']);
});

test('Kick-Off replay keeps RLCS and both regional seeds outside the compact plate',()=>{
 const e={id:18,name:'Kick Off',startDate:'2026-12-09'};
 const s={customTournaments:{events:[e]},players:[{id:1,name:'Zen'},{id:2,name:'Nwpo'}],teams:[{id:3,name:'Gentle Mates',playerIds:[1]},{id:4,name:'Team Falcons',playerIds:[2]}]};
 for(const flip of [false,true]){
 const info=match(s,{id:5,homeId:4,awayId:3,ctId:18},{left:{name:'Team Falcons'},right:{name:'Gentle Mates'},bestOf:7,header:[f.title]});
 const v=layout(info),d=data({bCountdown:true});
 if(!flip)d.Players.forEach(p=>p.TeamNum=1-p.TeamNum);
 v.update('UpdateState',d,10);
 const rows=v.frame(350),get=x=>rows.find(r=>r[6]===x);
 assert(get('RLCS |')[0]+get('RLCS |')[2]<734);
 assert(get(f.title));
 assert(get(flip?'EU1':'MENA1')[0]+72<734);
 assert(get(flip?'MENA1':'EU1')[0]>1186);
 }
 e.regionalSeeds={4:'MENA2',3:'EU3'};
 assert.deepEqual(match(s,{homeId:4,awayId:3,ctId:18},{left:{name:'Team Falcons'},right:{name:'Gentle Mates'},header:[f.title]}).clubs.map(c=>c.seed),['MENA2','EU3']);
});
