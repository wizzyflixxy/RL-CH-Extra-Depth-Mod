'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../src/engine/living-world');
const source=require('node:path').resolve(__dirname,'../../app_extracted');
const base=require(source+'/engine/league');

function state() {
 const players=Array.from({length:8},(_,id)=>({id,name:'Player '+id,teamId:id<4?0:1,age:19,
  rating:id<4?1:45,ratingExact:id<4?1:45,wage:100,followers:0,potential:50,morale:70,form:0}));
 players[0].isUser=true;
 const teams=[
  {id:0,name:'Independents',playerIds:[0,1,2,3],lineup:[0,1,2],orgless:true,region:'eu',budget:50000},
  {id:1,name:'Organisation',playerIds:[4,5,6,7],lineup:[4,5,6],region:'eu',budget:500000,followers:2e6}
 ];
 return {schema:46,players,teams,fixtures:[],nextId:100,startDate:'2026-10-01',currentDate:'2026-12-17',season:1,
  userTeamId:0,userPlayerId:0,mode:'player',inbox:[],economy:'real',
  customTournaments:{defs:[{id:'eu',name:'EU - Kick Off Open'}],events:[]}};
}

test('reputation is separate from rating, and scouting supports the full rating range',()=>{
 const s=state(),p=s.players[4];
 p.rating=175;
 assert.equal(W.reputation(p),W.reputation({...p,rating:1}));
 assert.equal(W.reputationTier(100),'Legend');
 assert.deepEqual(W.scout(s,p).range,[]);
 s.scouts={jobs:[{playerId:4,startDate:'2026-12-17',endDate:'2026-12-21',bias:0.1}],reports:{}};
 const initial=W.scout(s,p).range;
 s.currentDate='2026-12-20';
 const later=W.scout(s,p).range;
 assert(later[1]-later[0]<initial[1]-initial[0]);
 assert.equal(W.scout(s,p).traits,null);
 s.scouts.reports[4]={};
 assert.deepEqual(W.scout(s,p).range,[175]);
 assert(W.scout(s,p).traits.composure>0);
});

test('native beta.38 sees trial offers from a 1 OVR player after a top-32 run',()=>{
 const s=state(),e={id:37,name:'EU - Kick Off Open',status:'done',format:'3v3',championId:0,
  standings:[{teamId:0,placement:1,prize:30000}],depthPlayers:{0:[3,0,0,0,0,1100]}};
 const engine={...base,transferWindow:()=>({open:true}),startNextSeason:s=>{s.season++}};
 W.install(engine);
 W.finish(s,e,engine);
 assert.equal(s.livingWorld.trial.status,'invited');
 assert.equal(s.livingWorld.years[0].events[0].lineup[0][1],'Player 0');
 W.finish(s,e,engine);
 assert.equal(s.livingWorld.years[0].events.length,1);
 assert(engine.livingWorld.action(s,{key:'accept'}).ok);
 const copy=JSON.parse(JSON.stringify(s));
 W.advanceTrial(copy,engine);
 const view=base.careerMoveView(copy);
 assert.equal(view.offers.length,1);
 assert.equal(view.offers[0].club,'Organisation');
 assert.equal(copy.players[0].rating,1);
 assert(base.answerCareerOffer(copy,view.offers[0].id,'reject').ok);
 assert.equal(copy.userTeamId,0);
});

test('season rollover preserves existing organisations and previously recorded exits',()=>{
 const s=state(),R=require('../src/engine/competitive'),t=s.teams[1];
 t.followers=0;
 t.budget=-100;
 for(let i=0;i<20000;i++){
  const seed='test-'+i;
  if(R.hash([seed,1,t.id,'org exit'].join('|'))/4294967296<0.0001){s.startDate=seed;break;}
 }
 assert(s.startDate.startsWith('test-'));
 const roster=t.playerIds.slice();
 s.livingWorld={news:[],rivals:{},years:[],moves:[],organisations:[['2026-10-01',42,'Older record','Disbanded']]};
 const engine={...base,startNextSeason:state=>{state.season++}};
 W.install(engine);
 engine.startNextSeason(s);
 const restored=JSON.parse(JSON.stringify(s));
 assert.equal(restored.season,2);
 assert.equal(restored.teams[1].orgless,undefined);
 assert.equal(restored.teams[1].lwDisbanded,undefined);
 assert.deepEqual(restored.teams[1].playerIds,roster);
 assert.equal(restored.livingWorld.organisations.length,1);
});

test('rivalry retains teams, results, rivalry labels and both grand finals',()=>{
 const s=state();
 s.players[4].lwFormerClub=0;
 const slot={stage:'final',winner:0,preMatch:[[1,'40%','18%',[[0]]],[45,'60%','82%',[[4]]]]};
 const stage={slots:[slot]};const e={id:9,name:'Finals',defId:'t20',stages:[stage]};
 const f={homeId:0,awayId:1,homeWins:3,awayWins:2};
 W.match(s,e,stage,slot,f,base.teamById,base.playerById);
 assert(s.livingWorld.news.some(n=>n[1]==='Upset'));
 s.currentDate='2027-01-01';
 slot.winner=1;
 W.match(s,e,stage,slot,{...f,homeWins:2,awayWins:3},base.teamById,base.playerById);
 const r=s.livingWorld.rivals['0:1'];
 assert.deepEqual(r.wins,[1,1]);
 assert.equal(r.finals,2);
 assert(r.labels.includes('Former teammates')&&r.labels.includes('Grand final rematch'));
});

test('market reports a rumour and settles a buyout once through the native transfer engine',()=>{
 const s=state(),R=require('../src/engine/competitive');
 const e={...base,transferWindow:()=>({open:true})};
 W.install(e);
 s.players[4].cr48={season:1,breakout:true};
 s.players.push({...s.players[5],id:8,name:'Reserve'});
 s.teams[1].playerIds.push(8);
 const target={id:2,name:'Buyer',region:'eu',playerIds:[9,10,11,12],lineup:[9,10,11],budget:500000,wageBudget:20000};
 s.teams.push(target);
 for(const id of target.playerIds)s.players.push({...s.players[5],id,teamId:2,name:'Buyer '+id,rating:58,ratingExact:58});
 s.currentDate='2026-10-06';
 const date=s.currentDate;
 for(let i=0;i<200;i++){
  const seed='test-'+i;
  if(R.hash([seed,date,4,'buyout'].join('|'))/4294967296<0.12){s.startDate=seed;break;}
 }
 e.livingWorld.tick(s);
 assert.equal(s.livingWorld.bid.player,4);
 assert.equal(s.livingWorld.news[0][1],'Rumour');
 s.currentDate='2026-10-13';
 e.livingWorld.tick(s);
 assert.equal(s.players[4].teamId,2);
 assert.equal(s.teams[1].playerIds.length,4);
 assert.equal(s.teams[2].playerIds.length,5);
 assert.equal(s.livingWorld.moves.length,1);
 e.livingWorld.tick(s);
 assert.equal(s.livingWorld.moves.length,1);
});

test('Circuit Arena shows the comparison and final result and clears the recap',()=>{
 const {layout}=require('../src/injector/arena');
 const view=layout({title:'CLUB FINALE | GRAND FINAL',comparison:[['120','60%'],['110','40%']],
  situation:'Winner takes the title',clubs:[{name:'Home',players:['A']},{name:'Away',players:['B']}],
  wins:[2,0],bo:5,leftHome:true});
 const game={Game:{Teams:[{TeamNum:0,Score:3},{TeamNum:1,Score:1}],TimeSeconds:12,bBallInPlay:true,bCountdown:true},
  Players:[{Name:'A',TeamNum:0,Score:700,Goals:3,Saves:2},{Name:'B',TeamNum:1,Score:300,Goals:1,Saves:0}]};
 // The comparison opens at game one. The final game opens with two series wins.
 const preview=layout({title:'CLUB FINALE | GRAND FINAL',comparison:[['120','60%'],['110','40%']],
  situation:'Winner takes the title',clubs:[{name:'Home',players:['A']},{name:'Away',players:['B']}],wins:[0,0],bo:5});
 preview.update('UpdateState',game,100);
 assert(preview.frame(550).some(r=>r[6]==='WINNER TAKES THE TITLE'));
 view.update('UpdateState',game,100);
 view.update('MatchEnded',{WinnerTeamNum:0},900);
 assert(view.frame(1300).some(r=>r[6]==='TOURNAMENT WINNER'));
 assert(view.frame(1300).some(r=>/700 PTS/.test(r[6])));
 view.update('MatchDestroyed',{},1400);
 assert.deepEqual(view.frame(1401),[]);
});
