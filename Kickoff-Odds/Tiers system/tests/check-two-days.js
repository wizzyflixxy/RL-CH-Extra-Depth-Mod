'use strict';
const assert=require('node:assert/strict');
module.exports=function checkDays(initial,def,ev){
  const cfg=def.stages[0];
  let s=structuredClone(initial);
  s.currentDate=cfg.start;
  const engine={
    fixtureById:(s,id)=>s.fixtures.find(x=>x.id===id),
    simulateFixture(state,f){
      const need=(f.bestOf+1)/2;
      f.homeWins=f.id%3===0?need:0;f.awayWins=need-f.homeWins;f.played=true;
    }
  };
  const api=require('../src/engine/ct-engine').install(engine,ev);
  const event=()=>s.customTournaments.events[0], losses=new Map();
  function audit(list,day){
    for(const f of list){
      assert.equal(f.openDay,day);
      assert.equal(f.date,day===1?cfg.start:cfg.end);
      assert(f.played);
      const n=f.openBracket==='upper'?0:1;
      for(const id of [f.homeId,f.awayId])assert.equal(losses.get(id)||0,n,'wrong bracket after loss');
      const loser=f.homeWins>f.awayWins?f.awayId:f.homeId;
      losses.set(loser,n+1);
    }
  }
  const live=n=>event().field.filter(id=>(losses.get(id)||0)===n);
  api.step(s,()=>0.5);
  assert.equal(event().stages[0].round,7);
  const d1=s.fixtures.filter(f=>f.ctStage===0);
  assert(d1.every(f=>f.bestOf===3));
  audit(d1,1);
  assert.equal(live(0).length,128);assert.equal(live(1).length,128);
  const survivors=new Set([...live(0),...live(1)]);
  s=JSON.parse(JSON.stringify(s));s.currentDate=cfg.end;
  api.step(s,()=>0.5);
  const d2=s.fixtures.filter(f=>f.ctStage===0&&f.date===cfg.end);
  assert.deepEqual(new Set(d2.flatMap(f=>[f.homeId,f.awayId])),survivors);
  assert.equal(d2.length,336);
  assert(d2.slice(0,64).every(f=>f.bestOf===3&&f.openBracket==='lower'));
  audit(d2.slice(0,64),2);
  assert.equal(live(0).length+live(1).length,192);
  assert(d2.slice(64).every(f=>f.bestOf===5));
  audit(d2.slice(64),2);
  assert.equal(live(0).length,16);assert.equal(live(1).length,16);
  assert.deepEqual(new Set(event().stages[1].seeds),new Set([...live(0),...live(1)]));
  assert.equal(event().stages[1].type,'swiss');
  console.log(def.name,'Day 1',d1.length,'BO3 | Day 2 64 BO3 + 272 BO5 | 16+16 to Swiss. Save/reload passed.');
};
