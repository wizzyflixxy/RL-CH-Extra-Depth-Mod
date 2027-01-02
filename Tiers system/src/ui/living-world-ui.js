(() => {
 'use strict';
 const W = window.__livingWorld;
 const esc = x => String(x ?? '—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const money = n => esc(typeof fmtMoney === 'function' ? fmtMoney(n) : Number(n || 0).toLocaleString('en-GB'));
 const meter = (value, max) => '<meter min="0" max="'+Math.max(1,max)+'" value="'+value+'"></meter>';

 function views(s, ctx) {
  const {tab, search, paged, table, btn, club, player, event, opt} = ctx;
  const d = s.livingWorld || {};
  const name = id => id < 0 ? 'Free agent' : esc(club(id)?.name ?? id);
  const person = id => esc(player(id)?.name ?? id);
  const found = (...v) => v.some(x => search(x ?? ''));
  const allEvents = (d.years || []).flatMap(y=>y.events.map(e=>({...e,season:y.season})));
  const rep = p => { const r=W.reputation(p,s.depth4?.players?.[p.id]); return r+' · '+esc(W.reputationTier(r)); };
  if(tab==='Upcoming')return '<h3>Organisation replacements and disbanding</h3><p>Existing organisations can disband once the game can bring in replacements. The 200-organisation shortlist is scheduled for a future build.</p>';

  if(tab==='World News'){
   const native=(s.news||[]).filter(n=>/transfer|retir|result|rumou?r/i.test([n.category,n.data?.kind,n.headline].join(' ')))
    .map(n=>[n.date,n.category,n.headline||n.title,n.standfirst||n.body]).filter(n=>n[2]);
   return paged([...(d.news||[]),...native].sort((a,b)=>String(b[0]).localeCompare(String(a[0])))
    .filter(x=>found(...x)),'Date|Category|Story|Details',row=>row.map(esc));
  }
  if(tab==='Recruitment'){
   if(s.mode!=='player')return '<p>Player Career invitations appear here. Use Market and Scouting to manage recruitment.</p>';
   const trial=d.trial,p=player(s.userPlayerId);
   const status={invited:'Answer by '+trial?.expires,accepted:'Trial accepted. The club can submit a contract when the transfer window opens and your event finishes.',
    declined:'Invitation declined. You remain at your current club.',offered:'Contract submitted. Review the terms in the Player Career transfer screen.',
    expired:'Invitation expired.'};
   const active=trial?.status==='invited'&&s.currentDate<=trial.expires;
   return '<h3>Reputation '+(p?rep(p):'—')+'</h3><p>Play at least three games en route to a top-32 Open finish to earn trial consideration. The threshold is based on results at any OVR.</p>'+
    (trial?'<p>'+name(trial.club)+' · '+esc(trial.event)+' · #'+esc(trial.placement)+' · '+esc(!active&&trial.status==='invited'?status.expired:status[trial.status])+'</p>':'<p>No current invitation.</p>')+
    (active?btn('lw-accept','Accept trial')+' '+btn('lw-decline','Stay with your club'):'');
  }
  if(tab==='Scouting'){
   const rows=s.players.filter(p=>!p.retired&&found(p.name,club(p.teamId)?.name));
   return '<p>Early reports give an OVR range. Completed reports reveal the player’s role and ten estimated attributes.</p>'+
    paged(rows,'Player|Club|Reputation|OVR|Report',p=>{
     const x=W.scout(s,p);
     const view=x.traits?'<details><summary>'+esc(x.traits.role)+'</summary>'+window.__cr47.keys.map(k=>esc(k)+' '+x.traits[k]).join(' · ')+'</details>':
      x.active?Math.round(x.progress*100)+'% observed':
      s.mode!=='player'&&!s.sacked?btn('lw-scout',x.partial?'Resume scouting':'Scout',p.id):'Report unavailable';
     return [esc(p.name),name(p.teamId),rep(p),esc(x.range.join('–')||'Unscouted'),view];
    });
  }
  if(tab==='Rivalries'){
   const rows=Object.values(d.rivals||{}).filter(x=>found(...x.ids.map(id=>club(id)?.name),...x.labels))
    .sort((a,b)=>b.finals-a.finals||b.wins[0]+b.wins[1]-a.wins[0]-a.wins[1]||b.date.localeCompare(a.date));
   return paged(rows,'Clubs|Series|Latest meeting|History',r=>[
    r.ids.map(name).join(' vs '),r.wins.join('–')+'<br>'+r.finals+' grand finals',
    esc(r.labels.join(' · ')||'Recorded meeting'),'<details><summary>'+esc(r.date)+'</summary>'+
    r.recent.map(([date,event,a,b,x,y,w])=>'<p>'+esc(date+' · '+event)+'<br>'+esc(a+' '+x+'–'+y+' '+b+' · Won by '+w)+'</p>').join('')+'</details>'
   ]);
  }
  if(tab==='Career History'){
   const rows=s.players.filter(p=>found(p.name,club(p.teamId)?.name)).sort((a,b)=>Number(b.id===s.userPlayerId)-Number(a.id===s.userPlayerId));
   const p=opt.person49==null?(player(s.userPlayerId)||rows[0]):player(opt.person49);
   const selector=ctx.select('person49',rows.slice(0,100).map(p=>[p.id,p.name]),p?.id);
   if(!p)return '<p>No matching player records.</p>';
   const moves=(d.moves||[]).filter(m=>m[1]===p.id);
   const won=allEvents.filter(e=>e.lineup?.some(([id])=>id===p.id));
   const totals=s.depth4?.players?.[p.id]||[];
   return selector+'<h3>'+esc(p.name)+' · '+rep(p)+'</h3>'+
    table('Games|Goals|Assists|Saves|LAN games|MVPs',[[0,1,2,3,9,17].map(n=>totals[n]||0)])+
    '<h4>Recorded transfers</h4>'+table('Date|From|To|Fee',moves.map(m=>[esc(m[0]),name(m[3]),name(m[4]),money(m[5])]))+
    '<h4>Tournament titles</h4>'+table('Season|Date|Event|Winning club',won.map(e=>[e.season,esc(e.date),esc(e.name),esc(e.placements?.[0]?.[1])]))+
    '<h4>Individual awards</h4>'+table('Date|Event|Award',(p.cr48?.awards||[]).map(r=>r.map(esc)));
  }
  if(tab==='Club History'){
   const clubs=s.teams.filter(t=>!t.nation&&found(t.name,t.abbrev));
   const t=opt.club49==null?(clubs.find(t=>t.id===s.userTeamId)||clubs[0]):club(opt.club49);
   const allSeasons=Array.from({length:Math.max(0,s.season||0)},(_,i)=>[i+1,'Season '+(i+1)]);
   const heading=ctx.select('club49',clubs.slice(0,100).map(t=>[t.id,t.name]),t?.id)+
    ctx.select('season49',allSeasons,opt.season49||s.season);
   const selectedSeason=Number(opt.season49)||s.season;
   if(!t)return '<p>No matching club records.</p>';
   const old=selectedSeason===s.season?s:opt.records49?.[selectedSeason];
   const roster=old?.teams?.find(x=>x.id===t.id);
   const players=old?new Map((old.players||[]).map(p=>[p.id,p.name])):new Map();
   const winners=allEvents.filter(e=>e.placements?.[0]?.[0]===t.id);
   const legacy=(s.uxAlmanac?.seasons||[]).flatMap(y=>(y.events||[]).filter(e=>e.champ.id===t.id&&
    !winners.some(x=>x.name===e.name&&x.season===y.season)).map(e=>[y.season,esc(e.name),esc(e.champ.name),(e.roster||[]).map(r=>esc(r[1])).join(' / ')]));
   const placements=allEvents.flatMap(e=>e.placements.filter(r=>r[0]===t.id).map(r=>[e,r]));
   const earnings=placements.reduce((sum,[,r])=>sum+r[3],0);
   const lan=placements.filter(([e])=>e.lan).length;
   const streak=Math.max(0,...placements.map(([,r])=>r[4]||0));
   return heading+'<h3>'+esc(t.name)+(t.lwDisbanded?' · Independent since '+esc(t.lwDisbanded.date):'')+'</h3>'+
    '<p>'+money(earnings)+' recorded prize earnings · '+lan+' LAN appearances · '+streak+' consecutive wins (best event)</p>'+
    '<h4>Season roster</h4>'+(roster?'<p>'+esc(roster.name)+'</p>'+table('Player',(roster.playerIds||[]).map(id=>[esc(players.get(id)??id)])):
     selectedSeason===s.season?'<p>No roster found.</p>':btn('lw-history','Load season '+selectedSeason,selectedSeason))+
    '<h4>Titles and championship rosters</h4>'+table('Season|Event|Club name|Winning roster',
     [...winners.map(e=>[e.season,esc(e.name),esc(e.placements[0][1]),e.lineup.map(x=>esc(x[1])).join(' / ')]),...legacy])+
    '<details><summary>World rankings and organisation exits</summary>'+
    table('Season|World rank|Elo',(d.rankings||[]).flatMap(([n,list])=>list.flatMap(([id,label,elo],i)=>id===t.id?[[n,i+1,elo]]:[])))+
    table('Date|Club|Activity',(d.organisations||[]).filter(r=>r[1]===t.id).map(([date,,title,type])=>[date,title,type].map(esc)))+'</details>';
  }
  if(tab==='World Records'){
   const honours=new Map();
   const award=id=>{if(!honours.has(id))honours.set(id,[0,0,0]);return honours.get(id)};
   for(const e of allEvents){
    for(const [id] of e.lineup){const row=award(id);row[e.lan?0:1]++;}
    for(const [id] of e.stars)award(id)[2]++;
   }
   const rows=[...honours].filter(([id])=>found(player(id)?.name)).sort((a,b)=>b[1][0]-a[1][0]||b[1][1]-a[1][1]||b[1][2]-a[1][2]);
   return '<h3>Hall of Fame</h3>'+paged(rows,'Player|LAN titles|Other titles|Team of the Event selections',([id,counts])=>[person(id),...counts]);
  }
  if(tab==='Broadcast'){
   if(!event)return '<p>No drawn tournament.</p>';
   const slots=(event.stages||[]).flatMap(st=>st.slots||[]).filter(x=>x.preMatch&&found(club(x.teamA)?.name,club(x.teamB)?.name)).reverse();
   const stars=allEvents.find(x=>x.id===event.id&&x.name===event.name)?.stars||[];
   return '<h3>'+esc(event.name)+'</h3>'+(stars.length?'<h4>Team of the Event</h4>'+table('Player|Points|Games',
    stars.map(([,n,v,g])=>[esc(n),v,g])):'')+paged(slots,'Match|Starting OVR and series odds|Result or scenario|MVP race',m=>{
     const f=ctx.fixtures.get(m.fixtureId),score=m.score?.join('–')||(f?[f.homeWins||0,f.awayWins||0].join('–'):'Scheduled');
     const points=new Map();
     for(const g of f?.games||[])for(const l of [...(g.homeLines||[]),...(g.awayLines||[])])points.set(l.id,(points.get(l.id)||0)+(l.points||0));
     const best=[...points].sort((a,b)=>b[1]-a[1]).slice(0,3);
     return [name(m.teamA)+' vs '+name(m.teamB),m.preMatch.map(v=>esc(v[0])+' · '+esc(v[2])).join('<br>'),
      esc(score)+'<br>'+(m.winner!=null?name(m.winner)+' win':m.stage==='final'?'Winner takes the title':m.stage==='lower'?'Lower bracket elimination':esc(m.stage)),
      best.map(([id,n])=>person(id)+' '+meter(n,best[0][1])+' '+n).join('<br>')||(f?.mvpId>=0?person(f.mvpId):'—')];
    });
  }
  return '';
 }
 window.__livingViews=views;
})();
