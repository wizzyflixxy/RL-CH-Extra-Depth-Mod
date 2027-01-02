'use strict';

const PREFIX = 'uxwatch:';
const NON_CLUB_FIXTURE_KEYS = ['duelId', 'nationId', 'natId', 'countryId'];

function install(engine, opts = {}) {
  const log = opts.log || (() => {});
  if (!engine) return null;
  if (engine.uxSpectator) return engine.uxSpectator;
  for (const name of ['placeBet', 'userSideId', 'sideLineup', 'userLineup', 'teamById', 'lineupFor', 'advance', 'applyUserResult']) {
    if (typeof engine[name] !== 'function') throw new Error('game ' + name + ' API is unavailable');
  }

  const original = {};
  for (const name of ['placeBet', 'userSideId', 'sideLineup', 'advance', 'nextUserSeries', 'applyUserResult', 'simulateFixture', 'simulateNextGame']) {
    if (typeof engine[name] === 'function') original[name] = engine[name];
  }

  function fixtureById(state, id) {
    return (state && Array.isArray(state.fixtures) ? state.fixtures : []).find((f) => String(f.id) === String(id)) || null;
  }

  function canWatch(state, fixture) {
    if (!state || !fixture || fixture.played || state.userTeamId == null ||
        fixture.homeId == null || fixture.awayId == null || fixture.homeId === fixture.awayId ||
        fixture.homeId === state.userTeamId || fixture.awayId === state.userTeamId ||
        (fixture.ctFormat && fixture.ctFormat !== '3v3') ||
        NON_CLUB_FIXTURE_KEYS.some((key) => fixture[key] != null) ||
        original.userSideId(state, fixture) != null) return false;
    const home = engine.teamById(state, fixture.homeId), away = engine.teamById(state, fixture.awayId);
    if (!home || !away) return false;
    return engine.lineupFor(state, home, fixture).length === 3 && engine.lineupFor(state, away, fixture).length === 3;
  }

  function selectedFixture(state) {
    if (!state || state.uxWatchFixtureId == null) return null;
    const fixture = fixtureById(state, state.uxWatchFixtureId);
    if(!canWatch(state,fixture))return null;
    if(fixture.games?.length){
      const wins=require('./series-score')(fixture);
      if(Math.max(...wins)<Math.ceil(fixture.bestOf/2))[fixture.homeWins,fixture.awayWins]=wins;
    }
    return fixture;
  }

<<<<<<< HEAD
  function dueSelectedCustom(state) {
    const fixture = selectedFixture(state);
    return fixture?.ctId != null && fixture.date <= state.currentDate ? fixture : null;
  }

=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  function clearIfPlayed(state, fixture) {
    if(fixture?.played&&state?.depthWatch?.queue?.length){
      const q=state.depthWatch.queue,i=q.indexOf(fixture.id);
      if(i>=0)q.splice(i,1);
    }
    if (fixture && fixture.played && state && String(state.uxWatchFixtureId) === String(fixture.id)) {
      delete state.uxWatchFixtureId;
    }
  }

  function pendingCustom(state) {
    if(!state)return [];
    if(!state.uxWatchCustom)return [];
    return (state.fixtures || []).filter((fixture) => fixture.ctId != null &&
      fixture.date <= state.currentDate && require("./depth-core").held(state,fixture) && canWatch(state, fixture));
  }

  function action(state, request) {
    if (!state || !request || typeof request !== 'object' || Array.isArray(request)) {
      return { ok: false, error: 'Invalid watch-match request.' };
    }
<<<<<<< HEAD
    if(request.a==='living-world')return engine.livingWorld.action(state,request);
    if(request.a==='focus48')return require('./competitive').train(state,request);
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    if(request.a==='calendar-run')return require('./calendar-run')(engine,state,request);
    if(request.a==='desk')return require('./depth-core').watch(state,request,canWatch);
    if(request.a==='effects'){state.depthEffects=!state.depthEffects;return {ok:true};}
    if(request.a==='sim-one'){
      const f=fixtureById(state,request.id);
      if(!f?.ctId||f.date>state.currentDate||!canWatch(state,f)||state.uxWatchFixtureId===f.id)return {ok:false,error:'Unavailable or already queued'};
      engine.simulateFixture(state,f,Math.random);return {ok:true};
    }
    if(request.a==='undo-depth-ratings')return require('./lan-update').restore(state);
    if(request.a==='lan-ratings'){
      if(!state.customTournaments?.defs?.some(x=>x.name==='EU - Kick Off Open'))return {ok:false,error:'Requires a Kickoff career.'};
      if(!state.koForm26)return require('./lan-update').apply(state,true);
      return require('./global-ratings').apply(state,true);
    }
    if (request.a === 'custom-mode') {
      if (typeof request.enabled !== 'boolean') return { ok: false, error: 'Invalid watch mode.' };
      state.uxWatchCustom = request.enabled;
      return { ok: true, enabled: state.uxWatchCustom };
    }
    if (request.a === 'simulate-custom') {
      if (!state.uxWatchCustom) return { ok: false, error: 'Turn on custom tournament watch mode first.' };
      const fixtures = pendingCustom(state).filter((fixture) => String(fixture.id) !== String(state.uxWatchFixtureId) && !fixture.games?.length && !state.depthWatch?.queue.includes(fixture.id));
      for (const fixture of fixtures) engine.simulateFixture(state, fixture, Math.random);
      return { ok: true, count: fixtures.length };
    }
    const active=selectedFixture(state);
    if((request.a==='clear'||request.a==='watch'&&String(request.fixtureId)!==String(active?.id))&&active&&(active.games?.length||state.pendingMatch===active.id||active.simmingGames))
      return {ok:false,error:'Finish the watched series before switching fixtures.'};
    if (request.a === 'clear') {
      delete state.uxWatchFixtureId;
      return { ok: true, fixtureId: null };
    }
    if (request.a !== 'watch') return { ok: false, error: 'Unknown watch-match action.' };
    const fixture = fixtureById(state, request.fixtureId);
    if (!canWatch(state, fixture)) {
      return { ok: false, error: 'Choose an unplayed 3v3 match between two other clubs.' };
    }
    state.uxWatchFixtureId = fixture.id;
    return { ok: true, fixtureId: fixture.id, date: fixture.date, homeId: fixture.homeId, awayId: fixture.awayId };
  }

  engine.placeBet = function watchMatchAction(state, kind) {
    if (typeof kind !== 'string' || !kind.startsWith(PREFIX)) return original.placeBet.apply(this, arguments);
    let request;
    try { request = JSON.parse(kind.slice(PREFIX.length)); }
    catch (e) { return { ok: false, error: 'Invalid watch-match request.' }; }
    try { return action(state, request); }
    catch (e) {
      log('watch match: action failed: ' + e.stack);
      return { ok: false, error: 'Could not schedule that match to watch.' };
    }
  };

  engine.userSideId = function userSideIdWithWatch(state, fixture) {
    if (selectedFixture(state) === fixture) return fixture.homeId;
    return original.userSideId.apply(this, arguments);
  };

  engine.sideLineup = function sideLineupForWatch(state, fixture) {
    if (selectedFixture(state) !== fixture) return original.sideLineup.apply(this, arguments);
    const previousTeam = state.userTeamId;
    state.userTeamId = fixture.homeId;
    try { return engine.userLineup(state); }
    finally { state.userTeamId = previousTeam; }
  };

  function withQueuedFixtureAsUser(state, callback, context, args) {
    const fixture = selectedFixture(state);
    // A held custom match already stops the calendar. Do not impersonate
    // the user's club here, or the host can pick it up as their own fixture.
    if (!fixture || fixture.ctId!=null) return callback.apply(context, args);
    const previousHome = fixture.homeId;
    fixture.homeId = state.userTeamId;
    try { return callback.apply(context, args); }
    finally { fixture.homeId = previousHome; }
  }

  engine.advance = function advanceToWatchMatch(state) {
<<<<<<< HEAD
    const current=dueSelectedCustom(state);
    if(current&&state.pendingMatch==null)
=======
    const current=selectedFixture(state);
    if(current?.ctId!=null&&current.date<=state.currentDate&&state.pendingMatch==null)
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
      return {stopped:'matchday',fixtureId:current.id};
    const result = withQueuedFixtureAsUser(state, original.advance, this, arguments);
    clearIfPlayed(state, fixtureById(state, state && state.uxWatchFixtureId));
    return result && result.stopped === 'watch-selection' ? { stopped: 'day' } : result;
  };
  if (original.nextUserSeries) {
    engine.nextUserSeries = function nextUserSeriesToWatchMatch(state) {
      const current=selectedFixture(state);
      if(current?.ctId!=null&&current.date<=state.currentDate&&current.games?.length)return current;
      const result = withQueuedFixtureAsUser(state, original.nextUserSeries, this, arguments);
      clearIfPlayed(state, fixtureById(state, state && state.uxWatchFixtureId));
      return result;
    };
  }

  engine.applyUserResult = function applyWatchedResult(state, fixture) {
    if (selectedFixture(state) !== fixture) return original.applyUserResult.apply(this, arguments);
    const previousTeam = state.userTeamId;
    state.userTeamId = fixture.homeId;
    try {
      const result = original.applyUserResult.apply(this, arguments);
      clearIfPlayed(state, fixture);
      return result;
    } finally { state.userTeamId = previousTeam; }
  };

  for (const name of ['simulateFixture', 'simulateNextGame']) {
    if (!original[name]) continue;
    engine[name] = function clearSimulatedWatch(state, fixture) {
      const result = original[name].apply(this, arguments);
      clearIfPlayed(state, fixture);
      return result;
    };
  }

<<<<<<< HEAD
  engine.uxSpectator = { canWatch, pendingCustom, dueSelectedCustom };
=======
  engine.uxSpectator = { canWatch, pendingCustom };
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  log('watch match installed');
  return engine.uxSpectator;
}

module.exports = { install };
