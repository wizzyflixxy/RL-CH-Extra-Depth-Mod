'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const app = path.resolve(process.argv[2] || path.join(__dirname, '../../app_extracted'));
const league = require.resolve(path.join(app, 'engine/league'));
const engine = require(league);
const model = require(path.join(app, 'engine/sim-model'));
const {loadLate} = require('../src/injector/transfer-hook');
const identity = require('../src/engine/competitive');
const world = require(path.join(app, 'data/rlcs-2027.json'));

loadLate(league, engine, () => {});
require('../src/engine/global-ratings').install(engine);

const base = engine.generateLeague({ real: world, teamName: world.regions[0].teams[0].name,
  startDate: engine.careerStartFor(2027), calendar: 'rlcs', economy: 'real' }, engine.makeRand(78));
const [home, away] = base.teams.filter(x => x.playerIds.length >= 3).slice(0, 2);
const [a, b] = [home.playerIds.slice(0, 3), away.playerIds.slice(0, 3)];
const sample = [
  { title: 'Equal OVR', ratings: [112,112], run: 0 },
  { title: '20 OVR advantage', ratings: [122,102], run: 0 },
  { title: '40 OVR advantage', ratings: [132,92], run: 0 },
  { title: '20 OVR disadvantage', ratings: [102,122], run: 0 },
  { title: 'Continuity advantage', ratings: [112,112], run: 18 }
];

const rows = [];
try {
 for (const [index, scenario] of sample.entries()) {
  const state = structuredClone(base);
  state.depth4 = { clubs: { [home.id]: { line: a.slice().sort((x,y)=>x-y).join(','), run: scenario.run, form: scenario.run ? 'WWWWW' : '' } } };
  for (const [side, roster] of [a,b].entries()) for (const [i,id] of roster.entries()) {
   const p = engine.playerById(state, id);
   Object.assign(p,{ name: 'Benchmark ' + i, rating: scenario.ratings[side],
    ratingExact: scenario.ratings[side], form: 0, morale: 70, age: 20, custom: true, bot: 'galactus' });
  }
  let expected = 0, wins = 0, baseline = 0, calls = 0;
  globalThis.__crRates48 = (...args) => {
   const rates = identity.rates(...args);
   expected += model.winChance(rates);
   baseline += model.winChance(args.at(-1));
   calls++;
   return rates;
  };
  const rand = engine.makeRand(26419 + index);
  for (let i=0;i<100;i++) {
   const fx = { id: i+1, ctId: 1, ctFormat: '3v3', homeId: home.id, awayId: away.id,
     bestOf: 5, date: state.currentDate, games: [], homeWins: 0, awayWins: 0,
     homeGoals: 0, awayGoals: 0, scorerIds: [], assistIds: [], mvpId: -1 };
   const result = engine.simulateGame(state, fx, a, b, rand);
   wins += Number(result.gh > result.ga);
  }
  assert.equal(calls, 100, 'each game used the Circuit rates');
  assert(Math.abs(expected - wins) <= 16, '100-game sample differs by more than 16 percentage points from the model');
  rows.push({ scenario: scenario.title, games: 100, native: +baseline.toFixed(1), expected: +expected.toFixed(1), actual: wins });
 }
} finally {
 globalThis.__crRates48 = identity.rates;
}
assert(rows[2].expected > rows[1].expected && rows[1].expected > rows[0].expected && rows[0].expected > rows[3].expected);
assert(rows[4].expected > rows[0].expected, 'lineup continuity should help at equal OVR');
console.table(rows);
