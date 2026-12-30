'use strict';
// Deterministic fixture workload. Uses real mod chemistry and development with a stand-in match engine.
const path=require('node:path'), assert=require('node:assert/strict');
const root=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../src/engine');
const load=n=>require(path.join(root,n));
const e={teamById:(s,id)=>s.teams.find(t=>t.id===id),playerById:(s,id)=>s.players.find(p=>p.id===id)};
const s={currentDate:'2027-01-03',teams:[],players:[],userTeamId:-1};
for(let i=0;i<1741;i++){
 const playerIds=[3*i,3*i+1,3*i+2];
 s.teams.push({id:i,region:'eu',playerIds});
 for(const id of playerIds)s.players.push({id,name:'p'+id,rating:50+id%30,ratingExact:50+id%30+0.1,uxFitness:{date:'2027-01-02',fatigue:id%65,gain:0,games:0}});
}
load('btier-state').indexPlayers(e);
const club=load('ux-club').create(e,{});
club.trackChem(s);
const scores=[];
e.simulateFixture=(state,fx)=>{
 const undo=club.applyChem(state,fx);
 const squad=id=>e.teamById(state,id).playerIds.map(pid=>({id:pid,rating:e.playerById(state,pid).rating}));
 const game={homeLines:squad(fx.homeId),awayLines:squad(fx.awayId)};
 fx.games.push(game,game,game);scores.push(game);
 undo();
};
load('ux-development').installMatches(e);
const start=performance.now();
for(let i=0;i<1000;i++)e.simulateFixture(s,{ctId:1,homeId:i,awayId:(i+852)%1741,games:[]});
console.log('1000 fixtures',Math.round(performance.now()-start),'ms');
assert.equal(scores.length,1000);
assert.equal(s.players.reduce((n,p)=>n+p.uxFitness.games,0),18000);
if(process.argv[3])require('node:fs').writeFileSync(process.argv[3],JSON.stringify({scores,players:s.players}));
