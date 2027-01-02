'use strict';
// Runs the custom tournaments of a career's world (definitions: ct-format.js). State: state.customTournaments = { v, defs, events }.
// They live apart from state.events, so the official season, its points tables and qualification code never see them; matches are
// ordinary fixtures (ctId). A stage is played round by round: your match is a fixture you play, every other match is simulated when due.
// Slots use the game's own format, so engine/events.js helpers (resolveRef, buildGsl, slotDepth) work on them.
const F = require('./ct-format');
const desk=require('./depth-core');
const snapshot = require('./match-snapshot');
<<<<<<< HEAD
const living = require('./living-world');
const identity = require('./competitive');
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
const { mvpFromFixtures } = require('./ux-awards');

const { BYE, records, ranked } = F;
const addDays = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const addYears = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCFullYear(t.getUTCFullYear() + n); return t.toISOString().slice(0, 10); };
const days = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);

// ---------- stage building (pure, `ev` = the game's engine/events.js) ----------
const snake = (ids, g) => { const out = Array.from({ length: g }, () => []); ids.forEach((id, i) => { const row = Math.floor(i / g), c = i % g; out[row % 2 ? g - 1 - c : c].push(id); }); return out; };
const seedOrder = (size) => { let o = [0]; while (o.length < size) o = o.flatMap((x) => [x, o.length * 2 - 1 - x]); return o; };

function bracket(ev, cfg, n) {
  const size = F.bracketSize(n), k = Math.log2(size), double = cfg.type === 'double', A = cfg.advance;
  const rounds = !double ? k - Math.log2(A) : A === 1 ? k : Math.log2((2 * size) / A); // winners-side rounds
  const slots = [];
  let r = 0, no = 0;
  const round = (pairs, stage, side) => { const made = pairs.map(([a, b]) => { const s = { id: 'm' + (++no), r, stage, side, bestOf: cfg.bestOf, a, b }; slots.push(s); return s.id; }); r++; return made; };
  const pairUp = (ids, ref) => Array.from({ length: ids.length / 2 }, (_, i) => [ref(ids[2 * i]), ref(ids[2 * i + 1])]);
  const name = (matches, side) => (!double && A === 1 && matches === 1 ? 'final' : !double && A === 1 && matches === 2 ? 'semi' : !double && A === 1 && matches === 4 ? 'quarter' : side);
  const o = seedOrder(size);
  const hybrid = cfg.type === 'hybrid';
  let up = hybrid ? [] : round(Array.from({ length: size / 2 }, (_, i) => [ev.seed(o[2 * i]), ev.seed(o[2 * i + 1])]), name(size / 2, 'upper'), 'upper');
  if (hybrid) { // 8 clubs: seeds 1-4 start in the upper bracket, 5-8 in lower round 1; the upper quarter-final losers drop into the lower quarter-finals
    const [a, b] = round([[ev.seed(0), ev.seed(3)], [ev.seed(1), ev.seed(2)]], 'upper', 'upper');
    r--; // lower round 1 is played alongside the upper quarter-finals
    const [x, y] = round([[ev.seed(4), ev.seed(7)], [ev.seed(5), ev.seed(6)]], 'lower', 'lower');
    const [p, q] = round([[ev.loserOf(a), ev.winnerOf(x)], [ev.loserOf(b), ev.winnerOf(y)]], 'lower', 'lower');
    const [s1, s2] = round([[ev.winnerOf(a), ev.winnerOf(q)], [ev.winnerOf(b), ev.winnerOf(p)]], 'upper', 'upper');
    round([[ev.winnerOf(s1), ev.winnerOf(s2)]], 'final', 'upper');
  } else if (!double) {
    for (let i = 1; i < rounds; i++) up = round(pairUp(up, ev.winnerOf), name(up.length / 2, 'upper'), 'upper');
  } else {
    let low = round(pairUp(up, ev.loserOf), 'lower', 'lower');
    for (let i = 2; i <= rounds; i++) {
      up = round(pairUp(up, ev.winnerOf), 'upper', 'upper');
      low = round(low.map((id, j) => [ev.winnerOf(id), ev.loserOf(up[up.length - 1 - j])]), 'lower', 'lower');
      if (i < rounds) low = round(pairUp(low, ev.winnerOf), 'lower', 'lower');
    }
    if (A === 1) round([[ev.winnerOf(up[0]), ev.winnerOf(low[0])]], 'final', 'upper');
  }
  if (A === 1) slots[slots.length - 1].bestOf = cfg.finalBestOf || cfg.bestOf;
  return slots;
}

// every pair of a group once (circle method): one round = one match for every club
function roundRobin(group, gi, bestOf) {
  const ids = group.length % 2 ? group.concat(null) : group.slice(), n = ids.length, out = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = ids[i], b = ids[n - 1 - i];
      if (a != null && b != null) out.push({ id: 'g' + gi + '-' + r + '-' + i, r, group: gi, stage: 'group', bestOf, teamA: a, teamB: b });
    }
    ids.splice(1, 0, ids.pop());
  }
  return out;
}

function buildStage(ev, cfg, seeds) {
  const st = { type: cfg.type, seeds: seeds.slice(), round: 0, slots: [] };
  if (cfg.type === 'single' || cfg.type === 'double' || cfg.type === 'hybrid') st.slots = bracket(ev, cfg, seeds.length);
  if (cfg.type === 'groups') { st.groups = snake(seeds, cfg.groups); st.slots = st.groups.flatMap((g, i) => roundRobin(g, i, cfg.bestOf)); }
  if (cfg.type === 'gsl') {
    st.groups = snake(seeds, seeds.length / cfg.groupSize);
    st.slots = st.groups.flatMap((g, i) => {
      const own = (cfg.groupSize === 8 ? ev.buildGsl8 : ev.buildGsl)('G' + i, cfg.bestOf);
      for (const s of own) { s.group = i; s.r = ev.slotDepth(own, s.id); for (const side of ['a', 'b']) if (s[side].seed != null) s[side === 'a' ? 'teamA' : 'teamB'] = g[s[side].seed]; }
      return own;
    });
  }
  if (cfg.type === 'swiss') {
    st.wins = cfg.wins;
    if ((cfg.groups || 1) > 1) st.groups = snake(seeds, cfg.groups);
  }
  for (const slot of st.slots) slot.bestOf = F.roundBestOf(cfg, slot.r, slot.bestOf);
  return st;
}

// Next Swiss round: clubs with the same record meet (best v worst), without rematches while there is another way; an odd club out gets a free win.
function swissRound(st, bestOf) {
  if (st.groups) {
    let made = false;
    st.groups.forEach((seeds, group) => {
      const part = { seeds, wins: st.wins, round: st.round, slots: st.slots.filter((s) => s.group === group) };
      const before = part.slots.length;
      if (swissRound(part, bestOf)) {
        st.slots.push(...part.slots.slice(before).map((slot) => ({ ...slot, id: 'g' + group + '-' + slot.id, group })));
        made = true;
      }
    });
    return made;
  }
  const rec = records(st), played = new Set(st.slots.map((s) => [s.teamA, s.teamB].sort().join()));
  const positions=new Map(st.seeds.map((id,i)=>[id,i]));
  const free = new Set(st.slots.filter((s) => s.teamB === BYE).map((s) => s.teamA));
  const byes = (id) => (free.has(id) ? 1 : 0);
  const live = st.seeds.filter((id) => rec[id].w < st.wins && rec[id].l < st.wins)
    .sort((a, b) => rec[b].w - rec[a].w || rec[a].l - rec[b].l || positions.get(a) - positions.get(b));
  if (!live.length) return false;
  const pairs = [];
  if (live.length % 2) {
    let i = live.length - 1;
    while (i > 0 && byes(live[i])) i--;
    pairs.push([live.splice(i, 1)[0], BYE]);
  }
  const same = (a, b) => rec[a].w === rec[b].w && rec[a].l === rec[b].l;
  let steps = 0;
  const go = (rest, strict) => {
    if (!rest.length) return [];
    const a = rest[0], others = rest.slice(1);
    for (const b of others.filter((x) => same(a, x)).reverse().concat(others.filter((x) => !same(a, x)))) {
      if (strict && (played.has([a, b].sort().join()) || ++steps > 5000)) continue; // the cap: a search with no answer must not hang the game
      const tail = go(others.filter((x) => x !== b), strict);
      if (tail) return [[a, b], ...tail];
    }
    return null;
  };
  pairs.unshift(...(go(live, true) || go(live, false) || []));
  const r = st.round;
  pairs.forEach(([a, b], i) => st.slots.push({ id: 's' + r + '-' + i, r, stage: 'group', bestOf, teamA: a, teamB: b }));
  return true;
}

// every club of the stage, best first; the first `advance` go on
function stageOrder(ev, st) {
  const positions=new Map(st.seeds.map((id,i)=>[id,i])), seed=id=>positions.get(id) ?? -1;
  if (st.type === 'swiss' && !st.groups) return ranked(st, st.seeds);
  if (st.type === 'swiss') {
    const tables = st.groups.map((g) => ranked(st, g)), out = [];
    for (let place = 0; out.length < st.seeds.length; place++) out.push(...ranked(st, tables.map((t) => t[place]).filter((x) => x != null)));
    return out;
  }
  if (st.type === 'groups') {
    const tables = st.groups.map((g) => ranked(st, g)), out = [];
    for (let place = 0; out.length < st.seeds.length; place++) out.push(...ranked(st, tables.map((t) => t[place]).filter((x) => x != null)));
    return out;
  }
  // brackets: the clubs still standing (won their last match), then the others by how late they went out
  const last = {};
  for (const s of st.slots) for (const id of [s.teamA, s.teamB]) if (id != null && id !== BYE && s.winner != null) if (!last[id] || s.r >= last[id].r) last[id] = s;
  const alive = (id) => !last[id] || last[id].winner === id;
  if (st.type === 'gsl') {
    const q = st.groups.map((_, i) => ev.groupQualifiers(st.slots.filter((s) => s.group === i), 'G' + i));
    const through = q[0].flatMap((_, place) => q.map((x) => x[place]));
    return through.concat(st.seeds.filter((id) => !through.includes(id)).sort((a, b) => last[b].r - last[a].r || seed(a) - seed(b)));
  }
  const lower = (id) => (last[id] && last[id].side === 'lower' ? 1 : 0);
  return st.seeds.slice().sort((a, b) => (alive(b) - alive(a)) || (alive(a) ? lower(a) - lower(b) : last[b].r - last[a].r) || seed(a) - seed(b));
}

const roundsOf = (st) => (st.type === 'swiss' ? 2 * st.wins - 1 : 1 + Math.max(0, ...st.slots.map((s) => s.r)));

// The official events of a career's first season per roster year, for the World editor's calendar: a throw-away league per year.
function officialCalendar(engine, real, years, eventsModule) {
  const out = {};
  for (const year of years) {
    let seed = 1; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const s = engine.generateLeague({ teamName: real.regions[0].teams[0].name, real, startDate: engine.careerStartFor(year), calendar: 'rlcs', economy: 'real' }, rnd);
    const events = new Map(); // seven regions play most of the mod's events on the same days: one line each
    for (const e of s.events || []) {
      if (!e.startDate || !e.endDate) continue;
      const name = String(e.name).replace(/^(EU|NA|SAM|OCE|MENA|APAC|SSA) /, '');
      const places = Array.from({ length: 16 }, (_, i) => i + 1);
      const options = { real: true, region: s.userRegion };
      const meta = { kind: e.kind, split: e.split, index: e.index,
        points: eventsModule && eventsModule.pointsFor ? places.map((p) => eventsModule.pointsFor(e.kind, p)) : [],
        prizes: eventsModule && eventsModule.prizeFor ? places.map((p) => eventsModule.prizeFor(e.kind, p, options)) : [] };
      events.set(name + e.startDate, [e.startDate, e.endDate, name, meta]);
    }
    for (const e of [...((s.uxMajors || {}).events || []), ...((s.tierB || {}).cups || []), ...((s.duels || {}).events || [])]) {
      if (!e.startDate || !e.endDate) continue;
      const name = String(e.name).replace(/^(EU|NA|SAM|OCE|MENA|APAC|SSA) /, '');
      if (!events.has(name + e.startDate)) events.set(name + e.startDate, [e.startDate, e.endDate, name]);
    }
    out[year] = { start: s.currentDate, events: [...events.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1)) };
  }
  return out;
}

// The game needs an official calendar even when every official event is disabled.
// Supply it only during game calculations, without scheduling or displaying those events.
function installCalendar(engine) {
  if (!engine || engine.__ctCalendar) return;
  const withCalendar = (s, fn) => {
    const base = s && s.baseTournaments;
    if (!base || (base.season != null && base.season !== s.season) || !Array.isArray(s.events) || s.events.length ||
        !Array.isArray(base.nativeEvents) || !base.nativeEvents.length) return fn();
    const calendar = base.nativeEvents.slice().sort((a, b) => a.startDate.localeCompare(b.startDate))
      .map((e) => ({ ...e, stage: 'done', skipped: true }));
    const end = calendar.reduce((last, e) => e.endDate > last ? e.endDate : last, calendar[0].endDate);
    const unfinished = s.customTournaments && s.customTournaments.events.some((e) => e.status !== 'done' && e.startDate <= end);
    const hold = s.currentDate < end || unfinished;
    calendar.push({ kind: 'ct-calendar', stage: hold ? 'group' : 'done', startDate: addDays(s.currentDate, 30), endDate: end, groups: [], slots: [], skipped: true });
    const events = s.events;
    s.events = calendar;
    try { return fn(); } finally { s.events = events; }
  };
  for (const name of ['advance', 'nextUserSeries', 'processDailyEvents', 'transferWindow', 'transferWindows', 'seasonComplete', 'rlcsSeasonComplete']) {
    const original = engine[name];
    if (typeof original !== 'function') continue;
    engine[name] = function withDisabledCalendar(s) { return withCalendar(s, () => original.apply(this, arguments)); };
  }
  engine.__ctCalendar = true;
}

function install(engine, ev, opts = {}) {
  const log = opts.log || (() => {});
  if (!engine || engine.customTournaments || !ev) return null;
  installCalendar(engine);
  const safe = (what, fn) => { try { return fn(); } catch (e) { log('custom tournaments: ' + what + ' failed: ' + e.stack); return undefined; } };
  const team = (s, id) => engine.teamById(s, id);
  const player = (s, id) => engine.playerById(s, id);
  const money = (n) => (engine.fmtMoney ? engine.fmtMoney(n) : '$' + n);
  const open = (s) => !!(s && s.customTournaments && s.customTournaments.events.some((e) => e.status !== 'done'));
  const mine = (s, a, b) => a === s.userTeamId || b === s.userTeamId;
  let activeBaseEvents = new Set(), activeState = null, pendingBaseEvents = [];
  const disabledFor = (real) => {
    const disabled = new Set(F.cleanDisabledBaseEvents(real && real.disabledBaseTournaments));
    for (const t of Array.isArray(real && real.customTournaments) ? real.customTournaments : []) {
      const key = F.baseEventKey(t && t.replaces);
      if (key) disabled.add(key);
    }
    return disabled;
  };
  const rememberBaseEvents = (state, events) => {
    if (state && state.baseTournaments && state.baseTournaments.season !== state.season) {
      state.baseTournaments.nativeEvents = [];
      state.baseTournaments.season = state.season;
    }
    const target = state && state.baseTournaments ? state.baseTournaments.nativeEvents : pendingBaseEvents;
    const seen = new Set(target.map((e) => F.baseEventKey(e) + '@' + e.startDate));
    for (const e of events) {
      const key = F.baseEventKey(e);
      if (key && !seen.has(key + '@' + e.startDate)) { target.push(e); seen.add(key + '@' + e.startDate); }
    }
  };
  function withBaseContext(state, fn) {
    const previousEvents = activeBaseEvents, previousState = activeState;
    activeBaseEvents = new Set(F.cleanDisabledBaseEvents(state && state.baseTournaments && state.baseTournaments.disabled));
    activeState = state || null;
    try { return fn(); }
    finally { activeBaseEvents = previousEvents; activeState = previousState; }
  }
  const buildSeasonPlan = ev.buildSeasonPlan;
  if (typeof buildSeasonPlan === 'function') ev.buildSeasonPlan = function buildSeasonPlanWithoutReplacedEvents() {
    const plan = buildSeasonPlan.apply(this, arguments);
    if (!activeBaseEvents.size || !Array.isArray(plan)) return plan;
    const removed = plan.filter((e) => activeBaseEvents.has(F.baseEventKey(e)));
    if (removed.length) rememberBaseEvents(activeState, removed);
    return plan.filter((e) => !activeBaseEvents.has(F.baseEventKey(e)));
  };

  // ---------- planning ----------
  // the k-th yearly edition of a definition as an event (k = 0: the dates in the world)
  function plan(s, def, k) {
    const u = s.customTournaments;
    const stages = def.stages.map((x) => ({ ...x, start: addYears(x.start, k), end: addYears(x.end, k) }));
    u.events.push({ id: s.nextId++, defId: def.id, k, name: def.name, ...(def.colour ? { colour: def.colour } : {}), format: def.format || '3v3', startDate: stages[0].start, endDate: stages[stages.length - 1].end, status: 'pending', plan: stages, at: 0, stages: [], field: [], standings: [], championId: null, awards: [] });
  }
  function start(s, defs, disabled, nativeEvents) {
    const c = F.cleanTournaments(defs);
    const allDisabled = F.cleanDisabledBaseEvents(disabled);
    for (const def of c.valid) if (def.replaces && !allDisabled.includes(def.replaces)) allDisabled.push(def.replaces);
    if (allDisabled.length) s.baseTournaments = { disabled: allDisabled, nativeEvents: Array.isArray(nativeEvents) ? nativeEvents : [], season: s.season };
    if (!c.valid.length) return;
    s.customTournaments = { v: 1, defs: c.valid, events: [] };
    const soonest = addDays(s.currentDate, 2);
    for (const def of c.valid) {
      let k = 0;
      while (def.repeat && k < 60 && addYears(def.stages[0].start, k) < soonest) k++;
      if (addYears(def.stages[0].start, k) >= soonest) plan(s, def, k);
    }
  }

  // ---------- the field ----------
  const strength = (s, t) => { if(!engine.teamStrength||!engine.autoLineup)return t.strength||0; try { return engine.teamStrength(s, engine.autoLineup(s, t)); } catch (e) { return t.strength || 0; } };
  const eligible = (s) => s.teams.filter((t) => !t.nation && !t.national && !t.duelSide && t.region && (t.playerIds || []).length >= 3);
  const points = (s, t) => ((/_b$/.test(t.region) && s.tierB && s.tierB.ranking ? s.tierB.ranking[t.region] : s.ranking) || {})[t.id] || 0;
  // winners of official events, kept as they finish (the game replaces its own events every season)
  function logOfficial(s) {
    const u = s.customTournaments, log = u.official || (u.official = []);
<<<<<<< HEAD
    const keys = new Set(log.map(r => r.key));
    const unseen = key => { if (keys.has(key)) return false; keys.add(key); return true; };
    let definitions;
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    for (const list of [s.events || [], ...Object.values(s.regionEvents || {})]) for (const x of list) {
      if (x.stage !== 'done' || !F.OFFICIAL[x.kind] || !x.endDate) continue;
      const id = x.championId != null ? x.championId : ((x.standings || [])[0] || {}).teamId;
      const key = x.kind + ':' + (x.regionId || '') + ':' + x.endDate;
<<<<<<< HEAD
      if (id != null && unseen(key)) log.push({ key, kind: x.kind, teamId: id, date: x.endDate });
    }
    for (const e of u.events) {
      if (e.status !== 'done') continue;
      if (!definitions) definitions = new Map(u.defs.map(d => [d.id,d]));
      const def = definitions.get(e.defId);
      if (!def || !def.replaces) continue;
      const kind = def.replaces.split(':')[0], teamId = e.championId != null ? e.championId : ((e.standings || [])[0] || {}).teamId;
      const key = 'replacement:' + e.defId + ':' + e.k;
      if (teamId != null && F.OFFICIAL[kind] && unseen(key)) log.push({ key, kind, teamId, date: e.endDate });
=======
      if (id != null && !log.some((r) => r.key === key)) log.push({ key, kind: x.kind, teamId: id, date: x.endDate });
    }
    for (const e of u.events) {
      const def = u.defs.find((x) => x.id === e.defId);
      if (e.status !== 'done' || !def || !def.replaces) continue;
      const kind = def.replaces.split(':')[0], teamId = e.championId != null ? e.championId : ((e.standings || [])[0] || {}).teamId;
      const key = 'replacement:' + e.defId + ':' + e.k;
      if (teamId != null && F.OFFICIAL[kind] && !log.some((r) => r.key === key)) log.push({ key, kind, teamId, date: e.endDate });
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    }
    u.official = log.filter((r) => days(r.date, s.currentDate) < 400);
  }
  function nativeField(s, e, def) {
    const key = F.baseEventKey(def.replaces), plans = s.baseTournaments && s.baseTournaments.nativeEvents || [];
    const native = plans.filter((x) => F.baseEventKey(x) === key)
      .sort((a, b) => Math.abs(days(a.startDate, e.startDate)) - Math.abs(days(b.startDate, e.startDate)))[0];
    if (!native || typeof engine.seedEvent !== 'function') return [];
    if (!Array.isArray(native.field) || !native.field.length) {
      const events = s.events || (s.events = []), added = !events.includes(native);
      if (added) events.push(native);
      try { engine.seedEvent(s, native, { region: s.userRegion }); }
      finally {
        const index = events.indexOf(native);
        if (added && index >= 0) events.splice(index, 1);
        s.fixtures = s.fixtures.filter((f) => f.eventId !== native.id);
      }
    }
    return Array.isArray(native.field) ? native.field.slice() : [];
  }
  function draw(s, e, def, rand,indexes) {
    const u = s.customTournaments;
    const applyMonthly=F.monthlyRules(def);if(applyMonthly){
      e.plan[0]={...def.stages[0],start:e.startDate,end:e.endDate};
    }
    // a tournament that feeds this one, still being played and ending before it starts, is waited for
    const feeds = def.qualify.map((q) => q.from).concat(def.circuit ? def.circuit.from : [], (def.resultExclusions || []).map((r) => r.from));
    if (feeds.some((id) => u.events.some((x) => x.defId === id && x.status !== 'done' && x.endDate < e.startDate))) return;
    const ranked = indexes.ranked??=eligible(s).map((t) => ({ t, p: points(s, t), v: strength(s, t) })).sort((a, b) => b.p - a.p || b.v - a.v || a.t.id - b.t.id);
    // strongest by rating here: a region's best clubs, whatever they have played so far
    const best = indexes.best??=ranked.slice().sort((a, b) => b.v - a.v || b.p - a.p || a.t.id - b.t.id);
    const base = (t) => t.region.replace(/_b$/, ''), inRegion = (id) => (x) => !id || base(x.t) === (id === 'user' ? base(s.userRegion || '') : id);
    const excluded = new Set(def.excluded || []);
    const results = new Set(), rankedById = new Map(ranked.map((x) => [x.t.id, x.t]));
    for (const rule of def.resultExclusions || []) {
      const previous = u.events.filter((x) => x.defId === rule.from && x.status === 'done' && !x.skipped && x.endDate < e.startDate).sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
      for (const placing of (previous && previous.standings) || []) {
        const club = rankedById.get(placing.teamId);
        if (club && (!('club' in rule) || club.name === rule.club) && placing.placement >= 1 && placing.placement <= rule.upTo) {
          excluded.add(club.name);
          results.add(club.name + ' finished #' + placing.placement + ' in ' + previous.name);
        }
      }
    }
    if (results.size) note(s, e.name + ': clubs excluded by results', [...results].join('; ') + '.');
    const field = new Set(), byId = new Map(ranked.filter((x) => !excluded.has(x.t.name)).map((x) => [x.t.id, x]));
    const own = ranked.find((x) => x.t.id === s.userTeamId);
    if (def.mine && own && excluded.has(own.t.name)) note(s, e.name + ': your club is excluded', 'Your club cannot play because of this tournament’s exclusion rules.');
    const entries=new Map();
    const take=(ids,n,source)=>{
      for(const [place,id] of ids.entries()){
        if(n<=0||field.size>=def.teams)break;
        if(!byId.has(id)||field.has(id))continue;
        field.add(id);n--;
        if(source)entries.set(id,{qualifier:/open|qualif|\bqual\b|play.in/i.test(source),priority:place+1});
      }
    };
    const customEntry = def.mine || (def.invited || []).length || def.defending || def.qualify.length || def.circuit || def.official.length || def.ranking.length || def.regions.length || def.wildcards || def.limits.skipTop || def.limits.orgless !== 'any';
    const monthly=applyMonthly?desk.monthlyField(s,e,def,byId,rand):null;
    if(monthly) take(monthly,def.teams);
    else if (def.replaces && !customEntry) {
      take(nativeField(s, e, def), def.teams);
      take(best.map((x) => x.t.id), def.teams - field.size);
    } else {
      // earned places first: they are not subject to the limits
      if (def.mine) take([s.userTeamId], 1);
      const invited = def.invited || [];
      const byName = new Map();
      for(const x of ranked) if(!byName.has(x.t.name)) byName.set(x.t.name,x);
      const missing = invited.filter((name) => !byName.has(name));
      if (missing.length) note(s, e.name + ': invited clubs unavailable', 'These clubs could not be invited: ' + missing.join(', ') + '. Other clubs take their places.');
      take(invited.map((name) => { const x = byName.get(name); return x && x.t.id; }), invited.length);
      const before = (id) => u.events.filter((x) => x.defId === id && x.status === 'done' && !x.skipped && x.endDate < e.startDate && days(x.endDate, e.startDate) < 367).pop();
      const last = def.defending ? before(def.id) : null;
      if (last) take(last.standings.map((x) => x.teamId), def.defending);
      // A LAN title earns one regional league berth. The champion does not bypass league play.
      const sourceName=id=>u.defs.find(d=>d.id===id)?.name;
      const isLAN=q=>/^Kick[ -]?Off$/i.test(sourceName(q.from));
      const lanFeed=/^(Finals|Club Finale)$/i.test(def.name)&&def.qualify.find(isLAN);
      const lan=lanFeed&&before(lanFeed.from);
      const champion=lan?.championId??lan?.standings?.[0]?.teamId;
      const leagueFeeds=def.qualify.filter(q=>/ - League$/i.test(sourceName(q.from)));
      const region=byId.get(champion)?.t.region?.replace(/_b$/,'').toUpperCase();
      const bonus=lan&&leagueFeeds.length===7&&(leagueFeeds.find(q=>before(q.from)?.standings.some(x=>x.teamId===champion))||
        leagueFeeds.find(q=>sourceName(q.from)===region+' - League'));
      if(bonus)e.bonusLeague=bonus.from;
      for(const q of def.qualify){
        if(bonus&&q===lanFeed)continue;
        const from=before(q.from);
        if(from)take(from.standings.map(x=>x.teamId),q.places+Number(q===bonus),sourceName(q.from));
      }
      if (def.circuit) take(F.circuitTable(u.events, def.circuit.from, e.startDate).map((x) => x.teamId), def.circuit.places);
      for (const r of def.official) {
        take((u.official || []).filter((w) => w.kind === r.event && w.date < e.startDate && days(w.date, e.startDate) < 367 && byId.has(w.teamId) && inRegion(r.region)(byId.get(w.teamId)))
          .sort((a, b) => b.date.localeCompare(a.date)).map((w) => w.teamId), r.places);
      }
      // the others can be limited
      const top = new Set(best.slice(0, def.limits.skipTop).map((x) => x.t.id));
      const allowed = (x) => byId.has(x.t.id) && !top.has(x.t.id) && (def.limits.orgless === 'any' || !!x.t.orgless === (def.limits.orgless === 'only'));
      const ids = (list, region) => list.filter((x) => allowed(x) && inRegion(region)(x)).map((x) => x.t.id);
      for (const r of def.ranking) take(ids(ranked, r.region), r.places);
      for (const r of def.regions) take(ids(best, r.id), r.count);
      if (def.wildcards) {
        const draw = ids(best).filter((id) => !field.has(id));
        for (let i = draw.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [draw[i], draw[j]] = [draw[j], draw[i]]; }
        take(draw, def.wildcards);
      }
      take(ids(best), def.teams);
    }
    if (field.size < def.teams) {
      e.status = 'done'; e.skipped = true;
      note(s, e.name + ' is called off', 'Not enough clubs fit its entry rules.');
      if (def.repeat) plan(s, def, e.k + 1);
      return;
    }
    e.field = monthly || ranked.map((x) => x.t.id).filter((id) => field.has(id));
    const drawOrder=require('./kickoff-lan-draw')(e,e.field,byId,entries)||require('./depth-seeds')(e.field,byId,entries,/\bLAN\b|^Kick Off$|^Finals$|^Esport World Cup$/i.test(e.name),['single','double','hybrid'].includes(e.plan[0]?.type));
    e.field=drawOrder.field;
    if(drawOrder.labels)e.regionalSeeds=drawOrder.labels;
    e.stages = [buildStage(ev, e.plan[0], e.field)];
<<<<<<< HEAD
    if (indexes.livingWorld && (!e.format || e.format === '3v3') && (e.field.includes(s.userTeamId) || desk.lan(e))) {
      living.publish(s, 'Preview', e.name + ' field confirmed', e.field.length + ' clubs · ' + e.startDate);
    }
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    if(e.potDraw)e.stages[0].slots.at(-1).upperAdvantage=1;
    e.status = 'live';
    if (field.has(s.userTeamId)) note(s, e.name + ': you are in', 'Your club plays the ' + e.name + ' from ' + e.startDate + ' to ' + e.endDate + '.');
  }

  // ---------- matches ----------
  const note = (s, title, body) => { if (s.inbox) s.inbox.push({ id: s.nextId++, date: s.currentDate, unread: true, resolved: false, type: 'news', link: 'inbox', title, body }); };
  function createFixture(s, e, slot, date) {
    const fx = { id: s.nextId++, eventId: e.id, ctId: e.id, ctStage: e.at, slotId: slot.id, stage: slot.stage, round: 0, homeId: slot.teamA, awayId: slot.teamB, date, played: false, overtime: false, userPlayed: false,
      bestOf: slot.bestOf, games: [], homeWins: 0, awayWins: 0, homeGoals: 0, awayGoals: 0, scorerIds: [], assistIds: [], mvpId: -1 };
<<<<<<< HEAD
    if(desk.lan(e))fx.crLan=true;
    const phase=e.stages[e.at];
    if(phase.type==='swiss'||phase.type==='gsl'){
      const limit=phase.type==='swiss'?phase.wins-1:1;
      const danger=[fx.homeId,fx.awayId].filter(id=>phase.slots.filter(m=>m.winner!=null&&m.winner!==id&&(m.teamA===id||m.teamB===id)).length>=limit);
      if(danger.length)fx.crDanger=danger;
    }
    if(slot.side==='lower'||e.stages[e.at]?.type==='single'||e.stages[e.at]?.type==='hybrid'&&slot.stage==='semi')fx.crElim=true;
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    if(slot.upperAdvantage){fx.homeWins=1;fx.upperAdvantage=1;}
    if(e.stages[e.at]?.openDays){
      fx.openDay=slot.r<7?1:2;
      fx.openBracket=slot.side;
    }
    if (e.format && e.format !== '3v3') {
      if (!engine.uxScrims || !engine.uxScrims.tournamentSquads) return null;
      fx.ctFormat = e.format;
      fx.fmt = e.format;
      fx.sq = engine.uxScrims.tournamentSquads(s, fx);
      if (!fx.sq) return null;
    }
    slot.fixtureId = fx.id; s.fixtures.push(fx);
    return fx;
  }
  function harvest(slot, fx) {
    if (!fx || !fx.played) return;
    slot.winner = fx.homeWins > fx.awayWins ? fx.homeId : fx.awayId;
    slot.gd = Math.abs(fx.homeWins - fx.awayWins);
    slot.score = [fx.homeWins, fx.awayWins]; // home = teamA; the screens keep it after the game drops the match
  }

  const watchMode = s => !!engine.uxSpectator && (s.uxWatchCustom ?? (s.mode!=='player'));
<<<<<<< HEAD
  const holdForWatching = (s, fx) => !!(
    (s.uxWatchFixtureId != null && String(s.uxWatchFixtureId) === String(fx.id) && engine.uxSpectator?.canWatch(s, fx)) ||
    fx.games?.length ||
    (s.mode !== 'player' && watchMode(s) && desk.held(s, fx) && engine.uxSpectator.canWatch(s, fx))
  );
=======
  const holdForWatching = (s, fx) => !!(s.uxWatchFixtureId===fx.id || fx.games?.length || watchMode(s) && desk.held(s,fx) && engine.uxSpectator.canWatch(s, fx));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  // The host may simulate the next day's fixtures before returning control.
  // Keep the pending custom club games out of that pass, including previews
  // created before watch mode was turned off. The bracket owns these results.
  function advanceDay(s, fn){
    if(!Array.isArray(s.fixtures)||!engine.uxSpectator)return fn();
    const held=[],visible=[];
    if(!s.fixtures.some(f=>f.ctId!=null&&!f.played&&!mine(s,f.homeId,f.awayId)))return fn();
    for(const f of s.fixtures){
      if(f.ctId!=null&&!f.played&&!mine(s,f.homeId,f.awayId)&&(!f.ctFormat||f.ctFormat==='3v3'))
        held.push(f);
      else visible.push(f);
    }
    if(!held.length)return fn();
    s.fixtures=visible;
    try{return fn();}
    finally{
      const ids=new Set(s.fixtures.map(f=>f.id));
      for(const f of held)if(!ids.has(f.id))s.fixtures.push(f);
    }
  }
<<<<<<< HEAD
  // Player Career keeps other clubs' rounds moving. Previewing a match or
  // following a club must not turn every AI fixture into a calendar stop.
  const waitingForWatch = s => s.mode !== 'player' && !!engine.uxSpectator?.pendingCustom(s).length;
  function playerMatchday(s) {
    if (s.mode !== 'player' || s.pendingMatch != null) return null;
    const queued = engine.uxSpectator?.dueSelectedCustom?.(s);
    const match = queued || s.fixtures.find(f => f.ctId != null && !f.played && f.date <= s.currentDate &&
      s.userTeamId != null && mine(s, f.homeId, f.awayId));
    return match ? { stopped: 'matchday', fixtureId: match.id } : null;
  }
=======
  const waitingForWatch = (s) => !!(engine.uxSpectator && engine.uxSpectator.pendingCustom(s).length);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf

  // The four large Opens have a 1024-slot upper/lower bracket. Keep it
  // intact across both dates. U3 and L4 finish Day 1. L5 decides the top 192.
  function openSchedule(s,e,st,cfg){
    if(e.at!==0 || st.type!=='double' || cfg.advance!==32 ||
       F.bracketSize(st.seeds.length)!==1024 || addDays(cfg.start,1)!==cfg.end)return false;
    const name=e.name || s.customTournaments.defs.find(d=>d.id===e.defId)?.name;
    if(!/^(EU|NA) - (Kick Off|League) Open$/.test(name))return false;
    if(!st.openDays){
      const existing=new Map(s.fixtures.filter(f=>f.ctId===e.id).map(f=>[f.id,f]));
      for(const slot of st.slots){
        const fx=existing.get(slot.fixtureId);
        if(slot.winner!=null || fx && (fx.played || fx.userPlayed || fx.games?.length || fx.homeWins || fx.awayWins || s.pendingMatch!=null))continue;
        slot.bestOf=slot.r<8?3:5;
        if(fx){
          fx.bestOf=slot.bestOf;
          if(slot.r>=7 && fx.date<cfg.end)fx.date=cfg.end;
        }
      }
      st.openDays=true;
    }
    return true;
  }

  // plays as far as today allows
  function run(s, e, rand, indexes) {
    let indexed, byRound, byId, paddedSeeds, rounds, twoDays, capture;
    const freeze=(slot,fx)=>{
      if(!fx || slot.preMatch || fx.played || fx.games?.length || fx.homeWins || fx.awayWins || !s.players?.length)return;
      capture??=snapshot(s,e.format,indexes);
      capture(slot,fx);
    };
    for (let guard = 0; guard < 200 && e.status === 'live'; guard++) {
      const cfg = e.plan[e.at], st = e.stages[e.at];
      if(!st)throw new Error('Missing stage '+e.at+' for '+e.name);
      if(st.round===0&&cfg.start>addDays(s.currentDate,1))return;
      if(indexed!==st){
        indexed=st;
        twoDays=openSchedule(s,e,st,cfg);
        byRound=new Map(); byId=new Map();
        for(const x of st.slots){
          if(!byRound.has(x.r))byRound.set(x.r,[]);
          byRound.get(x.r).push(x);
          byId.set(x.id,x);
        }
        rounds=roundsOf(st);
        paddedSeeds=st.seeds.concat(Array(F.bracketSize(st.seeds.length)-st.seeds.length).fill(BYE));
      }
      let slots = byRound.get(st.round)||[];
      if (!slots.length) {
        if (st.type === 'swiss' && swissRound(st, F.roundBestOf(cfg, st.round, cfg.bestOf))) slots = st.slots.filter((x) => x.r === st.round);
        else {
          st.order = stageOrder(ev, st);
          if (e.at === e.plan.length - 1) finish(s, e, rand);
          else { e.at++; e.stages.push(buildStage(ev, e.plan[e.at], st.order.slice(0, cfg.advance))); }
          continue;
        }
      }
      const planned = twoDays ? (st.round<7 ? cfg.start : cfg.end) : addDays(cfg.start, Math.min(days(cfg.start, cfg.end), Math.floor((st.round * (days(cfg.start, cfg.end) + 1)) / rounds)));
      if (planned > addDays(s.currentDate, 1)) return; // a round is put up the day before it is played
      // Resolve completed bracket links directly. Leave unfamiliar game references to the game.
      const resolve=ref=>{
        const prev=ref && byId.get(ref.from ?? ref.w ?? ref.l);
        if(prev && prev.winner!=null && (prev.teamA===prev.winner||prev.teamB===prev.winner))
          return (ref.w!=null||ref.take==="winner") ? prev.winner : (prev.teamA===prev.winner ? prev.teamB : prev.teamA);
        return ev.resolveRef(st.slots,ref,paddedSeeds);
      };
      for (const slot of slots) {
        if (slot.winner != null) continue;
        if (slot.teamA == null) slot.teamA = resolve(slot.a);
        if (slot.teamB == null) slot.teamB = resolve(slot.b);
        if (slot.teamA === BYE || slot.teamB === BYE) { slot.winner = slot.teamA === BYE ? slot.teamB : slot.teamA; continue; }
        let fx=null;
        if(slot.fixtureId!=null){
          if(s.fixtures.length>128){
            indexes.fixtures??=new Map(s.fixtures.map(f=>[f.id,f]));
            fx=indexes.fixtures.get(slot.fixtureId);
          }else fx=engine.fixtureById(s,slot.fixtureId);
        }
        if(fx)freeze(slot,fx);
        if (!fx) { // not put up yet, or the game dropped it at a season change
          const user = mine(s, slot.teamA, slot.teamB);
          if (!user && planned > s.currentDate && !(watchMode(s) && (!e.format || e.format==='3v3'))) continue;
          fx = createFixture(s, e, slot, planned < s.currentDate ? s.currentDate : planned);
          if (!fx) {
            e.status = 'done'; e.skipped = true;
            note(s, e.name + ' is called off', 'The ' + e.format + ' match could not be created: a club lacks fit players or small-format match support is unavailable.');
            const def = s.customTournaments.defs.find((x) => x.id === e.defId);
            if (def && def.repeat) plan(s, def, e.k + 1);
            return;
          }
          indexes.fixtures?.set(fx.id,fx);
          freeze(slot,fx);
          if (!user && fx.date <= s.currentDate && !holdForWatching(s, fx)) engine.simulateFixture(s, fx, rand);
        } else if (!fx.played && !mine(s, fx.homeId, fx.awayId) && fx.date <= s.currentDate && !holdForWatching(s, fx)) engine.simulateFixture(s, fx, rand);
        harvest(slot, fx);
<<<<<<< HEAD
        if(fx.played){
          const tracked = desk.record(s, e, slot, fx);
          const trackWorld = tracked && indexes.livingWorld;
          const possible = trackWorld && !fx.crLearned ? (slot.preMatch || []).flatMap(row => (row[3] || []).map(([id]) => player(s, id)))
            .filter(p => p && p.age <= 23 && p.cr48?.wins === 5 && !p.cr48.breakout) : [];
          identity.learn(s, e, fx, player);
          if (trackWorld) {
            living.match(s, e, st, slot, fx, team, player);
            for (const p of possible) if (p.cr48?.breakout && p.teamId === s.userTeamId) {
              living.publish(s, 'Breakthrough', p.name + ' makes a breakthrough', e.name);
            }
          }
        }
=======
        if(fx.played)desk.record(s,e,slot,fx);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
      }
      if (slots.some((x) => x.winner == null)) return;
      st.round++;
    }
  }

  // ---------- the end: prizes, bonuses, awards ----------
  // morale and a lasting rating gain for one player; every player gets their own roll of a random amount
  function boost(s, p, b, rand) {
    const morale = F.roll('morale', b.morale, p.morale == null ? 70 : p.morale, rand), now = p.ratingExact == null ? p.rating : p.ratingExact, gain = F.roll('rating', b.rating, now, rand);
    if (morale) p.morale = Math.min(100, (p.morale == null ? 70 : p.morale) + morale);
    if (gain) { const next = Math.min(Math.max(99, now), Math.round((now + gain) * 100) / 100); p.ratingExact = next; p.rating = Math.floor(next + 1e-9); }
  }
  // season points count for the season's ranking and for the split the next official event belongs to (Major race)
  function bankPoints(s, e, t, n) {
    if (/_b$/.test(t.region) && s.tierB && s.tierB.ranking) { const r = s.tierB.ranking[t.region] || (s.tierB.ranking[t.region] = {}); r[t.id] = (r[t.id] || 0) + n; return; }
    s.ranking = s.ranking || {}; s.ranking[t.id] = (s.ranking[t.id] || 0) + n;
    const next = (s.events || []).filter((x) => x.split != null && x.endDate >= e.endDate).sort((a, b) => (a.startDate < b.startDate ? -1 : 1))[0];
    if (next) { s.splitRanking = s.splitRanking || {}; const r = s.splitRanking[next.split] || (s.splitRanking[next.split] = {}); r[t.id] = (r[t.id] || 0) + n; }
  }
  // what every player did in these matches
  function statsOf(fixtures) {
    const all = new Map();
    const row = (id, teamId) => { let r = all.get(id); if (!r) all.set(id, (r = { id, teamId, goals: 0, assists: 0, saves: 0, shots: 0, score: 0, mvps: 0 })); return r; };
    for (const f of fixtures) {
      for (const g of f.games || []) for (const [lines, teamId] of [[g.homeLines, f.homeId], [g.awayLines, f.awayId]]) for (const l of lines || []) {
        const r = row(l.id, teamId); r.goals += l.goals || 0; r.assists += l.assists || 0; r.saves += l.saves || 0; r.shots += l.shots || 0; r.score += l.points || 0;
      }
      if (f.mvpId >= 0 && all.has(f.mvpId)) all.get(f.mvpId).mvps++;
    }
    for (const r of all.values()) r.involvement = r.goals + r.assists;
    return [...all.values()];
  }
  // the winner of one award: { playerId, teamId, value } for a player, { teamId, value } for a club
  function pickAward(s, e, a, fixtures) {
    const place = new Map(e.standings.map((x) => [x.teamId, x.placement]));
    const top = (rows, value) => rows.map((r) => ({ r, v: value(r) })).filter((x) => x.v > 0)
      .sort((x, y) => y.v - x.v || place.get(x.r.teamId) - place.get(y.r.teamId) || x.r.id - y.r.id)[0];
    if (a.type === 'underdog') { // the club that finished furthest above its seed
      const seeds=new Map(e.field.map((id,i)=>[id,i+1]));
      const best = e.standings.map((x) => ({ teamId: x.teamId, seed: (seeds.get(x.teamId) || 0), gain: (seeds.get(x.teamId) || 0) - x.placement }))
        .filter((x) => x.gain > 0).sort((x, y) => y.gain - x.gain || y.seed - x.seed)[0];
      return best ? { teamId: best.teamId, value: best.gain } : null;
    }
    if (a.type === 'mvp' || a.type === 'finalsMvp') {
      let from = fixtures;
      if (a.type === 'finalsMvp') {
        const st = e.stages[e.stages.length - 1], final = st.type === 'groups' ? null : st.slots[st.slots.length - 1];
        from = final ? fixtures.filter((f) => f.id === final.fixtureId) : [];
      }
      const best = mvpFromFixtures((id) => player(s, id), e, from);
      return best ? { playerId: best.playerId, teamId: best.teamId } : null;
    }
    const young = a.type === 'young';
    const stat = { scorer: 'goals', assists: 'assists', saves: 'saves', custom: a.stat }[a.type];
    const rows = young ? statsOf(fixtures).filter((r) => { const p = player(s, r.id); return p && p.age <= 19; }) : statsOf(fixtures);
    const best = top(rows, young ? (r) => r.score / 100 + r.goals + 0.6 * r.assists + 0.5 * r.saves : (r) => r[stat]);
    return best ? { playerId: best.r.id, teamId: best.r.teamId, value: young ? null : best.v } : null;
  }
  function give(s, e, a, fixtures, rand) {
    const label = a.type === 'custom' ? a.name : F.AWARDS[a.type];
    const won = pickAward(s, e, a, fixtures), t = won && team(s, won.teamId), p = won && won.playerId != null ? player(s, won.playerId) : null;
    if (!t || (won.playerId != null && !p)) return;
    const wallet = p && p.id === s.userPlayerId && s.mode === 'player';
    if (a.prize) {
      if (wallet) { s.wallet = s.wallet && Number.isFinite(s.wallet.balance) ? s.wallet : { balance: 0 }; s.wallet.balance += a.prize; }
      else { t.budget += a.prize; if (t.id === s.userTeamId) ledger(s, a.prize, e.name + ' ' + label + ' reward'); }
    }
    const to = p || t;
    to.followers = (to.followers || 0) + F.roll('followers', a.followers, to.followers, rand);
    for (const q of p ? [p] : (t.playerIds || []).map((id) => player(s, id)).filter(Boolean)) boost(s, q, a, rand);
    e.awards.push({ type: a.type, label, playerId: p ? p.id : null, teamId: t.id, name: p ? p.name : t.name, value: won.value == null ? null : won.value });
    if (t.id === s.userTeamId) note(s, (p ? p.name : t.name) + ': ' + label + ' of the ' + e.name, (p ? p.name + ' of your club takes' : 'Your club takes') + ' the ' + label + ' award' + (a.prize ? ' and ' + money(a.prize) : '') + '.');
  }
  const ledger = (s, amount, why) => { try { engine.pushLedger(s, 'prize', amount, why); } catch (x) { /* optional */ } };

  function finish(s, e, rand) {
    const def = s.customTournaments.defs.find((x) => x.id === e.defId);
    const rankedIds=new Set();
    for(let i=e.stages.length-1;i>=0;i--)for(const id of e.stages[i].order)rankedIds.add(id);
    const order=[...rankedIds];
    e.standings = order.map((teamId, i) => ({ teamId, placement: i + 1, prize: 0, points: 0, cpoints: F.pointsByPlace(def.rewards, i + 1) }));
    e.circuitSeason=s.season;
    e.championId = order[0];
    desk.finish(s,e,true);
    e.status = 'done';
    e.awards = [];
<<<<<<< HEAD
    const eventFixtures = s.fixtures.filter(f => f.ctId === e.id);
    const fixtures = eventFixtures.filter(f => f.played);
=======
    const fixtures = s.fixtures.filter((f) => f.ctId === e.id && f.played);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    for (const row of e.standings) {
      const b = def.rewards.find((x) => row.placement <= x.upTo), t = team(s, row.teamId);
      if (!b || !t) continue;
      row.prize = b.prize; row.points = b.points;
      t.budget += b.prize;
      if (b.prize && t.id === s.userTeamId) ledger(s, b.prize, e.name + ' prize money');
      t.followers = (t.followers || 0) + F.roll('followers', b.followers, t.followers, rand);
      if (b.points) bankPoints(s, e, t, b.points);
      if (b.morale || b.rating) for (const id of t.playerIds || []) { const p = player(s, id); if (p) boost(s, p, b, rand); }
    }
    for (const a of def.awards) give(s, e, a, fixtures, rand);
    safe('event MVP',()=>require('./circuit-awards').capture(s,e));
<<<<<<< HEAD
    for(const award of [...e.awards,...(e.circuitWinner?[{...e.circuitWinner,label:'MVP'}]:[])]){
      if(award.playerId==null)continue;
      const winner=player(s,Number(award.playerId));if(!winner)continue;
      const list=(winner.cr48??={}).awards??=[];
      list.unshift([s.currentDate,e.name,award.label||award.type]);list.length=Math.min(24,list.length);
    }
    if (living.circuit(s)) safe('living world history', () => living.finish(s, e, engine));
    for (const f of eventFixtures) if (!mine(s, f.homeId, f.awayId)) { f.games = []; f.scorerIds = []; f.assistIds = []; f.compact = true; }
=======
    for (const f of s.fixtures) if (f.ctId === e.id && !mine(s, f.homeId, f.awayId)) { f.games = []; f.scorerIds = []; f.assistIds = []; f.compact = true; }
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    const champ = team(s, e.championId), me = e.standings.find((x) => x.teamId === s.userTeamId);
    if (champ) {
      const head = champ.name + ' win the ' + e.name;
      safe('news', () => { if (typeof engine.pushNews === 'function') engine.pushNews(s, () => 0.5, { category: 'result', teamId: champ.id, data: { kind: 'title', points: 0 }, headline: head, body: champ.name + ' take the ' + e.name + '.' }); });
      note(s, head, champ.name + ' take the ' + e.name + (me ? '. Your club finished #' + me.placement + (me.prize ? ' (' + money(me.prize) + ')' : '') + '.' : '.'));
    }
    if (def.repeat) plan(s, def, e.k + 1);
  }

  function step(s, rand) {
    const u = s && s.customTournaments;
    if (!u) return;
    if (s.uxWatchCustom == null && watchMode(s)) s.uxWatchCustom = true;
    if (u.defs.some((d) => !d.awards)) u.defs = F.cleanTournaments(u.defs).tournaments; // a career from before the award list
    for(const d of u.defs){
      if((d.teams===64||!d.stages?.[0]?.roundBestOf)&&/^(Redirect|Frost) Monthly/i.test(d.name)&&
        !u.events.some(x=>x.defId===d.id&&x.status==='live'))F.monthlyRules(d);
    }
    safe('official winners', () => logOfficial(s));
<<<<<<< HEAD
    const indexes={livingWorld: living.circuit(s)};
=======
    const indexes={};
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    const soon=addDays(s.currentDate,2);
    for(const e of u.events.slice()){
      if(e.status==='pending'&&e.startDate<=soon)draw(s,e,u.defs.find(x=>x.id===e.defId),rand||Math.random,indexes);
      if(e.status==='live'&&(!e.startDate||e.startDate<=soon)){
        const prior=s.fixtures.length;
        run(s,e,rand||Math.random,indexes);
        if(e.status==='done'||s.fixtures.length!==prior&&s.currentDate>=e.startDate){
          indexes.ranked=null;indexes.best=null;
        }
      }
    }
    if(s.depth4?.pending)desk.checkpoint(s);
    // Keep the latest usable result for exclusion rules, including results needed by a delayed draw.
    if(u.events.length<=u.defs.length&&new Set(u.events.map(e=>e.defId)).size===u.events.length)return;
    const needed = new Set();
    const keepResult = (id, before) => {
      const latest = u.events.filter((x) => x.defId === id && x.status === 'done' && !x.skipped && (!before || x.endDate < before))
        .sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
      if (latest) needed.add(latest);
    };
    const multiple=new Map();
    for(const e of u.events)multiple.set(e.defId,(multiple.get(e.defId)||0)+1);
    if(![...multiple.values()].some(n=>n>2))return;
    for (const def of u.defs) for (const rule of def.resultExclusions || []) {
      keepResult(rule.from);
      for (const e of u.events) if (e.defId === def.id && e.status === 'pending') keepResult(rule.from, e.startDate);
    }
    // Keep recent editions and any older result needed by an exclusion rule.
    const editions=new Map();
    for(const e of u.events){
      if(!editions.has(e.defId))editions.set(e.defId,[]);
      editions.get(e.defId).push(e.k);
    }
    for(const ks of editions.values())ks.sort((a,b)=>b-a);
    u.events=u.events.filter(e=>{
      if(e.status!=='done')return true;
      const ks=editions.get(e.defId);
      if(e.k<ks[0]-1&&e.stages?.length){
        require('./depth-history')(s,e);
        e.stages=[];
      }
      const keep=needed.has(e)||ks.length<4||e.k>=ks[3];
      if(!keep)safe('archive MVP',()=>require('./circuit-awards').preserve(s,e));
      return keep;
    });
  }

  // ---------- hooks ----------
  const gen = engine.generateLeague;
  engine.generateLeague = function generateLeagueWithCustom(config) {
    const real = config && config.real, previousEvents = activeBaseEvents, previousState = activeState, previousPending = pendingBaseEvents;
    activeBaseEvents = disabledFor(real);
    activeState = null;
    pendingBaseEvents = [];
    let s;
    try { s = gen.apply(this, arguments); }
    finally { activeBaseEvents = previousEvents; activeState = previousState; }
    const nativeEvents = pendingBaseEvents;
    pendingBaseEvents = previousPending;
    const colours = F.cleanBaseColours(real && real.baseTournamentColours);
    if (Object.keys(colours).length) s.baseTournamentColours = colours;
    safe('start', () => start(s, real && real.customTournaments, real && real.disabledBaseTournaments, nativeEvents));
    return s;
  };
  const advance = engine.advance;
  if (typeof advance === 'function') engine.advance = function advanceWithCustom(s, rand, mode) {
<<<<<<< HEAD
    if (!open(s)) {
      const result = withBaseContext(s, () => advance.apply(this, arguments));
      engine.livingWorld?.tick(s);
      return result;
    }
    safe('step', () => step(s, rand));
    if (waitingForWatch(s)) return { stopped: 'watch-selection' };
    const due = playerMatchday(s);
    if (due) return due;
=======
    if (!open(s)) return withBaseContext(s, () => advance.apply(this, arguments));
    safe('step', () => step(s, rand));
    if (waitingForWatch(s)) return { stopped: 'watch-selection' };
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    // the game's "next" can pass many days in one call; our rounds have to be looked at every day
    let r = { stopped: 'day' };
    for (let i = 0; i < (mode === 'next' ? 200 : 1) && r.stopped === 'day'; i++) {
      r = advanceDay(s, () => withBaseContext(s, () => advance.call(this, s, rand, 'day')));
      safe('step', () => step(s, rand));
<<<<<<< HEAD
      engine.livingWorld?.tick(s);
      if (waitingForWatch(s)) return { stopped: 'watch-selection' };
      // Brackets can create matchday after the native check. A queued
      // fixture can also become due midway through Advance to Next Event.
      if (r.stopped === 'day') {
        const due = playerMatchday(s);
        if (due) return due;
      }
=======
      if (waitingForWatch(s)) return { stopped: 'watch-selection' };
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    }
    return r;
  };
  const nextSeason = engine.startNextSeason;
  if (typeof nextSeason === 'function') engine.startNextSeason = function startNextSeasonWithCustom(state) {
    safe('season MVP',()=>require('./circuit-awards').close(state));
<<<<<<< HEAD
    const previous=state.season;
    let plan;
    safe('invite order',()=>{plan=require('./depth-core').nextInvites(state)});
    const result=withBaseContext(state, () => nextSeason.apply(this, arguments));
    if(previous!==state.season&&plan)safe('invite update',()=>require('./depth-core').applyInvites(state,plan));
    return result;
=======
    return withBaseContext(state, () => nextSeason.apply(this, arguments));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  };
  // after your match the next series of the same tournament is handed over at once (today's or tomorrow's)
  const next = engine.nextUserSeries;
  if (typeof next === 'function') engine.nextUserSeries = function nextUserSeriesWithCustom(s, rand, fixtureId) {
    const fx = s && s.customTournaments && s.fixtures ? engine.fixtureById(s, fixtureId) : null;
    if (!fx || fx.ctId == null) return next.apply(this, arguments);
    const found = safe('next series', () => {
      for (let i = 0; i < 3; i++) {
        step(s, rand);
        if (waitingForWatch(s)) return null;
        const f = s.fixtures.find((x) => !x.played && x.ctId === fx.ctId && mine(s, x.homeId, x.awayId) && x.date <= addDays(s.currentDate, 1));
        if (!f) return null;
        if (f.date <= s.currentDate) return f;
        const r = engine.advance(s, rand, 'day');
        if (r.stopped === 'matchday') { const m = engine.fixtureById(s, r.fixtureId); return m && m.ctId === fx.ctId ? m : null; }
        if (r.stopped !== 'day') return null;
      }
      return null;
    });
    return found || null;
  };

  const api = { step, start };
  engine.customTournaments = api;
  log('custom tournaments installed');
  return api;
}

module.exports = { install, installCalendar, officialCalendar, buildStage, swissRound, stageOrder, BYE };
