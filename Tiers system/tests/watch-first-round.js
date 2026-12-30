'use strict';
const assert=require('node:assert/strict');
const CT=require('../src/engine/ct-engine');
const Watch=require('../src/engine/ux-spectate');
module.exports=function checkOpening(sim,def,ev){
  const shift=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
  const date=def.stages[0].start,rand=()=>0.5;
  const engine={
    teamById:(s,id)=>s.teams.find(t=>t.id===id),
    fixtureById:(s,id)=>s.fixtures.find(f=>f.id===id),
    lineupFor:(s,t)=>t.playerIds.slice(0,3),
    userSideId:(s,f)=>[f.homeId,f.awayId].includes(s.userTeamId)?s.userTeamId:null,
    userLineup(){},sideLineup(){},placeBet(){},nextUserSeries(){},
    simulateFixture(s,f){f.played=true;f.homeWins=3;f.awayWins=0;},
    applyUserResult(s,f){engine.simulateFixture(s,f);return {seriesOver:true};},
    advance(s){
      s.currentDate=shift(s.currentDate,1);
      // Deliberately aggressive host, simulating every available non-user match.
      for(const f of s.fixtures)if(!f.played && f.date<=s.currentDate && engine.userSideId(s,f)==null)engine.simulateFixture(s,f);
      return {stopped:'day'};
    }
  };
  const api=CT.install(engine,ev,{log:msg=>{if(msg.includes('failed'))throw Error(msg);}});
  const watch=Watch.install(engine);
  const s=structuredClone(sim);
  s.currentDate=shift(date,-2);
  const send=req=>engine.placeBet(s,'uxwatch:'+JSON.stringify(req));
  engine.advance(s,rand,'day');
  assert.equal(s.currentDate,shift(date,-1));
  assert.equal(s.fixtures.length,def.teams-2**(Math.ceil(Math.log2(def.teams))-1));
  assert(s.fixtures.every(f=>!f.played&&f.date===date));
  const first=s.fixtures[0],n=s.fixtures.length;
  assert(send({a:'watch',fixtureId:first.id}).ok);
  engine.advance(s,rand,'next');
  assert.equal(s.currentDate,date);
  assert.equal(watch.pendingCustom(s).length,n);
  engine.advance(s,rand,'next');
  assert.equal(s.currentDate,date);
  assert(s.fixtures.every(f=>!f.played));
  assert.equal(send({a:'simulate-custom'}).count,n-1);
  assert.equal(first.played,false);
  engine.applyUserResult(s,first);
  assert.equal(s.uxWatchFixtureId,undefined);
  api.step(s,rand);
  assert(s.fixtures.slice(n).every(f=>!f.played));
  const own=structuredClone(sim);
  own.currentDate=shift(date,-1);own.userTeamId=first.homeId;
  api.step(own,rand);
  engine.advance(own,rand,'day');
  assert.equal(own.fixtures.filter(f=>f.homeId===own.userTeamId||f.awayId===own.userTeamId).length,1);
  assert.equal(watch.pendingCustom(own).length,n-1);
  assert(own.fixtures.every(f=>!f.played));
  const normal=structuredClone(sim);
  normal.currentDate=date;
  engine.placeBet(normal,'uxwatch:'+JSON.stringify({a:'custom-mode',enabled:false}));
  api.step(normal,rand);
  assert(normal.fixtures.length>=n && normal.fixtures.slice(0,n).every(f=>f.played));
  console.log(def.name,n,'opening matches held before simulation, queue and opt-out passed');
};
