'use strict';
// Stable synthetic profiles. Neither the simulation RNG nor roster records are mutated.
const memo47=new WeakMap();
function profile(p){
 const rating=Math.max(1,Math.min(200,Math.round(p.rating||1)));
 const cached=memo47.get(p);
 if(cached?.rating===rating&&cached.name===p.name)return cached;
 let seed=2166136261;
 for(const c of String(p.name||p.id))seed=Math.imul(seed^c.charCodeAt(0),16777619);
 const roles=['Finisher','Creator','Anchor','Aerial specialist'];
 const role=seed>>>30;
 const spread=Math.min(14,rating-1,200-rating);
 const offsets=[[3,0,-1,-2],[0,2,1,-3],[-2,-1,0,3],[-1,-2,3,0]][role];
 const values=offsets.map(v=>rating+Math.trunc(spread*v/3));
 values[offsets.indexOf(0)]+=4*rating-values.reduce((a,b)=>a+b);
 const [shooting,positioning,mechanics,defense]=values;
 const v={name:p.name,rating,role:roles[role],shooting,positioning,mechanics,defense,
 goal:1+(shooting-rating)*.018+(mechanics-rating)*.007,
 assist:1+(positioning-rating)*.018+(mechanics-rating)*.007,
 save:1+(defense-rating)*.018+(positioning-rating)*.007,
 shot:1+(shooting-rating)*.012};
 memo47.set(p,v);return v;
}
function power(s,players,elo){
 const scores=new Map(elo.map(x=>[String(x.id),x]));
 const list=[];
 for(const t of s.teams){
  const ids=[...new Set([...(t.lineup||[]),...(t.playerIds||[])])];
  const roster=ids.map(id=>players.get(String(id))).filter(p=>p&&!p.retired&&Number.isFinite(p.rating)).slice(0,3);
  if(roster.length!==3)continue;
  const avg=roster.reduce((a,p)=>a+p.rating,0)/3;
  const row=scores.get(String(t.id)),form=row?.t.form||'';
  const recent=[...form].reduce((a,c)=>a+(c==='W'?1:-1),0);
  const pts=row?.points??1000;
  list.push({id:t.id,avg,pts,form,total:avg+(pts-1000)/10+recent*.7});
 }
 return list.sort((a,b)=>b.total-a.total||b.avg-a.avg||a.id-b.id);
}
module.exports={profile,power};

// Career identity is learned from completed 3v3 series only.
Object.assign(module.exports,(()=>{
 const keys=['shooting','positioning','mechanics','defense','playmaking','speed','consistency','composure','aggression','teamwork'];
 const cap=(x,a,b)=>Math.max(a,Math.min(x,b));
 const labels=['Slumping','Poor','Normal','Good','Exceptional'];
 function hash(x){let h=2166136261;for(const c of String(x))h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^(h>>>16),0x7feb352d);return (h^(h>>>15))>>>0}
 const cache=new WeakMap();
 function traits(p){
  const before=cache.get(p);
  if(before&&before.name===p.name&&before.rating===p.rating&&before.age===p.age&&before.rev===p.cr48?.rev)return before;
  const base=profile(p),a={...base},r=a.rating,d=p.cr48||{},age=cap((p.age||22)-25,0,12);
  for(const [i,k] of keys.entries()){
   const v=i<4?a[k]:r+(hash(k+p.name)%23)-11;
   const shift=({mechanics:-age,speed:-age,positioning:age,composure:age})[k]||0;
   a[k]=cap(v+shift+Math.floor(d.skills?.[k]||0),1,200);
  }
  a.goal=1+cap((a.shooting-r)*.018+(a.mechanics-r)*.007,-.4,.4);
  a.assist=1+cap((a.positioning+a.playmaking+a.teamwork-3*r)*.011,-.4,.4);
  a.save=1+cap((a.defense-r)*.018+(a.positioning-r)*.007,-.4,.4);
  a.shot=1+cap((a.shooting+a.aggression-2*r)*.01,-.35,.35);
  a.age=p.age;a.rev=d.rev;cache.set(p,a);return a;
 }
 function chemistry(s,id,ps){
  if(ps.length!==3)return 50;
  const t=s.depth4?.clubs?.[id],ids=ps.map(p=>p.id).sort((a,b)=>a-b).join(',');
  const run=t?.line===ids?t.run||0:0;
  const fit=new Set(ps.map(p=>profile(p).role)).size;
  const streak=(t?.form?.match(/W+$/)?.[0].length||0);
  const coordination=ps.reduce((n,p)=>n+traits(p).teamwork-p.rating,0)/6;
  return cap(Math.round(42+Math.min(36,run*3)+5*(fit-1)+streak*2+coordination-(t?.line&&t.line!==ids?10:0)),0,100);
 }
 function form(p){return cap(Math.round(p.cr48?.form||0),-2,2)}
 function pressure(f){
  const decider=[5,7].includes(f.bestOf)&&Math.min(f.homeWins,f.awayWins)===(f.bestOf-1)/2;
  return (decider?1:0)+(f.stage==='final'?1.5:(f.crElim||f.stage==='lower') ? 0.8 : 0)+(f.crLan ? 0.6 : 0);
 }
 function edge(p,chem,f,ot=false){
  const a=traits(p),d=p.cr48||{},r=a.rating;
  const stress=pressure(f)+(ot?1:0)+(f.crDanger?.includes(p.teamId)?0.8:0);
  const clutch=cap((a.composure-r)/10+(d.clutch||0)+(f.crLan?Math.min(1,(d.lan||0)/20)-.5:0),-2,2);
  const swing=((hash(p.name+'|'+f.id+'|'+(f.games?.length||0))%201)-100)/100;
  const stability=cap(1.1-(a.consistency-r)*.045,.3,1.8);
  return cap((chem-55)*.084+form(p)*1.25+(a.speed-r)*.06+stability*swing+stress*clutch,-8,8);
 }
 function rates(s,f,home,away,lookup,raw){
  if(f?.ctId==null||f.ctFormat&&f.ctFormat!=='3v3'||home.length!==3||away.length!==3)return raw;
  function side(ids,id){
   const ps=ids.map(i=>lookup(s,i));if(ps.some(p=>!Number.isFinite(p?.rating)))return [0,0];
   const c=chemistry(s,id,ps);
   return [false,true].map(ot=>ps.reduce((n,p)=>n+edge(p,c,f,ot),0)/3);
  }
  const h=side(home,f.homeId),a=side(away,f.awayId);
  const chemistryFactor=Math.exp((h[0]-a[0])*.016);
  const homeRate=raw.home*chemistryFactor,awayRate=raw.away/chemistryFactor;
  const total=homeRate+awayRate;
  // A small common scoring component keeps one-sided games capable of an upset.
  // Keep the pace of the series and the direction of the advantage.
  const share=homeRate/total*.97+.015;
  return {...raw,home:total*share,away:total*(1-share),
   share:cap((raw.share+(h[1]-a[1])*.009)*.97+.015,.02,.98)};
 }
 function canTrain(s,p){
  return s.mode==='player'?p.id===s.userPlayerId:s.userTeamId!=null&&s.userTeamId>=0&&p.teamId===s.userTeamId;
 }
 function train(s,req){
  const p=s.players.find(x=>x.id===Number(req.id));
  if(!p||p.retired||!keys.includes(req.key)||!canTrain(s,p))return {ok:false,error:'Choose a player you manage.'};
  (p.cr48??={}).focus=req.key;return {ok:true};
 }
 function learn(s,e,f,get){
  if(f.crLearned||!f.played||!f.games?.length||e.format&&e.format!=='3v3'||f.homeWins===f.awayWins)return;
  f.crLearned=true;
  const lan=['t5','t20','t42'].includes(e.defId);
  for(const home of [true,false]){
   const id=home?f.homeId:f.awayId,won=(f.homeWins>f.awayWins)===home;
   const counts=new Map();
   for(const [i,g] of f.games.entries()){
    const lines=(home?g.homeLines:g.awayLines)||[];
    const avg=lines.reduce((n,l)=>n+(+l.points||0),0)/(lines.length||1);
    for(const l of lines){
     const n=counts.get(l.id)||{gp:0,relative:0,close:0};
     n.gp++;n.relative+=cap(((+l.points||0)-avg)/150,-1,1);
     if((g.overtime||i+1===f.bestOf)&&g.homeGoals!==g.awayGoals)n.close+=(g.homeGoals>g.awayGoals)===home?1:-1;
     counts.set(l.id,n);
    }
   }
   for(const [pid,x] of counts){
    const p=get(s,pid);if(!p||p.retired||!Number.isFinite(p.rating))continue;
    const d=p.cr48??={},season=s.season||1;
    d.rev=(d.rev||0)+1;d.peak=Math.max(d.peak||0,p.rating);
    d.form=cap((d.form||0)*.68+(won ? 0.53 : -0.53)+.6*x.relative/x.gp,-2,2);
    d.clutch=cap((d.clutch||0)*.94+x.close*.09,-.55,.55);
    if(lan)d.lan=(d.lan||0)+x.gp;
    const history=d.history??=[];
    const ix=history.findIndex(row=>row[0]===e.id&&row[2]===id);
    if(ix<0)history.unshift([e.id,e.name,id,0,0,s.currentDate]);
    else if(ix>0)history.unshift(history.splice(ix,1)[0]);
    history.length=Math.min(12,history.length);history[0][3]+=x.gp;history[0][4]+=+won;
    if(d.season!==season){d.season=season;d.wins=0;d.series=0;d.breakout=false;d.review=false}
    d.wins+=+won;d.series++;
    const focus=d.focus??=keys[hash(p.name)%10],skills=d.skills??={};
    const pace=(.8+(hash('pace'+p.name)%41)/100)*(p.age<21?1.35:p.age>=26 ? 0.65 : 1);
    skills[focus]=Math.min(12,(skills[focus]||0)+.16*x.gp*pace);
    if(!d.breakout&&d.wins>=6&&d.form>=1&&p.age<=23){
     d.breakout=true;skills[focus]=Math.min(12,skills[focus]+2);
     if(Number.isFinite(p.potential))p.potential=Math.min(200,Math.max(p.rating,p.potential+2));
    }
    if(!d.review&&d.series>=12){
     d.review=true;
     if(Number.isFinite(p.potential))p.potential=cap(p.potential+(d.wins>=9?1:d.wins<=3?-1:0),p.rating,200);
    }
   }
  }
 }
 return {keys,canTrain,traits,form,labels,chemistry,pressure,edge,learn,rates,train,hash};
})());
