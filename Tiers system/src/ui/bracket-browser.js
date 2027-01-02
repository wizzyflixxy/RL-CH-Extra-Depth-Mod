// Kickoff bracket explorer. All navigation is renderer-local, keyed by event and stage.
(function(){
'use strict';
if(typeof customElements==='undefined'||customElements.get('ko-bracket'))return;
'use strict';
function circuitRound(st,m){
 if(!m||!st)return '';
 const all=st.slots||[],r=m.r,side=m.side==='lower'?'Lower':'Upper';
 if(m.stage==='final')return 'Grand Final';
 if(st.type==='hybrid')return r===0?(side==='Upper'?'UB Quarterfinals':'LB Round 1'):r===1?'LB Quarterfinals':'Semifinals';
 if(st.type==='gsl'){
  const refs=[m.a,m.b].filter(q=>q&&(q.from!=null||q.w!=null||q.l!=null));
  const n=refs.filter(q=>q.take==='loser'||q.l!=null).length;
  return (st.groups?.[m.group]?.length===8?['UB Quarterfinals','UB Semifinal','LB Quarterfinals','LB Semifinal']:['Opening','Winners','Elimination','Decider'])[!refs.length?0:n===2?2:n===1?3:1];
 }
 if(st.type==='swiss')return 'Swiss Round '+(r+1);
 if(st.type==='double'){
  const rounds=[...new Set(all.filter(x=>x.side===m.side&&x.stage!=='final').map(x=>x.r))].sort((a,b)=>a-b);
  const i=rounds.indexOf(r),left=rounds.length-i;
  if(all.some(x=>x.stage==='final')&&left<=3)return left===3?side[0]+'B Quarterfinals':left===2?side[0]+'B Semifinal':side+' Final';
  return side[0]+'B Round '+(st.openDays?(side==='Upper'?Math.floor((r+4)/3):r-Math.floor((r+1)/3)):i+1);
 }
 if(st.type==='single'&&all.some(x=>x.stage==='final')){
  const d=Math.max(...all.map(x=>x.r))-r;
  return d===1?'Semifinals':d===2?'Quarterfinals':'Round of '+2**(d+1);
 }
 return 'Round '+(r+1);
}

window.__circuitRound=circuitRound;
const memory=new Map();
const escape=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const norm=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
const W=268,H=144,X=324,Y=174;
// Display-only, current roster projections. Rebuild when the view is rendered.
function projections(c,format='3v3'){
 const n=format==='1v1'?1:format==='2v2'?2:3;
 const teams=new Map((c.teams||[]).map(t=>[t.id,t])),players=new Map((c.players||[]).map(p=>[p.id,p])),cache=new Map();
 function roster(id){
   if(cache.has(id))return cache.get(id);
   const t=teams.get(id);
   if(!t)return null;
   const pool=new Set(t.playerIds||[]);
   const fit=[...pool].map(x=>players.get(x)).filter(p=>p&&!p.retired&&!p.absence&&Number.isFinite(p.rating)&&p.rating>0&&(p.teamId==null||p.teamId===id));
   const saved=n===3?t.lineup:id===c.userTeamId?c.uxClub?.lineups?.[format]:[];
   const priority=new Map((Array.isArray(saved)?saved:[]).slice(0,n).map((x,i)=>[x,i]));
   const selected=fit.sort((a,b)=>(priority.get(a.id)??n)-(priority.get(b.id)??n)||b.rating-a.rating).slice(0,n);
   const r=selected.length===n?{selected,avg:selected.reduce((sum,p)=>sum+p.rating,0)/n}:null;
   cache.set(id,r);return r;
 }
 function pair(a,b,bo){
   const sides=[roster(a),roster(b)];
   const result=sides.map(r=>({ovr:r?r.avg.toFixed(1):'—',game:'—',series:'—',players:r?.selected||[]}));
   if(!sides.every(Boolean)||a===b)return result;
   // A 20-point average rating gap gives 10:1 single-game odds.
   const p=1/(1+10**((sides[1].avg-sides[0].avg)/20));
   function share(k,v){
     const x=Math.min(999,Math.max(1,Math.round(v*1000)));
     [x,1000-x].forEach((value,i)=>result[i][k]=(value/10)+'%');
   }
   share('game',p);
   const count=Number(bo);
   if(Number.isInteger(count)&&count>0&&count<=99&&count%2===1){
     const target=(count+1)/2;
     let term=p**target,total=term;
     for(let k=1;k<target;k++){term*=(target+k-1)/k*(1-p);total+=term;}
     share('series',total);
   }
   return result;
 }
 return {roster,pair};
}
window.__koProjections=projections;
const stageLabel={swiss:'Swiss',gsl:'GSL groups',hybrid:'Hybrid playoffs',groups:'League',double:'Double elimination',single:'Playoffs'};
const eventLabel=name=>/^Kick[ -]?Off$/i.test(name)?'Kick-Off LAN':/^Finals$/i.test(name)?'Club Finale':name;
function routes(c,e){
 const u=c.customTournaments||{},defs=u.defs||[],events=u.events||[];
 return defs.flatMap(d=>{
   const feeds=d.qualify||[],i=feeds.findIndex(x=>x.from===e.defId);
   if(i<0)return [];
   const prior=new Set(),lan=new Set();
   const finale=eventLabel(d.name)==='Club Finale';
   const league=/ - League$/i.test(e.name||'');
   const type=finale&&eventLabel(e.name)==='Kick-Off LAN'?'regional':'normal';
   let extra=false;
   let uncertain=false;
   for(const q of feeds.slice(0,i)){
     if(defs.find(x=>x.id===e.defId)?.resultExclusions?.some(r=>r.from===q.from&&!r.club&&r.upTo>=q.places))continue;
     const src=events.filter(t=>t.defId===q.from&&!t.skipped&&
       (t.k==null||e.k==null||t.k===e.k)).at(-1);
     if(!src||src.status!=='done'){
       const name=defs.find(x=>x.id===q.from)?.name||'';
       if(!(/ - League$/.test(name)&&/ - League$/.test(e.name||'')&&name!==e.name))uncertain=true;
       continue;
     }
     if(finale&&league&&eventLabel(src.name)==='Kick-Off LAN'){
       const id=src.championId??src.standings?.[0]?.teamId;
       const team=c.teams?.find(t=>t.id===id);
       const region=team?.region?.replace(/_b$/,'').toUpperCase();
       extra=id!=null&&(e.field?.includes(id)||e.standings?.some(x=>x.teamId===id)||e.stages?.[0]?.seeds?.includes(id)||e.name===region+' - League');
       continue;
     }
     let left=q.places;
     for(const x of src.standings||[]){
       if(!left)break;
       if(prior.has(x.teamId))continue;
       prior.add(x.teamId);left--;
       if(eventLabel(src.name)==='Kick-Off LAN')lan.add(x.teamId);
     }
   }
   return [{name:type==='regional'?'Club Finale · regional berth':eventLabel(d.name),places:feeds[i].places,prior,lan,uncertain,extra,type}];
 });
}
function routeStatus(rt,order,id,done){
 const i=order.indexOf(id);
 if(i<0)return null;
 if(rt.prior.has(id))return {kind:'in',text:rt.name+(rt.lan.has(id)?' · Kick-Off LAN':' · already in')};
 const above=order.slice(0,i),rank=above.filter(t=>!rt.prior.has(t)).length+1;
 if(rank<=rt.places+Number(rt.extra)){
   const bonus=rt.extra&&rank===rt.places+1;
   return {kind:done?(bonus?'bonus':'in'):'live',text:(done?'':'Projected · ')+rt.name+(bonus?' · LAN extra spot':'')};
 }
 return done&&!rt.uncertain?{kind:'out',text:'Missed '+rt.name}:null;
}
function chip(row){
 return row?'<span class="pass '+row.kind+'">'+escape(row.text)+'</span>':'';
}
const legend='<div class="key"><b>Qualification</b>'+chip({kind:'in',text:'Qualified'})+chip({kind:'bonus',text:'Extra spot · Kick-Off LAN'})+chip({kind:'out',text:'Eliminated'})+chip({kind:'live',text:'Undecided / projected'})+'</div>';
window.__koRoutes=(c,e)=>{
 const rr=routes(c,e),ids=(e.standings||[]).map(x=>x.teamId);
 return {legend:rr.length?legend:'',label:id=>rr.map(rt=>chip(routeStatus(rt,ids,id,true))).join('')};
};
function standings(c,e,s,data){
 const idx=e.stages.indexOf(s),cfg=e.plan?.[idx]||{},next=e.plan?.[idx+1],dest=next?stageLabel[next.type]||'Next stage':'';
 const feeds=dest?[]:routes(c,e);
 const done=!!s.order||e.status==='done'||idx<e.at;
 const records=window.__ctFormat.records(s),rows=new Map();
 const order=s.order||((e.status==='done'&&e.standings?.length)?e.standings.map(t=>t.teamId).filter(t=>s.seeds.includes(t)):window.__ctFormat.ranked(s,s.seeds));
 const through=new Set(order.slice(0,cfg.advance||1));
 const won=new Set(),out=new Set(),qualifiers=new Set(data.lanes.flatMap(l=>l.qualified||[]));
 if(s.type==='double'||s.type==='single'){
   for(const l of data.lanes){
     if(l.lane==='lower'&&cfg.advance===1)continue;
     for(const g of l.cols.at(-1).items)qualifiers.add(g);
   }
 }
 const losses=new Map();
 for(const g of data.games){
   if(g.winner==null)continue;
   const loser=g.winner===g.a?g.b:g.a;
   losses.set(loser,(losses.get(loser)||0)+1);
   if(qualifiers.has(g))won.add(g.winner);
   if(s.type==='single'||(s.type==='double'&&(g.s.side==='lower'||g.s.stage==='final'))||(s.type==='gsl'&&losses.get(loser)>=2))out.add(loser);
 }
 // The hybrid has two upper quarterfinals, two lower openers, two lower
 // quarterfinals, two semifinals and the final. Seed breaks tied exits.
 const bounds=new Map();
 if(s.type==='hybrid'&&s.seeds.length===8){
   const buckets=[[0,7,8],[1,5,6],[2,3,4],[3,2,2]];
   for(const [round,lo,hi] of buckets){
     const ms=data.games.filter(g=>g.s.r===round&&(round!==0||g.s.side==='lower'));
     const eliminated=ms.filter(g=>g.winner!=null).map(g=>g.a===g.winner?g.b:g.a).sort((a,b)=>s.seeds.indexOf(a)-s.seeds.indexOf(b));
     eliminated.forEach((id,j)=>bounds.set(id,[lo+j,hi-eliminated.length+1+j]));
     for(const g of ms)if(g.winner!=null)bounds.set(g.winner,[1,lo-1]);
   }
   for(const g of data.games)if(g.s.r===0&&g.s.side==='upper'&&g.winner!=null&&!bounds.has(g.winner))bounds.set(g.winner,[1,4]);
 }
 for(const id of s.seeds){
   let result=[];
   if(dest){
     let pass=done?through.has(id):won.has(id),fail=done?!pass:out.has(id);
     if(!done&&s.type==='swiss'){
       pass=records[id].w>=s.wins;fail=records[id].l>=s.wins;
     }
     if(pass||fail)result=[{kind:pass?'in':'out',text:pass?dest:'Eliminated'}];
   }else if(feeds.length){
     for(const rt of feeds){
       let r=null;
       if(done)r=routeStatus(rt,order,id,true);
       else if(s.type==='groups'){
         r=routeStatus(rt,order,id,false);
         const remaining=t=>s.seeds.length-1-records[t].w-records[t].l;
         const rivals=s.seeds.filter(t=>t!==id&&!rt.prior.has(t));
         const cut=rt.places+Number(rt.extra);
         if(rt.prior.has(id)||rivals.filter(t=>records[t].w+remaining(t)>=records[id].w).length<cut){
           if(r?.kind==='live'&&order.indexOf(id)<rt.places&&s.seeds.filter(t=>t!==id&&records[t].w+remaining(t)>=records[id].w).length<rt.places)r={kind:'in',text:rt.name};
           else if(!rt.prior.has(id)&&s.seeds.filter(t=>t!==id&&records[t].w>records[id].w+remaining(id)).length>=rt.places&&rt.extra)r={kind:'bonus',text:rt.name+' · LAN extra spot'};
           else if(!rt.prior.has(id))r={kind:'in',text:rt.name+' · clinched'};
         }else if(!rt.uncertain&&rivals.filter(t=>records[t].w>records[id].w+remaining(id)).length>=cut)r={kind:'out',text:'Missed '+rt.name};
       }else{
         const range=bounds.get(id);
         if(won.has(id)||range?.[1]<=rt.places)r={kind:'in',text:rt.name};
         else if((range?.[0]>rt.places||out.has(id))&&rt.places===1)r={kind:'out',text:'Missed '+rt.name};
         else if(range?.[0]>rt.places&&!rt.prior.size&&!rt.uncertain)r={kind:'out',text:'Missed '+rt.name};
       }
       if(r)result.push(r);
     }
   }else if(done&&order[0]===id)result=[{kind:'in',text:'Champion'}];
   rows.set(id,result);
 }
 const target=dest||feeds.map(t=>t.name+' · '+t.places+' spot'+(t.places===1?'':'s')+(t.extra?' + 1 LAN':'')).join(' / ')||'Champion';
 return {rows,target,feeds,dest,qualifiers,done};
}
window.__depthStage=(st,f)=>{
  const g=layout(st,f.openDay||0).games.find(g=>(f.id!=null&&g.s.fixtureId===f.id)||(f.slotId!=null&&g.s.id===f.slotId));
  if(!g)return '';
  return [f.openDay?'Day '+f.openDay:'',stageLabel[st.type],g.title].filter(Boolean).join(' · ');
};
function layout(stage,day=0){
 const byId=new Map(),columns=new Map(),games=[],paths=[],teams=new Map();
 const double=stage.type==='double'||stage.type==='hybrid';
 for(const [index,s] of stage.slots.entries()){
   const ref=q=>{
     if(!q)return;
     if(q.seed!=null)return stage.seeds[q.seed]??-1;
     const p=byId.get(q.from??q.w??q.l);
     if(!p||p.winner==null)return;
     return q.take==='loser'||q.l!=null?(p.winner===p.a?p.b:p.a):p.winner;
   };
   const a=s.teamA??ref(s.a),b=s.teamB??ref(s.b);
   const bye=a===-1||b===-1;
   const lane=double?(s.side||'upper'):'all';
   const g={index,s,a,b,lane,winner:s.winner??(bye?(a===-1?b:a):undefined)};
   byId.set(s.id,g);
   if(bye||(day&&day!==(s.r<7?1:2)))continue;
   const k=lane+'-'+s.r;
   if(!columns.has(k))columns.set(k,{r:s.r,lane,items:[]});
   columns.get(k).items.push(g);games.push(g);
   for(const id of [a,b])if(id!=null&&id!==-1){
     if(!teams.has(id))teams.set(id,[]);
     teams.get(id).push(g);
   }
 }
 // Mirror the same two branches as the cross-bracket loser links.
 // Assign before removing any byes so the identifiers do not shift.
 if(stage.openDays){
   const counts=new Map(),seen=new Map();
   for(const s of stage.slots)counts.set(s.r,(counts.get(s.r)||0)+1);
   for(const s of stage.slots){
     const n=counts.get(s.r),j=seen.get(s.r)||0;
     seen.set(s.r,j+1);
     const pools=s.r<7?32:8;
     const i=Math.floor(Math.min(j,n-1-j)*2*pools/n);
     byId.get(s.id).pool=(s.r<7?'A':'B')+(1+i);
   }
 }
 if(stage.type==='hybrid'&&games.length===9){
   const lane='hybrid',cols=['Opening Round','LB Quarterfinals','Semifinals','Grand Final'].map((title,i)=>({x:22+i*X,title,items:[]}));
   // Put each lower route next to the upper winner it meets in the semifinal.
   const pos=[[0,0,'Upper QF'],[0,3,'Upper QF'],[0,2,'Lower R1 · 1'],[0,1,'Lower R1 · 2'],[1,2,'Lower QF'],[1,1,'Lower QF'],[2,.5,'Semifinal'],[2,2.5,'Semifinal'],[3,1.5,'Grand final']];
   games.forEach((g,i)=>{
     const [col,row,title]=pos[i];
     Object.assign(g,{lane,x:cols[col].x,y:18+Y*row,title:circuitRound(stage,g.s)});
     cols[col].items.push(g);
     for(const q of [g.s.a,g.s.b]){
       const parent=q&&byId.get(q.from??q.w??q.l);
       if(parent)paths.push({lane,from:parent,to:g,drop:q.take==='loser'||q.l!=null});
     }
   });
   for(const col of cols)col.items.sort((a,b)=>a.y-b.y);
   return {games,teams,paths,lanes:[{lane,cols,width:44+3*X+W,height:4*Y+12}]};
 }
 // The host supplies GSL links as winner/loser refs. Use those links,
 // not guessed team names or the order in which the user plays the series.
 if(stage.type==='gsl'&&stage.groups?.length){
   const lanes=[];
   for(const [group,ids] of stage.groups.entries()){
     const list=games.filter(g=>g.s.group===group),lane='group'+group,letter=String.fromCharCode(65+group);
     const upper=[],semi=[],lower=[],decider=[];
     for(const g of list){
       const refs=[g.s.a,g.s.b].filter(q=>q&&(q.from!=null||q.w!=null||q.l!=null));
       const n=refs.filter(q=>q.take==='loser'||q.l!=null).length;
       if(!refs.length)upper.push(g);
       else if(n===2)lower.push(g);
       else if(n===1)decider.push(g);
       else semi.push(g);
     }
     if(upper.length!==ids.length/2||semi.length!==ids.length/4||lower.length!==semi.length||decider.length!==semi.length){lanes.length=0;break;}
     const cols=[{x:22,title:'UBQF',items:upper,bo:upper[0]?.s.bestOf},{x:22+X,title:'UBSF',items:semi,bo:semi[0]?.s.bestOf},{x:22+2*X,title:'Qualified',items:[]}];
     const split=upper.length*Y+60,qualified=[];
     const labels=ids.length===8?['UB Quarterfinals','UB Semifinal','LB Quarterfinals','LB Semifinal']:['Opening','Winners','Elimination','Decider'];
     cols[0].title=labels[0];cols[1].title=labels[1];
     for(const [k,part] of [upper,semi,lower,decider].entries()){
       for(const [j,g] of part.entries()){
         const parents=[g.s.a,g.s.b].map(q=>q&&byId.get(q.from??q.w)).filter(p=>p&&p.lane===lane&&(k===1?upper:lower).includes(p));
         const y=k===0?18+j*Y:k===2?split+44+j*Y:parents.length?parents.reduce((t,p)=>t+p.y,0)/parents.length:(k===1?18+Y/2+j*2*Y:split+44+j*Y);
         Object.assign(g,{lane,x:22+(k%2)*X,y,title:'Group '+letter+' · '+labels[k]});
         if(k%2){
           for(const parent of parents)paths.push({lane,from:parent,to:g});
           qualified.push(g);
         }
       }
     }
     cols[0].items=upper.concat(lower);cols[1].items=semi.concat(decider);
     lanes.push({lane,cols,split,labels,qualified,width:44+2*X+W,height:split+54+Y*decider.length});
   }
   if(lanes.length===stage.groups.length)return {games,teams,paths,lanes};
   paths.length=0;
 }
 const lanes=[];
 for(const lane of double?['upper','lower']:['all']){
   const cols=[...columns.values()].filter(c=>c.lane===lane).sort((a,b)=>a.r-b.r);
   if(!cols.length)continue;
   let width=0,height=0;
   for(const [i,c] of cols.entries()){
     c.x=22+i*X;
     const round=stage.openDays?(lane==='upper'?Math.floor((c.r+4)/3):c.r-Math.floor((c.r+1)/3)):i+1;
     c.title=(stage.openDays?'D'+(c.r<7?1:2)+' · ':'')+(lane==='all'?'Round':lane==='upper'?'Upper':'Lower')+' '+round;
     if(c.items[0].s.stage==='final')c.title=c.items[0].s.upperAdvantage?'Grand final · 1–0 start':'Grand final';
     else if(stage.type==='single'&&stage.slots.some(m=>m.stage==='final')){
       const depth=Math.max(...stage.slots.map(m=>m.r))-c.r;
       if(depth===2)c.title='Quarterfinal';
       if(depth===1)c.title='Semifinal';
     }
     c.title=(stage.openDays?'D'+(c.r<7?1:2)+' · ':'')+circuitRound(stage,c.items[0].s)+(c.items[0].s.upperAdvantage?' · 1–0 start':'');
     c.bo=c.items[0].s.bestOf;
     let floor=20;
     for(const [j,g] of c.items.entries()){
       const parents=[g.s.a,g.s.b].filter(q=>q&&q.take!=='loser'&&q.l==null).map(q=>byId.get(q.from??q.w)).filter(p=>p&&p.lane===lane&&p.x!=null);
       const y=parents.length?parents.reduce((n,p)=>n+p.y,0)/parents.length:j*Y+20;
       Object.assign(g,{x:c.x,y:Math.max(floor,y),title:c.title});
       const group=g.s.group!=null?'Group '+String.fromCharCode(65+g.s.group)+' · ':'';
       const hybrid=lane==='upper'?['Upper QF','Semifinal','Grand final']:['Lower R1','Lower QF'];
       const stageName=g.s.stage==='final'?'Grand Final':stage.type==='swiss'?'Swiss Round '+(g.s.r+1):stage.type==='gsl'?'GSL R'+(g.s.r+1):stage.type==='hybrid'?hybrid[i]:c.title;
       g.title=(g.pool?'Pool '+g.pool+' · ':'')+group+stageName;
       floor=g.y+Y;
       for(const p of parents)paths.push({lane,from:p,to:g});
       height=Math.max(height,g.y+H+24);
     }
     width=c.x+W+22;
   }
   lanes.push({lane,cols,width,height});
 }
 return {games,teams,paths,lanes};
}
const css=`
:host{display:block;min-width:0;width:100%;margin:12px 0 18px;contain:layout;isolation:isolate;color-scheme:dark}
*{box-sizing:border-box}
.frame{--ice:#65deff;--green:#57ff98;--line:#273d5b;background:#081324;color:#eef6ff;font:500 14px/1.35 "Segoe UI",Arial,sans-serif;letter-spacing:normal;text-align:left;text-transform:none;border:1px solid #2a4268;border-radius:12px;overflow:hidden;position:relative;display:flex;flex-direction:column;container-type:inline-size}
button,input{font:inherit;color:inherit}button{cursor:pointer;background:#162940;border:1px solid #304767;border-radius:6px;min-height:32px;padding:6px 12px;font-weight:650}button:hover{background:#203e61;border-color:#6292c6}button:focus-visible,input:focus-visible{outline:2px solid var(--ice);outline-offset:-2px}button:disabled{opacity:.42;cursor:default}
header,nav,footer,.row,.actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header{padding:16px 18px;background:linear-gradient(112deg,#123b84 0%,#101e38 58%,#102445 100%);border-top:3px solid #439fff;gap:14px}
.brand{font-weight:900;font-size:19px;letter-spacing:-.4px;line-height:1.15;display:flex;align-items:center;gap:12px;flex:1}
.brand:before{content:"";width:6px;height:34px;background:var(--ice);box-shadow:9px 0 #3787ff;transform:skew(-16deg);margin-right:8px;margin-left:4px}
small,.eyebrow{font-size:10px;font-weight:800;letter-spacing:1.6px;color:var(--ice);display:block;text-transform:uppercase;margin-bottom:4px}
.find{flex:1;min-width:min(100%,230px);max-width:430px;position:relative}
.find input{width:100%;padding:11px 12px 11px 39px;background:#061125;border:1px solid #496385;border-radius:7px;user-select:text}
.find svg{position:absolute;top:11px;left:12px;pointer-events:none}
.results{position:absolute;left:0;right:0;top:calc(100% + 5px);background:#0b192f;border:1px solid #38577d;border-radius:8px;z-index:8;box-shadow:0 12px 26px #0008;max-height:218px;overflow:auto;overscroll-behavior:contain}
.results:empty,[hidden]{display:none!important}.results button{display:flex;align-items:center;text-align:left;gap:8px;width:100%;border:0;border-bottom:1px solid #233854;border-radius:0;background:transparent;padding:10px}
.results button:hover,.results button.active{background:#163965}.results b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.results span{color:#a1bbda;font-size:11px}.results p{margin:12px}
nav{padding:10px 14px;background:#0d1b32;border-bottom:1px solid var(--line);font-size:13px}
button.on,.primary{background:#2165de;border-color:#3883ff;color:white}.grow{flex:1}.count{font-size:12px;color:#b1c6e0}.tools{display:flex;gap:4px;align-items:center}.tools button{padding:4px 10px}
.heads{background:#101f36;height:37px;overflow:hidden;position:relative;border-bottom:1px solid var(--line);flex:none}.heads div{position:absolute;top:0;height:100%;display:flex;align-items:center;justify-content:space-between;font-size:12px;letter-spacing:.8px;font-weight:800;text-transform:uppercase;color:#cedff4}.heads em{font-size:11px;font-style:normal;color:var(--ice)}
.view{position:relative;height:clamp(335px,52vh,670px);overflow:auto;cursor:grab;user-select:none;touch-action:pan-x pan-y;scrollbar-color:#45618b #0c1930;background:radial-gradient(#253651 1px,transparent 1px) 0 0/19px 19px,#081426;outline:none}
.view.drag{cursor:grabbing}.space{position:relative;overflow:hidden}.board{position:absolute;left:0;top:0;transform-origin:top left}.wires{position:absolute;top:0;left:0;pointer-events:none;fill:none;stroke:#436189;stroke-width:1.7}
.game{width:268px;height:144px;padding:0;position:absolute;text-align:left;overflow:hidden;background:#142742;border:1px solid #324d72;border-left:3px solid #446490;border-radius:7px;box-shadow:0 4px 10px #02091652;cursor:inherit}
.game[data-ready]{border-left-color:var(--ice);cursor:pointer}.drag .game{cursor:grabbing}.game:hover{border-color:var(--ice)}.game.hit{outline:3px solid var(--green);outline-offset:3px;box-shadow:0 0 24px #31ff9452;background:#123734;border-color:#49c789}
.side{height:42px;display:flex;align-items:center;gap:10px;padding-left:12px}.side+.side{border-top:1px solid #ffffff1a}.side b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1}.side i{font-style:normal;font-weight:800;width:38px;height:100%;display:grid;place-items:center;background:#0002}.won i{background:#1b65dc}.lost{color:#99abc3}.tbd{color:#8399b6;font-size:13px}.my b{color:#89deff}
/* Native crests can include absolutely positioned artwork, inline sizing or a background. */
.ko-emblem{--badge:24px;display:inline-grid;grid-template:100% / 100%;place-items:center;position:relative;contain:strict;isolation:isolate;overflow:hidden;flex:0 0 var(--badge);width:var(--badge);height:var(--badge);min-width:var(--badge);max-width:var(--badge);max-height:var(--badge);pointer-events:none;vertical-align:middle}
.ko-emblem :is(span,div,i,picture,img,svg,canvas,object),.ko-emblem>*{
 display:block!important;box-sizing:border-box!important;position:static!important;inset:auto!important;float:none!important;
 width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:100%!important;max-height:100%!important;
 padding:0!important;margin:0!important;transform:none!important;scale:none!important;translate:none!important;
 object-fit:contain!important;object-position:center!important;background-position:center!important;background-size:contain!important;background-repeat:no-repeat!important;overflow:hidden!important;pointer-events:none!important
}
.ko-emblem>*{grid-area:1/1}
.ko-emblem :is(img,svg,canvas){aspect-ratio:auto!important}
.side>b{min-width:0}.side>i{flex-shrink:0}

footer{padding:10px 16px;font-size:12px;color:#b1c6e0;border-top:1px solid var(--line);background:#0d1b32}.status{color:var(--green);font-weight:700;overflow-wrap:anywhere}
.meta{height:22px;display:flex;align-items:center;justify-content:space-between;font-size:10px;font-weight:750;letter-spacing:.5px;padding:0 10px;background:#09172b;color:#a6c4ed;text-transform:uppercase}.meta strong{color:var(--ice)}
[hidden]{display:none!important}
.history{overflow:auto;max-height:clamp(380px,61vh,820px);padding:4px 16px 18px;scrollbar-color:#45618b #0c1930;background:#091425}
.big .history{max-height:none;flex:1;min-height:0}
.history h3{margin:18px 0 10px;color:#83d9ff;font-size:17px}
.matrix{overflow:auto;max-height:var(--table-height,55vh);border:1px solid #253b58;border-radius:8px}
.history table{border-collapse:separate;border-spacing:0;text-align:center;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
.history th,.history td{border-bottom:1px solid #233652;white-space:nowrap;min-width:50px;padding:4px}
.history th{position:sticky;top:0;background:#19304d;padding:11px 8px;z-index:2;color:#deebff}
.history tr>*:first-child{left:0;position:sticky;background:#10223d;text-align:left;z-index:1}
.history th:first-child{z-index:3;padding-left:16px}
.history .club,.history .tile{border:0;background:transparent;display:flex;align-items:center;gap:8px;margin:auto;padding:5px;width:100%;font-size:13px}
.club em{color:#8aa7cd;width:18px;font-style:normal;text-align:center}.club b{max-width:175px;overflow:hidden;text-overflow:ellipsis}
.history .tile{flex-direction:column;justify-content:center;gap:5px;min-width:66px}
.history .tile strong{padding:3px 8px;border-radius:5px;font-size:14px;color:#e3efff;background:#243955}
.history .success strong{background:#236e40;color:#dbffde}.history .defeat strong{background:#8c2f3b;color:#ffe3e5}
.history .ko-emblem,.qualification .ko-emblem{--badge:32px}
.history .tile:hover,.history .club:hover,.history .series:hover{background:#183865;outline:1px solid var(--ice);outline-offset:-1px}
.history details{margin-bottom:16px;border:1px solid #2c4260;border-radius:8px;overflow:hidden}
.history summary{font-weight:750;background:#19304d;padding:11px;text-align:center;cursor:pointer}
.history summary:after{content:"Show";float:right;font-size:12px;color:#93d6ff}.history details[open] summary:after{content:"Hide"}
.history .series{display:grid;grid-template-columns:minmax(0,1fr) 44px 24px 44px minmax(0,1fr);align-items:stretch;width:100%;border:0;border-top:1px solid #263959;border-radius:0;padding:0;background:#0d192c;font-size:15px}
.series .opponent{display:flex;align-items:center;gap:12px;padding:6px 12px;min-width:0}
.opponent:first-child{justify-content:flex-end}.opponent b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.series .victor{background:#16412f;color:#e7fff0}.victor b{font-weight:800}
.series strong{align-self:center;font-variant-numeric:tabular-nums}.series i{margin:auto;background:#334968;color:#e3efff;width:20px;height:20px;border-radius:50%;font:700 14px/20px Georgia}
.branch{position:absolute;background:#19304d;color:#dcedff;text-align:center;padding:6px;border-radius:4px;font-weight:800;letter-spacing:1px;font-size:12px;text-transform:uppercase}
.qualification{position:absolute;display:flex;align-items:center;gap:12px;height:52px;padding:9px 14px;border:1px solid #34826a;background:#13392f;border-radius:6px;white-space:nowrap;overflow:hidden}.qualification b{overflow:hidden;text-overflow:ellipsis}.qualification.pending{background:#11223c;color:#93aed3;border-color:#354962}
dialog{background:#0c1b33;color:#edf6ff;padding:0;border:1px solid #3e6090;border-radius:12px;width:min(410px,90vw);font:inherit;box-shadow:0 20px 70px #0009}dialog::backdrop{background:#010818bf}article{padding:22px}article .side{background:#152c4b;border-radius:4px}article p{color:#bfcee2;line-height:1.5}.actions{justify-content:flex-end;margin-top:18px}
dialog.big{width:96vw;height:94vh;max-width:none;max-height:none;overflow:hidden}dialog.big .frame{height:100%}dialog.big .view{height:auto;flex:1;min-height:0}
/* Matchday tournament presentation */
.frame{--ice:#ffad52;--line:#393c42;--green:#73e599;border:1px solid #393c42;background:#121417;color:#f5f5f2;font-family:"Segoe UI",Arial,sans-serif}
.frame,.frame button,.frame input,.results,dialog,.matrix,.history details,.qualification,.branch,article .side{border-radius:0;box-shadow:none}
header{background:#17191d;border-top:0;border-bottom:1px solid var(--line);padding:14px 18px}
.brand:before{display:none}.brand{font:900 23px/1 "Arial Narrow","Segoe UI",sans-serif;text-transform:uppercase;letter-spacing:-.7px}
.brand .number{font:900 italic 27px/1 Arial;color:#111;background:#ffa441;padding:9px 15px 9px 11px;clip-path:polygon(0 0,100% 0,85% 100%,0 100%)}
.brand small{color:#b4b8be;font:700 10px/1.2 "Segoe UI",sans-serif;letter-spacing:1.6px}
button,.find input,.results,dialog,article .side,.qualification.pending,select{background:#24272c;border-color:#404349;color:#f5f5f2}
button:hover,.results button:hover,.results button.active{background:#34373d;border-color:#888b90}
nav{background:#1b1d21;gap:3px;padding:0 12px;border-color:#32353b}
nav button,header button,.actions button,.heads,.branch{font:800 12px/1.2 "Segoe UI",sans-serif;text-transform:uppercase;letter-spacing:.55px}
nav button{padding:13px 10px;background:transparent;color:#bec2c9;border:0;border-bottom:3px solid transparent}
nav button.on{background:#2a2d32;color:#fff;border-color:var(--ice)}
.tools button{min-width:34px;min-height:28px;border:1px solid #44474e}
button.primary{color:#101214;background:var(--ice);border-color:var(--ice)}
.heads,.branch,.history summary,.history th,footer{background:#24272b;color:#dedfe2}
.heads div{color:#ececef}.branch{border-bottom:1px solid #46494d}
.view,.history,.matrix,.history td,.history tr,.series{background:#111316;scrollbar-color:#55585d #191b1e}
.wires{stroke:#808388;stroke-width:1.5}
.game{background:#222529;border:1px solid #424549;cursor:pointer}
.game[data-ready]{border-left:3px solid var(--ice)}
.game.hit{box-shadow:none;background:#1f332a;border-color:var(--green)}
.meta{background:#191b1e;color:#b9bdc2}.meta strong,.my b{color:#ffb461}
.side b{font-weight:550}.won b{font-weight:800}.side i{background:#303338;font-size:17px;font-variant-numeric:tabular-nums}
.won i{background:#e8e9e9;color:#111316}.lost,.tbd,.results span,article p{color:#a7abb2}
.history h3{color:#f3f4f4;text-transform:uppercase;letter-spacing:1px}.history details,.matrix,.history td,.series,.history th{border-color:#35383c}
.series .victor{background:#1e412d}.series:hover,.matrix tr:hover td{background:#2a2d31}
.jumpbar{display:flex;gap:12px;align-items:center;padding:7px 16px;background:#191b1e;border-bottom:1px solid var(--line);flex-wrap:wrap;font-size:12px;color:#c0c3c6}
select{font:600 12px "Segoe UI";padding:5px 7px;max-width:230px;border:1px solid #484b50}
.queue{overflow:auto;max-height:54vh;padding:0 12px 12px;background:#121417}
.big .queue{max-height:none;min-height:0;flex:1}
.queue button{width:100%;display:grid;grid-template-columns: minmax(100px,1fr) 2fr 72px;align-items:center;gap:8px;margin-top:5px;text-align:left;padding:9px 13px}
.queue button strong{text-align:right;color:var(--ice)}.queue button span{font-size:12px;color:#bec1c5}
.queue b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.queue p{padding:8px}
.side{gap:7px;padding-left:9px}.side b{font-size:13px}.side i{width:30px}
.forecast,.ovr,.tilepct{font:600 11px/1.3 "Segoe UI",sans-serif;font-variant-numeric:tabular-nums;color:#c6cbd1;white-space:nowrap;flex:none}
.forecast{display:inline-flex;flex-direction:column;text-align:right;min-width:55px;vertical-align:middle}
.forecast strong,.series .forecast strong,.tilepct{color:#ffbd75;font-size:12px;align-self:flex-end}
.history .tile{height:auto;min-height:84px}.history .tile .tilepct{align-self:center}
.queue b{white-space:normal}.queue .forecast span{font-size:11px}.queue .forecast strong{color:#ffbd75}
.dialog,dialog.detail{width:min(490px,94vw)}.prediction{padding-top:16px}.prediction table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.prediction td,.prediction th{padding:7px 5px;text-align:right;border-bottom:1px solid #424549}
.prediction td:first-child,.prediction th:first-child{text-align:left;overflow-wrap:anywhere;max-width:180px}
.prediction td:last-child{color:#ffbd75;font-weight:bold}.prediction details{margin-top:11px;font-size:12px;color:#c3c9ce}.prediction summary{cursor:pointer}
.routes,.key{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:12px}.routes{justify-content:space-between;padding:8px 14px;background:#1a1c20;border-bottom:1px solid #393c42}
.pass{font:700 11px/1.3 "Segoe UI",sans-serif;display:inline-block;padding:2px 6px;margin:1px;white-space:nowrap}
.pass.in,.rank.in td:first-child{color:#a1efb5;background:#183c28}
.pass.bonus,.rank.bonus td:first-child{color:#ffe28d;background:#534113}
.pass.out,.rank.out td:first-child{color:#ffb6b0;background:#502324}
.pass.live{color:#d5dae2;background:#323740}
.rank .club{color:inherit}.rank td:first-child{border-left:3px solid currentColor}
.queue button[data-club]{grid-template-columns:85px 1fr auto}.queue button[data-club]>span{display:flex;align-items:center;gap:6px}
.leftovr{flex:none;width:32px;text-align:center;font:700 13px/1.1 "Segoe UI";font-variant-numeric:tabular-nums}
.leftovr sub{display:block;color:#a6abb0;font:700 9px/1.15 "Segoe UI"}
.prob{display:flex;align-items:center;height:18px;gap:4px;padding:0 6px;background:#16191d;color:#bbbfc4;font:600 10px/1 "Segoe UI";white-space:nowrap;overflow:hidden}
.prob b{font-size:12px;color:#ffbd75}.prob .pass{font-size:10px;padding:1px 5px}
.qualification>div{font-size:11px;overflow:hidden;text-overflow:ellipsis}.qualification>div b{font-size:14px}
/* Arena backdrop with cut vinyl perimeter bands and a quiet bracket surface. */
.frame{--ice:#ffac34;--green:#73ec99;--line:#36404c;border:0;background:#0d1219;color:#f6f7fa}
.frame header{background:linear-gradient(112deg,transparent 58%,#253242 58% 59%,transparent 59% 61%,#283849 61% 76%,transparent 76%),#17202b;border-top:4px solid #ffac34;border-bottom:1px solid #404957}
.frame header .brand{font-family:Impact,"Arial Narrow","Segoe UI",sans-serif;font-weight:700;letter-spacing:.5px}
.frame nav,.frame footer,.frame .jumpbar{background:#121922}
.frame .view{background-color:#0c1118;background-image:linear-gradient(117deg,transparent 70%,#1d283544 70% 76%,transparent 76% 77%,#27374833 77% 78%,transparent 78%),linear-gradient(117deg,#18232f88 0 11%,transparent 11%);background-size:cover}
.frame .game{background:#202b36;border-color:#404c59;border-left:3px solid #566779}
.frame .game[data-ready]{border-left-color:var(--ice)}
.frame .game.hit{background:#153729;border-color:var(--green)}
.frame .prob,.frame .meta{background:#131c25}.frame .won i{background:#f4f4f1;color:#0c1118}
.frame .heads,.frame .routes{background:#19232f}
.frame .history,.frame .queue,.frame .matrix,.frame .history td,.frame .series{background:#0e151e}
.frame .rank.in td:first-child{background:#183c28}.frame .rank.out td:first-child{background:#502324}.frame .rank.bonus td:first-child{background:#534113}
.days{display:grid;grid-template-columns:1fr 1fr;gap:3px;background:#0c1118;padding:4px}
.days button{display:flex;align-items:center;justify-content:space-between;text-align:left;background:#202b36;padding:10px 15px;border:0;color:#d6dde5;gap:8px;flex-wrap:wrap}
.days b{font:900 16px "Segoe UI";text-transform:uppercase}.days span{font-size:12px}
.days button.on{background:#ffac34;color:#101721}
.wires .drop{stroke:#f6ae45;stroke-dasharray:6 5}
.frame .qualification>div{white-space:normal;line-height:1.15}
.frame .qualification{height:auto;min-height:54px}

.frame{--ice:#ff6370;--line:#36414e;background:#10161e}
.frame header{background:linear-gradient(119deg,transparent 70%,#273241 70% 76%,transparent 76% 77%,#cf1f36 77% 78%,transparent 78%),#10161e;border-top-color:#ed3247}
.frame .brand .number,.frame .days button.on,.frame button.primary{background:#cf1f36;color:#fff}
.frame .view{background:#0d131b}
.frame .game{background:#202a36}
.frame .game.hit{background:#153729;border-color:var(--green)}
.frame .game[data-ready]:not(.hit){border-left-color:#ff5362}
.frame .prob b{color:#f3f5fa}
.frame .brand:before{background:#ff4354;box-shadow:9px 0 #f3f5fa}
.frame .wires .drop{stroke:#99adbf}
@container(max-width:720px){.series .opponent{flex-wrap:wrap;gap:4px;padding:4px}.series .forecast{width:100%;align-items:center}.series .forecast strong{align-self:center}}
@container(max-width:600px){header{padding:10px;gap:8px}.brand{font-size:16px;flex-basis:100%}.find{max-width:none}nav{gap:5px;padding:8px}nav button{padding:5px 8px}.count{display:none}.view{height:360px}} 
.frame header{padding:9px 14px;background:#17212b}
.frame nav{gap:4px;padding:5px 10px}
.frame nav button{padding:9px 10px;min-height:34px}
.frame nav .tools{display:flex;align-items:center;gap:3px}
.frame button:focus-visible,.frame input:focus-visible{outline:2px solid #fff;outline-offset:-2px}
.frame .matrix tbody tr:hover{background:#263545}
@container(max-width:1100px){.frame nav .tools{margin-left:0}.frame nav .grow{display:none}.frame nav button{padding:8px}}

.frame{background:#0b121b;--line:#263346;--ice:#ff425e;border:1px solid #293546;border-radius:4px;font-family:"Segoe UI",Arial,sans-serif}
.frame header{padding:9px 13px;background:linear-gradient(116deg,#1b2635 38%,#141e2e 38% 65%,#1d2938 65% 68%,#131c28 68%);border-top:0}
.frame .brand .number{font:700 19px/1 Bahnschrift,Arial;padding:7px 10px;background:#d81a40}
.frame .brand{font-size:17px}.frame .brand small{letter-spacing:.11em}
.frame .find input{background:#0c141f;border:1px solid #344256;border-radius:3px;padding-block:8px}
.frame .days{padding:3px;gap:4px}.frame .days button{padding:8px 13px;background:#15202e}
.frame .days b{font:700 13px "Segoe UI",Arial;letter-spacing:.05em}
.frame .days button.on,.frame nav button.on{background:linear-gradient(0deg,#361b2c,#191c2a);box-shadow:inset 0 -2px #ff3856;color:#fff}
.frame nav{background:#101823;border-bottom:1px solid #2c3949}
.frame nav button{padding:6px 9px;font-size:12px;min-height:30px;border-radius:3px}
.frame .view{background:radial-gradient(#9fbad413 .8px,transparent 1px) 0 0/19px 19px,#0b111a}
.frame .game:not(.hit){background:#15202e;border-radius:3px;box-shadow:0 3px 9px #0004}
.frame .game .meta,.frame .game .prob{background:#101822}.frame .heads,.frame .routes{background:#172231}
.frame .game:hover{box-shadow:0 0 0 1px #ed435f}.frame .game.hit{box-shadow:0 0 0 1px #4deb9a}
`;
const button=(a,t,cl='')=>'<button type="button" class="'+cl+'" data-act="'+a+'">'+t+'</button>';
// Finished-event replay. All working data belongs to the viewer, never the save.
function runTitle(g){
 return (g.title||'Round '+(g.s.r+1)).replace(/D[12] · /,'').replace(/Lower R1 · \d/,'Lower Round 1')
  .replace(/(Upper|Lower) (\d+)/,'$1 Round $2').replace(/\bQF\b/g,'Quarterfinal')
  .replace(/\b([UL])B(QF|SF)\b/g,(_,a,b)=>(a==='U'?'Upper ':'Lower ')+(b==='QF'?'Quarterfinal':'Semifinal'))
  .replace(/GSL R(\d+)/,'GSL Round $1');
}
function runIndex(c,e){
 const fixtures=new Map((c.fixtures||[]).map(f=>[f.id,f])),byTeam=new Map(),days=new Set();
 const boards=e.stages.map((st,i)=>{
  const data=layout(st),cfg=e.plan?.[i]||{};
  for(const g of data.games){
   if(g.a==null||g.b==null||![g.a,g.b].includes(g.winner))continue;
   const f=fixtures.get(g.s.fixtureId);
   g.date=f?.date||(st.openDays&&g.s.r>=7?cfg.end:cfg.start);
   if(g.date)days.add(g.date);
   g.score=g.s.score||(f?.played?[f.homeWins,f.awayWins]:[]);
   g.si=i;
   for(const id of [g.a,g.b]){
    if(!byTeam.has(id))byTeam.set(id,[]);
    byTeam.get(id).push(g);
   }
  }
  return {st,data};
 });
 const dates=[...days].sort();
 for(const ms of byTeam.values())ms.sort((a,b)=>a.si-b.si||a.s.r-b.s.r||a.index-b.index);
 return {boards,byTeam,dates};
}
const runStyle=`
*{box-sizing:border-box}button,input,select{font:inherit;color:inherit;background:#182430;border:1px solid #344352;border-radius:4px;padding:9px 13px;min-width:0}
button,select{cursor:pointer}button{font-weight:750;transition:.18s}button:hover,select:hover{background:#324457;transform:translateY(-1px)}button:active{transform:scale(.97)}button:disabled{opacity:.42;cursor:default}button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #74eed3}
dialog{background:#0b111a;color:#f5f8fc;width:min(1440px,96vw);height:min(880px,94dvh);max-width:100vw;max-height:100dvh;border:1px solid #3a4551;border-radius:8px;padding:0;overflow:hidden;box-shadow:0 40px 130px #000b;font:14px 'Segoe UI',Arial,sans-serif;font-variant-numeric:tabular-nums}
dialog[open]{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto 1fr auto}dialog::backdrop{background:#03060bea}
header,.meta,footer,.tools,.row,.summary{display:flex;align-items:center;gap:12px}
header{padding:16px 21px;border-top:3px solid #ee324d;background:linear-gradient(116deg,#1d2735 0 34%,#131e2b 34% 35%,#101924 35%)}
.brand,.small,.tag,.section{font-size:11px;font-weight:800;letter-spacing:1.55px;text-transform:uppercase}
.brand{color:#ff526b;white-space:nowrap}header strong{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}header input{width:148px}header select{width:210px}
.meta{padding:17px 22px;justify-content:space-between;border-block:1px solid #293341}
h1,h2,p{margin:0}h1{font-size:clamp(20px,2.1vw,32px);line-height:1.14;letter-spacing:-.7px}h2{font-size:19px;line-height:1.26}.small,.section{color:#a6b6c8}.small{margin-bottom:6px}.record{text-align:right;white-space:nowrap}.record b{font-size:20px}
main{display:grid;grid-template-columns:minmax(0,1fr) clamp(242px,24vw,326px);min-height:0}
.view{position:relative;overflow:hidden;isolation:isolate;background:radial-gradient(ellipse at 50% 48%,#25415188,transparent 71%),linear-gradient(118deg,#111b29,#0c131c)}
.view:before,.view:after{content:'';position:absolute;inset:0;pointer-events:none}
.view:before{background:linear-gradient(117deg,transparent 55%,#a1c4ff05 55% 60%,transparent 60% 61%,#e83b5509 61% 64%,transparent 64%),radial-gradient(#879bb530 1px,transparent 1px) 0 0/19px 19px;animation:drift 18s linear infinite}
.view:after{background:linear-gradient(#0b121ef5,transparent 25% 72%,#0b121ef5),linear-gradient(90deg,#0b121eac,transparent 25% 75%,#0b121eac)}
@keyframes drift{to{background-position:0 0,38px 19px}}
.world{position:absolute;left:50%;top:48%;transform-origin:0 0}
.card{position:absolute;width:268px;height:144px;background:#172333;border:1px solid #45566b;border-radius:6px;opacity:.48;overflow:hidden}
.tag{height:36px;font-size:10px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;color:#c5d3df;letter-spacing:.5px;background:#101a27}
.tag span,.clip{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tag i{white-space:nowrap;color:#97a9bb;font-style:normal}
.card .row{height:53px;padding:0 13px;gap:10px;border-top:1px solid #ffffff0f}.row .clip{flex:1}.row strong{font-size:22px}
<<<<<<< HEAD
.emblem{flex:none;overflow:hidden;grid-template:100% / 100%;width:28px;height:28px;display:grid;place-items:center;background:#ffffff0b;font-size:11px;border-radius:4px}
=======
.emblem{width:28px;height:28px;display:grid;place-items:center;background:#ffffff0b;font-size:11px;border-radius:4px}
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
.emblem img,.emblem>*{max-width:100%;max-height:100%;object-fit:contain}
.focus{transform:scale(1.14);opacity:1;border:2px solid var(--tone);box-shadow:0 14px 36px #0009,0 0 30px #43dfbd16;z-index:2}
.focus .tag{background:#070f18}.own{background:linear-gradient(100deg,#314459,#203249);box-shadow:inset 4px 0 var(--tone)}.focus .winner strong{color:#63f1c7}
.label,.callout{position:absolute;left:0;right:0;text-align:center;z-index:4;padding:0 14px;pointer-events:none}
.label{top:5%}.callout{bottom:6%;animation:up .42s ease-out}.callout b{display:inline-block;background:var(--tone);color:#07141b;font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:1px;padding:9px 22px;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}
.callout p{margin-top:7px;color:#cedae6;font-weight:600;font-size:13px}
@keyframes up{from{transform:translateY(12px);opacity:0}}
aside{overflow:auto;background:#111b26;border-left:1px solid #36414f;scrollbar-width:thin;padding:0 14px 12px}
.section{background:#111b26;padding:16px 0 10px;position:sticky;top:0;z-index:1}
aside .row{width:100%;font-size:13px;min-height:32px;padding:7px 8px;gap:9px;border:0;border-bottom:1px solid #ffffff0e;background:transparent;text-align:left}
.pastList{max-height:132px;overflow:auto;scrollbar-width:thin}aside .row small{color:#9eafbf;min-width:17px}.on{background:#26394b!important;box-shadow:inset 3px 0 var(--tone)}.win{color:#63e7be}.loss{color:#ff8293}
footer{padding:16px 21px;background:#101924;border-top:1px solid #303e4d}.tools{gap:6px}.tools button:not(.play){font-size:23px;line-height:16px}.play{background:#d32542;border-color:#ee3653;min-width:85px}.play:hover{background:#fc3953}
.track{display:flex;gap:4px;flex:1;align-items:center;min-width:0}
.track button{border:0;flex:1;padding:10px 0;background:none;position:relative}.track button:before{content:'';display:block;background:#344455;border-radius:3px;height:6px}.track .past:before{background:#7896ac}.track .now:before{background:var(--tone);height:10px}.track .break{margin-left:7px}
.track button:hover:before{background:white}
@media(max-width:850px){header{flex-wrap:wrap;padding:9px 12px;gap:7px}header strong{order:0;flex-basis:65%}header input{order:2;width:35%}header select{order:3;flex:1 1 50%}header:after{content:'';order:1;flex-basis:100%}.meta,footer{padding:10px 12px}main{grid-template-columns:1fr 215px}.tag{font-size:10px}.brand{display:none}}
@media(max-width:650px){dialog{width:100vw;height:100dvh;border:0;border-radius:0}main{grid-template-columns:1fr;grid-template-rows:minmax(260px,1fr) minmax(0,24vh)}aside{border:0;border-top:1px solid #36414f}footer{flex-wrap:wrap;justify-content:space-between;gap:4px}.track{order:-1;flex-basis:100%;gap:2px}.track .break{margin-left:3px}h2{font-size:16px}.small{font-size:10px}.callout{bottom:4%}button,select{padding:8px}.callout b{font-size:11px}}
@media(max-height:540px){dialog{overflow:auto;height:100dvh}main{min-height:310px}.meta,header,footer{padding:6px 12px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

dialog header{padding:10px 15px;border-top:2px solid #ee294b;background:linear-gradient(115deg,#192435 70%,#1e2d40 70% 74%,#131d29 74%)}
dialog .meta{padding:10px 16px}dialog .card{border-radius:3px}dialog .focus{box-shadow:0 9px 24px #0007}dialog :is(button,input,select){border-radius:3px;font-size:13px}
`;
window.__circuitRun=function(e,preferred){
 if(e?.status!=='done'||!e.stages?.length)return;
 const c=C(),{boards,byTeam,dates}=runIndex(c,e),clubs=new Map(c.teams.map(t=>[t.id,t]));
 if(!byTeam.size)return;
 const name=id=>clubs.get(id)?.name||'Club '+id,html=id=>escape(name(id));
 const ids=[...byTeam.keys()].sort((a,b)=>name(a).localeCompare(name(b)));
 const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
<<<<<<< HEAD
 window.__crBadgeRoot?.(root);
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 root.innerHTML='<style>'+runStyle+'</style><dialog aria-label="Tournament run"><header><span class="brand">Circuit &nbsp; / &nbsp; Club run</span><strong>'+escape(eventLabel(e.name))+'</strong><input type="search" placeholder="Find a club" aria-label="Filter clubs"><select aria-label="Choose club"></select><button data-do="close" aria-label="Close replay">✕</button></header><div class="meta"></div><main><div class="view"><div class="world"></div><div class="label"></div></div><aside></aside></main><footer><div class="tools"><button data-do="back" aria-label="Previous series">‹</button><button class="play" data-do="play">Pause</button><button data-do="next" aria-label="Next series">›</button></div><div class="track"></div><span class="count"></span><select aria-label="Playback speed" class="speed"><option value=".5">0.5×</option><option selected value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></footer></dialog>';
 const q=s=>root.querySelector(s),dialog=q('dialog'),picker=q('header select'),filter=q('input'),view=q('.view'),world=q('.world');
 const feeds=routes(c,e),order=(e.standings||[]).map(r=>r.teamId);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let id,ms,pos=0,playing=!reduced,timer,old=null,anim;
 const icon=x=>{
  let img='';
<<<<<<< HEAD
  try{const t=clubs.get(x)||clubs.get(Number(x));if(t)img=window.__crTeamMark?.(t)||crest(t,'small')||'';}catch{}
=======
  try{if(typeof crest==='function'&&clubs.has(x))img=crest(clubs.get(x),'small')||'';}catch{}
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  return '<span class="emblem">'+(img||escape(name(x).slice(0,2).toUpperCase()))+'</span>';
 };
 function choose(x){
  id=x;ms=byTeam.get(x);pos=0;old=null;filter.value='';options();show();
 }
 function options(){
  const matches=ids.filter(x=>norm(name(x)).includes(norm(filter.value)));
  picker.innerHTML=matches.length&&filter.value?'<option value="" selected disabled>Choose from '+matches.length+' clubs</option>':'';
  picker.innerHTML+=matches.map(x=>'<option value="'+ids.indexOf(x)+'"'+(x===id&&!filter.value?' selected':'')+'>'+html(x)+'</option>').join('')||'<option>No clubs found</option>';
  picker.disabled=!matches.length;
 }
 function queue(){
  clearTimeout(timer);
  if(!playing||pos>=ms.length-1)return;
  const g=ms[pos],next=ms[pos+1];
  timer=setTimeout(()=>{pos++;show();},(next.si!==g.si||next.date!==g.date?3850:2900)/Number(q('.speed').value));
 }
 function camera(g,data){
  const z=Math.min(1.28,Math.max(.94,view.clientWidth/920),view.clientWidth/350,view.clientHeight/330),vw=view.clientWidth/z,vh=view.clientHeight/z;
  const near=h=>Math.abs(h.x-g.x)<vw/2+W*1.7&&Math.abs(h.y-g.y)<vh/2+H*1.7;
  const same=old&&old.si===g.si&&old.lane===g.lane;
  const dx=same?old.x-g.x:0,dy=same?old.y-g.y:0;
  const slide=same&&(dx||dy)&&Math.abs(dx)<vw*1.3&&Math.abs(dy)<vh*1.5;
  const visible=h=>h.lane===g.lane&&(near(h)||(slide&&Math.abs(h.x-old.x)<vw/2+W&&Math.abs(h.y-old.y)<vh/2+H));
  const links=data.paths.filter(p=>p.from.lane===g.lane&&p.to.lane===g.lane&&(visible(p.from)||visible(p.to))).map(({from:a,to:b})=>{
   const x=a.x-g.x+W/2,y=a.y-g.y,u=b.x-g.x-W/2,v=b.y-g.y;
   return '<path d="M'+x+' '+y+' H'+((x+u)/2)+' V'+v+' H'+u+'" stroke="'+(b===g&&a.winner===id?'#66ecc3':'#56677b')+'"/>';
  }).join('');
  world.innerHTML='<svg style="position:absolute;overflow:visible" width="1" height="1" fill="none" stroke-width="1.5">'+links+'</svg>'+data.games.filter(visible).map(h=>{
   const future=h.s.r>g.s.r;
   const sides=[h.a,h.b].map((x,i)=>'<div class="row '+(x===id?'own ':'')+(!future&&x===h.winner?'winner':'')+'">'+(future?'':icon(x))+'<b class="clip">'+(future?'To be decided':html(x))+'</b><strong>'+(future?'–':escape(h.score?.[i]??(h.winner===x?'W':'L')))+'</strong></div>').join('');
   return '<div class="card '+(h===g?'focus':'')+'" style="left:'+(h.x-g.x-W/2)+'px;top:'+(h.y-g.y-H/2)+'px"><div class="tag"><span>'+escape(runTitle(h))+'</span><i>BO'+escape(h.s.bestOf||'–')+'</i></div>'+sides+'</div>';
  }).join('');
  const end='scale('+z+')';world.style.transform=end;
  anim?.cancel();
  if(!reduced&&old!==g)anim=world.animate(slide?[{transform:end+' translate('+(-dx)+'px,'+(-dy)+'px)'},{transform:'scale('+(z*.8)+') translate('+(-dx*.55)+'px,'+(-dy*.55)+'px)',offset:.42},{transform:end}]:[{transform:'translate(0,16px) scale('+(z*.82)+')',opacity:.05},{transform:end,opacity:1}],{duration:Math.min(770,1000/+q('.speed').value),easing:'cubic-bezier(.2,.72,.23,1)'});
  old=g;
 }
 function sidePanel(g,st){
  const aside=q('aside'),group=st.groups?.findIndex(a=>a.includes(id))??-1,groupIds=group>=0?st.groups[group]:st.seeds;
  const groupName=group>=0&&st.groups.length>1?' · Group '+String.fromCharCode(65+group):'';
  const after=ms[pos+1]?.si!==g.si;
  const history=ms.slice(0,pos+1).map((m,i)=>{
   const won=m.winner===id,a=m.a===id?0:1;
   return '<button class="row '+(i===pos?'on':'')+'" data-index="'+i+'"><small>'+(i+1)+'</small><span class="clip">'+html(a?m.a:m.b)+'</span><b class="'+(won?'win':'loss')+'">'+(won?'W':'L')+' &nbsp; '+escape(m.score[a]??'–')+'–'+escape(m.score[1-a]??'–')+'</b></button>';
  }).join('');
  let standings='';
  if(['swiss','groups','gsl'].includes(st.type)&&window.__ctFormat){
   const F=window.__ctFormat,snapshot={...st,slots:st.slots.filter(s=>s.r<=g.s.r)};
   const records=F.records(after?st:snapshot);
   const finished=after&&st.order?.length;
   const rows=finished?st.order.filter(x=>groupIds.includes(x)):F.ranked(snapshot,groupIds);
   standings='<div class="section">'+(finished?'Final':'Round '+(g.s.r+1))+' standings'+groupName+'</div>'+rows.map((x,i)=>{
    const rec=records[x];
    return '<div class="row '+(x===id?'on':'')+'"><small>'+(i+1)+'</small><span class="clip" title="'+html(x)+'">'+html(x)+'</span><b>'+rec.w+'–'+rec.l+'</b></div>';
   }).join('');
  }
  aside.innerHTML='<div class="section">Series played</div><div class="'+(standings?'pastList':'')+'">'+history+'</div>'+standings;
  aside.scrollTop=0;
  const list=aside.querySelector('.pastList');
  if(list)list.scrollTop=list.scrollHeight;
  else aside.scrollTop=aside.scrollHeight;
  const selected=aside.clientHeight>=360&&aside.querySelector('div.row.on');
  if(selected&&selected.getBoundingClientRect().bottom>aside.getBoundingClientRect().bottom)aside.scrollTop+=selected.getBoundingClientRect().bottom-aside.getBoundingClientRect().bottom+8;
 }
 function show(){
  const g=ms[pos],next=ms[pos+1],won=g.winner===id,{st,data}=boards[g.si];
  if(!next)playing=false;
  const wins=ms.slice(0,pos+1).filter(x=>x.winner===id).length;
  const day=d=>dates.indexOf(d)+1;
  const place=e.standings?.find(r=>r.teamId===id)?.placement;
  const champion=!next&&place===1&&Number(e.plan?.at(-1)?.advance??1)===1;
  dialog.style.setProperty('--tone',champion?'#f7cb68':won?'#62efc6':'#ff8293');
  q('.meta').innerHTML='<div class="clip"><div class="small">'+escape(eventLabel(e.name))+' &nbsp; / &nbsp; '+escape(stageLabel[st.type]||st.type)+'</div><h1 class="clip">'+html(id)+'</h1></div><div class="record"><div class="small">Series W–L</div><b>'+wins+' – '+(pos+1-wins)+'</b></div>';
  const dayLabel=dates.length>1&&day(g.date)?'Day '+day(g.date)+' &nbsp; / &nbsp; ':'';
  q('.label').innerHTML='<div class="small">'+dayLabel+escape(g.date||'')+'</div><h2>'+escape(runTitle(g))+'</h2>';
  let cue=won?'Series won':'Series lost',sub='';
  if(!next){
   const dest=feeds.map(r=>routeStatus(r,order,id,true)).filter(r=>r&&['in','bonus'].includes(r.kind)).map(r=>r.text);
   cue=champion?'Champion':st.type==='groups'?'League complete':place===2&&Number(e.plan?.at(-1)?.advance??1)===1?'Runner-up':won?'Run complete':'Eliminated';
   sub=[place?'Final position #'+place:'',...dest].filter(Boolean).join(' · ');
  }else if(g.si!==next.si){
   cue='Qualified for '+stageLabel[boards[next.si].st.type];
   sub=(next.date!==g.date&&day(next.date)?'Day '+day(next.date)+' · ':'')+boards[next.si].st.seeds.length+' clubs';
  }else if(st.openDays&&g.s.r<7&&next.s.r>=7){
   cue='Qualified for Day 2';sub='Top 256 · '+(next.s.side==='lower'?'Lower':'Upper')+' bracket';
  }else if(!won&&next.s.side==='lower'&&g.s.side==='upper'){cue='Into the lower bracket';sub=runTitle(next);}
  else if(next.date!==g.date&&day(next.date)&&!['swiss','gsl'].includes(st.type)){cue=(st.type==='groups'?'Next matchday':'Through to Day '+day(next.date));sub=runTitle(next);}
  else sub='Next · '+runTitle(next);
  camera(g,data);
  view.querySelector('.callout')?.remove();
  view.insertAdjacentHTML('beforeend','<div class="callout" aria-live="polite"><b>'+escape(cue)+'</b><p>'+escape(sub)+'</p></div>');
  sidePanel(g,st);
  q('.track').innerHTML=ms.map((x,i)=>'<button data-index="'+i+'" aria-label="Series '+(i+1)+'" title="'+escape(runTitle(x))+'" class="'+(i===pos?'now':i<pos?'past':'')+(i&&ms[i-1].si!==x.si?' break':'')+'"></button>').join('');
  q('.count').textContent=(pos+1)+' / '+ms.length;
  q('[data-do=back]').disabled=!pos;q('[data-do=next]').disabled=!next;
  q('.play').textContent=playing?'Pause':next?'Play':'Replay';
  queue();
 }
 function action(a,i){
  if(a==='close'){dialog.close();return;}
  if(a==='play'){
   if(pos===ms.length-1){pos=0;old=null;playing=true;show();return;}
   playing=!playing;q('.play').textContent=playing?'Pause':'Play';queue();return;
  }
  playing=false;
  pos=Math.max(0,Math.min(ms.length-1,i!=null?Number(i):pos+(a==='next'?1:-1)));show();
 }
 dialog.onclick=ev=>{ev.stopPropagation();const b=ev.target.closest('button');if(b)action(b.dataset.do,b.dataset.index);};
 dialog.onkeydown=ev=>{
  ev.stopPropagation();
  if(ev.target.matches('input,select'))return;
  const a={ArrowLeft:'back',ArrowRight:'next',' ':'play'}[ev.key];
  if(a){ev.preventDefault();action(a);}
 };
 filter.oninput=()=>{if(playing)action('play');options();};
 filter.onkeydown=ev=>{if(ev.key==='Enter'&&!picker.disabled){playing=!reduced;choose(ids[Number(picker.value||picker.options[1]?.value)]);picker.focus();}};
 picker.onchange=()=>{playing=!reduced;choose(ids[Number(picker.value)]);};
 q('.speed').onchange=queue;
 const resize=new ResizeObserver(()=>{if(ms&&dialog.open)camera(ms[pos],boards[ms[pos].si].data);});
 const cleanup=()=>{clearTimeout(timer);resize.disconnect();anim?.cancel();host.remove();};
 dialog.onclose=cleanup;
 document.body.append(host);dialog.showModal();
 choose(byTeam.has(preferred)?preferred:byTeam.has(c.userTeamId)?c.userTeamId:order.find(x=>byTeam.has(x))??ids[0]);
 resize.observe(view);
};

class Explorer extends HTMLElement{
 connectedCallback(){
  if(this.shadowRoot)return;
  const c=C(),e=c?.customTournaments?.events?.find(e=>String(e.id)===this.dataset.event),stage=e?.stages?.[+this.dataset.stage];
  if(!stage)return;
  this.day=stage.openDays?Number(this.dataset.day||(stage.round>=7?2:1)):0;
  this.ev=e;this.stage=stage;this.data=layout(stage,this.day);
  this.route=standings(c,e,stage,this.data);
  if(this.day===1){
    const rows=new Map(),qualifiers=new Set();
    for(const lane of this.data.lanes)for(const g of lane.cols.at(-1).items)qualifiers.add(g);
    for(const g of this.data.games)if(g.winner!=null){
      if(g.s.side==='lower')rows.set(g.winner===g.a?g.b:g.a,[{kind:'out',text:'Eliminated'}]);
      if(qualifiers.has(g))rows.set(g.winner,[{kind:'in',text:'Day 2 · '+g.s.side}]);
    }
    this.route={rows,qualifiers,target:'Day 2 · Top 256',dest:'Day 2',feeds:[]};
  }
  if(this.day===2)for(const id of this.route.rows.keys())if(!this.data.teams.has(id))this.route.rows.delete(id);
  this.passed=[...this.route.rows].filter(([,rows])=>rows.some(r=>['in','bonus'].includes(r.kind)));
  for(const l of this.data.lanes){
    if(l.qualified)continue;
    const last=l.cols.at(-1),fin=last.items.filter(g=>this.route.qualifiers.has(g)||(stage.type==='hybrid'&&g.s.stage==='final'));
    if(fin.length){
      l.finishers=fin;
      l.cols.push({title:this.route.dest?'Qualified':this.route.feeds.length?'Qualified':'Champion',items:[],x:last.x+X});
      l.width+=X;
    }
  }
  this.clubs=new Map(c.teams.map(t=>[t.id,t]));this.fx=new Map(c.fixtures.map(f=>[f.id,f]));
  const key=[c.startDate,c.userTeamId,e.id,e.startDate,this.dataset.stage,this.day].join('/');
  this.mem=memory.get(key)||{scale:1};
  if(memory.size>40)memory.delete(memory.keys().next().value);
  memory.set(key,this.mem);
  const root=this.attachShadow({mode:'open'});
<<<<<<< HEAD
  window.__crBadgeRoot?.(root);
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  this.q=sel=>root.querySelector(sel);
  if(!this.data.lanes.length){root.innerHTML='<p>Waiting for the draw.</p>';return;}
  root.innerHTML='<style>'+css+'</style><section class="frame"><header><div class="brand"><span class="number">'+String(+this.dataset.stage+1).padStart(2,'0')+'</span><div><small>'+escape(this.data.teams.size)+' teams · '+escape(e.name)+'</small>'+escape(this.dataset.title)+'</div></div><div class="find"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#90b5de" stroke-width="2.4"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg><input type="search" autocomplete="off" placeholder="Search teams…" aria-label="Search teams" spellcheck="false"><div class="results" aria-live="polite"></div></div>'+button('expand','Expand')+'</header><nav>'+
  this.data.lanes.map(l=>button(l.lane,l.lane.startsWith('group')?'Group '+String.fromCharCode(65+Number(l.lane.slice(5))):l.lane==='hybrid'?'Full bracket':l.lane==='all'?'Matches':l.lane==='upper'?'Upper':'Lower')).join('')+button('through','Qualified ('+this.passed.length+')')+button('unplayed','Unplayed ('+this.pending().length+')')+button('active','Current round')+
  (this.data.teams.has(c.userTeamId)?button('mine','My team'):'')+'<span class="grow"></span><div class="tools">'+button('out','−')+button('reset','100%')+button('in','+')+'</div></nav><div class="jumpbar"></div><section class="queue" hidden></section><div class="heads"></div><div class="view" tabindex="0" aria-label="Drag to pan or scroll the bracket"><div class="space"><div class="board"></div></div></div><footer><span class="status" role="status"></span><span class="grow"></span><span class="help">Drag to pan · Click a match for details</span></footer><dialog class="detail"></dialog></section><dialog class="big"></dialog>';
  if(this.day){
    const cfg=e.plan[this.dataset.stage];
    this.q('nav').insertAdjacentHTML('beforebegin','<div class="days">'+[1,2].map(n=>'<button type="button" data-act="day'+n+'" class="'+(n===this.day?'on':'')+'"><b>Day '+n+' · '+(n===1?'Open field':'Top 256')+'</b><span>'+escape(n===1?cfg.start:cfg.end)+' · '+(n===1?'BO3 → 256':'BO3 / BO5 → Swiss')+'</span></button>').join('')+'</div>');
  }
  if(stage.type!=='hybrid')this.q('nav').insertAdjacentHTML('beforeend',button('fit','Fit bracket'));
  if(stage.type==='hybrid')this.q('nav').insertAdjacentHTML('beforeend',button('fit','Fit bracket')+'<span style="color:#ffbc5f">– – Loser drops</span>');
  this.q('nav').insertAdjacentHTML('beforeend',button('map','Map')+button('run','Team run')+button('cut','Qualification')+button('future','Hide played'));
  const eventual=routes(c,e).map(t=>t.name+' · '+t.places+(t.extra?' + 1':'')).join(' / ');
  this.q('nav').insertAdjacentHTML('afterend','<div class="routes"><b>'+escape((this.route.dest?'Next · ':'')+this.route.target+(eventual&&this.route.dest?'   |   Event berths · '+eventual:''))+'</b>'+legend+'</div>');
  this.view=this.q('.view');this.input=this.q('input');this.list=this.q('.results');
  this.q('footer').insertAdjacentHTML('beforebegin','<canvas hidden width="280" height="120" style="position:absolute;bottom:40px;right:26px;z-index:10;background:#111720;border:1px solid #72859b;cursor:crosshair;touch-action:none"></canvas>');
  this.map=this.q('canvas');
  if(this.map?.getContext){
    const pan=ev=>{
      const r=this.map.getBoundingClientRect();
      this.view.scrollLeft=(ev.clientX-r.left)/r.width*this.lane.width*this.mem.scale-this.view.clientWidth/2;
      this.view.scrollTop=(ev.clientY-r.top)/r.height*this.lane.height*this.mem.scale-this.view.clientHeight/2;
    };
    this.map.onpointerdown=ev=>{this.map.setPointerCapture(ev.pointerId);pan(ev)};
    this.map.onpointermove=ev=>{if(ev.buttons===1)pan(ev)};
  }
  this.index=[...this.data.teams].map(([id,matches])=>({id,matches,name:this.name(id),norm:norm(this.name(id))})).sort((a,b)=>a.name.localeCompare(b.name));
  if(['swiss','gsl','groups'].includes(stage.type))this.history();
  this.shortcuts();
  this.bind();
  this.setLane(this.mem.lane||this.data.lanes[0].lane,true);
  this.page(this.mem.page||(["swiss","groups"].includes(stage.type)?"history":"canvas"));
  if(stage.type==='hybrid'&&this.mem.fit!==false)this.fit();
  this.resize=new ResizeObserver(()=>{if(stage.type==='hybrid'&&this.mem.fit&&this.view.clientWidth)this.fit();else this.paint();});this.resize.observe(this.view);
 }
 disconnectedCallback(){this.resize?.disconnect();cancelAnimationFrame(this.raf);}
 name(id){return this.clubs.get(id)?.name??'To be decided';}
 fit(){
  if(!this.view.clientWidth)return;
  this.mem.fit=true;
  const z=Math.min(1,(this.view.clientWidth-4)/this.lane.width,(this.view.clientHeight-4)/this.lane.height);
  if(z>0&&this.mem.scale!==z){this.mem.scale=z;this.setLane(this.lane.lane);}
 }
 model(){return this.projection??=projections(C(),this.ev?.format);}
 forecast(g){
   const f=this.fx.get(g.s.fixtureId);
   if(g.forecast)return g.forecast;
   if(g.s.preMatch){
     this.people??=new Map((C().players||[]).map(p=>[p.id,p.name]));
     return g.forecast=g.s.preMatch.map(([ovr,game,series,list])=>({ovr,game,series,players:list.map(([id,rating])=>({name:this.people.get(id)??'Player '+id,rating}))}));
   }
   if(g.winner!=null||f?.played||f?.games?.length)return g.forecast=[0,1].map(()=>({ovr:'—',game:'—',series:'—',players:[]}));
   return g.forecast??=this.model().pair(g.a,g.b,g.s.bestOf??f?.bestOf);
 }
 rating(id){
   const r=this.model().roster(id);
   return r?'<span class="ovr">'+r.avg.toFixed(1)+' OVR</span>':'';
 }
 stats(g,i){
   const r=this.forecast(g)[i];
   const single=r.series==='—'&&r.game!=='—';
   return '<span class="forecast" title="Estimated '+(single?'single-game':'series')+' win chance"><span>'+r.ovr+' OVR</span><strong>'+r.series+'</strong></span>';
 }
 prediction(g){
   const globalTag=id=>{
    const pos=this.ev.field?.indexOf(id)??-1;
    return pos<0?'':'#'+(pos+1)+' · ';
   };
   const rows=this.forecast(g).map((r,i)=>'<tr><td>'+(this.ev.regionalSeeds?.[i?g.b:g.a]?'<strong style="color:#a5bbd1;font-size:.86em">'+globalTag(i?g.b:g.a)+escape(this.ev.regionalSeeds[i?g.b:g.a])+'</strong> &nbsp; ':'')+escape(this.name(i?g.b:g.a))+'</td><td>'+r.ovr+'</td><td>'+r.game+'</td><td>'+r.series+'</td></tr>').join('');
   const lineups=this.forecast(g).map((r,i)=>'<p><b>'+escape(this.name(i?g.b:g.a))+'</b><br>'+ (r.players.map(p=>escape(p.name)+' ('+p.rating+')').join(' · ')||'Lineup unavailable')+'</p>').join('');
   return '<section class="prediction"><small>'+(g.s.preMatch?'Pre-match estimate':this.result(g).winner!=null?'Pre-match data unavailable':'Provisional estimate')+'</small><table><tr><th>Team</th><th>OVR</th><th>Game</th><th>Series</th></tr>'+rows+'</table><details><summary>Lineups and calculation</summary>'+lineups+'Starting roster at scheduling, with open slots filled by rating. Estimates assume independent games from 0–0. They ignore results, form and fatigue. A dash means information is missing.</details></section>';
 }
 flags(id){return (this.route?.rows.get(id)||[]).map(chip).join('');}
 sides(g){
   const {winner,score}=this.result(g),pair=this.forecast(g);
   const side=(id,i)=>{
     const r=pair[i],won=winner==null?'':winner===id?'won':'lost';
     return '<span class="side '+won+(id===C().userTeamId?' my':'')+'"><span class="leftovr">'+r.ovr+'<sub>OVR</sub></span>'+this.logo(id)+'<b title="'+escape(this.name(id))+'">'+escape(this.name(id))+'</b><i>'+escape(score[i]??'')+'</i></span>';
   };
   const bar=i=>{
     const id=i?g.b:g.a,ms=this.data.teams.get(id);
     const day2=this.stage.openDays&&g.winner===id&&((g.s.r===6&&g.s.side==='lower')||(g.s.r===5&&g.s.side==='upper'));
     const label=day2?chip({kind:'in',text:'Day 2'}):ms?.at(-1)===g||this.clinch(g,id)?this.flags(id):'';
     return '<span class="prob"><b>'+pair[i].series+'</b> win'+label+'</span>';
   };
   return bar(0)+side(g.a,0)+side(g.b,1)+bar(1);
 }
 clinch(g,id){
   if(id==null||g.winner!==id)return false;
   if(this.route?.qualifiers.has(g))return true;
   if(this.stage.type==='hybrid'&&this.route?.feeds.some(t=>t.places===4))
     return (g.s.r===0&&g.s.side==='upper')||g.s.r===1;
   return false;
 }
 setLane(id,restore=false){
  const lane=this.lane=this.data.lanes.find(l=>l.lane===id)||this.data.lanes[0],z=this.mem.scale;
  this.mem.lane=lane.lane;
  for(const el of this.shadowRoot.querySelectorAll('nav button'))el.classList.toggle('on',el.dataset.act===lane.lane);
  if(this.mem.page!=="history"&&this.mem.page!=="results")this.zoomLabel(z);
  this.q('.space').style.cssText='width:'+lane.width*z+'px;height:'+lane.height*z+'px';
  this.q('.board').style.transform='scale('+z+')';
  this.q('.heads').innerHTML=lane.cols.map(col=>'<div style="left:'+col.x*z+'px;width:'+W*z+'px">'+escape(col.title)+'<em>'+(col.bo?'BO'+escape(col.bo):'')+'</em></div>').join('');
  this.view.scrollLeft=restore?(this.mem.x||0):0;this.view.scrollTop=restore?(this.mem.y||0):0;
  this.paint();
 }
 pending(){
   return this.data.games.filter(g=>{
     const f=this.fx.get(g.s.fixtureId);
     return f&&!f.played&&g.winner==null&&g.a!=null&&g.b!=null;
   }).sort((a,b)=>String(this.fx.get(a.s.fixtureId).date).localeCompare(String(this.fx.get(b.s.fixtureId).date))||a.index-b.index);
 }
 pendingHtml(){
   const c=C(),ms=this.pending(),rows=ms.map(g=>{
     const f=this.fx.get(g.s.fixtureId);
     const state=[g.a,g.b].includes(c.userTeamId)?'My team':f.id===c.uxWatchFixtureId?'Queued':f.date<=c.currentDate?'Due now':'Upcoming';
     return '<button type="button" data-game="'+g.index+'"><span>'+escape(g.title)+' · BO'+escape(g.s.bestOf)+'<br>'+escape(f.date)+'</span><b>'+escape(this.name(g.a))+' '+this.stats(g,0)+' vs '+escape(this.name(g.b))+' '+this.stats(g,1)+'</b><strong>'+state+'</strong></button>';
   });
   return rows.join('')||'<p>No unplayed series scheduled for this stage.</p>';
 }
 shortcuts(){
   const bar=this.q('.jumpbar'),pools=[...new Set(this.data.games.map(g=>g.pool).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
   const choices=(label,items)=>'<select aria-label="'+label+'"><option value="">'+label+'</option>'+items.map(([name,id])=>'<option value="'+id+'">'+escape(name)+'</option>').join('')+'</select>';
   const rounds=new Map(),byPool=new Map();
   for(const g of this.data.games){
     if(g.pool){if(!byPool.has(g.pool))byPool.set(g.pool,[]);byPool.get(g.pool).push(g);}
     const key=g.title.replace(/^Pool [AB]\d+ · /,'');
     if(!rounds.has(key))rounds.set(key,[]);
     rounds.get(key).push(g);
   }
   bar.innerHTML=(pools.length?choices('Jump to pool',pools.map(p=>['Pool '+p,this.best(byPool.get(p)).index])):'')+
     choices('Jump to round',[...rounds].map(([key,ms])=>[key,this.best(ms).index]))+'<span class="grow"></span><span>'+this.data.games.filter(g=>g.winner!=null||this.fx.get(g.s.fixtureId)?.played).length+' series complete</span>';
   bar.onchange=e=>{if(e.target.value==='')return;this.jump(this.data.games.find(g=>g.index===+e.target.value));e.target.value='';};
 }
 history(){
   const s=this.stage,F=window.__ctFormat,groups=s.groups||[s.seeds];
   const count=Math.max(s.type==='swiss'?2*(s.wins||3)-1:0,...s.slots.map(x=>x.r+1));
   const summary=[],rounds=[],byes=new Set();
   for(const x of s.slots)if(x.teamA===-1||x.teamB===-1)byes.add(x.r+'|'+x.winner);
   for(const [i,ids] of groups.entries()){
     const group=groups.length>1?'Group '+String.fromCharCode(65+i):'';
     const ordered=s.order?s.order.filter(id=>ids.includes(id)):F.ranked(s,ids);
     const games=this.data.games.filter(g=>groups.length===1||g.s.group===i);
     const row=ordered.map((id,k)=>{
       const matches=this.data.teams.get(id)||[];
       const byRound=new Map();
       for(const game of matches)if(!byRound.has(game.s.r))byRound.set(game.s.r,game);
       let w=0,l=0,diff=0;
       const cells=Array.from({length:count},(_,r)=>{
         const g=byRound.get(r);
         if(!g){
           if(byes.has(r+'|'+id)){w++;return '<td>BYE</td>';}
           return '<td></td>';
         }
         const home=g.a===id,opp=home?g.b:g.a,{score,winner}=this.result(g);
         const won=winner===id;
         if(winner!=null){if(won)w++;else l++;if(score.length===2)diff+=(home?1:-1)*(score[0]-score[1]);}
         const result=score.length===2?score[home?0:1]+':'+score[home?1:0]:winner==null?'vs':won?'W':'L';
         const label=escape((winner==null?'Upcoming vs ':won?'Won against ':'Lost to ')+this.name(opp)+' · '+result);
         return '<td><button type="button" class="tile '+(winner==null?'':won?'success':'defeat')+'" data-game="'+g.index+'" title="'+label+'" aria-label="'+label+'"><strong>'+escape(result)+'</strong>'+this.logo(opp)+'<span class="tilepct" title="Your team’s estimated series win chance">'+this.forecast(g)[home?0:1].series+'</span></button></td>';
       }).join('');
       return '<tr class="rank '+(this.route?.rows.get(id)?.[0]?.kind||'live')+'"><td><button type="button" class="club" data-club="'+escape(id)+'"><em>'+(k+1)+'</em>'+this.rating(id)+this.logo(id)+'<b>'+escape(this.name(id))+'</b></button>'+this.flags(id)+'</td><td><b>'+w+'–'+l+'</b></td><td>'+(diff>0?'+':'')+diff+'</td>'+cells+'</tr>';
     }).join('');
     const label=group?'<h3>'+group+'</h3>':'';
     summary.push(label+'<div class="matrix"><table><thead><tr><th>Team</th><th>W–L</th><th>+/−</th>'+Array.from({length:count},(_,i)=>'<th>Round '+(i+1)+'</th>').join('')+'</tr></thead><tbody>'+row+'</tbody></table></div>');
     const buckets=new Map();
     for(const g of games){
       const key=s.type==='gsl'?g.title.split(' · ').at(-1):'Round '+(g.s.r+1);
       if(!buckets.has(key))buckets.set(key,[]);
       buckets.get(key).push(g);
     }
     rounds.push(label+[...buckets].map(([key,list])=>'<details open><summary>'+escape(key)+' Matches</summary>'+list.map(g=>{
        const {winner,score}=this.result(g);
        const club=(id,reverse)=>'<span class="opponent '+(winner!=null&&winner===id?'victor':'')+'">'+(reverse?this.logo(id):'')+'<b>'+escape(this.name(id))+'</b>'+this.stats(g,reverse?1:0)+(!reverse?this.logo(id):'')+'</span>';
        return '<button type="button" class="series" data-game="'+g.index+'" title="'+escape(g.title+' · BO'+g.s.bestOf)+'">'+club(g.a,false)+'<strong>'+escape(score[0]??'–')+'</strong><i>i</i><strong>'+escape(score[1]??'–')+'</strong>'+club(g.b,true)+'</button>';
     }).join('')+'</details>').join(''));
   }
   this.q('nav').insertAdjacentHTML('beforeend',button('history','Standings')+button('results','Detailed Results'));
   this.q('footer').insertAdjacentHTML('beforebegin','<section class="history" hidden><div class="sheet">'+summary.join('')+'</div></section><section class="history resultsPage" hidden><div class="sheet"><h2>Detailed Results</h2>'+rounds.join('')+'</div></section>');
 }
 result(g){
   const f=this.fx.get(g.s.fixtureId);
   return {winner:g.winner??(f?.played?(f.homeWins>f.awayWins?f.homeId:f.awayId):null),score:g.s.score||(f?.played||f?.games?.length||f?.upperAdvantage?[f.homeWins,f.awayWins]:g.s.upperAdvantage?[1,0]:[])};
 }
 logo(id){
<<<<<<< HEAD
   const t=id==null?null:this.clubs.get(id)||this.clubs.get(Number(id));
   return '<span class="ko-emblem" aria-hidden="true">'+(t?(window.__crTeamMark?.(t)||crest(t,'small')):'')+'</span>';
=======
   const t=this.clubs.get(id);
   return '<span class="ko-emblem" aria-hidden="true">'+(t?crest(t,'small'):'')+'</span>';
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 }
 zoomLabel(z){
   const reset=this.q('[data-act=reset]');
   reset.textContent=Math.round(z*100)+'%';
   reset.title='Reset zoom to 100%';
   this.q('[data-act=in]').title='Zoom in';
   this.q('[data-act=out]').title='Zoom out';
 }
 sheetZoom(action){
   const prev=this.mem.tableScale||1;
   const z=this.mem.tableScale=action==='reset'?1:Math.max(.3,Math.min(1.5,Math.round((prev+(action==='in'?.1:action==='out'?-.1:0))*100)/100));
   for(const sheet of this.shadowRoot.querySelectorAll('.sheet')){
     sheet.style.zoom=String(z);
     sheet.style.setProperty('--table-height',(55/z)+'vh');
   }
   this.zoomLabel(z);
 }
 page(key){
   const grid=key==='history',results=key==='results',queue=key==='unplayed'||key==='through',canvas=!grid&&!results&&!queue;
   this.q('.queue').hidden=!queue;
   if(queue)this.q('.queue').innerHTML=key==='through'?(this.passed.map(([id,rows])=>'<button type="button" data-club="'+escape(id)+'"><span>'+this.rating(id)+this.logo(id)+'</span><b>'+escape(this.name(id))+'</b><div>'+rows.filter(r=>r.kind==='in'||r.kind==='bonus').map(chip).join('')+'</div></button>').join('')||'<p>No confirmed qualifiers yet.</p>'):this.pendingHtml();
   for(const el of this.shadowRoot.querySelectorAll('.view,.heads,.jumpbar'))el.hidden=!canvas;
   this.q('.tools').hidden=queue;
   const fit=this.q('[data-act=fit]');
   if(fit){fit.hidden=queue;fit.textContent=canvas?'Fit bracket':'Fit width';}
   if(grid||results)this.sheetZoom();else if(canvas)this.zoomLabel(this.mem.scale);
   for(const el of this.shadowRoot.querySelectorAll('.history'))el.hidden=el.classList.contains('resultsPage')?!results:!grid;
   for(const el of this.shadowRoot.querySelectorAll('nav button'))el.classList.toggle('on',el.dataset.act===(canvas?this.lane.lane:key));
   this.q('footer .help').textContent=canvas?'Drag to pan · Click a match for details':'Select a score or match for details';
   if(this.map&&key!=='canvas')this.map.hidden=true;
   this.mem.page=key;
   if(canvas)this.paint();
 }
 paint(){
  const {scrollLeft:x,scrollTop:y,clientWidth:w,clientHeight:h}=this.view,z=this.mem.scale;
  this.mem.x=x;this.mem.y=y;
  for(const el of this.q('.heads').children)el.style.transform='translateX('+-x+'px)';
  const left=x/z-140,right=(x+w)/z+140,top=y/z-180,bottom=(y+h)/z+180;
  if(this.map&&!this.map.hidden&&this.map.getContext){
   const ctx=this.map.getContext('2d'),sx=280/this.lane.width,sy=120/this.lane.height;
   ctx.clearRect(0,0,280,120);
   for(const col of this.lane.cols)for(const g of col.items){
    ctx.fillStyle=this.mem.team!=null&&[g.a,g.b].includes(this.mem.team)?'#54efa3':g.winner==null?'#98acbf':'#465263';
    ctx.fillRect(g.x*sx,g.y*sy,W*sx,Math.max(1,H*sy));
   }
   ctx.strokeStyle='#fff';ctx.strokeRect(x/z*sx,y/z*sy,Math.min(w/z*sx,279),Math.min(h/z*sy,119));
  }
  const visible=()=>this.lane.cols.filter(c=>c.x+W>=left&&c.x<=right).flatMap(c=>c.items.filter(g=>g.y+H>=top&&g.y<=bottom));
  const board=this.q('.board');
  if(this.bounds&&this.bounds.lane===this.lane&&this.bounds.z===z&&this.bounds.hit===this.mem.hit&&left>=this.bounds.left-110&&right<=this.bounds.right+110&&top>=this.bounds.top-140&&bottom<=this.bounds.bottom+140)return;
  this.bounds={left,right,top,bottom,z,hit:this.mem.hit,lane:this.lane};
  const shown=visible().filter(g=>!this.future||g.winner==null),lines=[],drops=[];
  for(const {lane,from:a,to:b,drop} of this.data.paths){
    if(this.future&&a.winner!=null||lane!==this.lane.lane||a.x+W>right||b.x<left||Math.min(a.y,b.y)>bottom||Math.max(a.y,b.y)+H<top)continue;
    const start=a.x+W,end=b.x,mid=end-28;
    if(drop){drops.push('M'+start+' '+(a.y+83)+' H'+(start+12)+' V'+(b.y+67)+' H'+end);continue;}
    lines.push('M'+start+' '+(a.y+83)+' H'+mid+' V'+(b.y+83)+' H'+end);
  }
  let extras='';
  if(this.lane.qualified){
    const l=this.lane;
    extras=l.cols.map((c,i)=>'<div class="branch" style="left:'+c.x+'px;top:'+l.split+'px;width:'+W+'px">'+(i===2?'Qualified':l.labels[2+i])+'</div>').join('');
    for(const g of l.qualified){
      const x=l.cols[2].x,y=g.y+83,id=this.result(g).winner;
      lines.push('M'+(g.x+W)+' '+y+' H'+x);
      extras+='<div class="qualification '+(id==null?'pending':'')+'" style="left:'+x+'px;top:'+(y-26)+'px;width:'+W+'px">'+this.logo(id)+'<div><b>'+escape(id==null?'To be decided':this.name(id))+'</b><br>'+escape(this.route?.dest||'Qualified')+'</div>'+'</div>';
    }
  }
  if(this.lane.finishers){
    const x=this.lane.cols.at(-1).x;
    for(const g of this.lane.finishers){
      if(g.y+H<top||g.y>bottom||x<left||g.x+W>right)continue;
      const y=g.y+83,id=this.result(g).winner;
      lines.push('M'+(g.x+W)+' '+y+' H'+x);
      extras+='<div class="qualification '+(id==null?'pending':'')+'" style="left:'+x+'px;top:'+(y-32)+'px;width:'+W+'px;height:64px">'+this.logo(id)+'<div><b>'+escape(id==null?'To be decided':this.name(id))+'</b><br>'+escape(this.route.target)+'</div></div>';
    }
  }
  board.innerHTML='<svg class="wires" width="'+this.lane.width+'" height="'+this.lane.height+'"><path d="'+lines.join(' ')+'"/><path class="drop" d="'+drops.join(' ')+'"/></svg>'+extras+shown.map(g=>{
    const f=this.fx.get(g.s.fixtureId),ready=f&&!f.played&&g.winner==null;
    return '<button type="button" class="game'+(g.index===this.mem.hit||this.mem.team!=null&&[g.a,g.b].includes(this.mem.team)?' hit':'')+'" data-game="'+g.index+'" '+(ready?'data-ready':'')+' style="left:'+g.x+'px;top:'+g.y+'px" title="'+escape(this.name(g.a)+' vs '+this.name(g.b)+' · '+g.title+(ready?' · Match options':''))+'"><span class="meta"><span>'+escape(g.title)+'</span><strong>'+(ready?'▶ ':'')+'BO'+escape(g.s.bestOf)+'</strong></span>'+this.sides(g)+'</button>';
  }).join('');
 }
 best(matches){
  return matches.find(g=>{const f=this.fx.get(g.s.fixtureId);return f&&!f.played&&g.winner==null;})||matches.find(g=>g.winner==null)||matches.at(-1);
 }
 jump(g,team=null){
  if(!g)return;
  if(this.mem.page!=='canvas')this.page('canvas');
  if(this.future&&g.winner!=null){this.future=false;this.q('[data-act=future]').textContent='Hide played';this.bounds=null;}
  this.mem.hit=g.index;this.mem.team=team;
  if(g.lane!==this.lane.lane)this.setLane(g.lane);
  const z=this.mem.scale;
  this.view.scrollLeft=(g.x+W/2)*z-this.view.clientWidth/2;
  this.view.scrollTop=(g.y+H/2)*z-this.view.clientHeight/2;
  this.paint();
  const matches=this.data.teams.get(team)||[],i=matches.indexOf(g);
  this.q('.status').innerHTML=escape((team!=null?this.name(team)+' · ':'')+g.title)+(matches.length>1?' '+button('prev','‹')+' '+(i+1)+' / '+matches.length+' '+button('next','›'):'');
 }
 select(item){
  if(!item)return;
  this.input.value=item.name;this.list.replaceChildren();this.jump(this.best(item.matches),item.id);this.view.focus({preventScroll:true});
 }
 search(){
  const q=norm(this.input.value);this.cursor=0;
  if(!q){this.list.replaceChildren();this.q('.status').textContent='';this.mem.hit=null;this.mem.team=null;this.bounds=null;this.paint();return;}
  const results=this.found=this.index.filter(x=>x.norm.includes(q)).sort((a,b)=>a.norm.indexOf(q)-b.norm.indexOf(q)||a.name.length-b.name.length);
  this.list.innerHTML=results.length?results.slice(0,40).map((x,i)=>'<button type="button" data-choice="'+i+'" class="'+(i===0?'active':'')+'"><b>'+escape(x.name)+'</b><span>'+escape(this.best(x.matches).title)+'</span></button>').join(''):'<p>No results found</p>';
  this.list.scrollTop=0;
  if(results.length===1||results[0]?.norm===q)this.jump(this.best(results[0].matches),results[0].id);
  else {this.mem.hit=null;this.q('.status').textContent=results.length>40?'First 40 of '+results.length+' teams · Keep typing':results.length?results.length+' teams':'';this.paint();}
 }
 async detail(g){
  if(this.mem.page==="canvas")this.jump(g,this.data.teams.get(this.mem.team)?.includes(g)?this.mem.team:null);
  const dialog=this.q('.detail'),s=C(),f=this.fx.get(g.s.fixtureId);
  const mine=[g.a,g.b].includes(s.userTeamId);
  let msg='',action='';
  if(!window.hub)msg='Preview only. Watching is available inside Career Hub.';
  else if(f?.played||g.winner!=null)msg='This series has finished.';
  else if(mine)msg='This is your own series. Use the normal matchday controls.';
  else if(!f)msg='This fixture has not been scheduled yet.';
  else if((f.ctFormat&&f.ctFormat!=='3v3')||[g.a,g.b].some(id=>!this.clubs.get(id)||this.clubs.get(id).playerIds?.length<3))msg='Live viewing requires two eligible 3v3 squads.';
  else {
   const now=f.date<=s.currentDate;
   msg=now?'Watch this series with the community bots.':'Queue this series and advance to '+f.date+'.';
   if(s.uxWatchCustom===false)msg+=' Automatic simulation is on. Enable custom watch mode before advancing to hold other matches.';
   if(s.uxWatchFixtureId!=null&&s.uxWatchFixtureId!==f.id)msg+=' This replaces the queued match.';
   action=button(now?'watch':'queue',now?'Watch live':'Queue match','primary');
  }
  dialog.innerHTML='<article><small>'+escape(g.title)+' · BO'+escape(g.s.bestOf)+(f?' · '+escape(f.date):'')+'</small>'+this.sides(g)+'<div>'+[g.a,g.b].map(id=>this.flags(id)?'<p>'+escape(this.name(id))+' '+this.flags(id)+'</p>':'').join('')+'</div>'+this.prediction(g)+(window.__depthPair?.(s,g,this.forecast(g))||'')+'<p>'+escape(this.route.target)+'</p><p role="status">'+escape(msg)+'</p><div class="actions">'+button('close','Close')+action+'</div></article>';
  this.chosen=f;dialog.showModal();
 }
 async watch(now,btn){
  if(this.busy||!this.chosen)return;
  this.busy=true;btn.disabled=true;
  const f=this.chosen,notice=this.q('.detail p');
  try{
    const live=C().fixtures.find(x=>x.id===f.id&&x.ctId===this.ev.id);
    if(!live||live.played||live.homeId!==f.homeId||live.awayId!==f.awayId)throw Error('This fixture is no longer available.');
    const result=await window.hub.placeBet({kind:'uxwatch:'+JSON.stringify({a:'watch',fixtureId:f.id}),ref:0,teamId:0,stake:0});
    if(!result?.ok)throw Error(result?.error||'Could not queue the match.');
    if(result.career)S=result;
    window.__koQueued?.(f.id);
    if(now){
      notice.textContent='Opening match…';
      window.__depthCastStart?.(f.id);
      const started=await window.hub.playMatch(f.id,false);
      if(started?.ok===false)window.__depthCastStop?.(f.id);
      if(started?.ok===false)throw Error(started.error||'Could not start live viewing.');
    }
    this.q('.detail').close();
    if(this.q('.big').open)this.q('.big').close();
    render();
  }catch(e){notice.textContent=e.message;btn.disabled=false;}
  finally{this.busy=false;}
 }
 bind(){
  const root=this.shadowRoot,v=this.view,frame=this.q('.frame'),big=this.q('.big');
  this.input.oninput=()=>this.search();
  this.input.onfocus=()=>{if(this.input.value)this.search();};
  this.input.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();this.list.replaceChildren();return;}
    if(!this.found?.length||!this.list.childElementCount)return;
    if(e.key==='Enter'){e.preventDefault();this.select(this.found[this.cursor]);return;}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();this.list.children[this.cursor].classList.remove('active');
    const size=this.list.childElementCount;this.cursor=(this.cursor+(e.key==='ArrowDown'?1:-1)+size)%size;
    const el=this.list.children[this.cursor];el.classList.add('active');el.scrollIntoView({block:'nearest'});
  };
  root.addEventListener('wheel',e=>{
    if(!e.ctrlKey||!e.deltaY||!e.target.closest?.('.history'))return;
    e.preventDefault();e.stopPropagation();
    this.sheetZoom(e.deltaY>0?'out':'in');
  },{passive:false});
  root.addEventListener('focusout',e=>{if(!e.relatedTarget?.closest?.('.find'))this.list.replaceChildren();});
  root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'&&big.open&&!this.q('.detail').open){e.preventDefault();big.close();}});
  const resize=()=>{this.bounds=null;this.paint();const g=this.data.games.find(g=>g.index===this.mem.hit);if(g&&this.mem.page==='canvas')this.jump(g,this.mem.team);};
  big.onclose=()=>{root.insertBefore(frame,big);this.q('[data-act=expand]').textContent='Expand';resize();};
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!e.target.closest('.find'))this.list.replaceChildren();
    if(!b)return;
    e.stopPropagation();
    if(b.dataset.club!=null){
      this.select(this.index.find(x=>String(x.id)===b.dataset.club));
      this.view.scrollIntoView({block:'nearest'});return;
    }
    if(b.dataset.choice!=null)return this.select(this.found[+b.dataset.choice]);
    if(b.dataset.game!=null)return this.detail(this.data.games.find(g=>g.index===+b.dataset.game));
    const a=b.dataset.act;
    if(a==='map'){this.page('canvas');this.map.hidden=!this.map.hidden;this.paint();return;}
    if(a==='future'){
      this.future=!this.future;this.bounds=null;this.page('canvas');
      b.textContent=this.future?'Show all':'Hide played';this.paint();return;
    }
    if(a==='cut'){
      const ms=this.data.games.filter(g=>this.route.qualifiers.has(g)||this.stage.type==='hybrid'&&this.route.feeds.some(t=>t.places===4)&&((g.s.r===0&&g.s.side==='upper')||g.s.r===1));
      if(!ms.length){this.page('through');return;}
      this.cut=((this.cut??-1)+1)%ms.length;this.jump(ms[this.cut],null);return;
    }
    if(a==='run'){
      if(this.ev.status==='done'){window.__circuitRun(this.ev,this.mem.team);return;}
      const team=this.mem.team??C().userTeamId,ms=this.data.teams.get(team);
      if(!ms?.length){this.input.focus();this.q('.status').textContent='Search for a team first';return;}
      this.mem.scale=1;this.page('canvas');this.setLane(this.lane.lane);
      this.jump(this.best(ms),team);return;
    }
    if(a==='fit'){
      if(['history','results'].includes(this.mem.page)){
        const sheet=this.q('.history:not([hidden]) .sheet');
        this.sheetZoom('reset');
        const boxes=[...sheet.querySelectorAll('.matrix')];
        if(!boxes.length)boxes.push(sheet);
        const ratio=Math.min(1,...boxes.map(el=>el.clientWidth/Math.max(1,el.scrollWidth)));
        this.mem.tableScale=Math.max(.30,Math.floor(ratio*100)/100);
        this.sheetZoom();return;
      }
      this.page('canvas');this.fit();return;
    }
    if(a==='day1'||a==='day2'){
      if(+a.at(-1)===this.day)return;
      const next=this.cloneNode(false);next.dataset.day=a.at(-1);
      const expanded=big.open;if(expanded)big.close();
      this.replaceWith(next);if(expanded)next.q('[data-act=expand]').click();return;
    }
    if(a==='history'||a==='results'||a==='through'||a==='unplayed'){this.page(a);return;} if(this.data.lanes.some(l=>l.lane===a)){this.page('canvas');this.mem.hit=null;this.q('.status').textContent='';this.input.value='';this.setLane(a);}
    if(a==='mine')this.jump(this.best(this.data.teams.get(C().userTeamId)),C().userTeamId);
    if(a==='active')this.jump(this.best(this.data.games));
    if(a==='close')this.q('.detail').close();
    if(a==='watch'||a==='queue')this.watch(a==='watch',b);
    if(a==='prev'||a==='next'){
      const ms=this.data.teams.get(this.mem.team),i=ms.findIndex(g=>g.index===this.mem.hit);
      this.jump(ms[(i+ms.length+(a==='next'?1:-1))%ms.length],this.mem.team);
    }
    if(['in','out','reset'].includes(a)){
      if(this.mem.page==='history'||this.mem.page==='results'){this.sheetZoom(a);return;}
      this.mem.fit=false;
      const z=this.mem.scale,ratio=(a==='reset'?1:Math.max(.5,Math.min(1.5,z+(a==='in'?.125:-.125))))/z;
      this.mem.scale=z*ratio;this.mem.x=(v.scrollLeft+v.clientWidth/2)*ratio-v.clientWidth/2;this.mem.y=(v.scrollTop+v.clientHeight/2)*ratio-v.clientHeight/2;
      this.setLane(this.mem.lane,true);
    }
    if(a==='expand'){
      if(big.open)big.close();
      else{big.append(frame);big.showModal();b.textContent='Collapse';resize();}
    }
  });
  v.onscroll=()=>{cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(()=>this.paint());};
  let drag=null,suppress=false;
  v.ondragstart=e=>e.preventDefault();
  v.onpointerdown=e=>{
    suppress=false;
    if(e.button!==0||e.pointerType!=='mouse'||e.clientX-v.getBoundingClientRect().left>=v.clientWidth||e.clientY-v.getBoundingClientRect().top>=v.clientHeight)return;
    drag={x:e.clientX,y:e.clientY,left:v.scrollLeft,top:v.scrollTop,id:e.pointerId};
  };
  v.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||!(e.buttons&1))return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!suppress&&Math.hypot(dx,dy)<5)return;
    if(!suppress){v.setPointerCapture(e.pointerId);suppress=true;v.classList.add('drag');}
    v.scrollLeft=drag.left-dx;v.scrollTop=drag.top-dy;
  };
  v.onpointercancel=v.onlostpointercapture=v.onpointerup=()=>{drag=null;v.classList.remove('drag');};
  v.addEventListener('click',e=>{if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppress=false;}},true);
 }
}
customElements.define('ko-bracket',Explorer);
})();
