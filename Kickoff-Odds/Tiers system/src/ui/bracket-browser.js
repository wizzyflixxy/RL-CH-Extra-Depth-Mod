// Kickoff bracket explorer. All navigation is renderer-local, keyed by event and stage.
(function(){
'use strict';
if(typeof customElements==='undefined'||customElements.get('ko-bracket'))return;
const memory=new Map();
const escape=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const norm=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
const W=268,H=108,X=324,Y=135;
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
function layout(stage){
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
   if(bye)continue;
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
     const labels=ids.length===8?['UBQF','UBSF','LBQF','LBSF']:['Opening','Winners','Elimination','Decider'];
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
     c.bo=c.items[0].s.bestOf;
     let floor=20;
     for(const [j,g] of c.items.entries()){
       const parents=[g.s.a,g.s.b].filter(q=>q&&q.take!=='loser'&&q.l==null).map(q=>byId.get(q.from??q.w)).filter(p=>p&&p.lane===lane&&p.x!=null);
       const y=parents.length?parents.reduce((n,p)=>n+p.y,0)/parents.length:j*Y+20;
       Object.assign(g,{x:c.x,y:Math.max(floor,y),title:c.title});
       const group=g.s.group!=null?'Group '+String.fromCharCode(65+g.s.group)+' · ':'';
       const hybrid=lane==='upper'?['Upper QF','Semifinal','Grand final']:['Lower R1','Lower QF'];
       const stageName=stage.type==='swiss'?'Swiss R'+(g.s.r+1):stage.type==='gsl'?'GSL R'+(g.s.r+1):stage.type==='hybrid'?hybrid[i]:c.title;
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
.game{width:268px;height:108px;padding:0;position:absolute;text-align:left;overflow:hidden;background:#142742;border:1px solid #324d72;border-left:3px solid #446490;border-radius:7px;box-shadow:0 4px 10px #02091652;cursor:inherit}
.game[data-ready]{border-left-color:var(--ice);cursor:pointer}.drag .game{cursor:grabbing}.game:hover{border-color:var(--ice)}.game.hit{outline:3px solid var(--green);outline-offset:3px;box-shadow:0 0 24px #31ff9452;background:#123734;border-color:#49c789}
.side{height:42px;display:flex;align-items:center;gap:10px;padding-left:12px}.side+.side{border-top:1px solid #ffffff1a}.side b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1}.side i{font-style:normal;font-weight:800;width:38px;height:100%;display:grid;place-items:center;background:#0002}.won i{background:#1b65dc}.lost{color:#99abc3}.tbd{color:#8399b6;font-size:13px}.my b{color:#89deff}
.logo{width:24px;height:24px;display:grid;place-items:center;flex:none}.logo img,.logo svg,.logo>*{max-width:24px;max-height:24px;width:100%;height:100%;object-fit:contain;pointer-events:none}
footer{padding:10px 16px;font-size:12px;color:#b1c6e0;border-top:1px solid var(--line);background:#0d1b32}.status{color:var(--green);font-weight:700;overflow-wrap:anywhere}
.meta{height:22px;display:flex;align-items:center;justify-content:space-between;font-size:10px;font-weight:750;letter-spacing:.5px;padding:0 10px;background:#09172b;color:#a6c4ed;text-transform:uppercase}.meta strong{color:var(--ice)}
[hidden]{display:none!important}
.history{overflow:auto;max-height:clamp(380px,61vh,820px);padding:4px 16px 18px;scrollbar-color:#45618b #0c1930;background:#091425}
.big .history{max-height:none;flex:1;min-height:0}
.history h3{margin:18px 0 10px;color:#83d9ff;font-size:17px}
.matrix{overflow:auto;max-height:55vh;border:1px solid #253b58;border-radius:8px}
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
.history .logo,.qualification .logo{width:32px;height:32px}
.history .logo>*,.history .logo img,.qualification .logo>*{max-width:32px;max-height:32px}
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
.tools button{min-height:28px;border:1px solid #44474e}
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
@container(max-width:720px){.series .opponent{flex-wrap:wrap;gap:4px;padding:4px}.series .forecast{width:100%;align-items:center}.series .forecast strong{align-self:center}}
@container(max-width:600px){header{padding:10px;gap:8px}.brand{font-size:16px;flex-basis:100%}.find{max-width:none}nav{gap:5px;padding:8px}nav button{padding:5px 8px}.count{display:none}.view{height:360px}}
`;
const button=(a,t,cl='')=>'<button type="button" class="'+cl+'" data-act="'+a+'">'+t+'</button>';
class Explorer extends HTMLElement{
 connectedCallback(){
  if(this.shadowRoot)return;
  const c=C(),e=c?.customTournaments?.events?.find(e=>String(e.id)===this.dataset.event),stage=e?.stages?.[+this.dataset.stage];
  if(!stage)return;
  this.ev=e;this.stage=stage;this.data=layout(stage);
  this.clubs=new Map(c.teams.map(t=>[t.id,t]));this.fx=new Map(c.fixtures.map(f=>[f.id,f]));
  const key=[c.startDate,c.userTeamId,e.id,e.startDate,this.dataset.stage].join('/');
  this.mem=memory.get(key)||{scale:1};
  if(memory.size>40)memory.delete(memory.keys().next().value);
  memory.set(key,this.mem);
  const root=this.attachShadow({mode:'open'});
  this.q=sel=>root.querySelector(sel);
  if(!this.data.lanes.length){root.innerHTML='<p>Waiting for the draw.</p>';return;}
  root.innerHTML='<style>'+css+'</style><section class="frame"><header><div class="brand"><span class="number">'+String(+this.dataset.stage+1).padStart(2,'0')+'</span><div><small>'+escape(this.data.teams.size)+' teams · '+escape(e.name)+'</small>'+escape(this.dataset.title)+'</div></div><div class="find"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#90b5de" stroke-width="2.4"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg><input type="search" autocomplete="off" placeholder="Search teams…" aria-label="Search teams" spellcheck="false"><div class="results" aria-live="polite"></div></div>'+button('expand','Expand')+'</header><nav>'+
  this.data.lanes.map(l=>button(l.lane,l.lane.startsWith('group')?'Group '+String.fromCharCode(65+Number(l.lane.slice(5))):l.lane==='all'?'Matches':l.lane==='upper'?'Upper':'Lower')).join('')+button('unplayed','Unplayed ('+this.pending().length+')')+button('active','Current round')+
  (this.data.teams.has(c.userTeamId)?button('mine','My team'):'')+'<span class="grow"></span><div class="tools">'+button('out','−')+button('reset','100%')+button('in','+')+'</div></nav><div class="jumpbar"></div><section class="queue" hidden></section><div class="heads"></div><div class="view" tabindex="0" aria-label="Drag to pan or scroll the bracket"><div class="space"><div class="board"></div></div></div><footer><span class="status" role="status"></span><span class="grow"></span><span class="help">Drag to pan · Click a match for details</span></footer><dialog class="detail"></dialog></section><dialog class="big"></dialog>';
  this.view=this.q('.view');this.input=this.q('input');this.list=this.q('.results');
  this.index=[...this.data.teams].map(([id,matches])=>({id,matches,name:this.name(id),norm:norm(this.name(id))})).sort((a,b)=>a.name.localeCompare(b.name));
  if(['swiss','gsl'].includes(stage.type))this.history();
  this.shortcuts();
  this.bind();
  this.setLane(this.mem.lane||this.data.lanes[0].lane,true);
  this.page(this.mem.page||(stage.type==="swiss"?"history":"canvas"));
  this.resize=new ResizeObserver(()=>this.paint());this.resize.observe(this.view);
 }
 disconnectedCallback(){this.resize?.disconnect();cancelAnimationFrame(this.raf);}
 name(id){return this.clubs.get(id)?.name??'To be decided';}
 model(){return this.projection??=projections(C(),this.ev?.format);}
 forecast(g){
   const f=this.fx.get(g.s.fixtureId);
   return g.forecast??=this.model().pair(g.a,g.b,g.s.bestOf??f?.bestOf);
 }
 rating(id){
   const r=this.model().roster(id);
   return r?'<span class="ovr">'+r.avg.toFixed(1)+' OVR</span>':'';
 }
 stats(g,i){
   const r=this.forecast(g)[i];
   const single=r.series==='—'&&r.game!=='—';
   return '<span class="forecast" title="Current roster · Estimated '+(single?'single-game':'series')+' win chance"><span>'+r.ovr+' OVR</span><strong>'+r.series+'</strong></span>';
 }
 prediction(g){
   const rows=this.forecast(g).map((r,i)=>'<tr><td>'+escape(this.name(i?g.b:g.a))+'</td><td>'+r.ovr+'</td><td>'+r.game+'</td><td>'+r.series+'</td></tr>').join('');
   const lineups=this.forecast(g).map((r,i)=>'<p><b>'+escape(this.name(i?g.b:g.a))+'</b><br>'+ (r.players.map(p=>escape(p.name)+' ('+p.rating+')').join(' · ')||'Lineup unavailable')+'</p>').join('');
   return '<section class="prediction"><small>Roster estimate</small><table><tr><th>Team</th><th>OVR</th><th>Game</th><th>Series</th></tr>'+rows+'</table><details><summary>Lineups and calculation</summary>'+lineups+'Current starters, with open slots filled by rating. Estimates assume independent games from 0–0. They ignore results, form and fatigue. A dash means information is missing.</details></section>';
 }
 side(id,score='',won,stats=''){
   const t=this.clubs.get(id);
   return '<span class="side '+(!t?'tbd':won==null?'':won?'won':'lost')+(id===C().userTeamId?' my':'')+'"><span class="logo">'+(t?crest(t,'small'):'')+'</span><b>'+escape(this.name(id))+'</b>'+stats+'<i>'+escape(score)+'</i></span>';
 }
 sides(g){
   const fx=this.fx.get(g.s.fixtureId),score=g.s.score||((fx?.played||fx?.games?.length)?[fx.homeWins,fx.awayWins]:[]);
   return [g.a,g.b].map((id,i)=>this.side(id,score[i],g.winner==null?null:g.winner===id,this.stats(g,i))).join('');
 }
 setLane(id,restore=false){
  const lane=this.lane=this.data.lanes.find(l=>l.lane===id)||this.data.lanes[0],z=this.mem.scale;
  this.mem.lane=lane.lane;
  for(const el of this.shadowRoot.querySelectorAll('nav button'))el.classList.toggle('on',el.dataset.act===lane.lane);
  this.q('[data-act=reset]').textContent=Math.round(z*100)+'%';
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
   const rounds=new Map();
   for(const g of this.data.games){
     const key=g.title.replace(/^Pool [AB]\d+ · /,'');
     if(!rounds.has(key))rounds.set(key,[]);
     rounds.get(key).push(g);
   }
   bar.innerHTML=(pools.length?choices('Jump to pool',pools.map(p=>['Pool '+p,this.best(this.data.games.filter(g=>g.pool===p)).index])):'')+
     choices('Jump to round',[...rounds].map(([key,ms])=>[key,this.best(ms).index]))+'<span class="grow"></span><span>'+this.data.games.filter(g=>this.result(g).winner!=null).length+' series complete</span>';
   bar.onchange=e=>{if(e.target.value==='')return;this.jump(this.data.games.find(g=>g.index===+e.target.value));e.target.value='';};
 }
 history(){
   const s=this.stage,F=window.__ctFormat,groups=s.groups||[s.seeds];
   const count=Math.max(s.type==='swiss'?2*(s.wins||3)-1:0,...s.slots.map(x=>x.r+1));
   const summary=[],rounds=[];
   for(const [i,ids] of groups.entries()){
     const group=groups.length>1?'Group '+String.fromCharCode(65+i):'';
     const ordered=s.order?s.order.filter(id=>ids.includes(id)):F.ranked(s,ids);
     const games=this.data.games.filter(g=>groups.length===1||g.s.group===i);
     const row=ordered.map((id,k)=>{
       const matches=this.data.teams.get(id)||[];
       let w=0,l=0,diff=0;
       const cells=Array.from({length:count},(_,r)=>{
         const g=matches.find(x=>x.s.r===r);
         if(!g){
           if(s.slots.some(x=>x.r===r&&x.winner===id&&(x.teamA===-1||x.teamB===-1))){w++;return '<td>BYE</td>';}
           return '<td></td>';
         }
         const home=g.a===id,opp=home?g.b:g.a,{score,winner}=this.result(g);
         const won=winner===id;
         if(winner!=null){if(won)w++;else l++;if(score.length===2)diff+=(home?1:-1)*(score[0]-score[1]);}
         const result=score.length===2?score[home?0:1]+':'+score[home?1:0]:winner==null?'vs':won?'W':'L';
         const label=escape((winner==null?'Upcoming vs ':won?'Won against ':'Lost to ')+this.name(opp)+' · '+result);
         return '<td><button type="button" class="tile '+(winner==null?'':won?'success':'defeat')+'" data-game="'+g.index+'" title="'+label+'" aria-label="'+label+'"><strong>'+escape(result)+'</strong>'+this.logo(opp)+'<span class="tilepct" title="Your team’s estimated series win chance">'+this.forecast(g)[home?0:1].series+'</span></button></td>';
       }).join('');
       return '<tr><td><button type="button" class="club" data-club="'+escape(id)+'"><em>'+(k+1)+'</em>'+this.logo(id)+'<b>'+escape(this.name(id))+'</b>'+this.rating(id)+'</button></td><td><b>'+w+'–'+l+'</b></td><td>'+(diff>0?'+':'')+diff+'</td>'+cells+'</tr>';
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
   this.q('footer').insertAdjacentHTML('beforebegin','<section class="history" hidden>'+summary.join('')+'</section><section class="history resultsPage" hidden><h2>Detailed Results</h2>'+rounds.join('')+'</section>');
 }
 result(g){
   const f=this.fx.get(g.s.fixtureId);
   return {winner:g.winner??(f?.played?(f.homeWins>f.awayWins?f.homeId:f.awayId):null),score:g.s.score||(f?.played||f?.games?.length?[f.homeWins,f.awayWins]:[])};
 }
 logo(id){
   const t=this.clubs.get(id);
   return '<span class="logo">'+(t?crest(t,'small'):'')+'</span>';
 }
 page(key){
   const grid=key==='history',results=key==='results',queue=key==='unplayed',canvas=!grid&&!results&&!queue;
   this.q('.queue').hidden=!queue;
   if(queue)this.q('.queue').innerHTML=this.pendingHtml();
   for(const el of this.shadowRoot.querySelectorAll('.view,.heads,.tools,.jumpbar'))el.hidden=!canvas;
   for(const el of this.shadowRoot.querySelectorAll('.history'))el.hidden=el.classList.contains('resultsPage')?!results:!grid;
   for(const el of this.shadowRoot.querySelectorAll('nav button'))el.classList.toggle('on',el.dataset.act===(canvas?this.lane.lane:key));
   this.q('footer .help').textContent=canvas?'Drag to pan · Click a match for details':'Select a score or match for details';
   this.mem.page=key;
   if(canvas)this.paint();
 }
 paint(){
  const {scrollLeft:x,scrollTop:y,clientWidth:w,clientHeight:h}=this.view,z=this.mem.scale;
  this.mem.x=x;this.mem.y=y;
  for(const el of this.q('.heads').children)el.style.transform='translateX('+-x+'px)';
  const left=x/z-140,right=(x+w)/z+140,top=y/z-180,bottom=(y+h)/z+180;
  const shown=this.lane.cols.filter(c=>c.x+W>=left&&c.x<=right).flatMap(c=>c.items.filter(g=>g.y+H>=top&&g.y<=bottom));
  const board=this.q('.board');
  if(this.bounds&&this.bounds.lane===this.lane&&this.bounds.z===z&&this.bounds.hit===this.mem.hit&&left>=this.bounds.left-110&&right<=this.bounds.right+110&&top>=this.bounds.top-140&&bottom<=this.bounds.bottom+140)return;
  this.bounds={left,right,top,bottom,z,hit:this.mem.hit,lane:this.lane};
  const lines=[];
  for(const {lane,from:a,to:b} of this.data.paths){
    if(lane!==this.lane.lane||a.x+W>right||b.x<left||Math.min(a.y,b.y)>bottom||Math.max(a.y,b.y)+H<top)continue;
    const start=a.x+W,end=b.x,mid=end-28;
    lines.push('M'+start+' '+(a.y+65)+' H'+mid+' V'+(b.y+65)+' H'+end);
  }
  let extras='';
  if(this.lane.qualified){
    const l=this.lane;
    extras=l.cols.map((c,i)=>'<div class="branch" style="left:'+c.x+'px;top:'+l.split+'px;width:'+W+'px">'+(i===2?'Qualified':l.labels[2+i])+'</div>').join('');
    for(const g of l.qualified){
      const x=l.cols[2].x,y=g.y+65,id=this.result(g).winner;
      lines.push('M'+(g.x+W)+' '+y+' H'+x);
      extras+='<div class="qualification '+(id==null?'pending':'')+'" style="left:'+x+'px;top:'+(y-26)+'px;width:'+W+'px">'+this.logo(id)+'<b>'+escape(id==null?'To be decided':this.name(id))+'</b>'+this.rating(id)+'</div>';
    }
  }
  board.innerHTML='<svg class="wires" width="'+this.lane.width+'" height="'+this.lane.height+'"><path d="'+lines.join(' ')+'"/></svg>'+extras+shown.map(g=>{
    const f=this.fx.get(g.s.fixtureId),ready=f&&!f.played&&g.winner==null;
    return '<button type="button" class="game'+(g.index===this.mem.hit?' hit':'')+'" data-game="'+g.index+'" '+(ready?'data-ready':'')+' style="left:'+g.x+'px;top:'+g.y+'px" title="'+escape(this.name(g.a)+' vs '+this.name(g.b)+' · '+g.title+(ready?' · Match options':''))+'"><span class="meta"><span>'+escape(g.title)+'</span><strong>'+(ready?'▶ ':'')+'BO'+escape(g.s.bestOf)+'</strong></span>'+this.sides(g)+'</button>';
  }).join('');
 }
 best(matches){
  return matches.find(g=>{const f=this.fx.get(g.s.fixtureId);return f&&!f.played&&g.winner==null;})||matches.find(g=>g.winner==null)||matches.at(-1);
 }
 jump(g,team=null){
  if(!g)return;
  if(this.mem.page!=='canvas')this.page('canvas');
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
  if(!q){this.list.replaceChildren();this.q('.status').textContent='';this.mem.hit=null;this.paint();return;}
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
  dialog.innerHTML='<article><small>'+escape(g.title)+' · BO'+escape(g.s.bestOf)+(f?' · '+escape(f.date):'')+'</small>'+this.sides(g)+this.prediction(g)+'<p role="status">'+escape(msg)+'</p><div class="actions">'+button('close','Close')+action+'</div></article>';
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
      const started=await window.hub.playMatch(f.id,false);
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
    if(a==='history'||a==='results'||a==='unplayed'){this.page(a);return;} if(this.data.lanes.some(l=>l.lane===a)){this.page('canvas');this.mem.hit=null;this.q('.status').textContent='';this.input.value='';this.setLane(a);}
    if(a==='mine')this.jump(this.best(this.data.teams.get(C().userTeamId)),C().userTeamId);
    if(a==='active')this.jump(this.best(this.data.games));
    if(a==='close')this.q('.detail').close();
    if(a==='watch'||a==='queue')this.watch(a==='watch',b);
    if(a==='prev'||a==='next'){
      const ms=this.data.teams.get(this.mem.team),i=ms.findIndex(g=>g.index===this.mem.hit);
      this.jump(ms[(i+ms.length+(a==='next'?1:-1))%ms.length],this.mem.team);
    }
    if(['in','out','reset'].includes(a)){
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
