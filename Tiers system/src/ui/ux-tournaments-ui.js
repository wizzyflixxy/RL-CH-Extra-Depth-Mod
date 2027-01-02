// All-region tournament browser. It displays only draws and results retained by the career.
(function () {
  'use strict';
  if (window.__uxTournamentBrowser || typeof C !== 'function' || typeof BIG_LISTS !== 'object' || !BIG_LISTS.season) return;
  window.__uxTournamentBrowser = true;

  const T = (text, vars) => esc(tl(text, vars));
  const state = { season: 0, region: '', event: '', watchChoice: '', watchFixtureId: null, watchOverride: false, watchCustom: null, watchNotice: '', watchBusy: false };
  window.__depthManual=()=>{state.watchCustom=true};
  window.__koQueued=id=>{state.watchFixtureId=id;state.watchChoice=String(id);state.watchOverride=true;state.watchNotice='Match queued.';};
  const style = document.createElement('style');
  style.textContent = '.ut-controls{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 16px}.ut-controls label{display:flex;flex-direction:column;gap:5px}.ut-controls select{max-width:min(100%,520px)}.ut-section{margin:18px 0}.ut-rounds{display:flex;align-items:flex-start;gap:14px;overflow:auto;padding-bottom:12px}.ut-round{flex:0 0 235px}.ut-round h4{margin:0 0 8px}.ut-match{border:1px solid var(--border, #555);border-radius:5px;margin:0 0 8px;overflow:hidden}.ut-side{display:flex;gap:8px;justify-content:space-between;padding:7px}.ut-side+.ut-side{border-top:1px solid var(--border, #555)}.ut-side.won{font-weight:bold}.ut-note{opacity:.75;margin:10px 0}.ut-watch{border:1px solid var(--border,#555);border-radius:6px;padding:14px;margin:0 0 18px}.ut-watch h3{margin:0 0 8px}.ut-watch select{max-width:min(100%,680px);margin-right:8px}.ut-watch-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.ut-watch-status{margin:8px 0 0;opacity:.8}.ut-watch-alert{margin:0 0 12px;padding:12px;background:var(--card);border-radius:6px}.ut-watch-alert button{margin-left:10px}';
  style.textContent+=`
  .ut-controls,.ut-watch,.ut-watch-alert{background:#1b1d21;color:#f0f1f2;border:1px solid #393c42;border-radius:0;padding:14px 18px;margin:0 0 12px}
  .ut-controls label,.ut-watch h3,.ct-view .ct-title{font-weight:800;letter-spacing:.7px;text-transform:uppercase}
  .ut-controls label{font-size:12px;color:#c9ccd0}
  .ut-watch select,.ut-controls select{background:#282b30;color:#fff;border:1px solid #474a51;padding:8px;border-radius:0;max-width:100%}
  .ut-watch .btn,.ut-watch-alert .btn{border-radius:0}
  .ut-watch .btn.primary,.ut-watch-alert .btn.primary{background:#ffa441;color:#15171a}
  .ut-watch .ut-note,.ut-watch-status{color:#c3c6ca}.ut-watch-alert{border-left:4px solid #ffa441}
  .ut-watch h3{margin:0 0 8px}.ut-mode{color:#ffb15e;font-weight:700;font-size:13px;margin-left:12px}
  `;
  document.head.appendChild(style);

  const regions = (c) => (c.regions || []).concat((c.tierB && c.tierB.regions) || []);
  function watchCandidates(c) {
    const teams = new Map((c.teams || []).map((t) => [String(t.id), t]));
    return (c.fixtures || []).filter((f) => {
      if (!f || f.played || f.homeId == null || f.awayId == null || String(f.homeId) === String(f.awayId) ||
          String(f.homeId) === String(c.userTeamId) || String(f.awayId) === String(c.userTeamId) ||
          (f.ctFormat && f.ctFormat !== '3v3') ||
          f.duelId != null || f.nationId != null || f.natId != null || f.countryId != null) return false;
      const home = teams.get(String(f.homeId)), away = teams.get(String(f.awayId));
      return !!home && !!away && Array.isArray(home.playerIds) && home.playerIds.length >= 3 &&
        Array.isArray(away.playerIds) && away.playerIds.length >= 3;
    }).sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || Number(a.id) - Number(b.id));
  }
  const enabled = c => c.uxWatchCustom ?? (!!c.customTournaments && c.mode!=='player');
  const due=(c,f)=>f.ctId!=null&&f.date<=c.currentDate&&(window.__depth?.held(c,f)??true);
<<<<<<< HEAD
  const customWaiting = (c) => c.mode !== 'player' && watchCandidates(c).some((f) => due(c,f));
=======
  const customWaiting = (c) => watchCandidates(c).some((f) => due(c,f));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  if (typeof homeHtml === 'function') {
    const originalHome = homeHtml;
    homeHtml = function () { // eslint-disable-line no-global-assign
      const html = originalHome.apply(this, arguments), c = C();
      return enabled(c) && customWaiting(c)
        ? '<div class="ut-watch-alert">' + T('Custom tournament matches are paused for viewing.') +
          '<button type="button" class="btn primary" data-ut-watch-open>' + T('Choose a match') + '</button></div>' + html
        : html;
    };
  }
  function watchPanel(c) {
    const choices = watchCandidates(c);
    const customMode = state.watchCustom == null ? enabled(c) : state.watchCustom;
<<<<<<< HEAD
    const waiting = c.mode !== 'player' && choices.some(f=>f.ctId!=null && f.date<=c.currentDate);
=======
    const waiting = choices.some(f=>f.ctId!=null && f.date<=c.currentDate);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    const teamsById=new Map((c.teams||[]).map(t=>[String(t.id),t]));
    const names=new Map((c.customTournaments?.events||[]).map(e=>[String(e.id),e.name]));
    if (!state.watchOverride) state.watchFixtureId = c.uxWatchFixtureId == null ? null : c.uxWatchFixtureId;
    const queued = (c.fixtures || []).find((f) => String(f.id) === String(state.watchFixtureId));
    if (queued && queued.played) state.watchFixtureId = null;
    const selectValue = state.watchChoice || (state.watchFixtureId == null ? '' : String(state.watchFixtureId));
    const option = (f) => {
      const home = teamsById.get(String(f.homeId));
      const away = teamsById.get(String(f.awayId));
      return '<option value="' + esc(f.id) + '"' + (String(f.id) === String(selectValue) ? ' selected' : '') + '>' +
        esc((f.date || '') + ' · ' + (names.get(String(f.ctId)) ? names.get(String(f.ctId))+' · ' : '') + (f.openDay ? 'Day '+f.openDay+' · '+(f.openBracket==='upper'?'Upper':'Lower')+' · BO'+f.bestOf+' · ' : '') + (home ? home.name : tl('Unknown participant')) + ' vs ' + (away ? away.name : tl('Unknown participant'))) + '</option>';
    };
    const selected = choices.find((f) => String(f.id) === String(selectValue));
    const select = '<select data-ut-watch-select' + (choices.length ? '' : ' disabled') + '><option value="">' +
      esc(tl(choices.length ? 'Choose a match' : 'No eligible unplayed 3v3 matches')) + '</option>' + choices.map(option).join('') + '</select>';
    const queuedInfo = queued && !queued.played
      ? '<p class="ut-watch-status">' + T('Queued: {home} vs {away} on {date}. Advance time to reach it; the game will stop before it is simulated.', {
        home: ((c.teams || []).find((t) => String(t.id) === String(queued.homeId)) || {}).name || tl('Unknown participant'),
        away: ((c.teams || []).find((t) => String(t.id) === String(queued.awayId)) || {}).name || tl('Unknown participant'),
        date: queued.date || ''
      }) + '</p>'
      : '';
    const watchNow = queued && !queued.played && String(queued.date || '') <= String(c.currentDate || '')
      ? '<button type="button" class="btn primary" data-action="ux-watch-live" data-id="' + esc(queued.id) + '">' + T('Watch live') + '</button>'
      : '';
    const notice = state.watchNotice ? '<p class="ut-watch-status">' + esc(state.watchNotice) + '</p>' : '';
<<<<<<< HEAD
    return '<section class="ut-watch"><details class="c44-watch"'+(waiting||state.watchNotice||state.watchFixtureId!=null||state.openWatch?' open':'')+'><summary>' + T('Watch a match') + '<span class="ut-mode">'+(customMode ? (c.mode === 'player' ? 'Match previews' : 'Manual · '+choices.filter(f=>due(c,f)).length+' due') : 'Automatic')+'</span></summary><p class="ut-note">' +
      T('Choose an unplayed 3v3 match between other clubs. Live watching requires the community bots.') + '</p>' +
      '<p class="ut-note">' + T(c.mode === 'player'
        ? 'Custom watch mode previews eligible 3v3 matches up to one day early. Queue a match to stop on its date and choose Watch live.'
        : 'Custom watch mode shows eligible 3v3 pairings up to one day early and pauses on matchday. Queue a match, then choose Watch live when it is due.') + '</p>' +
=======
    return '<section class="ut-watch"><details class="c44-watch"'+(waiting||state.watchNotice||state.watchFixtureId!=null||state.openWatch?' open':'')+'><summary>' + T('Watch a match') + '<span class="ut-mode">'+(customMode?'Manual · '+choices.filter(f=>due(c,f)).length+' due':'Automatic')+'</span></summary><p class="ut-note">' +
      T('Choose an unplayed 3v3 match between other clubs. Live watching requires the community bots.') + '</p>' +
      '<p class="ut-note">' + T('Custom watch mode shows eligible 3v3 pairings up to one day early and pauses on matchday. Queue a match, then choose Watch live when it is due.') + '</p>' +
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
      select + '<div class="ut-watch-actions"><button type="button" class="btn primary" data-ut-watch-queue' +
      (selected ? '' : ' disabled') + '>' + T('Queue match') + '</button>' +
      (state.watchFixtureId != null ? '<button type="button" class="btn ghost" data-ut-watch-clear>' + T('Clear queued match') + '</button>' : '') +
      watchNow + '<button type="button" class="btn ghost" data-ut-watch-mode>' +
      T(customMode ? 'Turn off custom watch mode' : 'Turn on custom watch mode') + '</button>' +
      (customMode && waiting ? '<button type="button" class="btn ghost" data-ut-watch-simulate>' + T('Simulate other available custom matches') + '</button>' : '') +
      '</div>' + (customMode && waiting ? '<p class="ut-watch-status">' + T('Custom tournament matches are paused. Queue one to watch, or simulate the remaining matches to continue.') + '</p>' : '') +
<<<<<<< HEAD
      queuedInfo + notice + '</details><div class="c44-actions"><button type="button" class="btn ghost" data-desk>Match Centre</button>   ' + (c.depthRatingsBackup&&c.depthRatingsBackup.date===c.currentDate?'<button type="button" class="btn ghost" data-depth-undo>Undo rating update</button>':'') + (!c.circuit43&&c.customTournaments?.defs?.some(x=>x.name==='EU - Kick Off Open')?'<button type="button" class="btn ghost" data-lan-update>'+(c.koForm26?'Apply 04.8 global ratings':'Apply prior LAN baseline')+'</button>':'') + '</div></section>';
=======
      queuedInfo + notice + '</details><div class="c44-actions"><button type="button" class="btn ghost" data-desk>Match Centre</button> <button type="button" class="btn ghost" data-depth="log">Devlog</button> <button type="button" class="btn ghost" data-depth="archive">Archived odds</button> ' + (c.depthRatingsBackup&&c.depthRatingsBackup.date===c.currentDate?'<button type="button" class="btn ghost" data-depth-undo>Undo rating update</button>':'') + (!c.circuit43&&c.customTournaments?.defs?.some(x=>x.name==='EU - Kick Off Open')?'<button type="button" class="btn ghost" data-lan-update>'+(c.koForm26?'Apply 04.3 global ratings':'Apply prior LAN baseline')+'</button>':'') + '</div></section>';
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  }
  document.addEventListener?.('toggle',ev=>{if(ev.target.classList?.contains('c44-watch'))state.openWatch=ev.target.open;},true);
  function entries(c) {
    const out = [], keys = new Set(), add = (kind, e, region, extra) => {
      if (!e || e.skipped || e.stage === 'cancelled') return;
      const id = e.id == null ? [e.split, e.index, e.startDate, e.name].join(':') : e.id;
      const key = kind + ':' + (region || '') + ':' + String(id);
      if (keys.has(key)) return;
      keys.add(key);
      out.push({ key, kind, event: e, region: region || '', ...(extra || {}) });
    };
    const home = String(c.userRegion || '').replace(/_b$/, '');
    const shadows = c.regionEvents || {};
    for (const e of c.events || []) {
      if (e.kind !== 'open') { add('base', e, ''); continue; }
      add('base', e, home);
      for (const r of c.regions || []) {
        if (r.id === home) continue;
        const found = (shadows[r.id] || []).find((x) => x.kind === 'open' && x.startDate === e.startDate && x.index === e.index);
        add('base', found || e, r.id, found ? null : { unavailable: true });
      }
    }
    for (const [region, list] of Object.entries(shadows)) for (const e of list || []) add('base', e, region);
    for (const e of (c.uxMajors && c.uxMajors.events) || []) add('extra', e, e.region);
    for (const e of (c.tierB && c.tierB.cups) || []) add('cup', e, e.region);
    for (const e of (c.duels && c.duels.events) || []) add('duel', e, e.regionId);
    for (const e of (c.intl && c.intl.cups) || []) add('international', e, '');
    for (const e of (c.customTournaments && c.customTournaments.events) || []) add('custom', e, '');
    for (const e of (c.uxClub && c.uxClub.inv) || []) add('invite', e, '');
    for (const e of (c.uxClub && c.uxClub.shows) || []) add('show', e, '');
    return out.sort((a, b) => String(a.event.startDate || a.event.start || '').localeCompare(String(b.event.startDate || b.event.start || '')) || a.key.localeCompare(b.key));
  }
  const name = (id) => {
    if (id == null || id < 0) return T('To be decided');
    const t = teamById(id) || pastTeams.find((n) => n.id === id) || (((C().intl || {}).nations || []).find((n) => n.id === id));
    return esc(t ? t.name : tl('Unknown participant'));
  };
  function score(slot, id, fixtures) {
    if (slot.winner == null || id == null) return '';
    if (Number.isFinite(slot.winsW) && Number.isFinite(slot.winsL)) return String(slot.winner === id ? slot.winsW : slot.winsL);
    if (Array.isArray(slot.score) && slot.score.length === 2) return String(id === slot.teamA ? slot.score[0] : slot.score[1]);
    const f = fixtures.find((x) => x.id === slot.fixtureId && x.played);
    if (!f) return '';
    if (f.homeId === id) return String(f.homeWins);
    if (f.awayId === id) return String(f.awayWins);
    return '';
  }
  let forecast;
  function match(slot, fixtures) {
    const pair=forecast?.pair(slot.teamA,slot.teamB,slot.bestOf);
    const stat=id=>{
      const r=pair?.[id===slot.teamA?0:1];
      if(!r||r.ovr==='—')return '';
      return '<small style="white-space:nowrap;margin-left:auto" title="Current roster projection">'+r.ovr+' OVR · '+(r.series==='—'?r.game+' game':r.series+' series')+'</small>';
    };
    const side = (id) => '<div class="ut-side' + (id != null && id === slot.winner ? ' won' : '') + '"><span>' + name(id) + '</span>' + stat(id) + '<b>' + esc(score(slot, id, fixtures)) + '</b></div>';
    return '<div class="ut-match">' + side(slot.teamA) + side(slot.teamB) + '</div>';
  }
  function slotsHtml(slots, fixtures) {
    const byId = new Map(slots.map((s) => [s.id, s])), depths = new Map(), active = new Set();
    const depth = (s) => {
      if (depths.has(s.id)) return depths.get(s.id);
      if (active.has(s.id)) return 0;
      active.add(s.id);
      const parents = [s.a, s.b].map((r) => r && byId.get(r.from)).filter(Boolean);
      const n = parents.length ? 1 + Math.max(...parents.map(depth)) : Number.isInteger(s.md) && s.md > 0 ? s.md - 1 : 0;
      active.delete(s.id); depths.set(s.id, n); return n;
    };
    const rounds = new Map();
    for (const s of slots) { const n = depth(s); if (!rounds.has(n)) rounds.set(n, []); rounds.get(n).push(s); }
    return '<div class="ut-rounds">' + [...rounds.entries()].sort((a, b) => a[0] - b[0]).map(([n, list]) =>
      '<div class="ut-round"><h4>' + T('Round {n}', { n: n + 1 }) + '</h4>' + list.map((s) => match(s, fixtures)).join('') + '</div>').join('') + '</div>';
  }
  function swissHtml(e) {
    if (!(e.sw || []).length) return '';
    return e.sw.map((g) => {
      const log = g.sw && g.sw.log;
      if (!Array.isArray(log)) return '<div class="ut-note">' + T('This group’s match history is no longer available.') + '</div>';
      const rounds = new Map();
      for (const [round, winner, loser] of log) {
        if (!rounds.has(round)) rounds.set(round, []);
        rounds.get(round).push({ teamA: winner, teamB: loser, winner });
      }
      return '<section class="ut-section"><h3>' + T('Group {group}', { group: g.key }) + '</h3><div class="ut-rounds">' +
        [...rounds.entries()].sort((a, b) => a[0] - b[0]).map(([round, matches]) => '<div class="ut-round"><h4>' + T('Round {n}', { n: round + 1 }) + '</h4>' + matches.map((s) => match(s, [])).join('') + '</div>').join('') + '</div></section>';
    }).join('');
  }
  function showHtml(e) {
    const rounds = ((e.result && e.result.rounds) || (e.live && e.live.rounds) || []).slice();
    if (e.live && e.live.cur) {
      const alive = e.live.alive || [];
      rounds.push((e.live.cur.pairs || []).map((p) => {
        const a = (alive.find((x) => x.id === p.a) || {}).name || tl('To be decided');
        const b = (alive.find((x) => x.id === p.b) || {}).name || tl('To be decided');
        return { a, b, sa: p.sa, sb: p.sb, winner: p.sa != null && p.sb != null ? (p.sa > p.sb ? a : b) : null };
      }));
    }
    if (!rounds.length) return '<p class="ut-note">' + T(e.done ? 'This bracket is no longer available.' : 'The draw has not been made yet.') + '</p>';
    return '<div class="ut-rounds">' + rounds.map((matches, i) => '<div class="ut-round"><h4>' + T('Round {n}', { n: i + 1 }) + '</h4>' +
      matches.map((m) => {
        const side = (n, score) => '<div class="ut-side' + (m.winner === n ? ' won' : '') + '"><span>' + esc(n) + '</span><b>' + esc(score == null ? '' : score) + '</b></div>';
        return '<div class="ut-match">' + side(m.a, m.sa) + side(m.b, m.sb) + '</div>';
      }).join('') + '</div>').join('') + '</div>';
  }
  function details(entry, c) {
    forecast=entry.kind!=='custom'?window.__koProjections?.(c,entry.event.format):null;
    const e = entry.event;
    if (entry.unavailable) return '<p class="ut-note">' + T(e.stage === 'done' ? 'This regional bracket is no longer available.' : 'This regional bracket has not been drawn yet.') + '</p>';
    if (entry.kind === 'custom' && typeof calEventById === 'function' && typeof eventPanelHtml === 'function') {
      const stand = calEventById(e.id);
      if (stand && stand.ctEv) return eventPanelHtml(stand);
    }
    if (e.swiss) return swissHtml(e) || '<p class="ut-note">' + T('The draw has not been made yet.') + '</p>';
    if (entry.kind === 'show') return showHtml(e);
    const slots = e.slots || [], groups = e.groups || [], fixtures = c.fixtures || [];
    if (!slots.length) return '<p class="ut-note">' + T(e.stage === 'done' || e.status === 'done' ? 'This bracket is no longer available.' : 'The draw has not been made yet.') + '</p>';
    const used = new Set(), sections = [];
    for (const [i, group] of groups.entries()) {
      const selected = slots.filter((s) => typeof s.id === 'string' && (group.prefix && s.id.startsWith(group.prefix + '-') || group.id && s.group === group.id));
      if (!selected.length) continue;
      selected.forEach((s) => used.add(s));
      const seeds = group.teamIds || group.seeds;
      const drawn = selected.map((s) => ({ ...s,
        teamA: s.teamA != null ? s.teamA : seeds && s.a && Number.isInteger(s.a.seed) ? seeds[s.a.seed] : null,
        teamB: s.teamB != null ? s.teamB : seeds && s.b && Number.isInteger(s.b.seed) ? seeds[s.b.seed] : null }));
      sections.push('<section class="ut-section"><h3>' + T('Group {group}', { group: group.letter || group.id || String.fromCharCode(65 + i) }) + '</h3>' + slotsHtml(drawn, fixtures) + '</section>');
    }
    const rest = slots.filter((s) => !used.has(s));
    if (rest.length) sections.push('<section class="ut-section"><h3>' + T('Bracket') + '</h3>' + slotsHtml(rest, fixtures) + '</section>');
    return sections.join('');
  }
  const records = {};
  let pastTeams = [];
  function loadSeason(n) {
    if (records[n]) return;
    records[n] = 'loading';
    const done = (r) => { records[n] = r; if (state.season === n) render(); };
    window.hub.getSeasonHistory(n).then((r) => done(r && r.ok && r.record ? r.record : null)).catch(() => done(null));
  }
  function browser() {
    const live = C(), seasons = [live.season].concat((live.seasonHistory || []).map((h) => h.season).filter((n) => n < live.season).sort((a, b) => b - a));
    if (!state.season || !seasons.includes(state.season)) state.season = live.season;
    const past = state.season !== live.season;
    if (past) loadSeason(state.season);
    const rec = past ? records[state.season] : null;
    pastTeams = rec && rec !== 'loading' ? rec.teams || [] : [];
    const seasonSel = '<label>' + T('Season') + '<select data-ut="season">' + seasons.map((n) => '<option value="' + n + '"' + (n === state.season ? ' selected' : '') + '>' + esc(tl('Season {n}', { n }) + (n === live.season ? ' · ' + tl('Current') : '')) + '</option>').join('') + '</select></label>';
    let c = live;
    if (past) {
      if (!rec || rec === 'loading') return '<div class="ut-controls">' + seasonSel + '</div>' + (window.__awardPanel?.(live,null,state.season)||'') + '<p class="ut-note">' + T(rec === 'loading' ? 'Loading…' : 'This season’s record is no longer available.') + '</p>';
      const hist = live.seasonHistory || [], mine = hist.find((h) => h.season === state.season), prev = hist.filter((h) => h.season < state.season).sort((a, b) => b.season - a.season)[0];
      const dateKey = (value) => String(value || '').replace(/^(\d{4}):(\d{2})-\s*(\d{2})$/, '$1-$2-$3');
      const inSeason = (e) => {
        if (e.season != null) return e.season === state.season;
        const d = dateKey(e.startDate || e.start || e.endDate);
        return !!mine && !!d && d <= dateKey(mine.endDate) && (!prev || d > dateKey(prev.endDate));
      };
      const pick = (list) => (list || []).filter(inSeason);
      c = { ...live, events: rec.events || [], regionEvents: rec.regionEvents || {}, fixtures: (rec.fixtures || []).concat(live.fixtures || []),
        uxMajors: live.uxMajors && { events: pick(live.uxMajors.events) },
        tierB: live.tierB && { regions: live.tierB.regions, cups: [] },
        duels: live.duels && { events: pick(live.duels.events) },
        intl: live.intl && { ...live.intl, cups: pick(live.intl.cups) },
        customTournaments: live.customTournaments && { events: pick(live.customTournaments.events) },
        uxClub: live.uxClub && { inv: pick(live.uxClub.inv), shows: pick(live.uxClub.shows) } };
    }
    let all = entries(c);
    if (!past) {
      const official = live.events || [], native = (live.baseTournaments && live.baseTournaments.nativeEvents) || [];
      const starts = official.concat(native).map((e) => e.startDate).filter(Boolean).sort();
      const shift = (date, n) => { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
      const anchor = starts.length ? shift(starts[0], -31) : null;
      if (anchor) {
        const y = new Date(anchor + 'T12:00:00Z'); y.setUTCFullYear(y.getUTCFullYear() + 1);
        const end = y.toISOString().slice(0, 10), from = live.season === 1 && live.startDate ? live.startDate : anchor;
        const ids = new Set(official.filter((e) => e.id != null).map((e) => e.id));
        all = all.filter(({ event: e }) => {
          if (e.season != null && e.season !== live.season) return false;
          if (ids.has(e.id)) return true;
          const d = e.startDate || e.start;
          return !d || (d >= from && d < end);
        });
      }
    }
    const regs = regions(c), list = all.filter((x) => !state.region || !x.region || x.region === state.region);
    const chosen = list.find((x) => x.key === state.event) || list[0];
    const regionName = (id) => ((regs.find((r) => r.id === id) || {}).name || id);
    const options = (values, selected) => values.map(([v, n]) => '<option value="' + esc(v) + '"' + (v === selected ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
    const controls = '<div class="ut-controls">' + seasonSel + '<label>' + T('Region') + '<select data-ut="region">' + options([['', tl('All regions')]].concat(regs.map((r) => [r.id, r.name || r.id])), state.region) + '</select></label>' +
      '<label class="c44-filter">Find event<input type="search" placeholder="Name or date" data-c44-filter></label><label>' + T('Tournament') + '<select data-ut="event">' + options(list.map((x) => [x.key, (x.event.startDate || x.event.start || '') + ' · ' + x.event.name + (x.region ? ' · ' + regionName(x.region) : '')]), chosen ? chosen.key : '') + '</select></label></div>';
    return controls + (window.__awardPanel?.(live,chosen,state.season)||'') + (!past ? watchPanel(live) : '') +
      (chosen ? (chosen.kind==='custom' && chosen.event.plan ? '' : '<h2>' + esc(chosen.event.name) + (chosen.region ? ' · ' + esc(regionName(chosen.region)) : '') + '</h2>') + details(chosen, c) : '<p class="ut-note">' + T('No tournaments are available.') + '</p>');
  }
  const season = BIG_LISTS.season, tabs = season.tabs, renderSeason = season.render;
<<<<<<< HEAD
  season.tabs = function () { if(!window.__circuitAwards?.circuit(C()))return tabs.apply(this,arguments).concat([['utournaments','Tournaments']]);leagueView='utournaments';return [['utournaments','Tournaments']]; };
  season.render = function () { if(leagueView!=='utournaments'&&!window.__circuitAwards?.circuit(C()))return renderSeason.apply(this,arguments);leagueView='utournaments';return browser(); };
=======
  season.tabs = function () { return tabs.apply(this, arguments).concat([['utournaments', 'Tournaments']]); };
  season.render = function () { return leagueView === 'utournaments' ? browser() : renderSeason.apply(this, arguments); };
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  if (typeof leagueBodyHtml === 'function') {
    const original = leagueBodyHtml;
    leagueBodyHtml = function () { return leagueView === 'utournaments' ? browser() : original.apply(this, arguments); }; // eslint-disable-line no-global-assign
  }
  function eventFilter(input,commit){
    const select=input.closest('.ut-controls').querySelector('[data-ut="event"]');
    if(!select)return;
    const words=input.value.trim().toLowerCase().split(/\s+/);
    let first=null,count=0;
    for(const o of select.options){
      o.hidden=!words.every(word=>o.textContent.toLowerCase().includes(word));
      if(!o.hidden){count++;first??=o}
    }
    input.setCustomValidity(count?'':'No matching events');
    if(commit&&first){
      select.value=first.value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }else if(commit)input.reportValidity();
  }
  document.addEventListener('input',ev=>{if(ev.target.matches?.('[data-c44-filter]'))eventFilter(ev.target,false)},true);
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Enter'&&ev.target.matches?.('[data-c44-filter]')){
      ev.preventDefault();ev.stopPropagation();eventFilter(ev.target,true);
    }
  },true);
  document.addEventListener('change', (event) => {
    const el = event.target;
    if (el && el.dataset && el.dataset.utWatchSelect != null) {
      state.watchChoice = el.value;
      render();
      return;
    }
    if (!el || !el.dataset || !el.dataset.ut) return;
    if (el.dataset.ut === 'season') { state.season = Number(el.value); state.event = ''; }
    else if (el.dataset.ut === 'region') { state.region = el.value; state.event = ''; }
    else if (el.dataset.ut === 'event') state.event = el.value;
    else return;
    event.stopImmediatePropagation();
    render();
  }, true);
  async function submitWatch(request) {
    if (state.watchBusy) return;
    state.watchBusy = true;
    try {
      if (!window.hub || typeof window.hub.placeBet !== 'function') throw new Error(tl('Watch match controls are unavailable.'));
      const result = await window.hub.placeBet({
        kind: 'uxwatch:' + JSON.stringify(request),
        ref: 0,
        teamId: 0,
        stake: 0
      });
      if (!result || !result.ok) {
        state.watchNotice = result && result.error ? result.error : tl('Could not update the watch queue.');
      } else if(request.a==='undo-depth-ratings'){
        if(result.career)S=result;
        state.watchNotice='Restored previous ratings.';
      } else if(request.a==='lan-ratings'){
        if(result.career)S=result;
        state.watchNotice='Updated '+(result.count??result.career?.circuit43??result.career?.koForm26??'matching')+' players.';
      } else if (request.a === 'custom-mode') {
        if (result.career) S = result; // eslint-disable-line no-global-assign
        state.watchCustom = result.career ? null : result.enabled;
        state.watchNotice = result.enabled ? tl('Custom tournament watch mode is on.') : tl('Custom tournament watch mode is off.');
      } else if (request.a === 'simulate-custom') {
        if (result.career) S = result; // eslint-disable-line no-global-assign
        state.watchNotice = tl('Available custom matches simulated. Advance to continue.');
      } else {
        if (result.career) S = result; // eslint-disable-line no-global-assign
        state.watchFixtureId = request.a === 'watch' ? result.fixtureId : null;
        state.watchChoice = state.watchFixtureId == null ? '' : String(state.watchFixtureId);
        state.watchOverride = !result.career;
        state.watchNotice = request.a === 'watch'
          ? tl('Match queued. Advance time to its scheduled date to watch it live.')
          : tl('Watch queue cleared.');
      }
    } catch (error) {
      state.watchNotice = error && error.message ? error.message : tl('Could not update the watch queue.');
    }
    state.watchBusy = false;
    render();
  }
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!target || !target.closest) return;
    if (target.closest('[data-ut-watch-open]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      state.season=0;
      bigList = 'season'; leagueView = 'utournaments'; officeOpen = false; windowJustOpened = true; // eslint-disable-line no-global-assign
      render();
      return;
    }
    if(target.closest('[data-depth-undo]')){
      event.preventDefault();event.stopImmediatePropagation();
      if(window.confirm('Restore player ratings from before the last manual update?'))submitWatch({a:'undo-depth-ratings'});
      return;
    }
    if(target.closest('[data-lan-update]')){
      event.preventDefault();event.stopImmediatePropagation();
<<<<<<< HEAD
      if(window.confirm(C().koForm26?'Back up first. Apply 04.8 changes to players still at their original clubs? Development is retained within 1–200. Same-day undo is available.':'Back up first. Apply the previous LAN baseline before upgrading to 04.8?'))submitWatch({a:'lan-ratings'});
=======
      if(window.confirm(C().koForm26?'Back up first. Apply 04.3 changes to players still at their original clubs? Development is retained within 20–99. Same-day undo is available.':'Back up first. Apply the previous LAN baseline before upgrading to 04.3?'))submitWatch({a:'lan-ratings'});
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
      return;
    }
    const watch = target.closest('[data-action="ux-watch-live"]');
    if (watch) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const fixtureId = Number(watch.dataset.id);
      if (!Number.isInteger(fixtureId) || !window.hub || typeof window.hub.playMatch !== 'function') {
        state.watchNotice = tl('Could not open that match for live watching.');
        render();
        return;
      }
      window.__depthCastStart?.(fixtureId);
      window.hub.playMatch(fixtureId, false).then((result) => {
        if(result?.ok===false)window.__depthCastStop?.(fixtureId);
        if (result && result.ok === false) state.watchNotice = result.error || tl('Could not open that match for live watching.');
        render();
      }).catch((error) => {
        window.__depthCastStop?.(fixtureId);
        state.watchNotice = error && error.message ? error.message : tl('Could not open that match for live watching.');
        render();
      });
      return;
    }
    const queue = target.closest('[data-ut-watch-queue]');
    if (queue) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (state.watchChoice) submitWatch({ a: 'watch', fixtureId: state.watchChoice });
      return;
    }
    const clear = target.closest('[data-ut-watch-clear]');
    if (clear) {
      event.preventDefault();
      event.stopImmediatePropagation();
      submitWatch({ a: 'clear' });
      return;
    }
    const mode = target.closest('[data-ut-watch-mode]');
    if (mode) {
      event.preventDefault();
      event.stopImmediatePropagation();
      submitWatch({ a: 'custom-mode', enabled: !(state.watchCustom == null ? enabled(C()) : state.watchCustom) });
      return;
    }
    const simulate = target.closest('[data-ut-watch-simulate]');
    if (simulate) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const c=C(),queued=state.watchOverride?state.watchFixtureId:c.uxWatchFixtureId;
      const n=watchCandidates(c).filter(f=>due(c,f)&&!c.depthWatch?.queue.includes(f.id)&&String(f.id)!==String(queued)).length;
      if(!n&&c.depthWatch?.queue.length){state.watchNotice='Only protected matches remain. Open Match Centre to watch or simulate one.';render();return;}
      if(typeof window.confirm==='function'&&!window.confirm('Simulate up to '+n+' due series across ALL custom tournaments? Saved matches and your queued match are excluded. You cannot watch completed series.'))return;
      submitWatch({ a: 'simulate-custom' });
    }
  }, true);
})();
