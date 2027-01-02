'use strict';
const fs=require('fs'),assert=require('node:assert/strict');
const ev={seed:seed=>({seed}),winnerOf:from=>({from,take:'winner'}),loserOf:from=>({from,take:'loser'})};
const teams=require('../src/engine/kickoff-data.json').eu.map((t,id)=>({...t,source:t.id,id,playerIds:[1,2,3]}));
const art=require('../src/engine/kickoff-art.json'),logos=require('../src/engine/kickoff-logos');
for(const t of teams)t.img=logos.read('Logos',t.source)||art[t.source]||'';
const defs=JSON.parse(fs.readFileSync('../Kickoff-2027-Full.rlworld')).tournaments;
const cfg=defs[0].stages[0],stage=require('../src/engine/ct-engine').buildStage(ev,cfg,teams.map(t=>t.id)),fixtures=[];
stage.openDays=true;
for(const s of stage.slots.filter(s=>s.r===0)){
 s.teamA=stage.seeds[s.a.seed]??-1;s.teamB=stage.seeds[s.b.seed]??-1;
 if(s.teamB===-1){s.winner=s.teamA;continue;}
 s.fixtureId=fixtures.length+1;
 fixtures.push({homeId:s.teamA,awayId:s.teamB,id:s.fixtureId,date:cfg.start,ctId:42});
}
const event={id:42,name:defs[0].name,stages:[stage],at:0,plan:[cfg],status:'live',startDate:cfg.start,endDate:cfg.end,standings:[],field:stage.seeds};
const c={missing:require('../src/engine/question-mark.json'),userTeamId:0,teams,fixtures,currentDate:cfg.start,customTournaments:{events:[event],defs:[]}};
const CT=require('../src/engine/ct-engine'),F=require('../src/engine/ct-format');
const swiss=CT.buildStage(ev,defs[0].stages[1],teams.slice(0,32).map(t=>t.id));
for(let r=0;r<5;r++){
 CT.swissRound(swiss,5);
 for(const [j,s] of swiss.slots.filter(s=>s.r===r).entries()){
   s.score=j%4===1?[2,3]:[3,j%3];s.gd=s.score[0]-s.score[1];s.winner=s.gd>0?s.teamA:s.teamB;
 }
 swiss.round++;
}
const gsl={type:'gsl',groups:[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15]],seeds:teams.slice(0,16).map(t=>t.id),slots:[]};
for(const [group,ids] of gsl.groups.entries()){
 function game(r,a,b,n){
   const teamA=a.seed!=null?ids[a.seed]:a.team,teamB=b.seed!=null?ids[b.seed]:b.team;
   const id='match'+gsl.slots.length;
   gsl.slots.push({id,r,group,teamA,teamB,a,b,bestOf:5,score:[3,n],gd:3-n,winner:teamA});
   return {w:{...ev.winnerOf(id),team:teamA},l:{...ev.loserOf(id),team:teamB}};
 }
 const q=[0,1,2,3].map(i=>game(0,ev.seed(i),ev.seed(7-i),i%3));
 const u=[0,2].map(i=>game(1,q[i].w,q[i+1].w,i));
 const l=[0,2].map(i=>game(1,q[i].l,q[i+1].l,2-i));
 for(let i=0;i<2;i++)game(2,u[1-i].l,l[i].w,i);
}
event.stages.push(swiss,gsl);
for(const st of [swiss,gsl]){
 const slot=st.slots.at(-1);
 delete slot.winner;delete slot.gd;delete slot.score;
 slot.fixtureId=fixtures.length+1;
 fixtures.push({homeId:slot.teamA,awayId:slot.teamB,id:slot.fixtureId,date:cfg.start,ctId:42});
}
c.players=[];
for(const team of teams){
 team.playerIds=[];team.lineup=[];
 for(const p of team.players){
   const id=c.players.length;
   const ovr=require('../src/engine/lan-update').get(team,p);
   c.players.push({id,name:p.name,teamId:team.id,rating:ovr??p.overall});
   team.playerIds.push(id);
   if(p.startingStatus==='listed_main_roster')team.lineup.push(id);
 }
}
c.teams=teams.map(({id,name,img,playerIds,lineup})=>({id,name,img,playerIds,lineup}));
event.defId='t1';event.plan=defs[0].stages;c.customTournaments.defs=defs;
const capture=require('../src/engine/match-snapshot')(c);
for(const st of event.stages)for(const slot of st.slots)if(slot.teamA>=0&&slot.teamB>=0) capture(slot,{});
const source=fs.readFileSync('src/ui/bracket-browser.js','utf8');
const sandbox={C:()=>c,window:{__ctFormat:F},customElements:{get(){}},HTMLElement:class{},crest:()=>'<img>'};
require('vm').runInNewContext(source.replace("customElements.define('ko-bracket',Explorer);","globalThis.api={Explorer,layout,standings};"),sandbox);
for(const st of event.stages){
 const {layout,Explorer}=sandbox.api,data=layout(st),v=new Explorer(),els={};
 const q=s=>els[s]??={style:{},children:[],innerHTML:'',insertAdjacentHTML(pos,str){this.innerHTML+=str}};
 Object.assign(v,{stage:st,data,clubs:new Map(teams.map(t=>[t.id,t])),fx:new Map(fixtures.map(f=>[f.id,f])),mem:{scale:1},q,view:{clientWidth:1200,clientHeight:1000,scrollLeft:0,scrollTop:0},shadowRoot:{querySelectorAll:()=>[]}});
 assert.equal(data.teams.size,st===stage?922:st===swiss?32:16);
 v.ev=event;v.route=sandbox.api.standings(c,event,st,data);
 v.setLane(data.lanes[0].lane);
 const testGame=data.games.find(g=>v.forecast(g).every(r=>r.series!=='—'));
 assert(testGame);
 assert(v.sides(testGame).includes('>OVR<')&&v.sides(testGame).includes('%'));
 const original=sandbox.crest;
 for(const artwork of ['<img width="900" height="900">','<span style="position:absolute;background-image:url(logo.png)"></span>','<div><img style="transform:scale(9)"></div>','<svg width="800" height="700"></svg>']){
   sandbox.crest=()=>artwork;
   const result=v.sides(testGame);
   assert(result.includes('<span class="ko-emblem" aria-hidden="true">'+artwork+'</span>'));
   assert(result.includes('>OVR<')&&result.includes('%'));
 }
 sandbox.crest=original;
 assert(v.prediction(testGame).includes('Lineups and calculation'));
 v.shortcuts();
 assert(q('.jumpbar').innerHTML.includes('Jump to round'));
 if(st===stage)assert(q('.jumpbar').innerHTML.includes('Pool B8'));
 v.page('unplayed');
 assert(v.pending().length===(st===stage?410:1));
 assert(q('.queue').innerHTML.includes('Due now'));
 const f=v.fx.get(v.pending()[0].s.fixtureId);
 c.uxWatchFixtureId=f.id;
 assert(v.pendingHtml().includes('Queued'));
 f.played=true;assert(!v.pendingHtml().includes('Queued'));f.played=false;
 delete c.uxWatchFixtureId;
 v.page('canvas');
 q('.jumpbar').onchange({target:{value:String(data.games.at(-1).index)}});
 assert.equal(v.mem.hit,data.games.at(-1).index);
 v.setLane(data.lanes[0].lane);
 
 if(st!==stage){
   v.history();
   const h=q('footer').innerHTML;
   assert.equal(h.split('class="series"').length-1,st.slots.length);
   assert.equal(h.split('class="tile ').length-1,2*st.slots.length);
   assert(h.includes('defeat')&&h.includes('success'));
   if(st===swiss)assert(h.includes('Round 5'));
   else {
    assert.equal(data.lanes.length,2);
    assert.equal(q('.board').innerHTML.split('class="qualification ').length-1,4);
    assert.equal(data.paths.length,12);
    v.jump(data.teams.get(10)[0],10);assert.equal(v.lane.lane,'group1');
   }
 }else{
   assert(q('.board').innerHTML.split('data-game').length<50);
   v.input={value:'unlikely-no-such-name'};v.index=[{name:'Geekay Esports',norm:'geekay esports',id:0,matches:data.teams.get(0)}];v.list={};v.search();assert(v.list.innerHTML.includes('No results found'));
   v.input.value='geek';v.search();assert(q('.board').innerHTML.includes('game hit'));
 }
 console.log(st.type,data.games.length,'cards checked');
}
if(process.argv.includes('--write')){
 const league=CT.buildStage(ev,defs.find(d=>d.id==='t13').stages[0],Array.from({length:12},(_,i)=>i));
 for(const slot of league.slots){
   capture(slot,{});slot.winner=Math.min(slot.teamA,slot.teamB);slot.gd=slot.winner===slot.teamA?2:-2;slot.score=slot.gd>0?[3,1]:[1,3];
 }
 league.order=F.ranked(league,league.seeds);
 const final=CT.buildStage(ev,defs[0].stages[3],[0,1,2,3,4,5,6,7]),byId=new Map();
 for(const slot of final.slots){
   const resolve=q=>q.seed!=null?q.seed:byId.get(q.from)[q.take];
   slot.teamA=resolve(slot.a);slot.teamB=resolve(slot.b);capture(slot,{});
   slot.winner=slot.teamA;slot.score=[4,2];slot.gd=2;
   byId.set(slot.id,{winner:slot.teamA,loser:slot.teamB});
 }
 final.order=CT.stageOrder(ev,final);event.stages.push(final);
 c.customTournaments.events.push({id:43,defId:'t13',name:'EU - League',plan:defs.find(d=>d.id==='t13').stages,stages:[league],at:0,status:'done',standings:league.order.map(teamId=>({teamId}))},{id:44,defId:'t5',name:'Kick Off',status:'done',standings:[{teamId:1}]});
 const route=sandbox.api.standings(c,c.customTournaments.events[1],league,sandbox.api.layout(league));
 assert.equal(route.rows.get(4)[0].kind,'bonus');assert.equal(route.rows.get(5)[0].kind,'out');assert.equal(route.rows.get(1)[0].kind,'in');
 for(const stage of [swiss,gsl,league]){
   const el=new sandbox.api.Explorer(),nodes={},sheets=[0,1].map(()=>({style:{setProperty(k,v){this[k]=v}}}));
   el.q=k=>nodes[k]??={insertAdjacentHTML(pos,html){this.html=html}};
   el.shadowRoot={querySelectorAll:s=>s==='.sheet'?sheets:[]};
   Object.assign(el,{stage,mem:{scale:.625},paint(){},data:sandbox.api.layout(stage),clubs:new Map(teams.map(t=>[t.id,t])),fx:new Map(),route:sandbox.api.standings(c,stage===league?c.customTournaments.events[1]:event,stage,sandbox.api.layout(stage))});
   el.history();assert.equal(el.q('footer').html.split('class="sheet"').length,3);
   el.page('history');assert.equal(el.q('.tools').hidden,false);
   el.sheetZoom('out');assert.equal(sheets[0].style.zoom,'0.9');
   el.page('results');assert.equal(sheets[1].style.zoom,'0.9');
   for(let j=0;j<20;j++)el.sheetZoom('out');
   assert.equal(el.mem.tableScale,.3);
   el.page('canvas');assert.equal(el.mem.scale,.625);
   el.page('history');assert.equal(el.mem.tableScale,.3);
   for(let j=0;j<20;j++)el.sheetZoom('in');
   assert.equal(el.mem.tableScale,1.5);el.sheetZoom('reset');assert.equal(el.mem.tableScale,1);
   console.log(stage.type,'standings zoom passed');
 }
 // Give both days a full sample draw, preserving upper/lower references.
 const played=new Map();
 for(const slot of stage.slots){
   const resolve=q=>q.seed!=null?stage.seeds[q.seed]??-1:played.get(q.from)[q.take];
   slot.teamA=resolve(slot.a);slot.teamB=resolve(slot.b);
   slot.bestOf=slot.r<8?3:5;
   const bye=slot.teamA===-1||slot.teamB===-1;
   const win=slot.teamA===-1?slot.teamB:slot.teamA;
   if(!bye)capture(slot,{});
   slot.winner=win;
   if(!bye)slot.score=[(slot.bestOf+1)/2,1];
   if(slot.fixtureId)fixtures[slot.fixtureId-1].played=true;
   played.set(slot.id,{winner:win,loser:bye?-1:slot.teamB});
 }
 const a=sandbox.api.layout(stage,1),b=sandbox.api.layout(stage,2);
 assert.equal(a.games.length,1460);assert.equal(b.games.length,336);
 assert.equal(a.teams.size,922);assert.equal(b.teams.size,256);
 for(const l of a.lanes)assert.equal(l.cols.at(-1).items.length,128);
 for(const l of b.lanes)assert.equal(l.cols.at(-1).items.length,16);
 const json=JSON.stringify(c).replace(/</g,'\\u003c');
 const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kickoff · Tournament preview</title>
<style>body{background:#101113;color:white;font:16px Arial;max-width:1450px;margin:3vw auto;padding:0 3vw}body>button{cursor:pointer;background:#25282c;color:white;border:0;border-radius:0;padding:12px 20px;font:bold 15px Arial;margin:2px}body>button.active{background:#cf1f36;color:#fff}p{color:#b9bec5}h1{font:900 italic 32px Arial}</style>
<h1>CLUB CHAMPIONSHIP &nbsp; / &nbsp; 2027</h1><p>KICK-OFF OPEN &nbsp; / &nbsp; EUROPE &nbsp; / &nbsp; Sample draw and scores. Watch live in Career Hub.</p>
<button>Open draw</button><button>Swiss</button><button>GSL groups</button><button>Playoffs</button><button>League</button><main></main>
<script>const c=${json};function C(){return c}function crest(t){const img=document.createElement('img');img.src=t.img||c.missing;img.alt='';return img.outerHTML}
window.__ctFormat=(()=>{const module={exports:{}};${fs.readFileSync('src/engine/ct-format.js','utf8')}
return module.exports})();
${source}
const buttons=document.querySelectorAll('body>button');buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach(x=>x.classList.toggle('active',x===b));const el=document.createElement('ko-bracket');Object.assign(el.dataset,{event:i===4?43:42,stage:i===4?0:i,title:b.textContent});document.querySelector('main').replaceChildren(el)});buttons[3].click()</script>`;
 fs.writeFileSync('../Bracket-Preview.html',html);
}
