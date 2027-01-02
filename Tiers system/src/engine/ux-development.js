'use strict';

const DAY = 86400000;
const RECOVERY = 25;
const AI_REST = 60;
const DAILY_GAIN = 0.025;
const RATES = { ranked: 0.0006, scrim: 0.004, tournament: 0.006 };
const LOAD = { ranked: 0.35, scrim: 2, tournament: 3 };
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
<<<<<<< HEAD
// Fatigue reads the same few dates for thousands of players every day.
const dateValues=new Map();
function dateNumber(date){
 let v=dateValues.get(date);
 if(v!==undefined)return v;
 v=Date.parse(date+'T12:00:00Z');
 if(dateValues.size>=256)dateValues.clear();
 if(typeof date==='string')dateValues.set(date,v);
 return v;
}
=======
const dateNumber = (date) => Date.parse(date + 'T12:00:00Z');
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
const adjusted = new WeakSet();

function fatigue(player, date) {
  const data = player && player.uxFitness;
  if (!data) return 0;
  if(data.date===date) return Math.max(0,data.fatigue);
  const elapsed = Math.floor((dateNumber(date) - dateNumber(data.date)) / DAY);
  return Math.max(0, data.fatigue - Math.max(0, elapsed - 1) * RECOVERY);
}

function work(player, date, kind, games = 1) {
  if (!player || player.retired || !Number.isFinite(player.rating) || !RATES[kind] || !Number.isInteger(games) || games <= 0) return;
  let data = player.uxFitness;
  if (!data || data.date !== date) {
    data = player.uxFitness = { date, fatigue: fatigue(player, date), games: 0, gain: 0 };
  }
  const current = Number.isFinite(player.ratingExact) ? player.ratingExact : player.rating;
  const potential = Number.isFinite(player.potential) ? player.potential : 99;
<<<<<<< HEAD
  const fade = current <= potential ? 1 : Math.pow(0.5, (current - potential) / 3);
=======
  const fade = Math.pow(0.5, Math.max(0, current - potential) / 3);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  const age = Number.isFinite(player.age) && player.age >= 26 ? 0.5 : 1;
  const rate = RATES[kind] * fade * age;
  let gain = 0;
  for (let i = 0; i < games; i++) gain += rate / (1 + (data.games + i) / 40);
<<<<<<< HEAD
  gain = Math.min(gain, Math.max(0, DAILY_GAIN - data.gain), Math.max(0, 200 - current));
=======
  gain = Math.min(gain, Math.max(0, DAILY_GAIN - data.gain), Math.max(0, 99 - current));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  data.games += games;
  data.gain += gain;
  data.fatigue = clamp(data.fatigue + LOAD[kind] * games, 0, 100);
  player.ratingExact = current + gain;
  player.rating = Math.floor(player.ratingExact + 1e-9);
}

function installBase(engine, simulationModel) {
  const advance = engine.advance;
  if (typeof advance !== 'function') return;
  const modelPath = Object.keys(require.cache).find((key) => /engine[\\/]sim-model\.js$/.test(key));
  const model = simulationModel || (modelPath && require.cache[modelPath].exports);
  const botRating = engine.botRating;
  engine.advance = function advanceWithDevelopment(state) {
    if (!state || !Array.isArray(state.players)) return advance.apply(this, arguments);
    const previous = new Map(state.players.map((p) => [p.id, p.career && p.career.games || 0]));
    let undo;
    if (model && typeof model.carFor === 'function' && typeof botRating === 'function' && typeof engine.difficultyOf === 'function') {
      const carFor = model.carFor;
      model.carFor = function carWithFatigue(player, rating) {
        const penalty = Math.floor(fatigue(player, state.currentDate) / 20);
        if (!penalty || !Number.isFinite(rating)) return carFor.apply(this, arguments);
        const difficulty = engine.difficultyOf(state);
        let low = -100, high = 200;
        for (let i = 0; i < 16; i++) {
          const middle = (low + high) / 2;
          if (botRating(middle, difficulty) < rating) low = middle;
          else high = middle;
        }
        const args = Array.from(arguments);
        args[1] = botRating((low + high) / 2 - penalty, difficulty);
        return carFor.apply(this, args);
      };
      undo = () => { model.carFor = carFor; };
    } else {
      undo = applyFatigue(state);
    }
    let result;
    try { result = advance.apply(this, arguments); } finally { undo(); }
    for (const p of state.players) {
      const count = (p.career && p.career.games || 0) - (previous.get(p.id) || 0);
      if (count > 0) work(p, state.currentDate, 'tournament', count);
    }
    return result;
  };
}

function applyFatigue(state,players=state.players,fixture) {
  const applied = [];
<<<<<<< HEAD
  const event=state.depthEffects&&fixture?.ctId&&!require("./circuit-awards").circuit(state)&&state.customTournaments?.events.find(e=>e.id===fixture.ctId&&e.format==='3v3');
=======
  const event=state.depthEffects&&fixture?.ctId&&state.customTournaments?.events.find(e=>e.id===fixture.ctId&&e.format==='3v3');
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  for (const p of players || []) {
    let penalty = Math.floor(fatigue(p, state.currentDate) / 20);
    if(event&&[fixture.homeId,fixture.awayId].includes(p.teamId)){
      const team=state.depth4?.clubs[p.teamId],stats=state.depth4?.players[p.id];
      const continuity=team?.run>=8&&team.line?.split(',').includes(String(p.id));
      const form=(team?.form||'').split('W').length-1;
      const venue=require('./depth-core').lan(event)?(stats?.[9]>=20?1:stats?.[9]?0:-1):0;
      const boost=venue+(continuity&&form>=3?1:0);
<<<<<<< HEAD
      if(Number.isFinite(p.rating))penalty-=Math.max(0-p.rating+20,Math.min((p.rating>99?200:99)-p.rating,boost));
=======
      if(Number.isFinite(p.rating))penalty-=Math.max(0-p.rating+20,Math.min(99-p.rating,boost));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    }
    if (!penalty || !Number.isFinite(p.rating)) continue;
    p.rating -= penalty;
    if (Number.isFinite(p.ratingExact)) p.ratingExact -= penalty;
    adjusted.add(p);
    applied.push([p, penalty, p.rating]);
  }
  return () => {
    for (const [p, penalty, appliedRating] of applied) {
      if (Number.isFinite(p.ratingExact)) p.ratingExact += penalty;
      if (p.rating === appliedRating || !Number.isFinite(p.ratingExact)) p.rating += penalty;
      else p.rating = Math.floor(p.ratingExact + 1e-9);
      adjusted.delete(p);
    }
  };
}

function installMatches(engine) {
  const playerStates = new WeakMap();
  const playerById = engine.playerById, matchRating = engine.matchRating;
  if (typeof playerById === 'function' && typeof matchRating === 'function') {
    engine.playerById = function playerWithFitnessDate(state) {
      const player = playerById.apply(this, arguments);
      if (player && state) playerStates.set(player, state);
      return player;
    };
    engine.matchRating = function matchRatingWithFatigue(player) {
      const rating = matchRating.apply(this, arguments), state = player && playerStates.get(player);
      return state && !adjusted.has(player) ? rating - Math.floor(fatigue(player, state.currentDate) / 20) : rating;
    };
  }
  // Standard custom 3v3 fixtures draw only from the two clubs, including substitutes.
  function participants(s,f){
    if(f.ctId==null || f.ctFormat || f.sq || !engine.teamById || !engine.playerById || !Array.isArray(s.teams))return;
    const ids=new Set();
    for(const id of [f.homeId,f.awayId]){
      const t=engine.teamById(s,id);
      if(!t || t.national || t.nation || t.duelSide || t.entry || !Array.isArray(t.playerIds) || t.playerIds.length<3)return;
      for(const pid of t.playerIds)ids.add(pid);
    }
    const players=Array.from(ids,id=>engine.playerById(s,id));
    if(players.every(Boolean))return players;
  }
  const active = new WeakSet();
  for (const name of ['simulateFixture', 'simulateNextGame', 'applyUserResult']) {
    const fn = engine[name];
    if (typeof fn !== 'function') continue;
    engine[name] = function matchWithDevelopment(state, fixture) {
      if (!state || !fixture || fixture.ranked || !Array.isArray(state.players) || active.has(state)) return fn.apply(this, arguments);
      const before = (fixture.games || []).length;
      const undo = name === 'applyUserResult' ? null : applyFatigue(state,participants(state,fixture),fixture);
      active.add(state);
      let result;
      try { result = fn.apply(this, arguments); }
      finally { active.delete(state); if (undo) undo(); }
      const kind = fixture.scrimId != null ? 'scrim' : 'tournament';
      const lookup = engine.playerById ? id=>engine.playerById(state,id) : id=>state.players.find(p=>p.id===id);
      for (const game of (fixture.games || []).slice(before)) {
        const ids = new Set((game.homeLines || []).concat(game.awayLines || []).map((line) => line.id));
        for (const id of ids) work(lookup(id), state.currentDate, kind);
      }
      return result;
    };
  }
  engine.runTraining = function noStandardTraining() {
    return { ok: false, error: 'Standard training has been replaced by ranked matches, scrims and tournament matches.' };
  };
}

module.exports = { fatigue, work, installBase, installMatches, AI_REST, LOAD };
