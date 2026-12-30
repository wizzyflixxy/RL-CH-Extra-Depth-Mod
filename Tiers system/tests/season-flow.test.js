'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const world=JSON.parse(fs.readFileSync(path.join(__dirname,'../../Kickoff-2027-Full.rlworld')));
const CT=require('../src/engine/ct-engine');
const engine={autoLineup:(s,t)=>t.playerIds,teamStrength:(s,ids)=>s.teams[s.players[ids[0]].teamId].strength,teamById:(s,i)=>s.teams[i],playerById:(s,i)=>s.players[i],fixtureById:(s,id)=>s.fixtures.find(x=>x.id===id),
 simulateFixture(s,f){assert.notEqual(f.homeId,f.awayId);assert(s.teams[f.homeId]&&s.teams[f.awayId]);const w=(f.bestOf+1)/2;f.played=true;f.homeWins=f.id%2?w:0;f.awayWins=f.id%2?0:w;f.mvpId=f.homeId*3;}};
const ev={seed:seed=>({seed}),winnerOf:from=>({from,take:'winner'}),loserOf:from=>({from,take:'loser'}),
 resolveRef(slots,q,seeds){if(q.seed!=null)return seeds[q.seed];const m=slots.find(x=>x.id===q.from);return q.take==='winner'?m.winner:m.teamA===m.winner?m.teamB:m.teamA;},
 slotDepth(ms,id){return ms.find(m=>m.id===id).depth;},
 groupQualifiers(ms){return ms.filter(m=>m.through).map(m=>m.winner);}};
function gsl(n){return (prefix,bestOf)=>{
 const ms=[],add=(a,b,depth,through=false)=>{const id=prefix+'-'+ms.length;ms.push({id,a,b,depth,through,bestOf});return id;};
 for(let j=0;j<n;j+=4){
  const a=add(ev.seed(j),ev.seed(j+3),0),b=add(ev.seed(j+1),ev.seed(j+2),0);
  const c=add(ev.winnerOf(a),ev.winnerOf(b),1,true),d=add(ev.loserOf(a),ev.loserOf(b),1);
  add(ev.loserOf(c),ev.winnerOf(d),2,true);
 }return ms;
};}
ev.buildGsl8=gsl(8);ev.buildGsl=gsl(4);
const state={currentDate:'2026-09-01',players:[],teams:[],events:[],fixtures:[],userTeamId:-1,nextId:1,ranking:{},inbox:[]};
const protectedClubs=require('../src/engine/kickoff-config.json').protected;
for(const [reg,size] of Object.entries({eu:929,na:519,mena:64,sam:64,oce:64,apac:64,ssa:37})){
 for(let i=0;i<size;i++){
  const id=state.teams.length,name=protectedClubs[reg]?.[i]?.split('|')[0]||reg+i;
  state.teams.push({name,id,region:reg+(i>=32?'_b':''),playerIds:[id*3,id*3+1,id*3+2],budget:0,strength:90-i/20});
  for(let j=0;j<3;j++)state.players.push({id:state.players.length,name:'P'+state.players.length,teamId:id,rating:75});
 }
}
const api=CT.install(engine,ev,{log:console.error});api.start(state,world.tournaments);
const start=performance.now();
const F=require('../src/engine/ct-format');
assert.equal(F.circuitPoints(128),1);assert.equal(F.circuitPoints(129),0);assert.equal(F.circuitPoints(922),0);
let recovered=false;
const original=F.pointsByPlace;
if(process.env.RECOVERY_TEST)F.pointsByPlace=(rewards,i)=>{
 if(i===129&&!rewards.some(r=>r.cpoints))throw Error('Legacy cutoff');
 return original(rewards,i);
};
for(let d=new Date('2026-10-01');d<=new Date('2027-09-01');d.setUTCDate(d.getUTCDate()+1)){
 state.currentDate=d.toISOString().slice(0,10);try{api.step(state,()=>0.45);}catch(error){
 if(error.message!=='Legacy cutoff'||recovered)throw error;
 F.pointsByPlace=original;
 const stuck=state.customTournaments.events.find(e=>e.status==='live'&&e.stages.at(-1)?.order);
 assert(stuck);
 const n=state.fixtures.filter(f=>f.ctId===stuck.id).length;
 Object.assign(state,JSON.parse(JSON.stringify(state)));
 state.currentDate='2026-12-10';
 api.step(state,()=>0.45);
 assert.equal(state.customTournaments.events.find(e=>e.id===stuck.id).status,'done');
 assert.equal(state.fixtures.filter(f=>f.ctId===stuck.id).length,n);
 recovered=true;d=new Date(state.currentDate);
}
}
if(process.env.RECOVERY_TEST)assert(recovered);
const events=state.customTournaments.events.filter(e=>e.k===0);
console.log('season ms',Math.round(performance.now()-start),'fixtures',state.fixtures.length,'events',events.length);
assert.equal(events.length,42);
assert(Object.values(state.depth4.clubs).every(t=>Number.isFinite(t.elo)&&t.rank>=1));
for(const e of events){
 assert.equal(e.status,'done',e.name);assert(!e.skipped,e.name);assert.equal(e.standings.length,e.field.length,e.name);
 assert.equal(new Set(e.standings.map(t=>t.teamId)).size,e.field.length,e.name);
}
const by=id=>events.find(e=>e.defId===id);
for(let i=1;i<=4;i++)assert(by('t5').field.includes(by('t'+i).championId));
for(let i=0;i<7;i++){
 const l=by('t'+(13+i)),o=by('t'+(6+i)),cut=world.tournaments.find(x=>x.id===l.defId).qualify.at(-1).places;
 for(const x of o.standings.slice(0,cut))assert(l.field.includes(x.teamId),l.name);
}
for(const id of ['t5','t20','t41','t42']){
 const e=by(id);
 assert.deepEqual(e.field,e.stages[0].seeds);
 assert.equal(Object.keys(e.regionalSeeds).length,e.field.length);
 assert.equal(new Set(Object.values(e.regionalSeeds)).size,e.field.length);
}
for(const [target,source] of [['t5','t1'],['t5','t2'],['t5','t3'],['t5','t4'],['t42','t41']]){
 const e=by(target),id=by(source).championId;
 const region=i=>state.teams[i].region.replace(/_b$/,'');
 assert.equal(e.regionalSeeds[id],region(id).toUpperCase()+e.field.filter(x=>region(x)===region(id)).length);
}
const finale=by('t20');
assert(finale.bonusLeague);
for(const q of world.tournaments.find(t=>t.id==='t20').qualify.slice(1)){
 const n=q.places+Number(q.from===finale.bonusLeague);
 const league=by(q.from);
 assert.equal(league.standings.filter(x=>finale.field.includes(x.teamId)).length,n);
 for(const x of league.standings.slice(0,n))assert(finale.field.includes(x.teamId));
}
assert(by('t42').field.includes(by('t41').championId));

console.log('rankings',require('crypto').createHash('sha256').update(JSON.stringify(events.map(e=>e.standings))).digest('hex').slice(0,12));
{
 const lan=by('t5');
 const codes='MENA1 NA1 EU1 NA2 EU2 NA3 EU3 EU4 NA4 SAM1 MENA2 EU5 SAM2 OCE1 NA5 APAC1 SSA1 SAM3 EU6 MENA3 EU7 NA6 OCE2 EU8'.split(' ');
 assert.deepEqual(lan.field.map(id=>lan.regionalSeeds[id]),codes);
 for(const [seed,t] of [[18,4],[20,3],[22,2],[24,1]])assert.equal(lan.field[seed-1],by('t'+t).championId);
 const stage=lan.stages[0],opening=stage.slots.filter(m=>m.r===0);
 for(const [direct,a,b] of [[1,16,17],[8,9,24],[4,13,20],[5,12,21],[2,15,18],[7,10,23],[3,14,19],[6,11,22]]){
  const bye=opening.find(m=>m.a.seed===direct-1&&m.b.seed>=24);
  const match=opening.find(m=>m.a.seed===a-1&&m.b.seed===b-1);
  assert(bye&&match,'opening seeds '+[direct,a,b]);
  assert(stage.slots.some(m=>[m.a.from,m.b.from].includes(bye.id)&&[m.a.from,m.b.from].includes(match.id)),'feeds seed '+direct);
 }
}

if(process.env.DEPTH_LONG){
 const first=events.find(e=>e.stages.some(st=>st.slots.some(g=>g.preMatch)));
 assert(first);
 const original=first.stages.flatMap(st=>st.slots.filter(g=>g.preMatch)).length;
 for(let year=2028;year<=2031;year++){
   for(let d=new Date((year-1)+'-09-02');d<=new Date(year+'-09-01');d.setUTCDate(d.getUTCDate()+1)){
     state.currentDate=d.toISOString().slice(0,10);api.step(state,()=>.45);
   }
   const edition=state.customTournaments.events.filter(e=>e.k===year-2027);
   console.log(year,edition.length,edition.filter(e=>e.status==='done').length,Object.keys(state.depthHistory||{}).length);
   assert(edition.length&&edition.every(e=>e.status==='done'&&!e.skipped));
   Object.assign(state,JSON.parse(JSON.stringify(state)));
 }
 assert.equal(state.depthHistory[JSON.stringify([first.defId,first.k,first.startDate])].rows.length,original);
}
