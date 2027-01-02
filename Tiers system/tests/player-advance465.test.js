'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ct = require('../src/engine/ct-engine');
const events = require('../../app_extracted/engine/events');
function run(mode, changes = {}, stop = 'day', watch = false) {
  let calls = 0;
  const engine = {
    advance(s) {
      calls++;
      s.currentDate = '2027-01-02';
      s.fixtures.push({id: 4, ctId: 1, date: s.currentDate, homeId: 2, awayId: 0, played: false});
      return {stopped: stop};
    }
  };
  if (watch) engine.uxSpectator = {pendingCustom: () => calls ? [3] : []};
  ct.install(engine, events, {log: m => {if (m.includes("failed")) throw Error(m)}});
  const s = {mode:'player', userTeamId:0, currentDate:'2027-01-01', fixtures:[],
    customTournaments:{defs:[{id:1,awards:[]}],events:[{defId:1,status:'pending',startDate:'2027-02-01'}]}, ...changes};
  const r = engine.advance(s, Math.random, mode);
  assert.equal(calls,1);
  assert.equal(s.fixtures[0].played,false);
  return r;
}
for(const mode of ['day','next']) test(mode+' stops at newly due fixture', () => {
  assert.deepEqual(run(mode), {stopped:'matchday',fixtureId:4});
});
test('Player Career ignores broad watch holds and stale queue IDs',()=>{
  assert.deepEqual(run('day',{},'day',true),{stopped:'matchday',fixtureId:4});
  assert.deepEqual(run('day',{uxWatchFixtureId:9}),{stopped:'matchday',fixtureId:4});
  assert.equal(run('day',{userTeamId:3},'day',true).stopped,'day');
});

test('native stops, active matches and Manager Career watch holds are preserved',()=>{
  assert.equal(run('day',{},'season').stopped,'season');
  assert.equal(run('day',{mode:'manager'},'day',true).stopped,'watch-selection');
  for(const x of [{mode:'manager'},{pendingMatch:{}},{userTeamId:3}])
    assert.equal(run('day',x).stopped,'day');
});

test('Advance to Next Event stops as soon as an individually queued watch is due',()=>{
  let calls=0;
  const engine={
    advance(s){
      calls++;
      s.currentDate='2027-01-02';
      return {stopped:'day'};
    },
    uxSpectator:{
      pendingCustom:()=>[],
      dueSelectedCustom:s=>s.fixtures.find(f=>f.id===s.uxWatchFixtureId&&f.date<=s.currentDate)
    }
  };
  ct.install(engine,events);
  const fixture={id:9,ctId:1,date:'2027-01-02',homeId:2,awayId:3,played:false};
  const s={mode:'player',userTeamId:0,uxWatchFixtureId:9,currentDate:'2027-01-01',fixtures:[fixture],
    customTournaments:{defs:[{id:1,awards:[]}],events:[{defId:1,status:'pending',startDate:'2027-02-01'}]}};
  assert.deepEqual(engine.advance(s,Math.random,'next'),{stopped:'matchday',fixtureId:9});
  assert.equal(calls,1);
  assert.equal(fixture.played,false);
});
