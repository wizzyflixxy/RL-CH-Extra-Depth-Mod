// In a career: the world's own tournaments (state.customTournaments, engine/ct-engine.js) in the calendar, Season -> Events, the Home and
// Standings views, and their name on your matches. The game's screens get a plain stand-in per event (kind 'custom', no slots or groups);
// everything that shows matches is drawn here. Injected after ct-editor-ui.js (window.__ctFormat).
(function () {
  'use strict';
  if (window.__ctCareerUI) return;
  const F = window.__ctFormat;
  if (!F || typeof C !== 'function' || typeof calEventList !== 'function' || typeof eventPanelHtml !== 'function' || typeof compOf !== 'function') return;
  window.__ctCareerUI = true;

  const COLOUR = '#4cc3ff';
  const TYPE = { single: 'Single elimination', double: 'Double elimination', hybrid: 'Hybrid bracket', groups: 'Round-robin groups', gsl: 'GSL groups', swiss: 'Swiss' };
  const st = document.createElement('style');
  st.textContent =
    '.cal-cell.ev-custom{background:color-mix(in srgb,' + COLOUR + ' 22%,transparent)}' +
    '.ct-view{min-width:0}.tb-dark .ev-you.ct-you.good{color:#8dffb4}.ct-awards{margin:0 0 12px}.stand-event>.ct-view{max-height:calc(100vh - 220px);overflow:auto}.ct-stage{margin:0 0 16px}.ct-title{font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:var(--f-small);margin:0 0 8px}.ct-note{color:var(--text-dim);font-size:var(--f-small)}' +
    '.ct-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:12px}.ct-groups .tbl tr.q-up td:first-child{box-shadow:inset 3px 0 0 ' + COLOUR + '}.ct-groups .tbl tr.out{opacity:.55}.ct-view .ct-groups table.tbl{table-layout:fixed;width:100%}.ct-view .ct-groups table.tbl th:nth-child(n),.ct-view .ct-groups table.tbl td:nth-child(n){width:68px}.ct-view .ct-groups table.tbl th:nth-child(1),.ct-view .ct-groups table.tbl td:nth-child(1){width:40px}.ct-view .ct-groups table.tbl th:nth-child(2),.ct-view .ct-groups table.tbl td:nth-child(2){width:auto;overflow:hidden}' +
    '.ct-scroll{overflow-x:auto;padding:2px 2px 14px;margin-bottom:6px}.ct-tree{position:relative;margin:0}.ct-tree svg{position:absolute;left:0;top:0;fill:none;stroke:color-mix(in srgb,var(--text) 45%,transparent);stroke-width:2}' +
    '.ct-head{position:absolute;top:0;text-align:center;font-size:var(--f-small);font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:var(--text-dim);white-space:nowrap}' +
    '.ct-match{position:absolute;border:2px solid color-mix(in srgb,var(--text) 22%,transparent);border-radius:6px;overflow:hidden;background:color-mix(in srgb,var(--text) 6%,transparent)}.ct-match.mine{border-color:' + COLOUR + '}' +
    '.ct-side{display:flex;align-items:center;gap:9px;height:34px;padding-left:10px;font-size:var(--f-lg,16px);color:var(--text)}.ct-side+.ct-side{border-top:1px solid color-mix(in srgb,var(--text) 18%,transparent)}.ct-side>.ct-crest{width:22px;height:22px;display:flex;align-items:center;justify-content:center;flex:none}.ct-crest>*{max-width:22px;max-height:22px}' +
    '.ct-side>span:nth-child(2){flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ct-side b{align-self:stretch;width:38px;display:grid;place-items:center;font-weight:600;background:color-mix(in srgb,var(--text) 10%,transparent)}' +
    '.ct-side.win{font-weight:800}.ct-side.win b{font-weight:900;background:color-mix(in srgb,' + COLOUR + ' 45%,transparent)}.ct-side.lost>span{opacity:.55}.ct-side.tbd{color:var(--text-dim)}.ct-side.mine{background:color-mix(in srgb,' + COLOUR + ' 20%,transparent)}' +
    '.ct-circuit-you{margin:0 0 8px;font-weight:700}.stand-card .ct-tree{zoom:.7}.stand-event>.ct-view{padding:0 4px}.ct-view table.tbl.ct-points{table-layout:fixed;width:100%}.ct-view table.tbl.ct-points th:nth-child(n),.ct-view table.tbl.ct-points td:nth-child(n){width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ct-view table.tbl.ct-points th:nth-child(1),.ct-view table.tbl.ct-points td:nth-child(1){width:48px}.ct-view table.tbl.ct-points th:nth-child(2),.ct-view table.tbl.ct-points td:nth-child(2){width:auto}.ct-view table.tbl.ct-points th.ct-total,.ct-view table.tbl.ct-points td.ct-total{width:76px}.ct-view .tbl tr.ct-in td:first-child{box-shadow:inset 4px 0 0 ' + COLOUR + '}';
  st.textContent+='.ev-results .pass{display:inline-block;font-size:12px;padding:3px 6px;margin:2px}.ev-results .pass.in{background:#183c28;color:#a1efb5}.ev-results .pass.out{background:#502324;color:#ffb6b0}.ev-results .pass.bonus{background:#534113;color:#ffe28d}.ev-results .pass.live{background:#323740;color:#ddd}.ev-results .key{margin:8px 0}';
  document.head.appendChild(st);

  // ---------- the events ----------
  const day = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const all = () => { const c = C(); return ((c && c.customTournaments && c.customTournaments.events) || []).filter((e) => !e.skipped); };
<<<<<<< HEAD
  const find = id => C()?.customTournaments?.events?.find(e=>!e.skipped&&e.id===id)||null;
  // Dates only. Re-evaluate the current club, event status and fixtures on every render.
  const ranges = new Map();
  function datesFor(e){
    const key=e.startDate+'|'+e.endDate;
    if(ranges.has(key))return ranges.get(key);
    const dates=[];
    for(let d=e.startDate;dates.length<400&&d<=e.endDate;d=day(d,1))dates.push(d);
    if(ranges.size>=512)ranges.clear();
    ranges.set(key,dates);
    return dates;
  }
=======
  const find = (id) => all().find((e) => e.id === id) || null;
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  // this season's: from a month before its first official event (the very first season: from the career's start) to the next one
  function thisSeason() {
    const c = C(), starts = (c.events || []).map((e) => e.startDate).filter(Boolean).sort();
    if (!starts.length) return all();
    const from = c.season === 1 && c.startDate ? c.startDate : day(starts[0], -31), to = day(starts[0], 340);
    return all().filter((e) => e.endDate >= from && e.startDate <= to);
  }
  const stageNo = (e) => Math.min(e.at, Math.max(0, e.stages.length - 1));
  // what the game's screens are given
  const stand = (e) => ({ id: e.id, defId: e.defId, ctEv: true, kind: 'custom', name: e.name, startDate: e.startDate, endDate: e.endDate, field: e.field, standings: e.standings, championId: e.championId, slots: [], groups: [],
    stage: e.status !== 'live' ? e.status : ['single', 'double', 'hybrid'].includes((e.plan[e.at] || {}).type) ? 'playoffs' : 'groups' });
  const stands = () => thisSeason().map(stand);
  const inIt = (e) => (e.field || []).includes(C().userTeamId);

  // ---------- drawing ----------
  const T = (s, v) => esc(tl(s, v));
  const name = (id) => { const t = teamById(id); return t ? t.name : '?'; };
<<<<<<< HEAD
  const badge = (id) => { const t = id != null ? teamById(id) : null; if(!t)return '';const mark=window.__crTeamMark?.(t);return mark?'<span class="crest small">'+mark+'</span>':crest(t,'small'); };
=======
  const badge = (id) => { const t = id != null ? teamById(id) : null; return t ? crest(t, 'small') : ''; };
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  const money = (n) => (n ? fmtMoney(n) : '&mdash;');

  function tables(e, s, i) {
    const rec = F.records(s), done = e.status === 'done' || e.at > i, through = done && s.order && i < e.plan.length - 1 ? s.order.slice(0, e.plan[i].advance) : [];
    const groups = s.groups || [s.seeds];
    return '<div class="ct-groups">' + groups.map((ids, g) => {
      const rows = s.order ? s.order.filter((id) => ids.includes(id)) : F.ranked(s, ids);
      return '<div>' + (groups.length > 1 ? '<div class="ct-title">' + T('Group {group}', { group: String.fromCharCode(65 + g) }) + '</div>' : '') + '<table class="tbl"><thead><tr><th class="pos">#</th><th class="l">' + T('Club') + '</th><th>' + T('Record') + '</th><th>+/-</th></tr></thead><tbody>' +
        rows.map((id, k) => { const r = rec[id], splitSwiss = s.type === 'swiss' && groups.length > 1, up = through.includes(id) || (!splitSwiss && s.wins && r.w >= s.wins), out = splitSwiss ? done && through.length && !up : s.wins ? r.l >= s.wins : done && through.length && !up;
          return '<tr class="clickrow' + (id === C().userTeamId ? ' me' : '') + (up ? ' q-up' : out ? ' out' : '') + '" data-action="club-detail" data-team="' + id + '"><td class="pos">' + (k + 1) + '</td><td class="l"><div class="teamcell">' + badge(id) + ' <span class="tname">' + esc(name(id)) + '</span></div></td><td>' + r.w + '-' + r.l + '</td><td>' + (r.gd > 0 ? '+' : '') + r.gd + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }).join('') + '</div>';
  }

  const BW = 300, BH = 74, CG = 52, RG = 20, TOP = 30; // match box, gap between rounds, gap between matches, room for the headings
  function match(slot, x, y) {
    const done = slot.winner != null, score = slot.score || [], me = C().userTeamId;
    const side = (id, n) => '<div class="ct-side' + (id == null ? ' tbd' : done ? (slot.winner === id ? ' win' : ' lost') : '') + (id === me ? ' mine' : '') + '"><span class="ct-crest">' + badge(id) + '</span><span>' + (id == null ? T('To be decided') : esc(name(id))) + '</span><b>' + (n == null ? '' : n) + '</b></div>';
    return '<div class="ct-match' + (slot.teamA === me || slot.teamB === me ? ' mine' : '') + '" style="left:' + x + 'px;top:' + y + 'px;width:' + BW + 'px;height:' + BH + 'px" title="' + T('Best of {n}', { n: slot.bestOf }) + '">' + side(slot.teamA, score[0]) + side(slot.teamB, score[1]) + '</div>';
  }
  // one half of a bracket: a column per round, each match level with the matches that feed it
  function tree(s, shown, label) {
    const rounds = [...new Set(shown.map((x) => x.r))].sort((a, b) => a - b), at = new Map();
    let heads = '', boxes = '', lines = '', height = 0;
    rounds.forEach((r, col) => {
      const x = col * (BW + CG), list = shown.filter((m) => m.r === r);
      const wanted = list.map((m, k) => { const from = [m.a, m.b].filter((q) => q && q.take === 'winner' && at.has(q.from)).map((q) => at.get(q.from).y); return { m, y: from.length ? from.reduce((a, b) => a + b, 0) / from.length : TOP + k * (BH + RG) }; }).sort((a, b) => a.y - b.y);
      let floor = TOP;
      for (const w of wanted) {
        const y = Math.round(Math.max(w.y, floor));
        floor = y + BH + RG; height = Math.max(height, y + BH);
        at.set(w.m.id, { x, y }); boxes += match(w.m, x, y);
        for (const q of [w.m.a, w.m.b]) if (q && q.take === 'winner' && at.has(q.from)) { const f = at.get(q.from); lines += '<path d="M' + (f.x + BW) + ' ' + (f.y + BH / 2) + 'H' + (x - CG / 2) + 'V' + (y + BH / 2) + 'H' + x + '"/>'; }
      }
      heads += '<div class="ct-head" style="left:' + x + 'px;width:' + BW + 'px">' + label(r, col, rounds.length) + '</div>';
    });
    const width = Math.max(0, rounds.length * (BW + CG) - CG);
    return '<div class="ct-scroll"><div class="ct-tree" style="width:' + width + 'px;height:' + height + 'px"><svg width="' + width + '" height="' + height + '">' + lines + '</svg>' + heads + boxes + '</div></div>';
  }
  function bracket(e, s, i) {
    const shown = s.slots.filter((x) => x.teamA !== F.BYE && x.teamB !== F.BYE), crowns = e.plan[i].advance === 1;
    if (s.type !== 'double' && s.type !== 'hybrid') {
      return tree(s, shown, (r, col) => { const n = s.slots.filter((x) => x.r === r).length; return !crowns ? T('Round {n}', { n: col + 1 }) : n === 1 ? 'Grand Final' : n === 2 ? 'Semifinals' : n === 4 ? 'Quarterfinals' : T('Round of {n}', { n: n * 2 }); });
    }
    if (s.type === 'hybrid') {
      const names = { upper: ['UB Quarterfinals', 'Semifinals', 'Grand Final'], lower: ['LB Round 1', 'LB Quarterfinals'] };
      return '<div class="ct-title">' + T('Upper bracket') + '</div>' + tree(s, shown.filter((x) => x.side === 'upper'), (r, col) => names.upper[col]) + '<div class="ct-title">' + T('Lower bracket') + '</div>' + tree(s, shown.filter((x) => x.side === 'lower'), (r, col) => names.lower[col]);
    }
    if(window.__circuitRound){
      const label=r=>(s.openDays?'D'+(r<7?1:2)+' · ':'')+window.__circuitRound(s,s.slots.find(x=>x.r===r));
      return ['upper','lower'].map(side=>'<div class="ct-title">'+(side==='upper'?'Upper':'Lower')+' bracket</div>'+tree(s,shown.filter(x=>x.side===side),label)).join('');
    }
    if(s.openDays){
      const label=(r)=>'D'+(r<7?1:2)+' · '+(r===0?'U1':r%3===2?'U'+((r+4)/3):'L'+(r-Math.floor((r+1)/3)))+' · BO'+(shown.find(x=>x.r===r)?.bestOf || (r<8?3:5));
      return '<div class="ct-note">Day 1 · BO3 to 256 &nbsp; | &nbsp; Day 2 · BO3 to 192, then BO5 to 32 &nbsp; | &nbsp; Day 3 · Swiss</div>'+
        '<div class="ct-title">'+T('Upper bracket')+'</div>'+tree(s,shown.filter(x=>x.side==='upper'),label)+
        '<div class="ct-title">'+T('Lower bracket')+'</div>'+tree(s,shown.filter(x=>x.side==='lower'),label);
    }
    const grand = (r) => s.slots.some((x) => x.r === r && x.stage === 'final');
    const upper = tree(s, shown.filter((x) => x.side === 'upper'), (r, col, all) => (grand(r) ? 'Grand Final' : crowns && col === all - 2 ? T('Upper Final') : T('UB Round {n}', { n: col + 1 })));
    const lower = tree(s, shown.filter((x) => x.side === 'lower'), (r, col, all) => (crowns && col === all - 1 ? T('Lower Final') : T('LB Round {n}', { n: col + 1 })));
    return '<div class="ct-title">' + T('Upper bracket') + '</div>' + upper + '<div class="ct-title">' + T('Lower bracket') + '</div>' + lower;
  }
  function stageHtml(e, i) {
    const cfg = e.plan[i], s = e.stages[i];
    const title = '<div class="ct-title">' + (e.plan.length > 1 ? T('Stage {n}', { n: i + 1 }) + ' · ' : '') + T(TYPE[cfg.type]) + ' · ' + esc(fmtDateShort(cfg.start)) + (cfg.end !== cfg.start ? ' &ndash; ' + esc(fmtDateShort(cfg.end)) : '') + '</div>';
    if(s?.slots?.length && typeof customElements!=='undefined' && customElements.get('ko-bracket')){
      const viewer='<ko-bracket data-event="'+esc(String(e.id))+'" data-stage="'+i+'" data-title="'+esc(TYPE[cfg.type])+'"></ko-bracket>';
      return '<div class="ct-stage">'+title+viewer+(['single','double','hybrid'].includes(s.type)?'':'<details><summary>Club standings and profiles</summary>'+tables(e,s,i)+'</details>')+'</div>';
    }
    const body = !s ? '<div class="ct-note">' + (e.status === 'done' ? T('The matches of this edition are no longer kept.') : i ? T('Drawn when the stage before it is over.') : T('The field is drawn two days before the start.')) + '</div>' : s.type === 'single' || s.type === 'double' || s.type === 'hybrid' ? bracket(e, s, i) : tables(e, s, i);
    return '<div class="ct-stage">' + title + body + '</div>';
  }
  // Keep the selection local to the edition, never in the save.
  const picks=new Map();
  const keyOf=e=>JSON.stringify([e.id,e.startDate,e.name,e.at,e.status]);
  // Replay only the frozen draw. Rendering never consumes the career's random stream.
  if(typeof customElements!=='undefined'&&!customElements.get('circuit-pots')){
    customElements.define('circuit-pots',class extends HTMLElement{
      connectedCallback(){
        if(this.shadowRoot)return;
        const e=all().find(x=>String(x.id)===this.dataset.edition),d=e?.potDraw;
        if(!d)return;
        const root=this.attachShadow({mode:'open'}),q=s=>root.querySelector(s),list=d.picks;
        const colors=['#c2a5ff','#74bcff','#5fe3b7','#ffd669','#ff9965','#c6d6ee'];
        const pots=colors.map((_,i)=>list.filter(p=>p[1]===i+1).length).filter(Boolean);
        root.innerHTML=`<style>
        *{box-sizing:border-box} :host{display:block;color:#f3f6fe;font:14px 'Segoe UI',sans-serif;--accent:#69ddbd;font-variant-numeric:tabular-nums}
        section{background:linear-gradient(116deg,#172231,#0c131d 63%,#182433 63% 65%,#0d1620 65% 94%,#cc273e 94% 95%,#111d2a 95%);border-top:3px solid #ee304b;padding:20px}
        header,footer,.line,article,.pots{display:flex;align-items:center;gap:12px}header,.line,footer{justify-content:space-between}
        header,footer,.pots{flex-wrap:wrap}strong,small{font-size:11px;letter-spacing:1.1px;font-weight:800;text-transform:uppercase}small{color:#afc0d3}header strong{color:#ff637d}
        .pots{gap:6px;margin:17px 0}.pots span{flex:1;min-width:80px;background:#0a111c99;border-bottom:3px solid var(--c);padding:9px;color:var(--c);font-weight:700}
        .pots b{float:right;color:#eef6ff}.pots .on{background:#324259}
        article{min-height:110px;gap:20px}article b{display:block;font-size:clamp(22px,2.1vw,36px);line-height:1.1;overflow-wrap:anywhere;margin:5px 0}
        article strong{color:var(--accent)}.logo{width:72px;height:72px;display:grid;place-items:center;flex:none;background:#ffffff09;font-size:23px;font-weight:900}.logo img,.logo>*{width:58px!important;height:58px!important;object-fit:contain}
        .bar{background:#354256;height:4px;margin:12px 0 16px}.bar div{height:100%;background:var(--accent);transition:width .25s ease}
        button,select{cursor:pointer;background:#233245;border:1px solid #3c5269;color:white;font:inherit;font-weight:700;padding:8px 13px;border-radius:3px;transition:.18s}button:first-child{background:#ce233e;border-color:#ef3c54}button:hover{filter:brightness(1.25);transform:translateY(-1px)}button:active{transform:scale(.97)}
        .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:5px;margin-top:8px;max-height:36vh;overflow:auto}
        .line{padding:10px 12px;background:#172332;gap:8px;border-left:3px solid var(--c)}.line b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.line strong{color:var(--c)}
        .line img{height:22px;width:22px;object-fit:contain}.mine{background:#204943}
        @media(prefers-reduced-motion:reduce){*{transition:none!important}}
        section{background:#101925;padding:14px}.pots{margin:10px 0}.pots span{padding:8px;border-bottom-width:2px}button,select{border-radius:3px;padding:6px 10px}.line{background:#192434;padding:6px 10px}.grid{gap:3px}.line.mine{box-shadow:inset 2px 0 var(--accent)} </style><section><header><strong>Monthly draw &nbsp; / &nbsp; ${esc(d.region.toUpperCase())}</strong><small>${d.seeded} seeded · ${list.length-d.seeded} unseeded · ${d.byes} byes</small></header><div class="pots"></div><article></article><div class="bar"><div></div></div><footer><div><button class="toggle">Pause</button> <select aria-label="Draw speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select> <button class="reveal">Show all</button></div><small class="count"></small><button class="skip">Skip to bracket →</button></footer></section><div class="grid"></div>`;
        const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
        let n=1,playing=!reduced;
        const label=slot=>slot<=d.byes?'Seed '+slot+' · Bye':slot<=d.seeded?'Seed '+slot:'Unseeded';
        const crestFor=id=>{try{return badge(id)||'';}catch{return '';}};
        const tick=()=>{clearTimeout(this.timer);if(playing&&this.isConnected)this.timer=setTimeout(()=>{n++;paint();},1000/Number(q('select').value));};
        const paint=()=>{
          if(n>=list.length){n=list.length;playing=false;}
          const [id,pot,rank,slot]=list[n-1],finished=n===list.length;
          this.style.setProperty('--accent',colors[pot-1]);
          const shown=list.slice(0,n);
          q('.pots').innerHTML=pots.map((size,i)=>'<span class="'+(pot===i+1?'on':'')+'" style="--c:'+colors[i]+'">Pot '+(i+1)+' <b>'+shown.filter(x=>x[1]===i+1).length+'/'+size+'</b></span>').join('');
          q('article').innerHTML='<div class="logo">'+(crestFor(id)||esc(name(id).slice(0,2).toUpperCase()))+'</div><div><strong>Pot '+pot+' · Regional #'+rank+'</strong><b>'+esc(name(id))+'</b><small>'+label(slot)+(slot<=d.byes?' to upper round 2':'')+'</small></div>';
          if(!reduced)q('article').animate([{transform:'translateX(-20px)',opacity:0},{transform:'none',opacity:1}],{duration:320/Number(q('select').value),easing:'ease-out'});
          q('.bar div').style.width=(n/list.length*100)+'%';
          q('.count').textContent=(finished?'Draw complete · ':'')+n+' / '+list.length;
          q('.toggle').textContent=finished?'Replay':playing?'Pause':'Play';
          const row=([club,p,r,k])=>'<div class="line '+(C().userTeamId===club?'mine':'')+'" style="--c:'+colors[p-1]+'"><strong>P'+p+'</strong>'+crestFor(club)+'<b title="'+esc(name(club))+'">'+esc(name(club))+'</b><small>'+label(k)+'</small></div>';
          if(finished||n===1)q('.grid').innerHTML=shown.sort((a,b)=>a[3]-b[3]).map(row).join('');
          else q('.grid').insertAdjacentHTML('afterbegin',row(list[n-1]));
          tick();
        };
        q('.toggle').onclick=()=>{if(n===list.length){n=1;playing=true;paint();}else{playing=!playing;q('.toggle').textContent=playing?'Pause':'Play';tick();}};
        q('select').onchange=tick;
        q('.reveal').onclick=()=>{n=list.length;paint();};
        q('.skip').onclick=()=>this.closest('[data-c44-event]')?.querySelector('[data-c44-stage="0"]')?.click();
        paint();
      }
      disconnectedCallback(){clearTimeout(this.timer);}
    });
  }
  function stageView(e,key){
    if(key==='draw'&&e.potDraw)return '<circuit-pots data-edition="'+esc(String(e.id))+'"></circuit-pots>';
    if(key==='all')return e.plan.map((_,i)=>stageHtml(e,i)).join('');
    if(key==='results')return results(e);
    return stageHtml(e,Number(key));
  }
  function whole(e){
    if(!e.plan?.length)return results(e);
    if(!document.addEventListener)return '<div class="ct-view">'+results(e)+stageView(e,'all')+'</div>';
    const index=Math.max(0,Math.min(e.plan.length-1,Number.isInteger(e.at)?e.at:e.stages.length-1));
    const selected=picks.get(keyOf(e))??(e.status==='done'&&e.standings?.length?'results':String(index));
    const button=(v,label,caption)=>'<button type="button" data-c44-stage="'+v+'" aria-pressed="'+(selected===String(v))+'"><b>'+esc(label)+'</b><small>'+esc(caption)+'</small></button>';
    const nav=(e.potDraw?button('draw','Pot draw',e.field.length+' clubs · Replay'):'')+e.plan.map((cfg,i)=>{
      const status=e.status==='done'||i<index?'Complete':i===index&&e.stages[i]?'Current':i===index?'Next':'Upcoming';
      return button(i,(i+1)+'  '+(cfg.type==='groups'&&/league$/i.test(e.name)?'League':TYPE[cfg.type]||cfg.type),status+'  ·  '+fmtDateShort(cfg.start));
    }).join('')+(e.standings?.length?button('results','Results','Final standings'):'')+(e.plan.length>1?button('all','All stages','Full event'):'');
    return '<div class="ct-view c44" data-c44-event="'+esc(String(e.id))+'"><nav aria-label="Tournament stages" class="c44-nav">'+nav+'</nav><div class="c44-body">'+stageView(e,selected)+'</div></div>';
  }
  const current=whole;
  document.addEventListener?.('click',ev=>{
    const replay=ev.target.closest?.('[data-run-event]');
    if(replay){
      const e=all().find(x=>String(x.id)===replay.dataset.runEvent);
      if(e){ev.preventDefault();ev.stopPropagation();window.__circuitRun?.(e);}
      return;
    }
    const b=ev.target.closest?.('[data-c44-stage]');if(!b)return;
    const root=b.closest('[data-c44-event]');if(!root)return;
    const e=all().find(x=>String(x.id)===root.dataset.c44Event);if(!e)return;
    ev.preventDefault();ev.stopPropagation();
    const key=b.dataset.c44Stage;
    if(b.getAttribute('aria-pressed')==='true')return;
    const next=stageView(e,key);
    if(picks.size>=100)picks.delete(picks.keys().next().value);
    picks.set(keyOf(e),key);
    root.querySelectorAll('[data-c44-stage]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    root.querySelector('.c44-body').innerHTML=next;
    b.focus({preventScroll:true});
    b.scrollIntoView({block:'nearest',inline:'nearest'});
  },true);

  const defOf = (e) => (C().customTournaments.defs || []).find((d) => d.id === e.defId) || { rewards: [], teams: e.field.length };
  function meaning(e) {
    const def = defOf(e), count=e.field?.length||def.teams, pool = F.payout(def.rewards,count);
    const me = (e.standings || []).find((x) => x.teamId === C().userTeamId);
    const you = me ? '<span class="ev-you ct-you ' + (me.placement <= 3 ? 'good' : '') + '">' + T(me.prize ? 'You finished {place} · {prize}' : 'You finished {place}', { place: ordinal(me.placement), prize: me.prize ? fmtMoney(me.prize) : '' }) + '</span>'
      : inIt(e) ? '<span class="ev-you">' + T('Your club is in the field') + '</span>' : '<span class="ev-you">' + T(e.status === 'pending' ? 'Not drawn yet' : 'You did not qualify') + '</span>';
    return '<div class="ev-meaning"><div class="ev-meaning-l"><div class="ev-where">' + T('{n} clubs', { n: count }) + (pool ? ' · ' + T('prize pool') + ' ' + esc(fmtMoney(pool)) : '') + '</div><div class="ev-feeds">' + (e.potDraw?'Double elimination · BO7 grand final · Upper winner starts 1–0':T('One of this world’s own tournaments, next to the official season.')) + '</div></div><div class="ev-meaning-r">' + you + '</div></div>';
  }
  const circuits = () => ((C() && C().customTournaments && C().customTournaments.defs) || []).filter((d) => d.circuit && d.circuit.from.length);
  const countsFor = (e) => circuits().filter((d) => d.circuit.from.includes(e.defId));
  // the edition a circuit is running towards: the next one, else the last
  const edition = (def) => { const list = all().filter((x) => x.defId === def.id); return list.find((x) => x.status !== 'done') || list[list.length - 1] || null; };
  // points stop by stop; before the field is drawn the leading places are marked, afterwards the clubs that got in
  function circuitHtml(def, e, limit, narrow) {
    if (!e) return '';
    const defs = C().customTournaments.defs, rows = F.circuitTable(C().customTournaments.events, def.circuit.from, e.startDate), me = C().userTeamId, places = def.circuit.places;
    const drawn = (e.field || []).length > 0, names = def.circuit.from.map((id) => (defs.find((d) => d.id === id) || { name: '?' }).name);
    const stops = narrow ? [] : def.circuit.from;
    const short = names.every((n) => n.startsWith(def.name.split(' · ')[0] + ' · ')) ? names.map((n) => n.slice(n.indexOf(' · ') + 3)) : names;
    const mine = rows.findIndex((x) => x.teamId === me), last = rows[places - 1];
    const you = mine < 0 ? T('Your club has no circuit points yet.') : T('Your club: {place} with {n} points', { place: ordinal(mine + 1), n: rows[mine].points }) + ' &middot; ' +
      (drawn ? T(e.field.includes(me) ? 'in the field' : 'not in the field') : mine < places ? T('in a qualifying place') : T('{n} points behind the last qualifying place', { n: last.points - rows[mine].points }));
    const top = limit ? rows.slice(0, limit) : rows, extra = limit && mine >= limit ? [rows[mine]] : [];
    const body = rows.length ? '<div class="ct-circuit-you">' + you + '</div><table class="tbl roomy ct-points"><thead><tr><th class="pos">#</th><th class="l">' + T('Club') + '</th>' + stops.map((id, k) => '<th title="' + esc(names[k]) + '">' + esc(short[k]) + '</th>').join('') + '<th class="ct-total">' + T('Total') + '</th></tr></thead><tbody>' +
      top.concat(extra).map((x) => { const k = rows.indexOf(x), isIn = drawn ? e.field.includes(x.teamId) : k < places;
        return '<tr class="clickrow' + (x.teamId === me ? ' me' : '') + (isIn ? ' ct-in' : '') + '" data-action="club-detail" data-team="' + x.teamId + '"><td class="pos">' + (k + 1) + '</td><td class="l"><div class="teamcell">' + badge(x.teamId) + ' <span class="tname">' + esc(name(x.teamId)) + '</span></div></td>' + stops.map((id) => '<td>' + (x.by[id] == null ? '&ndash;' : x.by[id]) + '</td>').join('') + '<td class="pts ct-total">' + x.points + '</td></tr>'; }).join('') +
      '</tbody></table><div class="ct-note">' + T(drawn ? 'Marked: the clubs in the field.' : 'Marked: the qualifying places as things stand.') + '</div>' : '<div class="ct-note">' + T('No stop has been played yet. The points of {stops} add up here.', { stops: names.join(', ') }) + '</div>';
    return '<div class="ct-stage"><div class="ct-title">' + esc(def.name) + ' · ' + T('the best {n} qualify', { n: places }) + ' · ' + esc(fmtDateShort(e.startDate)) + '</div>' + body + '</div>';
  }
  const circuitView = (limit) => '<div class="ct-view">' + circuits().map((d) => circuitHtml(d, edition(d), limit, !!limit)).join('') + '</div>';
  function results(e) {
    if (!(e.standings || []).length) return '';
    const routing=window.__koRoutes?.(C(),e);
    const me = C().userTeamId, top = e.standings.slice(0, 16), mine = e.standings.find((x) => x.teamId === me && x.placement > 16);
    // a player's award names the club too; a custom award keeps the name its maker gave it
    const awards = (e.awards || []).map((a) => '<div class="ct-note">' + (a.type === 'custom' ? esc(a.label) : T(a.label)) + ': <b>' + esc(a.name) + '</b>' + (a.playerId != null ? ' (' + esc(name(a.teamId)) + ')' : '') + (a.value != null && a.type !== 'underdog' ? ' &middot; ' + a.value : '') + '</div>').join('');
    const replay=e.status==='done'&&e.stages?.some(s=>s.slots?.some(x=>x.winner!=null&&x.teamA!==-1&&x.teamB!==-1))?'<button type="button" data-run-event="'+esc(String(e.id))+'" style="background:#c82240;color:white;border:0;border-left:4px solid #ff5670;padding:10px 18px;font:700 13px Segoe UI,sans-serif;cursor:pointer;margin:8px 0">▶ &nbsp; Watch club run</button>':'';
    return '<div class="ev-results">'+replay+'<div class="ev-sechead">' + T('Final standings') + '</div>'+(routing?.legend||'')+'<div class="ct-awards">' + awards + '</div><table class="tbl roomy"><thead><tr><th class="pos">#</th><th class="l">' + T('Club') + '</th>' + (countsFor(e).length ? '<th>' + T('Circuit points') + '</th>' : '') + '<th>' + T('Points') + '</th><th>' + T('Prize') + '</th></tr></thead><tbody>' +
      top.concat(mine ? [mine] : []).map((x) => '<tr class="clickrow' + (x.teamId === me ? ' me' : '') + '" data-action="club-detail" data-team="' + x.teamId + '"><td class="pos">' + ordinal(x.placement) + '</td><td class="l"><div class="teamcell">' + badge(x.teamId) + ' <span class="tname">' + esc(name(x.teamId)) + '</span></div>'+(routing?.label(x.teamId)||'')+'</td>' + (countsFor(e).length ? '<td>' + (x.cpoints || 0) + '</td>' : '') + '<td class="pts">' + (x.points || 0) + '</td><td>' + money(x.prize) + '</td></tr>').join('') + '</tbody></table></div>';
  }
  // the circuit this event is the goal of, and the ones it counts for
  function circuitsOf(e) {
    const def = defOf(e);
    return (def.circuit ? circuitHtml(def, e, 16) : '') + countsFor(e).map((d) => circuitHtml(d, edition(d), 16)).join('');
  }
  const panel = (e) => '<div class="ev-panel"><div class="ev-head"><div class="ev-name">' + esc(e.name) + '</div><div class="ev-when">' + esc(fmtDateShort(e.startDate)) + ' &ndash; ' + esc(fmtDateShort(e.endDate)) + '</div></div>' + meaning(e) + whole(e) + circuitsOf(e) + '</div>';

  // ---------- into the game's screens ----------
  const wrap = (fn, make) => { if (typeof fn !== 'function') return fn; return make(fn); };
  const own = (x) => (x && x.ctEv ? find(x.id) : null);
  const sortByDate = (a, b) => (a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0);
  calEventList = wrap(calEventList, (o) => function () { return o.apply(this, arguments).concat(stands()).sort(sortByDate); }); // eslint-disable-line no-global-assign
  calEventById = wrap(calEventById, (o) => function (id) { const e = find(id); return e ? stand(e) : o.apply(this, arguments); }); // eslint-disable-line no-global-assign
  calEventNow = wrap(calEventNow, (o) => function () { return typeof calEvent === 'number' && find(calEvent) ? calEvent : o.apply(this, arguments); }); // eslint-disable-line no-global-assign
  // a day shows one event: yours takes a free day, and an official one only when your club plays your tournament
  eventDayMap = wrap(eventDayMap, (o) => function () { // eslint-disable-line no-global-assign
    const m = o.apply(this, arguments);
<<<<<<< HEAD
    for(const e of stands()){
      const mine=inIt(e);
      for(const d of datesFor(e))if(!m[d]||mine)m[d]=e;
    }
=======
    for (const e of stands()) for (let d = e.startDate, i = 0; i < 400 && d <= e.endDate; i++, d = day(d, 1)) if (!m[d] || inIt(e)) m[d] = e;
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    return m;
  });
  shortEventName = wrap(shortEventName, (o) => function (e) { // eslint-disable-line no-global-assign
    if (!e || !e.ctEv) return o.apply(this, arguments);
    const words = e.name.split(' ').filter(Boolean);
    return (words.length > 1 ? words.map((w) => w[0]).join('') : e.name).slice(0, 3).toUpperCase();
  });
  eventColour = wrap(eventColour, (o) => function (e) {
    if (e && e.ctEv) { const ownEvent = find(e.id); return F.colour(ownEvent && ownEvent.colour) || COLOUR; }
    const c = C(), key = F.baseEventKey(e);
    return F.colour(key && c && c.baseTournamentColours && c.baseTournamentColours[key]) || o.apply(this, arguments);
  }); // eslint-disable-line no-global-assign
  eventMeaningHtml = wrap(eventMeaningHtml, (o) => function (x) { const e = own(x); return e ? meaning(e) : o.apply(this, arguments); }); // eslint-disable-line no-global-assign
  eventPanelHtml = wrap(eventPanelHtml, (o) => function (x) { const e = own(x); return e ? panel(e) : o.apply(this, arguments); }); // eslint-disable-line no-global-assign
  groupsArtHtml = wrap(groupsArtHtml, (o) => function (x) { const e = own(x); return e ? current(e) : o.apply(this, arguments); }); // eslint-disable-line no-global-assign
  bracketArtHtml = wrap(typeof bracketArtHtml === 'function' ? bracketArtHtml : null, (o) => function (x) { const e = own(x); return e ? current(e) : o.apply(this, arguments); }); // eslint-disable-line no-global-assign
  if (typeof calendarBigHtml === 'function') { const o = calendarBigHtml; calendarBigHtml = function () { return o.apply(this, arguments).replace(/<div class="tb-sechead">[^<]*<\/div><div class="cb-art groups">(?=<div class="ct-view)/, '<div class="cb-art">'); }; } // eslint-disable-line no-global-assign
  eventsViewHtml = wrap(eventsViewHtml, (o) => function () { // eslint-disable-line no-global-assign
    const extra = stands(), c = C();
    if (!extra.length || !(c.events || []).length) return o.apply(this, arguments);
    const was = c.events; c.events = was.concat(extra).sort(sortByDate); // the game's own tab layout, fed with ours too
    try { return o.apply(this, arguments); } finally { c.events = was; }
  });
  // Home and the Standings window show a running tournament your club is in, when no official event is on
  if (typeof liveEvent === 'function') { const o = liveEvent; liveEvent = function () { const live = o.apply(this, arguments); if (live) return live; const e = all().find((x) => x.status === 'live' && x.startDate <= C().currentDate && inIt(x)); return e ? stand(e) : null; }; } // eslint-disable-line no-global-assign
  if (typeof standViewsNow === 'function') {
    const o = standViewsNow;
    standViewsNow = function () { // eslint-disable-line no-global-assign
      const e = liveEvent(), views = (e && e.ctEv ? [['event', e.name]].concat(STAND_VIEWS) : o.apply(this, arguments)).slice();
      if (circuits().length) { const after = views.findIndex((v) => v[0] === 'table'); views.splice(after < 0 ? views.length : after + 1, 0, ['ctcircuit', 'Circuit']); }
      return views;
    };
  }
  if (typeof standBodyHtml === 'function') { const o = standBodyHtml; standBodyHtml = function (rows) { return standViewNow() === 'ctcircuit' ? '<div class="stand-event">' + circuitView(rows) + '</div>' : o.apply(this, arguments); }; } // eslint-disable-line no-global-assign
  if (typeof standLeftHtml === 'function') { const o = standLeftHtml; standLeftHtml = function () { const view = standViewNow(); if (view === 'ctcircuit') return circuitView(0); const e = view === 'event' ? own(standEvent()) : null; return e ? whole(e) : o.apply(this, arguments); }; } // eslint-disable-line no-global-assign
  // the match card and every match list name the tournament
  compOf = wrap(compOf, (o) => function (f) { // eslint-disable-line no-global-assign
    const e = f && f.ctId != null ? find(f.ctId) : null;
    if (!e) return o.apply(this, arguments);
    const cfg = e.plan[f.ctStage] || {};
    return { id: -1, kind: 'scrim', name: e.name + (e.plan.length > 1 ? ' · ' + tl('Stage {n}', { n: f.ctStage + 1 }) : cfg.type === 'single' && f.stage === 'final' ? ' · ' + tl('Final') : '') };
  });

  try { if(!window.__crBoot)render(); } catch (e) { /* no career open yet */ }
})();
