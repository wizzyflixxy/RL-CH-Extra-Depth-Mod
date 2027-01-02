'use strict';

const depth = require('./depth-core');
const identity = require('./competitive');
const awards = require('./circuit-awards');
const DAY = 864e5;
const cap = (v, min, max) => Math.min(max, Math.max(min, v));
const since = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
const roll = (...key) => identity.hash(key.join('|')) / 4294967296;
const region = t => String(t?.region || '').replace(/_b$/, '');
const club = t => !!(t && !t.nation && region(t));
const circuit = s => !!s?.customTournaments?.defs?.some(d => d.name === 'EU - Kick Off Open');
const data = s => s.livingWorld ??= { news: [], rivals: {}, years: [], organisations: [], moves: [] };
const limit = (list, max) => { if (list.length > max) list.length = max; };

function reputation(p, stat) {
  const followers = 17 * Math.max(0, Math.log10(Math.max(100, p.followers || 0) / 100));
  const performance = 5 * Math.log2(1 + (stat?.[0] || 0) / 5) + 1.65 * Math.sqrt(stat?.[17] || 0) + Math.sqrt(p.cr48?.wins || 0);
  const honours = 3 * Math.sqrt(p.cr48?.lan || stat?.[9] || 0) + 2 * Math.sqrt(p.cr48?.awards?.length || 0);
  return cap(Math.round(1 + followers + Math.min(37, performance) + Math.min(27, honours)), 1, 100);
}

function reputationTier(n) {
  return n === 100 ? 'Legend' : n >= 90 ? 'Superstar' : n >= 75 ? 'International star' :
    n >= 60 ? 'Established professional' : n >= 40 ? 'Bubble' : n >= 20 ? 'Recognised prospect' : 'Unknown';
}

function scout(s, p) {
  const own = s.userTeamId >= 0 && p.teamId === s.userTeamId || s.mode === 'player' && p.id === s.userPlayerId;
  const report = s.scouts?.reports?.[p.id], job = s.scouts?.jobs?.find(j => j.playerId === p.id);
  const partial = s.scouts?.partial?.[p.id];
  const elapsed = job ? (Date.parse(s.currentDate) - Date.parse(job.startDate)) / DAY : partial?.elapsed || 0;
  const total = job ? (Date.parse(job.endDate) - Date.parse(job.startDate)) / DAY : partial?.total || 1;
  const progress = cap(elapsed / Math.max(1, total), 0, 1);
  const margin = Math.max(2, Math.ceil(20 * (1 - progress)));
  const centre = Math.round(p.rating + ((job || partial)?.bias || 0) * margin / 2);
  return { traits: own || report ? identity.traits(p) : null, progress, active: !!job, partial: !!partial,
    range: own || report ? [p.rating] : job || partial ? [cap(centre - margin, 1, 200), cap(centre + margin, 1, 200)] : [] };
}

function publish(s, kind, title, detail) {
  const articles = data(s).news;
  articles.unshift([s.currentDate, kind, title, detail]);
  limit(articles, 90);
}

function inbox(s, title, body, extra = {}) {
  (s.inbox ??= []).push({ id: s.nextId++, date: s.currentDate, type: 'info', unread: true, resolved: false,
    link: 'inbox', title, body, ...extra });
  if (s.inbox.length > 120) s.inbox.splice(0, s.inbox.length - 120);
}

function match(s, e, stage, slot, f, getTeam, getPlayer) {
  if (!slot.preMatch || !Number.isInteger(slot.winner)) return;
  const [a, b] = [f.homeId, f.awayId], final = stage === e.stages.at(-1) && slot.stage === 'final';
  const user = [a, b].includes(s.userTeamId), lan = depth.lan(e);
  const top = id => (s.depth4?.clubs?.[id]?.rank ?? Infinity) <= 64;
  const isElite = top(a) && top(b);
  const key = [a, b].sort((x, y) => x - y).join(':');
  const current = s.livingWorld?.rivals[key];
  if (!user && !lan && !final && !isElite && !current) return;
  const home = getTeam(s, a), away = getTeam(s, b);
  if (!club(home) || !club(away)) return;
  const d = data(s), winner = slot.winner === a ? home : away, loser = winner === home ? away : home;
  const odds = parseFloat(slot.preMatch[winner === home ? 0 : 1]?.[2]);
  if (odds <= 22 && d.upsetOn !== s.currentDate) {
    d.upsetOn = s.currentDate;
    publish(s, 'Upset', winner.name + ' defeat ' + loser.name, e.name + ' · ' + odds + '% pre-match series odds.');
  }
  if (!current && Object.keys(d.rivals).length >= 384) {
    const aged = Object.keys(d.rivals).find(k => d.rivals[k].date < since(s.currentDate, -90));
    if (!aged) return;
    delete d.rivals[aged];
  }
  const r = current || (d.rivals[key] = { ids: a < b ? [a, b] : [b, a], wins: [0, 0], finals: 0, recent: [] });
  const former = slot.preMatch.some((row, i) => row[3]?.some(([id]) =>
    getPlayer(s, id)?.lwFormerClub === (i ? a : b)));
  const labels = [];
  if (region(home) === region(away)) labels.push('Regional derby');
  if (r.last !== undefined && r.last !== winner.id) labels.push('Revenge win');
  if (former) labels.push('Former teammates');
  if (final && r.finals) labels.push('Grand final rematch');
  r.finals += Number(final);
  r.wins[Number(r.ids[1] === winner.id)]++;
  r.last = winner.id;
  r.date = s.currentDate;
  r.labels = labels;
  r.recent.unshift([s.currentDate, e.name, home.name, away.name, f.homeWins, f.awayWins, winner.name]);
  limit(r.recent, 6);
  if (labels.some(v => v !== 'Regional derby') && (user || lan || final) && d.rivalOn !== s.currentDate) {
    d.rivalOn = s.currentDate;
    publish(s, 'Rivalry', winner.name + ' beat ' + loser.name, labels.join(' · ') + ' · ' + e.name);
  }
}

function trial(s, e, engine) {
  if (s.mode !== 'player' || !['open', 'leagueOpen'].includes(depth.circuitRound(e))) return;
  const p = engine.playerById(s, s.userPlayerId), own = engine.teamById(s, s.userTeamId);
  const placement = e.standings.find(r => r.teamId === own?.id)?.placement;
  const games = e.depthPlayers?.[p?.id]?.[0] || 0;
  const d = data(s);
  if (!p || p.retired || p.teamId !== own?.id || !(placement <= 32) || games < 3 ||
    d.trial && (['invited', 'accepted'].includes(d.trial.status) || d.trial.date > since(s.currentDate, -45))) return;
  const strength = t => engine.teamStrength(s, engine.autoLineup(s, t));
  const current = strength(own);
  const fee = engine.playerValue(s, p) * 1.4;
  const target = s.teams.filter(t => club(t) && !t.orgless && t.id !== own.id && region(t) === region(own) &&
    t.playerIds.length < engine.ROSTER_MAX && t.budget >= fee)
    .map(t => [t, strength(t)]).filter(([, value]) => value >= current + 4)
    .sort((a, b) => a[1] - b[1] || b[0].budget - a[0].budget || a[0].id - b[0].id)[0]?.[0];
  if (!target) return;
  d.trial = { club: target.id, from: own.id, player: p.id, event: e.name, placement, games,
    date: s.currentDate, expires: since(s.currentDate, 21), status: 'invited' };
  const title = target.name + ' invite you to trial';
  const body = 'Your top-' + placement + ' run caught their attention. Open Match Centre → Recruitment to answer.';
  inbox(s, title, body);
  publish(s, 'Recruitment', title, body);
}

function advanceTrial(s, e) {
  const t = s.livingWorld?.trial;
  if (!t || !['invited', 'accepted'].includes(t.status)) return;
  const p = e.playerById(s, t.player), to = e.teamById(s, t.club);
  if (!p || p.retired || p.teamId !== t.from || s.userTeamId !== t.from || !to || to.orgless ||
    s.currentDate > since(t.date, t.status === 'invited' ? 21 : 365)) { t.status = 'expired'; return; }
  if (t.status !== 'accepted') return;
  const window = e.transferWindow(s);
  if (!window.open || s.pendingMatch || s.customTournaments.events.some(event =>
    event.status === 'live' && event.field?.includes(t.from))) return;
  const fee = Math.max(1, Math.ceil(e.playerValue(s, p) * 1.4));
  if (to.playerIds.length >= e.ROSTER_MAX || to.budget < fee) return;
  const m = s.careerMove ??= { offers: [], nextId: 1, request: false, lastBidOn: null };
  if (m.offers.some(x => ['pending', 'negotiating', 'agreed'].includes(x.status))) return;
  const id = m.nextId++, wage = Math.max(1, Math.round(p.wage || 1), e.careerWageAt(s, p, to) || 0);
  const expiry = since(s.currentDate, 10);
  m.offers.push({ id, clubId: to.id, date: s.currentDate, status: 'pending', fee, wage, offerWage: wage,
    maxWage: Math.ceil(wage * 1.18), seasons: 2, role: e.careerRoleAt(s, p, to), final: false,
    expires: window.closesOn && window.closesOn < expiry ? window.closesOn : expiry });
  if (m.offers.length > 20) m.offers.splice(0, m.offers.length - 20);
  m.lastBidOn = s.currentDate;
  t.status = 'offered';
  const title = to.name + ' offer a contract after your trial';
  inbox(s, title, 'Review, counter or decline the terms in the Player Career transfer screen.',
    { type: 'career_offer', data: { offerId: id } });
  publish(s, 'Recruitment', title, p.name + ' · contract negotiations');
}

function finish(s, e, engine) {
  if (e.livingWorldDone || e.format && e.format !== '3v3') return;
  const d = data(s), lan = depth.lan(e);
  const team = id => engine.teamById(s, id);
  const player = id => engine.playerById(s, id);
  const champion = team(e.championId);
  const stars = awards.rows(e).filter(x => x.gp >= 3).sort(awards.order).slice(0, 3)
    .map(r => [Number(r.id), player(Number(r.id))?.name || r.id, r.pts, r.gp]);
  const placements = e.standings.filter(r => lan || r.placement <= 4 || r.prize > 0)
    .map(r => [r.teamId, team(r.teamId)?.name, r.placement, r.prize || 0, e.depthStats?.[r.teamId]?.[6] || 0]);
  const lineup = (champion?.playerIds || []).filter(id => e.depthPlayers?.[id]?.[0])
    .map(id => [id, player(id)?.name || id]);
  const year = d.years.at(-1)?.season === s.season ? d.years.at(-1) : { season: s.season, events: [] };
  if (d.years.at(-1) !== year) d.years.push(year);
  year.events.push({ id: e.id, name: e.name, date: s.currentDate, lan, placements, lineup, stars });
  e.livingWorldDone = true;
  if (champion) publish(s, 'Recap', champion.name + ' win ' + e.name,
    stars.length ? 'Team of the Event · ' + stars.map(r => r[1]).join(' / ') : 'Final standings are available.');
  trial(s, e, engine);
}

function noteMove(s, p, from, to, fee = 0) {
  if (from != null && from >= 0) p.lwFormerClub = from;
  const moves = data(s).moves;
  if (moves.some(m => m[0] === s.currentDate && m[1] === p.id && m[3] === from && m[4] === to)) return;
  moves.unshift([s.currentDate, p.id, p.name, from, to, fee]);
  limit(moves, 240);
}

function observeMoves(s, e) {
  if (!s.news?.length) return;
  const d = data(s);
  const previous = d.newsCursor || 0;
  let latest = previous;
  for (const n of s.news) {
    latest = Math.max(latest, Number(n.id) || 0);
    if (!(n.id > previous) || n.category !== 'transfer' || !Number.isInteger(n.playerId) || !Number.isInteger(n.teamId)) continue;
    const p = e.playerById(s, n.playerId);
    if (p && p.teamId === n.teamId && n.fromTeamId !== p.teamId) noteMove(s, p, n.fromTeamId ?? -1, p.teamId, n.data?.fee);
  }
  d.newsCursor = latest;
}

function market(s, e) {
  const day = Number(s.currentDate.slice(-2));
  if (![6, 13, 20, 27].includes(day) || s.pendingMatch || s.uxWatchFixtureId != null || !e.transferWindow(s).open) return;
  const d = data(s);
  if (d.marketDate === s.currentDate) return;
  d.marketDate = s.currentDate;
  const playing = new Set(s.customTournaments.events.filter(x => x.status === 'live').flatMap(x => x.field || []));
  const clubs = new Map(s.teams.filter(t => club(t) && !playing.has(t.id) && t.id !== s.userTeamId).map(t => [t.id, t]));
  const busy = new Set([...(s.offersIn || []), ...(s.offersOut || []), ...(s.pendingDeals || [])]
    .filter(x => !['declined', 'rejected', 'expired', 'completed'].includes(x.status)).map(x => x.playerId));
  const players = new Map(s.players.map(p => [p.id, p]));
  const pool = s.players.filter(p => !p.retired && p.id !== s.userPlayerId && !busy.has(p.id) && clubs.has(p.teamId) &&
    (!p.signedDate || p.signedDate < since(s.currentDate, -45)));
  for (const p of pool) {
    if (p.lwRequest || (p.morale ?? 70) >= 33 || roll(s.startDate, s.currentDate, p.id, 'request') >= 0.014) continue;
    p.lwRequest = s.currentDate;
    p.transferListed = true;
    publish(s, 'Transfer request', p.name + ' requests a move', clubs.get(p.teamId).name);
    break;
  }
  const strength = t => Math.max(1, ...t.playerIds.map(id => players.get(id)?.rating || 0));
  const bid = d.bid;
  if (bid) {
    delete d.bid;
    const p = players.get(bid.player), from = clubs.get(bid.from), to = clubs.get(bid.to);
    if (pool.includes(p) && from && p.teamId === from.id && from.playerIds.length > 4 &&
      to && !to.orgless && to.playerIds.length < e.ROSTER_MAX && to.budget >= bid.fee &&
      (!to.wageBudget || e.teamWages(s, to) + bid.wage <= to.wageBudget) && !e.residencyBlock(s, to, p)) {
      e.completeTransfer(s, p, from, to, bid.fee, 2, bid.wage, e.makeRand(identity.hash(s.currentDate)));
      delete p.lwRequest;
      noteMove(s, p, from.id, to.id, bid.fee);
      publish(s, 'Signing', to.name + ' sign ' + p.name, from.name + ' · ' + e.fmtMoney(bid.fee) + ' buyout.');
      return;
    }
  }
  for (const p of pool) {
    const from = clubs.get(p.teamId);
    if (from.playerIds.length <= 4 || p.lwMoveSeason === s.season || !(p.lwRequest || p.cr48?.season === s.season && p.cr48.breakout) ||
      roll(s.startDate, s.currentDate, p.id, 'buyout') >= 0.12) continue;
    const wage = Math.max(1, Math.round((p.wage || 1) * 1.12));
    const fee = Math.max(1, Math.round(e.playerValue(s, p) * (p.lwRequest ? 0.85 : 1.1)));
    const fromStrength = strength(from);
    const to = [...clubs.values()].filter(t => t !== from && !t.orgless && region(t) === region(from) &&
      t.playerIds.length < e.ROSTER_MAX && t.budget >= fee * 1.25 && strength(t) > fromStrength + 3 &&
      strength(t) - p.rating <= 28 && !e.residencyBlock(s, t, p))
      .sort((a, b) => strength(a) - strength(b) || a.id - b.id)[0];
    if (!to) continue;
    d.bid = { player: p.id, from: from.id, to: to.id, fee, wage };
    p.lwMoveSeason = s.season;
    publish(s, 'Rumour', to.name + ' are scouting ' + p.name, 'A buyout from ' + from.name + ' is under consideration.');
    break;
  }
}

function reorganise(s, e, breakupIds) {
  const rand = e.makeRand(identity.hash(s.currentDate));
  const vacancies = new Map();
  for (const id of breakupIds) {
    const t = e.teamById(s, id);
    if (!t?.orgless || t.id === s.userTeamId || t.playerIds.includes(s.userPlayerId)) continue;
    const stars = t.playerIds.map(id => e.playerById(s, id)).filter(p => p && !p.retired && p.teamId === t.id);
    if (stars.length < 3) continue;
    for (const p of stars) e.completeTransfer(s, p, t, null, 0, 0, 0, rand);
    vacancies.set(region(t), t);
    publish(s, 'Roster disband', t.name + ' split up', stars.map(p => p.name).join(', ') + ' enter free agency.');
  }
  for (const [r, t] of vacancies) {
    if (t.playerIds.length) continue;
    const stars = s.players.filter(p => !p.retired && p.teamId < 0 && p.id !== s.userPlayerId &&
      e.homeOf(s, p) === r && reputation(p, s.depth4?.players?.[p.id]) >= 40 && p.lwFormerClub !== t.id)
      .sort((a, b) => b.rating - a.rating).slice(0, 3);
    if (stars.length < 3) continue;
    for (const p of stars) e.completeTransfer(s, p, null, t, 0, 1, e.wageFor(p), rand);
    publish(s, 'Free agent trio', t.name + ' rebuild around free agents', stars.map(p => p.name).join(' / '));
  }
}

function install(engine, log = () => {}) {
  const safe = (name, fn) => { try { return fn(); } catch (e) { log('living world ' + name + ': ' + e.stack); } };
  const next = engine.startNextSeason;
  if (typeof next === 'function') engine.startNextSeason = function (s) {
    const season = s?.season;
    const review = circuit(s) ? safe('review', () => {
      const ranking = depth.ranks(s);
      const positions = new Map(ranking.map((r, i) => [Number(r.id), i + 1]));
      const protectedClubs = new Set(s.customTournaments.defs.filter(d => depth.lan({ defId: d.id })).flatMap(d => d.invited || []));
      const breakups = [];
      for (const t of s.teams) {
        if (!club(t)) continue;
        const rank = positions.get(t.id) ?? Infinity;
        if (t.orgless && !protectedClubs.has(t.name) && rank > 256 && Number.isFinite(rank) &&
          t.id !== s.userTeamId && roll(s.startDate, season, t.id, 'roster split') < 0.001) breakups.push(t.id);
      }
      return { breakups, ranking: ranking.slice(0, 100).map(row =>
        [Number(row.id), row.t.name || engine.teamById(s, Number(row.id))?.name, Math.round(row.points)]) };
    }) : null;
    const result = next.apply(this, arguments);
    if (review && s.season !== season) safe('archive rollover', () => {
      reorganise(s, engine, review.breakups);
      (data(s).rankings ??= []).push([season, review.ranking]);
    });
    return result;
  };
  if (typeof engine.completeTransfer === 'function') {
    const original = engine.completeTransfer;
    engine.completeTransfer = function (s, p, from, to, fee) {
      const result = original.apply(this, arguments);
      if (circuit(s)) noteMove(s, p, from?.id ?? -1, to?.id ?? -1, fee);
      return result;
    };
  }
  engine.livingWorld = {
    tick(s) {
      if (!circuit(s)) return;
      safe('native moves', () => observeMoves(s, engine));
      safe('trial', () => advanceTrial(s, engine));
      safe('market', () => market(s, engine));
    },
    action(s, request) {
      if (!circuit(s)) return { ok: false, error: 'Requires a Circuit Kickoff career.' };
      if (request.key === 'scout' && s.mode !== 'player' && !s.sacked && Number.isInteger(Number(request.id))) {
        return engine.startScouting(s, Number(request.id), engine.makeRand(identity.hash(s.currentDate + request.id)));
      }
      const t = s.livingWorld?.trial;
      if (!t || t.status !== 'invited' || t.from !== s.userTeamId || t.player !== s.userPlayerId ||
        s.mode !== 'player' || s.currentDate > t.expires || !['accept', 'decline'].includes(request.key)) {
        return { ok: false, error: 'This invitation is unavailable.' };
      }
      t.status = request.key === 'accept' ? 'accepted' : 'declined';
      if (t.status === 'accepted') safe('trial response', () => advanceTrial(s, engine));
      return { ok: true };
    }
  };
  return engine.livingWorld;
}

module.exports = { circuit, reputation, reputationTier, scout, publish, match, finish, advanceTrial, install };
