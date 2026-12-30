'use strict';
const seasonOf=(s,e)=>e.season??e.circuitSeason??(s.seasonHistory||[]).filter(h=>h.endDate&&e.startDate&&h.endDate>=e.startDate).sort((a,b)=>a.season-b.season)[0]?.season??s.season;
const key=e=>JSON.stringify([e.id,e.startDate,e.defId]);
function rows(e){
 const places=new Map((e.standings||[]).map(t=>[String(t.teamId),t.placement]));
 const result=[];
 for(const [id,p] of Object.entries(e.depthPlayers||{})){
  if(!(p?.[0]>0))continue;
  const place=places.get(String(p[19]))||99999;
  const [gp,g,a,sv,,pts]=p, m=p[17]||0;
  const bonus=e.status!=='done'?0:place===1?10:place===2?6:place<=4?3:place<=8?1:0;
  const score=Math.round((pts/100+g+.6*a+.5*sv+3*m+bonus)*100);
  if(Number.isFinite(score))result.push({id,club:p[19],gp,g,a,sv,pts,m,score,place});
 }
 return result;
}
const order=(a,b)=>b.score-a.score||a.place-b.place||b.g-a.g||Number(a.id)-Number(b.id);
function merge(pool,list){
 for(const x of list){
  const r=pool[x.id]??={id:x.id,club:x.club,gp:0,g:0,a:0,sv:0,pts:0,m:0,score:0,place:0,events:0};
  for(const field of ['gp','g','a','sv','pts','m','score'])r[field]+=x[field];
  r.club=x.club;r.events++;
 }
}
// Match the career world's depth-core LAN classification. Unknown events are ineligible.
const eligible=e=>['t5','t20','t42'].includes(e.defId)&&!e.skipped&&e.status==='done'&&(!e.format||e.format==='3v3');
function mixed(a){
 return !!a?.history?.some(h=>{
  try{return !eligible({defId:JSON.parse(h.key)[2],status:'done'})}catch{return true}
 });
}
function summary(s,n){
 const acc=s.circuitAwards?.[n];
 if(acc?.closed&&!mixed(acc.closed))return acc.closed;
 const old=mixed(acc)?acc.eligible:acc;
 const source=mixed(old)?null:old;
 const partial=!!(mixed(acc?.closed)||mixed(acc)||acc?.partial);
 const pool=Object.fromEntries(Object.entries(source?.pool||{}).map(([id,r])=>[id,{...r}]));
 const history=[...(source?.history||[])];
 const seen=new Set(history.map(h=>h.key));
 for(const e of (s.customTournaments?.events||[]).filter(e=>eligible(e)&&seasonOf(s,e)==n).sort((a,b)=>String(a.endDate).localeCompare(String(b.endDate)))){
  if(seen.has(key(e)))continue;
  const list=rows(e);merge(pool,list);
  const win=(e.awards||[]).find(a=>a.type==='mvp')||e.circuitWinner;
  const best=list.reduce((a,b)=>!a||order(a,b)>0?b:a,null);
  if(best||win)history.push({key:key(e),event:e.name,date:e.endDate,id:win?.playerId??best?.id,name:win?.name,club:win?.teamId??best?.club});
  seen.add(key(e));
 }
 return {history,partial,top:Object.values(pool).sort(order).slice(0,10)};
}
function capture(s,e){
 e.circuitSeason=seasonOf(s,e);
 if(e.awards?.some(a=>a.type==='mvp'))return;
 const winner=rows(e).sort(order)[0];
 if(winner)e.circuitWinner={playerId:Number(winner.id),teamId:winner.club,name:s.players?.find(p=>String(p.id)===winner.id)?.name,score:winner.score/100};
}
function preserve(s,e){
 if(!eligible(e)||!e.depthPlayers)return;
 const n=seasonOf(s,e);
 const original=(s.circuitAwards??={})[n]??={history:[],pool:{}};
 if(original.closed)return;
 if(mixed(original)&&mixed(original.eligible)){
  original.previousEligible=original.eligible;delete original.eligible;
 }
 const acc=mixed(original)?(original.eligible??={history:[],pool:{}}):original;
 if(acc.closed||acc.history.some(h=>h.key===key(e)))return;
 const list=rows(e).sort(order),win=e.awards?.find(a=>a.type==='mvp')||e.circuitWinner;
 if(!list.length&&!win)return;
 merge(acc.pool,list);
 acc.history.push({key:key(e),event:e.name,date:e.endDate,id:win?.playerId??list[0]?.id,name:win?.name,club:win?.teamId??list[0]?.club});
}
function close(s){
 if(!s?.customTournaments||s.season==null||s.circuitAwards?.[s.season]?.closed)return;
 const closed=summary(s,s.season);
 if(!closed.history.length)return;
 const players=new Map(s.players.map(p=>[String(p.id),p.name]));
 const teams=new Map(s.teams.map(t=>[String(t.id),t.name]));
 for(const r of [...closed.top,...closed.history]){
  r.name??=players.get(String(r.id));r.teamName??=teams.get(String(r.club));
 }
 (s.circuitAwards??={})[s.season]={closed};
}
module.exports={eligible,rows,order,summary,capture,preserve,close};
