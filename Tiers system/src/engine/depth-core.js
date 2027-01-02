'use strict';
let lastDate,lastDay;
function day(d){
 if(d!==lastDate||lastDay==null){lastDate=d;lastDay=Math.floor(Date.parse(d)/86400000)||0;}
 return lastDay;
}
const lan=e=>['t5','t20','t42'].includes(e.defId);
function value(t,date){
 return t&&Number.isFinite(t.last)&&Number.isFinite(t.elo)?1000+(t.elo-1000)*Math.pow(.5,Math.max(0,(typeof date==="number"?date:day(date))-t.last-30)/180):1000;
}
function ranks(s){
 const today=day(s.currentDate);
 return Object.entries(s.depth4?.clubs||{}).map(([id,t])=>({id,t,points:value(t,today)})).sort((a,b)=>b.points-a.points||Number(a.id)-Number(b.id));
}
function checkpoint(s){
 const d=s.depth4;if(!d)return;
 d.pending=false;d.top=[];
 ranks(s).forEach(({id,t,points},i)=>{
   if(i<10)d.top.push(id);
   t.move=t.rank?t.rank-i-1:0;t.rank=i+1;t.best=Math.min(t.best||Infinity,t.rank);
   if(t.history?.length&&t.history.at(-1)[1]===t.rank&&t.history.at(-1)[2]===Math.round(points))return;
   (t.history??=[]).push([s.currentDate,t.rank,Math.round(points)]);
   if(t.history.length>8)t.history.shift();
 });
}
function record(s,e,slot,f){
 if(!f?.played||slot.tracked4||!Number.isInteger(f.homeWins)||!Number.isInteger(f.awayWins)||f.homeWins===f.awayWins||e.format&&e.format!=='3v3')return;
 const ids=[f.homeId,f.awayId];
 if(ids.some(id=>!Number.isInteger(id)||id<0)||ids[0]===ids[1])return;
 const d=s.depth4??={clubs:{},players:{},top:[],news:[]};
 const date=day(s.currentDate||f.date);
 const teams=ids.map(id=>d.clubs[id]??={elo:1000,form:'',lan:0,w:0,l:0});
 const [x,y]=teams.map(t=>value(t,date)),home=f.homeWins>f.awayWins;
 const delta=(lan(e)?40:/monthly/i.test(e.name)?12:24)*(Number(home)-1/(1+10**((y-x)/400)));
 const games=Array.isArray(f.games)?f.games:[];
 slot.tracked4=1;
 const totals=e.depthStats??={};
 teams.forEach((t,i)=>{
   const win=i?!home:home;
   t.elo=Math.round(((i?y:x)+(i?-delta:delta))*100)/100;t.last=date;
   t.form=(t.form+(win?'W':'L')).slice(-5);t[win?'w':'l']++;if(lan(e))t.lan++;
   const lineup=slot.preMatch?.[i]?.[3]?.map(p=>p[0]).sort((a,b)=>a-b).join(',');
   if(lineup){t.run=t.line===lineup?t.run+1:1;t.line=lineup;}
   const a=totals[ids[i]]??=[0,0,0,0,0,0,0,0,0,0,0,0,0];
   a[+!win]++;a[2]+=(i?-1:1)*(f.homeWins-f.awayWins);a[3]+=i?x:y;
   a[4]+=Number(win&&parseFloat(slot.preMatch?.[i]?.[2])<30);
   a[5]=win?a[5]+1:0;a[6]=Math.max(a[5],a[6]);
   const need=(f.bestOf+1)/2;
   if(win&&need>=3&&games.length===f.bestOf&&games.slice(0,need-1).every(g=>i?g.homeGoals>g.awayGoals:g.awayGoals>g.homeGoals))a[7]++;
   const top=d.top.includes(String(ids[1-i]));
   games.forEach((g,j)=>{
     const gf=i?g.awayGoals:g.homeGoals,ga=i?g.homeGoals:g.awayGoals;
     if(Number.isFinite(gf)&&Number.isFinite(ga)){
       a[8]+=gf;a[9]+=ga;a[10]++;if(g.overtime){a[11]++;if(gf>ga)a[12]++;}
     }
     const lines=i?g.awayLines:g.homeLines;
     if(!Array.isArray(lines))return;
     for(const l of lines){
       if(!Number.isInteger(l?.id)||l.id<0)continue;
       for(const table of [d.players,e.depthPlayers??={}]){
         const p=table[l.id]??=Array(20).fill(0);
         const pt=Number(l.points)||0;
         p[0]++;p[1]+=+l.goals||0;p[2]+=+l.assists||0;p[3]+=+l.saves||0;p[4]+=+l.shots||0;p[5]+=pt;p[6]+=pt*pt;p[7]=Math.max(p[7],pt);
         p[8]+=+gf||0;if(lan(e)){p[9]++;p[10]+=pt;}
         if(g.overtime){p[11]++;if(gf>ga)p[12]++;}
         if([5,7].includes(f.bestOf)&&j+1===f.bestOf){p[13]++;if(gf>ga)p[14]++;}
         if(top){p[15]++;p[16]+=pt;}
         if(!j&&l.id===f.mvpId)p[17]++;
         p[18]=p[0]===1?pt:Math.round((p[18]*4+pt)/5);p[19]=ids[i];
       }
     }
   });
 });
<<<<<<< HEAD
 return true;
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
}
function finish(s,e,batch=false){
 const d=s.depth4;if(!d||!e.depthStats)return;
 const teams=new Map(s.teams.map(t=>[t.id,t]));
 for(const r of e.standings){
   const t=d.clubs[r.teamId],club=teams.get(r.teamId);if(!t||!club)continue;
   if(t.brand!=null&&t.brand!==!!club.orgless)d.news.unshift([s.currentDate,club.name,club.orgless?'Organisation left':'Organisation joined']);
   t.brand=!!club.orgless;
   if(t.name&&t.name!==club.name)d.news.unshift([s.currentDate,t.name,club.name]);
   t.name=club.name;
   const roster=(club.playerIds||[]).slice().sort((a,b)=>a-b);
   if(t.roster&&t.roster.join()!==roster.join()){
     const gone=t.roster.filter(x=>!roster.includes(x)),added=roster.filter(x=>!t.roster.includes(x));
     (t.transfers??=[]).unshift([s.currentDate,gone,added]);
     t.transfers.length=Math.min(6,t.transfers.length);
   }
   t.roster=roster;
   (t.results??=[]).unshift([e.id,r.placement]);t.results.length=Math.min(12,t.results.length);
 }
 d.news.length=Math.min(d.news.length,80);d.pending=true;if(!batch)checkpoint(s);
}
function held(s,f){
 const p=s.depthWatch;
 return !p?.only||s.uxWatchFixtureId===f.id||p.queue.includes(f.id)||p.events.includes(f.ctId)||p.teams.includes(f.homeId)||p.teams.includes(f.awayId);
}
function watch(s,r,can){
 const p=s.depthWatch??={only:false,teams:[],events:[],queue:[]};
 const fixtures=new Map(s.fixtures.map(f=>[String(f.id),f]));
 p.queue=p.queue.filter(id=>fixtures.has(String(id))&&!fixtures.get(String(id)).played);
 if(r.key==='only')p.only=!p.only;
 else{
  const x=r.key==='teams'?s.teams.find(t=>String(t.id)===r.id):r.key==='events'?s.customTournaments.events.find(e=>String(e.id)===r.id):r.key==='queue'?fixtures.get(r.id):null;
  if(!x||r.key==='queue'&&(!x.ctId||!can(s,x)))return {ok:false,error:'Unavailable selection'};
  const list=p[r.key],i=list.indexOf(x.id);if(i<0)list.push(x.id);else list.splice(i,1);
 }
 s.uxWatchCustom=true;return {ok:true};
}
function project(stage,picks,rank){
 const slots=stage.slots.map((m,i)=>{
   const v=picks[i];if(!v||m.winner!=null||m.teamA==null||m.teamB==null)return m;
   const [a,b]=v,n=(m.bestOf+1)/2;
   if(![a,b].every(Number.isInteger)||Math.max(a,b)!==n||Math.min(a,b)<0||a===b)return m;
   return {...m,score:v,gd:Math.abs(a-b),winner:a>b?m.teamA:m.teamB};
 });
 return rank({...stage,slots},stage.seeds);
}
function score(p,bo){
 if(!(p>=0&&p<=1)||![1,3,5,7,9].includes(bo))return '—';
 let max=-1,out;
 for(const side of [0,1]){
   const n=(bo+1)/2,q=side?1-p:p;let prob=q**n;
   for(let j=0;j<n;j++){
     if(prob>max){out=side?j+'–'+n:n+'–'+j;max=prob;}
     prob*=(n+j)/(j+1)*(1-q);
   }
 }
 return out;
}
module.exports={checkpoint,record,finish,ranks,day,held,watch,project,score,lan};

// Circuit regional standings. Storage pools remain stable across career saves.
function circuitRound(e){
 if((e.format||'3v3')!=='3v3')return '';
 const name=String(e.name||'').trim();
 const m=/^(eu|na|mena|sam|oce|ssa|apac)\s*[-–]\s*(kick[ -]?off open|league open|(?:regional )?league)$/i.exec(name);
 if(m)return /^kick/i.test(m[2])?'open':/open$/i.test(m[2])?'leagueOpen':'league';
 if(/^(?:club )?kick[ -]?off(?: LAN)?$/i.test(name))return 'kick';
 return /^(?:finals|club finale)(?: LAN)?$/i.test(name)?'finale':'';
}
function circuitCurrent(s,e){
 const season=e.season??e.circuitSeason??(s.seasonHistory||[]).filter(h=>h.endDate&&e.startDate&&h.endDate>=e.startDate).sort((a,b)=>a.season-b.season)[0]?.season??s.season;
 return season==s.season;
}
// Recover local placement from the engine's merged order, never from games played.
function stagePlaces(st){
 const places=new Map();
 if(!st)return places;
 const groups=st.groups?.length?st.groups:[st.seeds||[]];
 const group=new Map(),count=groups.map(()=>0);
 groups.forEach((g,i)=>g.forEach(id=>{group.set(id,i);places.set(id,0);}));
 for(const id of st.order||[]){
  const i=group.get(id);
  if(i!=null)places.set(id,++count[i]);
 }
 return places;
}
function openTotals(e){
 const stages=e.stages||[],sw=stagePlaces(stages.find(x=>x.type==='swiss')),gs=stagePlaces(stages.find(x=>x.type==='gsl'));
 const result=new Map();
 const bonus=(p,band)=>p?Math.max(0,3-Math.floor((p-1)/band)):0;
 for(const [id,p] of sw)result.set(id,1+bonus(p,4));
 for(const [id,p] of gs)result.set(id,(result.get(id)||1)+4+bonus(p,2));
 const play=stages.find(x=>['single','hybrid'].includes(x.type));
 for(const id of play?.seeds||[])result.set(id,(result.get(id)||5)+4);
 if(e.status==='done')for(const {teamId:id,placement:p} of e.standings||[]){
  if(!(p>=1&&p<=32))continue;
  // Old saves lacking stage data receive only guaranteed milestones.
  const earned=1+bonus(sw.get(id),4)+(p<=16?4+bonus(gs.get(id),2):0);
  result.set(id,p===1?30:earned+(p===2?14:p<=4?10:p<=6?6:p<=8?4:0));
 }
 return result;
}
const circuitScales={
 league:[50,44,38,33,28,24,20,17,14,12,10,8],
 kick:[200,176,156,144,132,132,120,120,108,108,108,108,96,96,96,96,90,90,90,90,90,90,90,90],
 finale:[380,340,300,300,270,270,250,250,235,235,235,235,220,220,220,220]
};
function coefficient(s,before='9999-12-31',regionOnly=null){
 const u=s.customTournaments||{},rows=new Map(),groups=new Map();let ordinal=0;
 for(const t of s.teams){
  if(t.nation||t.national||t.duelSide||!t.region)continue;
  const region=t.region.toLowerCase().replace(/_b$/,'');
  ordinal++;if(regionOnly&&region!==regionOnly)continue;
  const r={id:t.id,region,points:0,last:null,best:Infinity,seed:t.u64Rank>0?t.u64Rank:ordinal,pool:Number(/_b$/i.test(t.region)),open:0,kick:0,leagueOpen:0,league:0,finale:0};
  rows.set(t.id,r);
  if(!groups.has(region))groups.set(region,[]);
  groups.get(region).push(r);
 }
 const events=(u.events||[]).filter(e=>!e.skipped&&circuitRound(e)&&circuitCurrent(s,e)&&
   (e.status==='done'?e.endDate<before&&e.standings?.length:e.status==='live'&&e.startDate<before&&e.startDate<=s.currentDate))
   .sort((a,b)=>a.endDate.localeCompare(b.endDate)||String(a.id).localeCompare(String(b.id)));
 const prior=new Map();
 for(const e of events){
  const key=circuitRound(e),done=e.status==='done',isOpen=key==='open'||key==='leagueOpen';
  const totals=isOpen?openTotals(e):null,scale=circuitScales[key];
  if(totals)for(const [id,value] of totals){
   const r=rows.get(id);
   if(r)r[key]=Math.max(r[key],value);
  }
  if(key==='kick'||key==='finale'){
   for(const id of new Set([...(e.field||[]),...(e.standings||[]).map(x=>x.teamId)])){
    const r=rows.get(id);
    if(!r)continue;
    if(key==='kick')r.open=30;
    r[key]=Math.max(r[key],scale[scale.length-1]);
   }
  }
  const def=u.defs?.find(d=>d.id===e.defId);
  if(isOpen){
   const reg=e.name.split(/\s*[-–]/)[0].toLowerCase();
   const exemptions=new Set(def?.excluded||[]),direct=new Set();
   if(key==='open')for(const name of u.defs?.find(d=>circuitRound(d)==='kick')?.invited||[])exemptions.add(name);
   for(const rule of def?.resultExclusions||[]){
    for(const a of prior.get(rule.from)||[])if(a.placement<=rule.upTo&&(!rule.club||s.teams.find(t=>t.id===a.teamId)?.name===rule.club))direct.add(a.teamId);
   }
   for(const t of s.teams){
    const r=rows.get(t.id);
    if(r&&(key==='open'||r.region===reg)&&(exemptions.has(t.name)||direct.has(t.id)))r[key]=30;
   }
  }
  if(!done)continue;
  for(const {teamId,placement:p} of e.standings){
   const r=rows.get(teamId);
   if(!r||!Number.isInteger(p)||p<1)continue;
   if(scale)r[key]=Math.max(r[key],scale[p-1]??scale[scale.length-1]);
   // Treat a direct bye and an Open title identically even in tiebreaks.
   if(!isOpen||r[key]!==30){r.best=Math.min(r.best,p);r.last=p;}
  }
  prior.set(e.defId,e.standings);
 }
 for(const r of rows.values())r.points=r.open+r.kick+r.leagueOpen+r.league+r.finale;
 const out=[];
 for(const list of groups.values()){
  list.sort((a,b)=>b.points-a.points||a.best-b.best||(a.last??Infinity)-(b.last??Infinity)||a.pool-b.pool||a.seed-b.seed);
  list.forEach((r,i)=>{r.rank=i+1;out.push(r);});
 }
 return out;
}
// [last regional position, places]. All eligible clubs in a pot have equal odds.
const monthlyPots={
 eu:[[32,3],[64,12],[128,20],[256,31],[Infinity,45]],
 na:[[32,1],[64,5],[128,10],[256,15],[Infinity,21]]
};
function potList(rows,region,eligible){
 let start=13;
 return (monthlyPots[region]||[]).map(([end,places],i)=>{
   const first=start;start=end+1;
   const pool=rows.filter(r=>r.region===region&&r.rank>=first&&r.rank<=end&&(!eligible||eligible.has(r.id)));
   return {pot:i+1,first,end,places,pool};
 });
}
function potOdds(s,rows){
 const active=new Set(s.teams.filter(t=>t.playerIds?.length>=3).map(t=>t.id)),out=new Map();
 for(const region of Object.keys(monthlyPots)){
  const pots=potList(rows,region,active);
  const left=pots.reduce((a,p)=>a+Math.max(0,p.pool.length-p.places),0);
  const deficit=pots.reduce((a,p)=>a+Math.max(0,p.places-p.pool.length),0);
  for(const p of pots){
   const chance=p.pool.length<=p.places?1:p.places/p.pool.length+(1-p.places/p.pool.length)*deficit/left;
   for(const r of p.pool)out.set(r.id,{pot:p.pot,chance:Math.min(1,chance)});
  }
 }
 return out;
}
function monthlyField(s,e,def,byId,rand=Math.random){
 const reg=/^Redirect Monthly(?: #\d+)?$/i.test(e.name)?'eu':/^Frost Monthly(?: #\d+)?$/i.test(e.name)?'na':null;
 if(!reg)return null;
 const shuffle=arr=>{
  for(let i=arr.length-1;i>0;i--){
   const j=Math.floor(rand()*(i+1));
   [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
 };
 const pots=potList(coefficient(s,e.startDate),reg,byId);
 const selected=[],rest=[];
 for(const p of pots){
   const pool=shuffle(p.pool.map(r=>({id:r.id,rank:r.rank,pot:p.pot})));
   selected.push(...pool.slice(0,p.places));rest.push(...pool.slice(p.places));
 }
 const size=pots.reduce((a,p)=>a+p.places,0);
 if(selected.length<size)selected.push(...shuffle(rest).slice(0,size-selected.length));
 if(selected.length<size)return [];
 const sorted=selected.slice().sort((a,b)=>a.rank-b.rank);
 const seeded=Math.ceil(size/2);
 const order=sorted.slice(0,seeded).concat(shuffle(sorted.slice(seeded)));
 // Seed order determines the byes. Numbers past the seeded half are random bracket slots.
 const slots=new Map(order.map((r,i)=>[r.id,i+1]));
 e.monthlyRanks=Object.fromEntries(selected.map(r=>[r.id,r.rank]));
 e.potDraw={region:reg,seeded,byes:2**Math.ceil(Math.log2(size))-size,
  picks:selected.map(r=>[r.id,r.pot,r.rank,slots.get(r.id)])};
 return order.map(r=>r.id);
}
<<<<<<< HEAD
Object.assign(module.exports,{circuitRound,coefficient,monthlyField,monthlyPots,potOdds});

// Same eligibility boundaries as the monthly draw. Invite slots follow the world's LAN definition.
function routes(s){
 const teams=new Map();
 for(const t of s.teams)for(const name of [t.name,t.origName])if(name)teams.set(name,String(t.region).replace(/_b$/,''));
 const slots={},kick=s.customTournaments?.defs?.find(d=>circuitRound(d)==='kick');
 for(const name of kick?.invited||[]){const r=teams.get(name);if(r)slots[r]=(slots[r]||0)+1;}
 const colors=['#c595ff','#ff6476','#ff923f','#ffdb52','#51db90','#59abff','#f4f7ff'];
 function bands(reg){
  const n=slots[reg]||0,pots=monthlyPots[reg],list=[];
  if(n)list.push([1,n,'Kick-Off LAN · Direct invite',colors[0]]);
  if(!pots||n<12)list.push([n+1,pots?12:Infinity,(!pots&&!['eu','na','mena','sam'].includes(reg)?'League Open':'Kick-Off Open')+' · No monthly',colors[1]]);
  let lo=13;
  for(const [i,[end]] of (pots||[]).entries()){list.push([lo,end,'Monthly pot '+(i+1),colors[2+i]]);lo=end+1;}
  return list;
 }
 return {slots,bands};
}
module.exports.routes=routes;

// Freeze the final order before the game clears live points. Carry over the
// world's slot counts, adapting only the regional Open exclusions we own.
function nextInvites(s){
 const u=s.customTournaments,kick=u?.defs?.find(d=>d.id==='t5'&&circuitRound(d)==='kick');
 if(!kick?.invited?.length||!u.events.some(e=>e.defId==='t5'&&e.status==='done'&&!e.skipped&&circuitCurrent(s,e)))return;
 const {slots}=routes(s),ranked=coefficient(s),clubs=new Map(s.teams.map(t=>[t.id,t]));
 const picks=ranked.filter(r=>r.rank<=slots[r.region]).map(r=>({name:clubs.get(r.id).name,region:r.region}));
 if(picks.length!==kick.invited.length)return;
 return {picks,old:new Set(kick.invited)};
}
function applyInvites(s,plan){
 if(!plan)return;
 const defs=s.customTournaments.defs;
 for(const d of defs){
  if(d.id==='t5')d.invited=plan.picks.map(x=>x.name);
  if(!['t1','t2','t3','t4'].includes(d.id)||circuitRound(d)!=='open')continue;
  const reg=d.name.split(/\s*[-–]/)[0].toLowerCase();
  d.excluded=[...new Set([...(d.excluded||[]).filter(n=>!plan.old.has(n)),...plan.picks.filter(x=>x.region===reg).map(x=>x.name)])];
 }
}
Object.assign(module.exports,{nextInvites,applyInvites});
=======
Object.assign(module.exports,{coefficient,monthlyField,monthlyPots,potOdds});
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
