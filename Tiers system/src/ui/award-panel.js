(()=>{
 const A=window.__circuitAwards;
 const esc=x=>String(x??'—').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
 window.__awardPanel=(s,chosen,n)=>{
  try{
   const e=chosen?.event,custom=chosen?.kind==='custom',season=A.summary(s,n);
   const base=chosen?.kind==='base'&&!chosen.unavailable;
   const official=base?s.uxAwards?.mvp?.find(r=>r.season==n&&r.key==='e'+e.id+(e.regionId?':'+e.regionId:'')):null;
   const poty=s.uxAwards?.poty?.find(p=>p.season==n);
   const saved=e?.awards?.find(x=>x.type==='mvp')||official||e?.circuitWinner;
   const event=custom?A.rows(e).sort(A.order).slice(0,10):[];
   const closed=e?.status==='done'||e?.stage==='done'||!!saved;
   const players=new Map(s.players.map(p=>[String(p.id),p.name])),clubs=new Map(s.teams.map(t=>[String(t.id),t.name]));
   const player=r=>esc(r.name||players.get(String(r.playerId??r.id))||'Player '+(r.playerId??r.id));
   const club=r=>esc(r.teamName||clubs.get(String(r.teamId??r.club))||'—');
   const tile=(title,r,missing)=>'<div style="flex:1 1 190px;background:#141e2a;padding:11px 16px;border-left:3px solid #35c9cf"><small style="color:#81dcdc;text-transform:uppercase;letter-spacing:1px">'+esc(title)+'</small><div style="font-size:21px;font-weight:800;margin:3px 0">'+(r?player(r):esc(missing))+'</div>'+(r?club(r)+(r.modelled?' · Estimated':''):'')+'</div>';
   const leaderboard=(name,list)=>list.length?'<h3>'+esc(name)+'</h3><div style="overflow:auto"><table class="tbl roomy"><thead><tr>'+['#','Player','Club','GP','Goals','Assists','Saves','Series MVPs','Score'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+list.map((r,j)=>'<tr>'+[j+1,player(r),club(r),r.gp,r.g,r.a,r.sv,r.m,(r.score/100).toFixed(2)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
   const previous=n<s.season||!!s.circuitAwards?.[n]?.closed;
   const leader=season.top[0], pick=saved||event[0];
   return '<section style="margin:10px 0"><div style="display:flex;flex-wrap:wrap;gap:6px">'+
    (e?tile(closed?'Tournament MVP':'Tournament MVP leader',pick,closed?'No recorded stats':'Awaiting results'):'')+
    tile('Circuit season '+n+(previous?' MVP':' MVP leader'),leader,'Awaiting LAN results')+
    (poty?tile('Player of the Year',poty,''):'')+
    '</div><details style="padding:10px;background:#0d141e"><summary style="cursor:pointer;color:#f6d486;font-weight:700">MVP standings &amp; award history · '+season.history.length+' completed LAN events</summary>'+
    (season.partial?'<p>Partial season totals. Older combined scores cannot be split. Only separately retained LAN results count.</p>':'')+
<<<<<<< HEAD
    '<p>Recorded awards take priority. Circuit standings use game points ÷ 100, goals, 0.6 per assist, 0.5 per save and 3 per series MVP. First, second, top four and top eight earn 10, 6, 3 or 1 bonus points. Only Club Kick-Off LAN, Club Finale and the EWC main event count for Season MVP. Each enters the standings when it ends. Player of the Year uses these LAN results plus 100 / 60 / 30 / 10 for those finishes and 25 per event MVP.</p>'+
=======
    '<p>Recorded awards take priority. Circuit standings use game points ÷ 100, goals, 0.6 per assist, 0.5 per save and 3 per series MVP. First, second, top four and top eight earn 10, 6, 3 or 1 bonus points. Only Club Kick-Off LAN, Club Finale and the EWC main event count for Season MVP. Each enters the standings when it ends. Career Hub awards Player of the Year separately.</p>'+
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    (e?.awards||[]).filter(a=>a.type!=='mvp').map(a=>'<p><b>'+esc(a.label||a.type)+'</b> · '+esc(a.name)+'</p>').join('')+
    leaderboard('Tournament performance · Top 10',event)+leaderboard('LAN season standings · Top 10',season.top)+
    (season.history.length?'<h3>LAN tournament MVPs</h3>'+season.history.slice().reverse().map(h=>'<p>'+esc(h.date)+' · '+esc(h.event)+' · <b>'+player(h)+'</b> · '+club(h)+'</p>').join(''):'')+
    '</details></section>';
  }catch(err){console.warn('Circuit awards',err);return ''}
 };
})();
