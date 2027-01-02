'use strict';
const fs=require('node:fs'),path=require('node:path');
const {create}=require('../cast/model');
const colors=[0x29c6ac,0xef602b], black=0x0b121e,white=0xffffff;
function match(s,f,spec){
 const e=f.ctId!=null?s.customTournaments?.events?.find(e=>e.id===f.ctId):s.events?.find(e=>e.id===f.eventId);
 const home=spec.left.name===s.teams?.find(t=>t.id===f.awayId)?.name?f.awayId:f.homeId;
 const ids=[home,home===f.homeId?f.awayId:f.homeId];
 const names=new Map((s.players||[]).map(p=>[p.id,p.name]));
 // Older opening LAN saves can predate stored regional seed labels.
 const opening=e?.startDate==='2026-12-09'&&/^(?:Club )?Kick[ -]?Off(?: LAN)?$/i.test(e.name);
 const initial=opening?Object.fromEntries(require('../engine/kickoff-lan-draw').slots.filter(x=>x[1]).map(([seed,name])=>[name,seed])):{};
 const clubs=[spec.left,spec.right].map((t,i)=>{
  const id=ids[i],team=s.teams?.find(c=>c.id===id);
  return {name:t.name,abbr:t.abbrev,seed:e?.regionalSeeds?.[id]||initial[t.name],players:[...(team?.playerIds||[]),...(team?.lineup||[]),...(f.sq?.[id===f.homeId?'home':'away']||[])].map(id=>names.get(id)).filter(Boolean)};
 });
 const title=spec.header.join(' | ');
<<<<<<< HEAD
 const st=e?.stages?.[f.ctStage];
 const slot=st?.slots?.find(m=>m.fixtureId===f.id);
 const comparison=slot?.preMatch?.map(row=>[row[0],row[2]]);
 if(comparison&&home!==f.homeId)comparison.reverse();
 const situation=slot?.stage==='final'?'Winner takes the title':slot?.stage==='lower'?'Lower bracket · loser eliminated':
  st?.type==='swiss'?'Swiss · '+(st.wins||3)+' wins to advance':'';
 const seriesStats=Object.create(null);
 for(const game of f.games||[])for(const line of [...(game.homeLines||[]),...(game.awayLines||[])]){
  const name=names.get(line.id);
  if(!name)continue;
  const row=seriesStats[name]??=[0,0,0];
  row[0]+=Number(line.points)||0;row[1]+=Number(line.goals)||0;row[2]+=Number(line.saves)||0;
 }
 return {comparison,situation,seriesStats,id:f.id,fixture:[f.id,f.homeId,f.awayId,String(f.date||'')],leftHome:home===f.homeId,title,rlcs:/^CLUB (KICK-OFF|LEAGUE|FINALE)\b/i.test(title),clubs,bo:spec.bestOf,wins:[spec.left.wins||0,spec.right.wins||0]};
}
function layout(f,report=()=>{}){
 let overtime=null,completed=false,previous=f.previous,game=f.wins[0]+f.wins[1]+1;
 let recap=null,liveLeaders=[];
 const totals=new Map(Object.entries(f.seriesStats||{}).map(([name,value])=>[name,value.slice()]));
=======
 return {id:f.id,fixture:[f.id,f.homeId,f.awayId,String(f.date||'')],leftHome:home===f.homeId,title,rlcs:/^CLUB (KICK-OFF|LEAGUE|FINALE)\b/i.test(title),clubs,bo:spec.bestOf,wins:[spec.left.wins||0,spec.right.wins||0]};
}
function layout(f,report=()=>{}){
 let overtime=null,completed=false,previous=f.previous,game=f.wins[0]+f.wins[1]+1;
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 const time=x=>Math.floor(x/60)+':'+String(x%60).padStart(2,'0');
 const tick=create(f),alerts=new Map(),boost=new Map();
 let t=0,start=0,to=0,from=0,state,locked=false,goal=false;
 const clean=x=>String(x??'').toUpperCase().replace(/[\x00-\x1f]/g,' ').slice(0,100);
 let first=null,focus=null,focusAt=0,replayAt=0;
 const ease=v=>1-(1-Math.max(0,Math.min(1,v)))**3;
 const sides=[[],[]];
 function step(now){
  const u=Math.min(1,Math.max(0,(now-start)/(to?240:380)));
  return from+(to-from)*u*u*(3-2*u);
 }
 function update(ev,d={},now=Date.now()){
  if(completed){
   const fresh=ev==='UpdateState'&&d.Game?.Teams?.length===2&&d.Game.Teams.every(x=>x.Score===0)&&!d.Game.bReplay&&!d.Game.bMatchEnded&&!d.Game.bHasWinner&&(d.Game.bCountdown===true||d.Game.TimeSeconds>0);
   if(!fresh&&ev!=='MatchDestroyed')return;
<<<<<<< HEAD
   if(fresh){recap=null;tick('CountdownBegin',{},now);first=now;completed=false;game++;overtime=null;alerts.clear();boost.clear();state=null;focus=null;to=from=0}
  }
  if(ev==='MatchDestroyed'){recap=null;locked=false;alerts.clear();boost.clear();first=null;focus=null;sides[0]=[];sides[1]=[];goal=false}
=======
   if(fresh){tick('CountdownBegin',{},now);first=now;completed=false;game++;overtime=null;alerts.clear();boost.clear();state=null;focus=null;to=from=0}
  }
  if(ev==='MatchDestroyed'){locked=false;alerts.clear();boost.clear();first=null;focus=null;sides[0]=[];sides[1]=[];goal=false}
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  if(ev==='UpdateState'){
   const ps=d.Players||[],teams=d.Game?.Teams||[];
   if(!Array.isArray(ps)||!Array.isArray(teams)||teams.length!==2||teams.some(x=>!x)||ps.some(x=>!x))return;
   const hit=f.clubs.map(c=>ps.some(p=>c.players.some(x=>clean(x)===clean(p.Name)))||teams.some(p=>p.Name&&[c.name,c.abbr].some(x=>clean(x)===clean(p.Name))));
   if(!locked&&!hit.every(Boolean))return;
   if(locked&&ps.length>=4&&!hit.some(Boolean)){locked=false;return}
   if(!locked)first=now;
   locked=true;t=now;
  }
  if(!locked)return;
  const prev=state;
  state=tick(ev,d,now);
  if(!state)return;
  if(state.ot&&Number.isFinite(state.clock)&&!state.replay)overtime=Math.max(overtime??0,Math.floor(Math.abs(state.clock)));
  if(ev==='UpdateState'&&(d.Game?.bMatchEnded===true||d.Game?.bHasWinner===true)){update('MatchEnded',{WinnerTeamNum:d.Game.WinnerTeamNum},now);return}
<<<<<<< HEAD
  if(ev==='UpdateState'&&!state.replay){
   liveLeaders=state.players.filter(p=>p.Name&&Number.isFinite(p.Score)).map(p=>{
    const past=totals.get(p.Name)||[0,0,0];
    return {name:p.Name,team:p.TeamNum,points:past[0]+p.Score,goals:past[1]+(Number(p.Goals)||0),saves:past[2]+(Number(p.Saves)||0)};
   }).sort((a,b)=>b.points-a.points||b.goals-a.goals||a.name.localeCompare(b.name));
  }
  if(ev==='MatchEnded'){
   completed=true;alerts.clear();boost.clear();
   for(const p of liveLeaders)totals.set(p.name,[p.points,p.goals,p.saves]);
   if(Math.max(...state.wins)>=Math.ceil(f.bo/2)){
    const won=Number(state.wins[1]>state.wins[0]);
    recap={at:now,champion:state.clubs[won].name,score:[state.wins[won],state.wins[1-won]].join('–'),leaders:liveLeaders.slice(0,3)};
   }
=======
  if(ev==='MatchEnded'){
   completed=true;alerts.clear();boost.clear();
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   const goals=state.goals.slice();
   let winner=[0,1].includes(d.WinnerTeamNum)?d.WinnerTeamNum:null;
   if(winner===null&&goals.every(Number.isInteger)&&goals[0]!==goals[1])winner=Number(goals[1]>goals[0]);
   if(winner!==null){
    if(goals[0]===goals[1]&&state.scorer?.team===winner&&goals.every(Number.isInteger))goals[winner]++;
    const flip=Boolean(state.swapped)!==(f.leftHome===false);
    previous={game,fixture:f.fixture,score:flip?goals.reverse():goals,winner:winner^Number(flip),ot:overtime};
    report(previous);
   }
   return;
  }
  if(state.target!==focus){focus=state.target;focusAt=now}
  if(state.replay&&!prev?.replay)replayAt=now;
  for(let i=0;i<2;i++){
   const ps=state.players.filter(p=>p.TeamNum===i&&p.Name);
   const names=ps.map(p=>p.Name);
   sides[i]=[...new Set([...sides[i].filter(x=>names.includes(x)),...names])].slice(0,3);
  }
  if(ev==='GoalScored'||(ev==='UpdateState'&&state.goals.some((g,i)=>prev?.goals[i]!=null&&g>prev.goals[i])))goal=true;
  if(['RoundStarted','CountdownBegin','GoalReplayEnd'].includes(ev)||state.replay||state.finished||(!state.expanded&&prev?.clock!==state.clock))goal=false;
  for(const a of state.notices){
   const old=alerts.get(a.name);
   if(old?.kind==='EPIC SAVE'&&a.kind==='SAVE'&&old.end>now)continue;
   alerts.set(a.name,{...a,at:now,end:now+2100});
   if(a.kind==='DEMO'&&a.other)alerts.set(a.other,{...a,at:now,name:a.other,other:a.name,end:now+2100});
  }
  const next=Number(state.expanded||goal);
  if(next!==to){from=step(now);start=now;to=next}
 }
 function frame(now=Date.now()){
<<<<<<< HEAD
  if(completed&&recap){
   const elapsed=now-recap.at;
   if(elapsed>=5600)return [];
   const y=808+60*(1-ease(elapsed/480)),alpha=255*ease((5600-elapsed)/350);
   const accent=/GRAND FINAL/i.test(f.title)?0xffc777:0x29c6ac;
   const rows=[[579,y,762,194,black,Math.min(alpha,238),''],[579,y,762,4,accent,alpha,''],
    [600,y+15,720,32,white,alpha,clean(recap.champion+'  '+recap.score)],
    [602,y+56,716,15,accent,alpha,(/GRAND FINAL/i.test(f.title)?'TOURNAMENT WINNER':'SERIES RESULT')]];
   for(const [i,p] of recap.leaders.entries())rows.push([602,y+85+i*30,716,23,white,alpha,
    clean((i?'':'MVP  ·  ')+p.name+'     '+p.points+' PTS   /   '+p.goals+' GOALS   /   '+p.saves+' SAVES')]);
   return rows;
  }
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  if(completed||state?.finished||!locked||!state?.live||now-t>1400)return [];
  const s=state,k=step(now),out=[];
  const box=(x,y,w,h,c=black,a=255)=>{if(w>0&&h>0&&a>0)out.push([x,y,w,h,c,a,''])};
  const text=(x,y,w,h,v,a=255,c=white)=>{if(v!=null&&a>0&&w>0)out.push([x,y,w,h,c,a,clean(v)])};
  const photo=(x,y,w,h,name)=>{const key=clean(name).replace(/[^A-Z0-9_-]/g,'').slice(0,40);if(key)out.push([x,y,w,h,white,255,'\x01'+key])};
  const extras=new Set();
  function skin(x,y,w,h,key,optional=false){
   photo(x,y,w,h,'CT49'+key);
   if(optional)extras.add(out.at(-1));
  }
  // Native Beta.38 board is 453 x 130 centred on the top edge at 1080p.
  if(k>0){
   const wing=239*k;
   box(734-wing,0,452+wing*2,30);
   // The career plugin draws its compact plate last. Keep extended content
   // entirely outside x=734..1186 even when the draw order changes.
   const heading=f.title;
   text(760,5,400,19,heading);
   text(761,5,400,19,heading,130);extras.add(out.at(-1));
   if(f.rlcs&&wing>124&&!/^RLCS *[|]/i.test(heading)){
     text(648,5,82,19,'RLCS |',255*k);
   }
   for(let i=0;i<2;i++){
    const c=s.clubs[i],x=i?1186:734-wing;
    box(x,30,wing,78,colors[i]);
    if(k>.99)skin(x,30,239,78,"WING"+i);
    text(x+5,54,wing-10,28,c.name,255*k);
    if(c.seed&&wing>104){
     const sx=i?1190:654;
     box(sx,108,76,22,black,k*255);
     text(sx+2,110,72,17,c.seed,255*k);
    }
    const edge=i?1170+wing:750-wing;
    text(edge-12,5,24,18,'II',255,colors[i]);
   }
  }
  const portrait=(x,y,n)=>{
   const key=clean(n).replace(/[^A-Z0-9_-]/g,'').replace(/^GHAAZI$/,'GHAAZI511');
   if(['ATOW','VATIRA','ZEN','GHAAZI511','NWPO','TRK511'].includes(key))skin(x,y,306,172,'P'+key,true);
   photo(x,y,306,172,n);
  };
  // Fit each live total inside its own 75 x 78 score tile.
  for(let i=0;i<2;i++){
   const score=s.goals[i],x=i?1035:810;
   if(!Number.isInteger(score)||score<0)continue;
   const h=score<10?60:score<100?50:38;
   box(x,30,75,78,colors[i]);
   text(x+3,72-h/2,69,h,score);
  }
  if(Number.isFinite(s.clock)){
   box(885,30,150,78,s.ot?0x380714:0xffffff);
   text(893,45,134,52,(s.ot?'+':'')+time(Math.floor(Math.abs(s.clock))),255,s.ot?0xff4256:0x090c13);
  }
  if(s.ot){
   box(885,30,150,4,0xe71934);box(885,104,150,4,0xe71934);
   box(854,130,212,27,0xca1028);text(859,133,202,20,'OVERTIME');
  }
  if(previous&&previous.game===game-1&&now-first<4200&&!s.replay&&!s.ot){
   const flip=Number(Boolean(s.swapped)!==(f.leftHome===false)),v=previous.score;
   const result=v.every(Number.isInteger)&&v[0]!==v[1]?v[flip]+' - '+v[1-flip]:'WIN';
   const col=colors[previous.winner^flip];
   box(734,130,452,38,black);box(734,165,452,3,col);
   text(741,137,438,21,'GAME '+previous.game+'    '+result+(previous.ot==null?'':'    OT +'+time(previous.ot)));
  }
  if(f.bo>=3&&f.bo<=9){
   const stride=770/f.bo;
   for(let i=0;i<f.bo;i++){
    const side=i<s.wins[0]?0:i>=f.bo-s.wins[1]?1:null;
    if(side!=null)box(734+(210+i*stride)*452/1170,113,(stride-20)*452/1170,10,colors[side]);
   }
  }
  for(let i=0;i<2;i++){
   const ps=sides[i].map(n=>s.players.find(p=>p.TeamNum===i&&p.Name===n)).filter(Boolean);
   const col=colors[i],base=i?1614:0;
   ps.forEach((p,j)=>{
    const u=ease((now-first-55*j)/340);
    const x=base+(i?1:-1)*306*(1-u),y=16+j*45;
    const a=alerts.get(p.Name),active=a&&a.end>now;
    const b=Math.max(0,Math.min(100,Math.round(Number(p.Boost)||0)));
    const prev=boost.get(p.Name);
    const smooth=prev?prev.value+(b-prev.value)*(1-Math.exp(-Math.max(0,now-prev.time)/55)):b;
    boost.set(p.Name,{value:smooth,time:now});
    const selected=p.Name===s.target&&!s.replay;
    const demo=active&&a.kind==='DEMO'&&a.other;
    const life=active?ease(Math.min((now-a.at)/180,(a.end-now)/240)):0;
    if(demo&&life>.05&&!s.replay){
     const w=306+78*life,dx=x+(i?306-w:0);
     box(dx,y,w,44,black);
     skin(dx,y,w,44,'BURST'+i);
     text(dx+5,y+10,w*.41,22,a.other);
     text(dx+w*.56,y+10,w*.41,22,a.name);
    }else{
    const bar=(w,dy,h,color,alpha=255)=>box(x+(i?306-w:0),y+dy,w,h,color,alpha);
    box(x,y,306,37,black,232);
    skin(x,y,306,37,"ROW"+i+0,true);
    const wipe=s.replay?0:active?ease(Math.min((now-a.at)/215,(a.end-now)/300)):selected?ease((now-focusAt)/230):0;
    if(wipe>0){
     bar(wipe*306,0,37,col,active?240:224);
     if(wipe>.96)skin(x,y,306,37,"ROW"+i+1,true);
     box(x+(i?306-304*wipe:304*wipe),y,2,37,white,195*(1-wipe));
    }
    if(wipe>.96){
     const phase=((now-(active?a.at:focusAt))%2450)/820;
     if(phase<1){box(x+(i?292-280*phase:280*phase),y,14,28,white,38);extras.add(out.at(-1))}
    }
    if(active&&wipe>.42){
      const iw=Math.min(178,Math.max(58,p.Name.length*14));
      text(x+(i?292-iw:14),y+2,iw,23,p.Name);
      skin(x+(i?6:267),y+1,33,33,a.kind==='EPIC SAVE'?'EPIC':a.kind==='ASSIST'?'ASSIST':a.kind==='GOAL'?'GOAL':a.kind==='SAVE'?'SAVE':'SHOT');
      if(now-a.at<420)text(x+(i?42:197),y+7,67,13,a.kind);
    }else{
     const nw=Math.min(211,Math.max(48,p.Name.length*14));
     text(x+(i?294-nw:12),y+3,nw,23,p.Name);text(x+(i?6:246),y+3,54,21,Number.isFinite(p.Boost)?b:'-');
    }
    box(x+13,y+29,280,4,0x3c495c);
    box(x+13+(i?280-2.8*smooth:0),y+29,smooth*2.8,4,selected||active?white:col);
    if(smooth>1){
     const tip=x+13+(i?280-2.8*smooth:2.8*smooth-3);
     box(tip,y+28,2,6,white);extras.add(out.at(-1));
    }
    }
    if(k>0){
     const u=base+(i?1:-1)*306*(1-k),v=242+j*183;
     box(u,v,306,176,black,235);skin(u,v,306,176,"CARD"+i,true);
     text(u+12,v+38,282,52,p.Name.slice(0,2),255,white);extras.add(out.at(-1));

     text(u+14,v+116,278,22,p.Name);
     text(u+14,v+147,278,14,(p.Goals||0)+' GOALS    '+(p.Saves||0)+' SAVES');extras.add(out.at(-1));
     portrait(u,v+2,p.Name);
    }
   });
  }
  const sponsor=ease((now-first-140)/380);
  box(0,160,306*sponsor,76);box(298*sponsor,160,8,76,colors[0]);
  if(sponsor>.95){
   skin(0,160,306,76,'BADGE');
   text(11,172,278,15,'C I R C U I T     /     2 0 2 7',255,0x6adfff);
   text(10,193,280,26,'GAME '+(game)+'   /   BO'+f.bo);
   box(((now-first)%9000)/9000*300,233,6,3,white);extras.add(out.at(-1));
  }
  if(sponsor>.95&&f.rlcs)skin(2,162,294,72,'BRAND'+(Math.floor((now-first)/9000)%3),true);
  if(sponsor>.95)photo(4,162,290,72,'sponsor'+(1+Math.floor(now/9000)%2));
<<<<<<< HEAD
  if(!s.replay&&f.comparison&&game===1&&now-first<6500){
   const slide=1-ease((now-first)/410),y=198+40*slide;
   const [blue,orange]=s.swapped?f.comparison.slice().reverse():f.comparison;
   box(647,y,626,48,black,229);
   text(653,y+4,290,18,blue[0]+' OVR  /  '+blue[1]+' SERIES');
   text(978,y+4,290,18,orange[0]+' OVR  /  '+orange[1]+' SERIES');
   if(f.situation)text(654,y+28,612,14,f.situation,230,0x6adfff);
  }else if(!s.replay&&k>.92&&liveLeaders[0]?.points>0){
   const leader=liveLeaders[0];
   box(741,165,438,27,black,214);
   text(753,169,414,18,'SERIES MVP RACE · '+leader.name+' · '+leader.points+' PTS',255);
  }
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  const a=s.scorer;
  if(s.replay){
   const col=colors[a?.team]??black;
   const slide=1-ease((now-replayAt)/280);
   box(0,1030+slide*49,1920,50,col,163);
   skin(0,952+slide*127,1920,128,'END'+(a?.team===1?1:0));
   for(const x of [44,1656])text(x,1008+slide*64,220,25,'REPLAY',255*(1-slide),0xff6774);
   text(375,1040+slide*32,1170,26,[a?.name,Number.isFinite(a?.speed)?Math.round(a.speed)+' KPH':'',a?.assist?'ASSIST  '+a.assist:''].filter(Boolean).join('     |     ')||'REPLAY');
  }else{
   const p=s.players.find(p=>p.Name===s.target);
   if(p){
    if(k===0)portrait(0,856,p.Name);
    const reveal=ease((now-focusAt)/220);
    box(0,1028,306,52,colors[p.TeamNum]||black);skin(0,1028,306,52,"TAG"+p.TeamNum);text(22,1034,262,26,p.Name,255*reveal);
    box(16,1067,274,5,black,115);box(16,1067,2.74*(boost.get(p.Name)?.value||0),5,white);
    box(306,1075,780*reveal,5,colors[p.TeamNum]||white);
    box(306,1028,780,47);
    skin(306,1028,780,47,'STATS');
    [p.Goals,p.Shots,p.Assists,p.Saves,p.Demolitions??p.Demos].forEach((v,j)=>{
     text(318+j*156,1037,44,28,v??0,255*reveal);
     text(362+j*156,1043,92,16,['GOALS','SHOTS','ASSISTS','SAVES','DEMOS'][j],255*reveal,0xc4d9ef);
    });
   }
  }
  // Preserve all essential labels and only shed decorative passes on busy frames.
  let excess=out.length-128;
  if(excess>0)for(let j=out.length-1;j>=0&&excess>0;j--)if(extras.has(out[j])){out.splice(j,1);excess--}
  return out;
 }
 return {update,frame};
}
// The installed CanvasWrapper offers one upright face. Give the roster
// priority over secondary labels when allocating the extra strokes.
function ink(rows){
 const spare=Math.max(0,128-rows.length),heavy=new Set();
 const candidates=rows.filter(([x,y,w,h,c,a,t])=>t&&t.charCodeAt(0)!==1&&y>=16&&
    !(y<110&&x>=810&&x<1110)&&h<50&&x+1<=2230);
 const priority=r=>r[1]<160&&r[2]>85?0:r[3]>=20?1:2;
 for(const r of candidates.sort((a,b)=>priority(a)-priority(b)).slice(0,spare))heavy.add(r);
 const out=[];
 for(const r of rows){
   out.push(r);
   if(heavy.has(r)){
    const [x,y,w,h,c,a,t]=r;
    out.push([x+1,y,w,h,c,a*(h>=20 ? .57 : .40),t]);
   }
 }
 return out;
}
function encode(rows){
 rows=ink(rows).slice(0,128);
 const buf=Buffer.alloc(16384);buf.write('RC46');let offset=4;
 for(const [x,y,w,h,c,a,label] of rows){
  if(![x,y,w,h,c,a].every(Number.isFinite))continue;
  const data=Buffer.from(String(label??""));if(data.length>400||offset+14+data.length>buf.length)continue;
  for(const v of [x,y,w,h]){buf.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(v))),offset);offset+=2}
  buf.writeUInt32LE((c&0xffffff)+Math.max(0,Math.min(255,Math.round(a)))*16777216,offset);offset+=4;
  buf.writeUInt16LE(data.length,offset);offset+=2;data.copy(buf,offset);offset+=data.length;
 }
 return buf.subarray(0,offset);
}
module.exports={match,layout,encode};
