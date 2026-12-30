'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const {create}=require('../src/cast/model'),seed=require('../src/engine/depth-seeds');
const fixture={id:100,clubs:[{name:'Home',abbr:'A',players:['Anna','Cam']},{name:'Away',abbr:'B',players:['Bea','Dani']}],wins:[1,2],bo:7};
const ps=[{TeamNum:0,Name:'Bea',Boost:70,Saves:0},{TeamNum:1,Name:'Anna',Boost:21,Saves:1}];
const state=(props={},players=ps)=>({Game:{TimeSeconds:187,Teams:[{TeamNum:1,Score:2},{TeamNum:0,Score:4}],...props},Players:players});
test('reversed lineup, unordered sides, both series orientations and duplicate results',()=>{
 const tick=create(fixture);
 assert(tick('Loading').expanded);
 tick('RoundStarted');
 const a=tick('UpdateState',state());
 assert.equal(a.clubs[0].name,'Away');assert.deepEqual(a.goals,[4,2]);assert.deepEqual(a.wins,[2,1]);
 assert.equal(a.expanded,false);
 for(let i=0;i<2;i++)assert.deepEqual(tick('Series',{id:100,homeWins:1,awayWins:3}).wins,[3,1]);
 assert.deepEqual(tick('Series',{id:999,homeWins:4,awayWins:3}),undefined);
 const flip=tick('Swap');assert.deepEqual(flip.wins,[1,3]);assert.deepEqual(flip.goals,[4,2]);
 assert.deepEqual(tick('Series',{id:100,homeWins:2,awayWins:3}).wins,[2,3]);
});
test('clock, paused, dead ball, replay and overtime',()=>{
 const tick=create(fixture);
 tick('RoundStarted');tick('UpdateState',state());
 assert(tick('MatchPaused').expanded);assert(!tick('MatchUnpaused').expanded);
 assert(tick('UpdateState',state({bBallInPlay:false})).expanded);
 assert(!tick('RoundStarted').expanded);
 assert(tick('GoalScored',{Scorer:ps[0]}).expanded);
 assert.deepEqual(tick('UpdateState',state({bReplay:true,Teams:[{TeamNum:0,Score:0}]})).goals,[4,2]);
 assert.equal(tick('GoalScored',{Scorer:ps[0]}).notices.length,0);
 assert(tick('GoalReplayEnd').expanded);tick('RoundStarted');
 assert(tick('UpdateState',state({bOvertime:true})).ot);
 assert.equal(tick('MatchDestroyed').clock,null);
});
test('save/epic save dedup, goal and simultaneous demolitions',()=>{
 const tick=create(fixture);tick('UpdateState',state());
 const feed=(EventName,i)=>tick('StatfeedEvent',{MainTarget:ps[i],SecondaryTarget:ps[1-i],EventName});
 assert.equal(feed('EpicSave',0).notices[0].kind,'EPIC SAVE');
 assert.equal(feed('Save',0).notices.length,0);
 assert.equal(feed('Save',1).notices[0].kind,'SAVE');
 for(const i of [1,0]){
   const item=feed('Demolition',i).notices[0];assert.equal(item.other,ps[i].Name);assert.equal(item.name,ps[1-i].Name);
 }
 assert.equal(tick('GoalScored',{Scorer:ps[1]}).notices[0].name,'Anna');
});
test('single-region field untouched, qualifier sorts below direct entrants',()=>{
 const m=new Map(['eu_b','mena','eu','mena','eu'].map((region,id)=>[id,{t:{region}}]));
 const entries=new Map([[0,{qualifier:true,priority:1}]]);
 assert.deepEqual(seed([0,2,4],m,entries),{field:[0,2,4]});
 const a=seed([0,1,2,3,4],m,entries);
 assert.deepEqual(a.field,[1,2,3,4,0]);assert.equal(a.labels[0],'EU3');assert.equal(a.labels[3],'MENA2');
});
test('loading payload uses actual custom fixture even when neither club is managed',async()=>{
 const s={userTeamId:1,uxWatchFixtureId:42,teams:[{id:1,name:'Manager'},{id:2,name:'A'},{id:3,name:'B'}],players:[],fixtures:[{homeId:2,awayId:3,id:42,ctId:4,ctStage:0,stage:'final',bestOf:7}],customTournaments:{events:[{name:'Kick Off',id:4,regionalSeeds:{2:'EU4',3:'MENA2'},stages:[{slots:[{fixtureId:42,stage:'final'}]}]}]}};
 const window={__depthStage:()=> 'Grand final'};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/cast-fixture.js'),'utf8'),{C:()=>s,window});
 const f=await window.__depthGetCast(42);assert.equal(f.clubs[0].name,'A');assert.equal(f.clubs[1].name,'B');assert.equal(f.clubs[1].seed,'MENA2');assert(f.final);
 assert.equal(await window.__depthGetCast(100),null);
});
test('MatchEnded is idempotent and absolute career correction wins',()=>{
 const tick=create(fixture);
 tick('RoundStarted');tick('UpdateState',state());
 assert.deepEqual(tick('MatchEnded').wins,[3,1]);
 assert.deepEqual(tick('MatchEnded').wins,[3,1]);
 assert.deepEqual(tick('Series',{id:100,homeWins:2,awayWins:2}).wins,[2,2]);
});
test('replay retains the original scorer, assist and speed, then resets on kickoff',()=>{
 const tick=create(fixture);tick('RoundStarted');tick('UpdateState',state());
 tick('GoalScored',{Scorer:ps[0],Assister:{Name:'C'},GoalSpeed:26});
 const v=tick('UpdateState',state({bReplay:true}));
 assert(v.expanded&&v.replay);assert.equal(v.scorer.name,'Bea');assert.equal(v.scorer.assist,'C');assert.equal(v.scorer.speed,26);
 assert.equal(tick('GoalScored',{Scorer:ps[1]}).scorer.name,'Bea');
 assert.equal(tick('RoundStarted').scorer,null);
});
test('all bundled competitions use the right header family',async()=>{
 const defs=JSON.parse(fs.readFileSync(path.join(__dirname,'../../Kickoff-2027-Full.rlworld'))).tournaments;
 const event={id:99},window={};
 const s={fixtures:[{id:7,homeId:2,awayId:3,ctId:99}],teams:[{id:2,name:'A'},{id:3,name:'B'}],players:[],customTournaments:{events:[event]}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/cast-fixture.js'),'utf8'),{C:()=>s,window});
 for(const d of defs){
   event.name=d.name;event.defId=d.id;s.customTournaments.defs=defs;const f=await window.__depthGetCast(7);
   assert.equal(f.rlcs,Number(d.id.slice(1))<=20,d.name);
   const region=d.name.match(/^([A-Z]+) - /)?.[1]||d.regions?.[0]?.id?.toUpperCase();
   if(region&&d.regions.length<=1)assert(f.event.endsWith(' | '+region),f.event);
   else assert(!f.event.includes(' | '),f.event);
   if(d.id==='t41')assert.equal(f.event,'EWC Qualifier');
   if(d.id==='t42')assert.equal(f.event,'EWC');
 }
});
test('compact and expanded regional league headers keep only the round',async()=>{
 const event={id:99,stages:[{type:'groups',slots:[{fixtureId:7,r:4}]}]};
 const window={__depthStage:()=> 'League · Group A · Round 5'};
 const s={fixtures:[{id:7,homeId:2,awayId:3,ctId:99,ctStage:0}],teams:[{id:2,name:'A'},{id:3,name:'B'}],players:[],customTournaments:{events:[event]}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/cast-fixture.js'),'utf8'),{C:()=>s,window});
 for(const region of ['EU','NA','SAM','MENA','OCE','APAC','SSA']){
   event.name=region+' - League';
   const f=await window.__depthGetCast(7);
   assert.equal(f.event,'Club League | '+region);assert(f.rlcs);
   assert.equal(f.stage,'Round 5');assert.equal(f.compact,'Round 5');
 }
});
