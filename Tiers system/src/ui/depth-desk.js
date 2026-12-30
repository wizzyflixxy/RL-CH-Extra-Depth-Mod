(()=>{
'use strict';
const D=window.__depth;
const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const avg=(v,n)=>n?(v/n).toFixed(1):'—',pct=(v,n)=>n?avg(v*100,n)+'%':'—';
const tabs=['Watch','Rankings','Teams','Players','What if','H2H','Clubs','Market','Lineup','System'];
const btn=(a,t,id='')=>'<button type="button" data-do="'+esc(a)+'" data-id="'+esc(id)+'">'+esc(t)+'</button>';
const table=(heads,rows)=>'<table><thead><tr>'+heads.split('|').map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<p>No results found</p>');
const select=(key,items,val)=>'<select aria-label="'+key+'" data-set="'+key+'">'+items.map(([id,n])=>'<option value="'+esc(id)+'" '+(String(id)===String(val)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>';
window.__depthPair=(s,g,forecast)=>{
 if(g.a==null||g.b==null)return '';
 const d=s.depth4?.clubs||{},row=id=>d[id]?('#'+(d[id].rank||'–')+' · '+d[id].form):'Unranked';
 let a=0,b=0;
 for(const e of s.customTournaments?.events||[])for(const st of e.stages||[])for(const m of st.slots){
   if(m===g.s||m.winner==null||!(m.teamA===g.a&&m.teamB===g.b||m.teamA===g.b&&m.teamB===g.a))continue;
   if(m.winner===g.a)a++;else if(m.winner===g.b)b++;
 }
 return '<p>Current rank / last five &nbsp; '+row(g.a)+' &nbsp; vs &nbsp; '+row(g.b)+'</p><p>Other retained meetings &nbsp; '+a+'–'+b+' &nbsp; · &nbsp; Likeliest score &nbsp; '+D.score(parseFloat(forecast[0].game)/100,g.s.bestOf)+'</p>';
};
document.addEventListener('click',ev=>{
 if(!ev.target.closest?.('[data-desk]'))return;
 ev.preventDefault();ev.stopPropagation();
 const box=document.createElement('dialog');box.className='depth-dialog d4';
 const opt={tab:'Watch',region:'',q:'',event:'',metric:'5',scope:'event',kind:'',seed:'',stage:'',a:'',b:'',picks:{},trial:[],offer:[0,0,0,0]};
 let busy=false,msg='',s,clubs,players,events,e,ranks,regions;
  function rankingName(t){
    if(!t)return '—';
    const mark=typeof crest==='function'?crest(t,'small'):'';
    return '<span class="c62-name"><span class="c62-badge" aria-hidden="true">'+(mark||esc(String(t.abbrev||t.name||'').slice(0,3)))+'</span><span>'+esc(t.name)+'</span></span>';
  }
 const club=id=>clubs.get(String(id)),name=id=>esc(club(id)?.name??id),region=t=>String(t?.region||'').replace(/_b$/,'');
 const search=v=>String(v).toLowerCase().includes(opt.q.toLowerCase());
 function sync(){
  s=C();clubs=new Map(s.teams.map(t=>[String(t.id),t]));players=new Map(s.players.map(t=>[String(t.id),t]));
  events=(s.customTournaments?.events||[]).filter(x=>x.stages?.length).sort((a,b)=>b.startDate.localeCompare(a.startDate));
  e=events.find(x=>String(x.id)===opt.event)||events.find(x=>x.status==='live')||events[0];
  ranks=D.ranks(s);regions=[['','All regions'],...[...new Set(s.teams.map(region))].filter(Boolean).sort().map(v=>[v,v.toUpperCase()])];
 }
 function body(){
  const p=s.depthWatch||{queue:[],teams:[],events:[]},d=s.depth4||{},ok=id=>!opt.region||region(club(id))===opt.region;
  const follow=t=>btn('teams',p.teams.includes(t.id)?'Following':'Follow',t.id);
  if(opt.tab==='Rankings'){
   const menu=select('ranking',[['','RLCS season'],['top','Top 32'],['plus','33+'],['elo','World Elo']],opt.ranking||'');
   if(opt.ranking!=='elo'){
    const ranked=D.coefficient(s),odds=D.potOdds(s,ranked);
    const monthly=r=>{
     if(!D.monthlyPots[r.region])return '—';
     if(r.rank<=12)return '<span style="color:#ff7988">Ineligible</span>';
     const p=odds.get(r.id);
     return p?'<span style="color:'+['#c2a5ff','#74bcff','#5fe3b7','#ffd669','#ff9965','#c6d6ee'][p.pot-1]+'">Pot '+p.pot+' · '+(100*p.chance).toFixed(2)+'%</span>':'Roster incomplete';
    };
    const rows=ranked.filter(r=>ok(r.id)&&search(club(r.id)?.name)&&(opt.ranking==='top'?r.rank<=32:opt.ranking==='plus'?r.rank>32:true));
    return menu+'<details><summary>How season points work</summary><p>Swiss entry +1. Swiss groups add 3 / 2 / 1 / 0 for each band of four places. GSL entry +4. GSL groups add 3 / 2 / 1 / 0 for each pair of places. Playoffs add 4 for 7th–8th, 6 for 5th–6th, 10 for 3rd–4th or 14 for 2nd.</p><p>An Open title or direct berth sets that Open to 30 total. Kick-Off LAN awards 90–200, Regional League 8–50 and Club Finale 220–380. LAN placement replaces the participation minimum. No points per game. Monthlies and EWC are excluded.</p><p>Ties use best finish, latest finish and opening order. Open titles and direct berths are equal. Monthly draws lock at bracket creation. Redirect draws 111 EU teams and Frost draws 52 NA teams. Ranks 1–12 are excluded. Odds are equal within each pot. The highest selected seeds receive byes.</p></details>'+table('Rank|Region|Club|Total|Kick-Off Open|Kick-Off LAN|League Open|League|Club Finale|Monthly draw',rows.map(r=>[r.rank,esc(r.region.toUpperCase())+(r.rank<=32?' Top 32':' 33+'),rankingName(club(r.id)),'<b>'+r.points+'</b>',r.open,r.kick,r.leagueOpen,r.league,r.finale,monthly(r)]));
   }
   const list=ranks.map((r,i)=>({...r,i})).filter(r=>ok(r.id)&&search(club(r.id)?.name));
   return menu+'<p>Global movement and peaks update at event close. Points decay toward 1,000 after 30 idle days.</p>'+table('Rank|World|Club|Points|Move|Peak|W–L|Form|LAN series|Same lineup|History',list.slice(0,100).map(({id,points,t,i},k)=>[k+1,i+1,name(id),points.toFixed(1),t.move??'—',t.best??'—',t.w+'–'+t.l,t.form,t.lan,t.run||'—','<details><summary>Last 8</summary>'+ (t.history||[]).map(h=>esc(h.join(' · '))).join('<br>')+'</details>']).filter(r=>search(r[2])));
  }
  if(opt.tab==='H2H'){
   const choices=s.teams.filter(x=>search(x.name)||[opt.a,opt.b].includes(String(x.id))).map(x=>[x.id,x.name]).sort((a,b)=>String(a[1]).localeCompare(String(b[1])));
   const rows=[];let wins=0,loss=0;
   if(opt.a&&opt.b)for(const v of events)for(const st of v.stages)for(const m of st.slots){
    if(m.winner==null||!m.score)continue;
    const pair=[String(m.teamA),String(m.teamB)];
    if(!pair.includes(opt.a)||!pair.includes(opt.b)||opt.a===opt.b)continue;
    const i=pair.indexOf(opt.a),won=String(m.winner)===opt.a;
    if(won)wins++;else loss++;
    rows.push([esc(v.startDate),esc(v.name),esc(st.type),m.r+1,name(opt.a),esc(m.score[i])+'–'+esc(m.score[1-i]),name(opt.b),won?'W':'L']);
   }
   return select('a',[['','Team A'],...choices],opt.a)+select('b',[['','Team B'],...choices],opt.b)+'<p>Retained brackets · '+wins+'–'+loss+'</p>'+table('Event start|Tournament|Stage|Round|A|Score|B|A result',rows);
  }
  if(opt.tab==='Clubs'){
   return '<p>Latest observed name changes</p>'+(d.news||[]).slice(0,8).map(([date,a,b])=>esc(date+' · '+a+' → '+b)).join('<br>')+table('Club|Region|Brand|Players|Last series|Recent finishes|Roster changes|Watch',s.teams.filter(t=>ok(t.id)&&search(t.name)).sort((a,b)=>+p.teams.includes(b.id)-+p.teams.includes(a.id)).slice(0,100).map(t=>{
    const v=d.clubs?.[t.id];
    return [name(t.id),esc(t.region),t.orgless?'Orgless':'Club',t.playerIds?.length??0,v?D.day(s.currentDate)-v.last+'d ago':'—',(v?.results||[]).slice(0,5).map(([id,k])=>esc(events.find(x=>x.id===id)?.name||'#'+id)+' · '+k).join('<br>'),(v?.transfers||[]).map(([date,out,inc])=>esc(date)+' · '+[...out.map(id=>'− '+(players.get(String(id))?.name||id)),...inc.map(id=>'+ '+(players.get(String(id))?.name||id))].map(esc).join(' ')).join('<br>')||'—',follow(t)];
   }))+'<p>First 100 matches. Search for any club.</p>';
  }
  if(opt.tab==='Lineup'||opt.tab==='Market'){
   const t=club(s.userTeamId),w=window.__uxTransferRules?.status(s),date=w?.closesOn||w?.nextOpens;
   if(!t)return '<p>No managed club.</p>';
   const active=(t.lineup?.length?t.lineup:t.playerIds).slice(0,3).map(String);
   const ids=opt.trial.length?opt.trial:active;
   const roster=ids.map(id=>players.get(id)).filter(Boolean);
   const home=x=>x.home?.replace?.(/_b$/,'');
   const imports=roster.filter(x=>home(x)&&home(x)!==region(t)).length;
   const fit=roster.filter(x=>!x.absence&&!x.retired).length;
   const current=roster.filter(x=>active.includes(String(x.id))).length;
   const playing=events.filter(v=>v.status==='live'&&v.field?.includes(t.id));
   const trial=opt.tab==='Lineup';
   let text='<p>'+(!w?'No custom window data':w.open?'Window open':'Window closed')+(date?' · '+esc(date)+' · '+(D.day(date)-D.day(s.currentDate))+' days':'')+'</p>';
   if(trial){
    const scrims=(s.uxScrims?.history||[]).filter(f=>f.fmt==='3v3').slice(-5);
    text+='<p>Trial lineup · No changes to contracts or competition entries</p>'+table('Slot|Player|OVR|Playstyle|Morale|Availability|Replace',roster.map((x,i)=>[i+1,esc(x.name),esc(x.rating),esc(x.playstyle),esc(x.morale),x.absence?'Absent':x.retired?'Retired':'Available',btn('slot',opt.slot===i?'Selected':'Select',i)]));
    text+='<p>'+avg(roster.reduce((a,x)=>a+x.rating,0),roster.length)+' OVR · '+fit+'/3 available · '+current+' starters retained · '+imports+' imports by recorded home region · '+roster.filter(x=>!home(x)).length+' unknown</p><p>Recent club scrims · '+(scrims.map(f=>f.won?'W':'L').join(' ')||'—')+' · Active events · '+(playing.map(v=>esc(v.name)).join(', ')||'None')+'</p>'+btn('restore','Reset lineup')+'<p>Pick a slot, then try a replacement below. Verify registration and eligibility before signing.</p>';
   }else{
    text+='<p>Cost planner · Local estimates only. Enter amounts in career currency.</p>'+['Buyout or loan fee','Wages over term','Bonus per win','Expected wins'].map((v,i)=>'<label>'+v+' <input style="width:100px" type="number" min="0" data-cost="'+i+'" value="'+opt.offer[i]+'"></label>').join('')+'<p id="cost">Total '+(opt.offer[0]+opt.offer[1]+opt.offer[2]*opt.offer[3])+'</p>';
   }
   const candidates=s.players.filter(x=>!x.retired&&search(x.name)&&(opt.kind==='all'||opt.kind==='expiring'&&x.contractSeasons===1||opt.kind==='mine'&&x.teamId===t.id||!opt.kind&&(x.freeAgent||x.teamId===-1))).sort((a,b)=>b.rating-a.rating);
   return text+select('kind',[['','Free agents'],['all','All players'],['mine','My squad'],['expiring','One season left']],opt.kind)+table('Player|Club|Age|OVR|Potential|Term|Wage|Recent points|Trial',candidates.slice(0,100).map(x=>[esc(x.name),name(x.teamId),esc(x.age),esc(x.rating),esc(x.potential),esc(x.contractSeasons),esc(x.wage),d.players?.[x.id]?.[18]??'—',btn('try','Try',x.id)]));
  }
  if(opt.tab==='System'){
   const art=window.__circuitCache;
   const panel=art?'<h3>Shared club logos</h3><p>'+art.available+' of '+art.total+' clubs have artwork · '+(art.stored||0)+' shared files · '+art.imported+' imported this launch</p><p>'+esc(art.dir)+'</p><p>'+esc(art.errors?.[0]||'Drag an older mod folder onto Check-Logos.cmd to import more artwork. Restart Circuit to refresh.')+'</p>':'';
   return panel+'<p>Optional AI custom 3v3 effects · '+(s.depthEffects?'On':'Off')+'</p>'+btn('effects',s.depthEffects?'Disable effects':'Enable effects')+'<p>First recorded LAN games −1, 20+ games +1. Eight series with the same lineup and three wins in the last five +1. Applied during supported simulations only. Odds remain roster based.</p>'+btn('measure','Measure save data')+'<p id="measurement"></p>';
  }
  if(opt.tab==='Players'){
   const pool=opt.scope==='event'?e?.depthPlayers:d.players;
   const cols=[[5,'Points per game'],[1,'Golden Boot'],[2,'Playmaker'],[3,'Saves'],[7,'Best game'],[17,'Series MVPs'],[18,'Recent form'],[6,'Consistency']];
   const sd=p=>Math.sqrt(Math.max(0,p[6]/p[0]-(p[5]/p[0])**2));
   const score=p=>+opt.metric===5?p[5]/p[0]:+opt.metric===6?-sd(p):p[opt.metric];
   const rows=Object.entries(pool||{}).filter(([id,p])=>ok(p[19])&&search(players.get(id)?.name||id)&&(+opt.metric!==6||p[0]>=5)).sort((a,b)=>score(b[1])-score(a[1]));
   return select('scope',[['event','Selected event'],['career','Tracked career']],opt.scope)+select('metric',cols,opt.metric)+'<p>Top 100 · Form is smoothed game points. Consistency uses the lowest deviation over 5+ games. Top 10 uses the last completed event ranking.</p>'+table('Player|Last club|GP|Pts/G|Form|SD|Goals|Assists|Saves|Shots|Shot %|Participation|LAN P/G|Online P/G|OT wins|G5/7 wins|vs Top 10 P/G|MVP|Best',rows.slice(0,100).map(([id,p])=>[esc(players.get(id)?.name||id),name(p[19]),p[0],avg(p[5],p[0]),p[18],sd(p).toFixed(1),...p.slice(1,5),pct(p[1],p[4]),pct(p[1]+p[2],p[8]),avg(p[10],p[9]),avg(p[5]-p[10],p[0]-p[9]),p[12]+'/'+p[11],p[14]+'/'+p[13],avg(p[16],p[15]),p[17],p[7]]));
  }
  if(opt.tab==='Watch'){
   const own=s.fixtures.filter(f=>!f.played&&[f.homeId,f.awayId].includes(s.userTeamId)&&f.homeId!=null&&f.awayId!=null&&f.ctId!=null).sort((a,b)=>String(a.date).localeCompare(String(b.date)))[0];
   const all=opt.event?events.filter(v=>String(v.id)===opt.event):events;
   const slots=new Map(),seeding=new Map(all.map(v=>[v.id,new Map((v.field||[]).map((id,i)=>[id,i+1]))]));
   for(const v of all)for(const st of v.stages)for(const m of st.slots)if(m.fixtureId!=null&&m.winner==null)slots.set(m.fixtureId,{v,st,m});
   const rows=[];
   for(const f of s.fixtures){
     const x=slots.get(f.id);if(!x||f.played||[f.homeId,f.awayId].includes(s.userTeamId)||f.ctFormat&&f.ctFormat!=='3v3')continue;
     const {v,st,m}=x,ids=[f.homeId,f.awayId],seed=Math.min(...ids.map(id=>seeding.get(v.id).get(id)??Infinity));
     if(!ids.some(ok)||!ids.some(id=>search(club(id)?.name))||opt.stage&&st.type!==opt.stage||opt.seed&&seed>+opt.seed)continue;
     const q=p.queue.includes(f.id),near=Math.abs(50-parseFloat(m.preMatch?.[0]?.[2]));
     if(opt.kind==='close'&&!(near<=10)||opt.kind==='saved'&&!q||opt.kind==='follow'&&!ids.some(id=>p.teams.includes(id))&&!p.events.includes(v.id))continue;
     rows.push([esc(f.date),esc(v.name),esc((m.group!=null&&st.groups?.length>1?'Group '+String.fromCharCode(65+m.group)+' · ':'')+(window.__circuitRound?.(st,m)||st.type+' R'+(m.r+1))),seed,name(f.homeId),esc(m.preMatch?.[0]?.[2]),name(f.awayId),(window.__circuitNative?'':btn('board','HUD',f.id))+btn('queue',q?'Remove':'Save',f.id),btn('watch','Watch next',f.id),f.date<=s.currentDate?btn('sim-one','Sim',f.id):'—']);
   }
   return (window.__circuitNative?'<p>Circuit uses Career Hub’s in-game scoreboard. Select a match to watch.</p>':(own?btn('board','My next match HUD',own.id):'')+btn('on','Enable HUD')+btn('off','Disable HUD')+btn('stop','Close HUD')+btn('swap','Swap clubs')+'<p>Direct Rocket League feed. Run Setup-Scoreboard.cmd once with Rocket League closed. HUD previews the fixture. The screen overlay closes automatically without live data.</p>')+btn('only',p.only?'Pausing for saved and followed only':'Pausing for all in manual mode')+(e&&opt.event?btn('events',p.events.includes(e.id)?'Unfollow event':'Follow event',e.id):'')+'<p>Save multiple series, then select Watch next for the active one. Follow teams in Clubs. Changing a watch preference enables manual mode.</p>'+select('kind',[['','All'],['close','Suggested · 40–60%'],['saved','Saved'],['follow','Followed']],opt.kind)+select('stage',[['','All stages'],...['double','swiss','groups','gsl','hybrid','single'].map(x=>[x,x])],opt.stage)+select('seed',[['','All seeds'],[8,'Top 8'],[32,'Top 32'],[64,'Top 64']],opt.seed)+table('Date|Event|Round|Best seed|Home|Series|Away|List|Active|Action',rows.sort((a,b)=>a[0].localeCompare(b[0])));
  }
  if(!e)return '<p>No drawn events.</p>';
  if(opt.tab==='Teams')return table('Team|W–L|Win %|Game diff|Goals/G|Allowed/G|OT wins|Upsets|Reverse sweeps|Best streak|Opponent Elo',Object.entries(e.depthStats||{}).filter(([id])=>ok(id)&&search(club(id)?.name)).sort((a,b)=>b[1][0]-a[1][0]).map(([id,a])=>[name(id),a[0]+'–'+a[1],pct(a[0],a[0]+a[1]),a[2],avg(a[8],a[10]),avg(a[9],a[10]),a[12]+'/'+a[11],a[4],a[7],a[6],avg(a[3],a[0]+a[1])]));
  const st=e.stages.find(x=>x.type==='groups'&&(!x.groups||x.groups.length===1));
  if(!st)return '<p>Select a drawn single-table league.</p>';
  const F=window.__ctFormat,order=D.project(st,opt.picks,F.ranked),routes=window.__koRoutes(s,{...e,standings:order.map(teamId=>({teamId}))});
  const wins=new Map(st.seeds.map(id=>[id,0])),left=new Map(wins);
  let fixtures='';
  st.slots.forEach((m,i)=>{
   if(m.winner!=null){wins.set(m.winner,wins.get(m.winner)+1);return;}
   if(m.teamA==null||m.teamB==null)return;
   const pick=opt.picks[i],n=(m.bestOf+1)/2;
   if(pick){const id=pick[0]>pick[1]?m.teamA:m.teamB;wins.set(id,wins.get(id)+1);}
   else for(const id of [m.teamA,m.teamB])left.set(id,left.get(id)+1);
   const options=[['','Undecided']];
   for(let j=0;j<n;j++)for(const r of [[n,j],[j,n]])options.push([r.join(','),r.join('–')]);
   fixtures+='<div>'+select('pick'+i,options,pick?.join(','))+' '+name(m.teamA)+' vs '+name(m.teamB)+'</div>';
  });
  return '<p>Scenario only · Qualification if the table ended here. Position bounds use wins, allowing ties both ways. Nothing is saved.</p>'+btn('reset','Clear scores')+table('Place|Club|Wins|Position bounds|Projected outcome',order.map((id,k)=>[k+1,name(id),wins.get(id),1+order.filter(x=>wins.get(x)>wins.get(id)+left.get(id)).length+'–'+(order.length-order.filter(x=>wins.get(x)+left.get(x)<wins.get(id)).length),routes.label(id)]))+fixtures;
 }
 function draw(){
  const regional=['Rankings','Teams','Players','Watch','Clubs'].includes(opt.tab);
  const event=['Watch','Players','Teams','What if'].includes(opt.tab);
  box.innerHTML='<header><b>MATCH CENTRE &nbsp; / &nbsp; '+esc(s.currentDate)+'</b>'+btn('exit','Close')+'</header><main><nav aria-label="Match Centre">'+[['Competition',0,2],['Analysis',2,6],['Management',6,9],['Settings',9,10]].map(([label,a,b])=>'<div><strong>'+label+'</strong>'+tabs.slice(a,b).map(t=>btn('tab',t,t)).join('')+'</div>').join('')+'</nav><div class="d44-content"><p role="status">'+esc(msg)+'</p>'+(event?select('event',[...(opt.tab==='Watch'?[['','All events']]:[]),...events.map(x=>[x.id,x.name+' · '+x.startDate])],opt.event|| (opt.tab==='Watch'?'':e?.id)):'')+(regional?select('region',regions,opt.region):'')+(!['System','What if'].includes(opt.tab)?'<input placeholder="Search…" aria-label="Search" value="'+esc(opt.q)+'">':'')+'<section>'+body()+'</section></div></main>';
  box.querySelector('nav [data-id="'+opt.tab+'"]').className='current';
 }
 box.oninput=ev=>{
  if(ev.target.dataset.cost!=null){
    const v=opt.offer;v[ev.target.dataset.cost]=Math.max(0,Math.min(1e10,Number(ev.target.value)||0));
    box.querySelector('#cost').textContent='Total '+(v[0]+v[1]+v[2]*v[3]).toLocaleString();return;
  }
  if(ev.target.tagName==='INPUT'){opt.q=ev.target.value;box.querySelector('section').innerHTML=body();}};
 box.onchange=ev=>{
  const k=ev.target.dataset.set,v=ev.target.value;if(!k)return;
  if(k.startsWith('pick'))opt.picks[k.slice(4)]=v?v.split(',').map(Number):null;
  else opt[k]=v;
  if(k==='event'){opt.picks={};sync();}
  draw();
 };
 box.onclick=async ev=>{
  const b=ev.target.closest('button');if(!b||busy)return;
  const {do:a,id}=b.dataset;msg='';
  if(['board','swap','stop','on','off'].includes(a)){
    if(a==='board')window.__depthCastStart?.(id);else console.info('DepthCast/'+a+'/0');
    return;
  }
  if(a==='exit')return box.close();
  if(a==='tab')Object.assign(opt,{tab:id,q:'',kind:'',region:''});
  else if(a==='slot')opt.slot=Number(id);
  else if(a==='restore')opt.trial=[];
  else if(a==='try'){
   const t=club(s.userTeamId);
   if(!opt.trial.length)opt.trial=(t.lineup?.length?t.lineup:t.playerIds).slice(0,3).map(String);
   if(!opt.trial.includes(id))opt.trial[opt.slot??Math.min(2,opt.trial.length)]=id;
   else msg='Already in the trial lineup';
   opt.tab='Lineup';
  }
  else if(a==='reset')opt.picks={};
  else if(a==='measure'){
   const start=performance.now(),str=JSON.stringify(s),ms=performance.now()-start;
   box.querySelector('#measurement').textContent=(new Blob([str]).size/1048576).toFixed(2)+' MiB · JSON encoding '+ms.toFixed(1)+' ms · excludes disk and autosave';return;
  }else{
   if(a==='sim-one'&&!confirm('Simulate this series now?'))return;
   busy=true;
   try{
    const req=a==='watch'?{a,fixtureId:id}:['effects','sim-one'].includes(a)?{a,id}:{a:'desk',key:a,id};
    const r=await window.hub.placeBet({kind:'uxwatch:'+JSON.stringify(req),ref:0,teamId:0,stake:0});
    if(!r?.ok)throw Error(r?.error||'Update failed');
    if(r.career)S=r;
    if(a==='watch')window.__koQueued?.(id);
    if(a==='desk')window.__depthManual?.();
    msg=a==='watch'?'Queued. Close this window and use matchday controls.':'Updated';
    render();sync();
   }catch(err){msg=err.message;}finally{busy=false;}
  }
  draw();
 };
 box.onclose=()=>box.remove();sync();draw();document.body.appendChild(box);box.showModal();
},true);
})();
