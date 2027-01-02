'use strict';
const assert=require('node:assert/strict');
const K=require('../src/engine/kickoff'),cfg=require('../src/engine/kickoff-config'),U=require('../src/engine/u64-pool');
const {withExtraA}=require('../src/engine/btier-state');
const regions=Object.entries(cfg.protected).map(([id,list])=>({id,teams:[...list,'Remove '+id].map((s,i)=>({name:s.split('|')[0],strength:90,players:[0,1,2].map(j=>({name:id+'-'+i+'-'+j,baseStrength:90}))}))}));
regions.find(r=>r.id==='ssa').teams[0].players=['Sweaty','tehqoz','gunz'].map((name,i)=>({name,baseStrength:[74,71,70][i]}));
const base={regions};
const pool=U.poolReal(typeof withExtraA==='function'?withExtraA(base):base);
const before=JSON.stringify(pool);
for(const full of [false,true]){
 const result=K.merge(pool,full);
 console.log(result.report.mode,result.report.counts);
 console.log(result.report.conflicts.slice(0,3));
 assert.equal(result.report.protected.length,20);
 for(const r of result.real.regions){
  const orig=pool.real.regions.find(x=>x.id===r.id);
  if(!result.report.counts[r.id])assert.deepEqual(r,orig);
  else {
   assert(!r.teams.some(t=>t.name==='Remove '+r.id));
   if(!full)assert.equal(r.teams.length,({eu:929,na:519,ssa:37})[r.id]||64);
   for(const t of orig.teams.slice(0,cfg.protected[r.id].length))assert(r.teams.includes(t));
  }
 }
 for(const n of ['M80','Geekay Esports','PCS Stride','Team Vision'])assert(result.imports.some(t=>t.name===n));
 assert(result.imports.every(t=>t.players.length>=3&&t.players.every(p=>Number.isFinite(p.baseStrength)&&Number.isFinite(p.potential)&&p.name)));
 const p=result.imports[0].players[0], state={teams:[{id:1,name:result.imports[0].name}],players:[{name:p.name,teamId:1},{name:p.name,teamId:2,rating:99}]};
 K.ratings(state,result);assert.equal(state.players[0].potential,p.potential);assert.equal(state.players[1].rating,99);
}
assert.equal(JSON.stringify(pool),before);
const eu=pool.real.regions[0].teams;
eu[0].players[0].name='juicy';assert(K.merge(pool).report.conflicts.some(x=>x.playerNamesTaken.includes('juicy')));
eu.shift();const fail=K.merge(pool);assert(fail.report.errors.length);assert.equal(fail.real,pool.real);
console.log('PASS');
const engine={
 clubPreview(real){return real.regions.map(r=>({id:r.id,clubs:r.teams.map(t=>({...t,budget:30000,worth:50000}))}));},
 generateLeague({real}){
 const teams=real.regions.flatMap(r=>r.teams.map(t=>({...t,region:r.id,id:t.name})));
 return {teams,players:teams.flatMap(t=>t.players.map(p=>({...p,teamId:t.id,rating:1})))};
 }
};
const copy=JSON.parse(before);
const original={regions:copy.real.regions.map(r=>({...r,teams:r.teams.slice(0,cfg.protected[r.id].length+1)}))};
U.install(engine,{withExtraA,pinRatings(){},tierBBudget:()=>1000,tierBWorth:()=>1000},{log:m=>{throw Error(m)}});
const world=JSON.parse(require('fs').readFileSync(__dirname+'/../../Kickoff-2027-Full.rlworld'));
const W=require('../src/engine/btier-world');
const rules=W.wrapWorld({
 checkWorld(w,c){return {world:JSON.parse(JSON.stringify(w)),errors:[]}},
 applyWorld(real,w){return {...real,regions:real.regions.map(r=>({...r,teams:r.teams.map(t=>({...t,...w.teams[t.name]}))}))}},
 rosterYearOf(w){return w.rosterYear},
 baseIndex(data){const teams=new Map(data.regions.flatMap(r=>r.teams.map(t=>[t.name,{src:t}])));return {teams,order:[...teams.keys()],players:new Map(),freeAgents:new Map()}},
 rosterOf(w,idx,n){return idx.teams.get(n).src.players.map(p=>'r:'+n+'|'+p.name)}
});
const checked=rules.checkWorld(world,{base:original,bases:{2027:original}});
assert.deepEqual(checked.errors,[]);
const applied=rules.applyWorld(original,checked.world);
assert.equal(applied.regions.find(r=>r.id==='eu').teams.length,32);
assert.equal(applied.tierBWorld.regions.find(r=>r.id==='eu').teams.length,897);
const list=engine.clubPreview(applied);
const state=engine.generateLeague({real:applied});
assert.equal(list.flatMap(r=>r.clubs).length,state.teams.length);
assert.equal(state.players.find(p=>p.teamId==='Geekay Esports'&&p.name==='juicy').rating,92);
assert.equal(state.players.find(p=>p.teamId==='Gentle Mates').rating,1);
const clubs=list.find(r=>r.id==='eu').clubs;
assert.equal(clubs[31].name,'PxR Team');assert.equal(clubs[32].name,'SniR Esport');
for(const t of world.tournaments.slice(0,4)){
 const r=list.find(r=>r.id===t.name.split(' ')[0].toLowerCase());
 assert.equal(r.clubs.length-t.excluded.length,t.teams);
}
assert.equal(world.tournaments.length,42);
assert(!engine.clubPreview(original)[0].clubs.some(c=>c.name==='PxR Team'));
console.log('World split, preview, career and field sizes passed');
const ct=require('../src/engine/ct-format').cleanTournaments(world.tournaments);
assert.equal(ct.valid.length,42);
assert.deepEqual(ct.errors,[]);
const rows=require('../src/engine/kickoff-world').split(withExtraA(original));
const sandbox={openWorld:async()=>{},render(){},wEd:{base:original.regions.map(r=>({...r,teams:r.teams.slice()})),world},window:{__kickoffRows:rows,__btierWorldBase:W.editorRegions(),__btierWorldExtraA:{}}};
require('vm').runInNewContext(require('fs').readFileSync(__dirname+'/../src/ui/world-ui.js','utf8'),sandbox);
sandbox.openWorld().then(()=>{
 assert.equal(sandbox.wEd.base.find(r=>r.id==='eu_b').teams.length,897);
 assert.equal(sandbox.wEd.base.find(r=>r.id==='eu').teams.length,32);
 console.log('Editor UI and tournament validation passed');
});
const ssa=require('../src/engine/kickoff-ssa.json');
const ssaList=list.find(r=>r.id==='ssa').clubs;
const first=rows.find(r=>r.id==='ssa').teams,last=rows.find(r=>r.id==='ssa_b').teams;
assert.equal(first.length,32);assert.equal(last.length,5);
assert.deepEqual(ssaList.map(c=>c.name.replace(/ \[ssa-\d+\]$/,'')),['Pioneers',...ssa.map(t=>t.name)]);
assert.deepEqual(first[0].players.map(p=>p.name),['Sweaty','tehqoz','gunz']);
const all=first.slice(1).concat(last);
assert.equal(all.flatMap(t=>t.players).length,117);
for(const [i,t] of all.entries()){
 assert.equal(t.kickoffId,ssa[i].id);
 assert.equal(t.players.length,ssa[i].players.length);
 assert.deepEqual(t.colors, [ssa[i].primaryColor,ssa[i].secondaryColor].map(a=>'#'+Buffer.from(a).toString('hex')));
 for(const [j,p] of t.players.entries()){
   const actual=state.players.find(x=>x.teamId===t.name&&x.name===p.name);
<<<<<<< HEAD
   assert.equal(actual.rating,require('../src/engine/global43.json')[t.name][p.name][1]);
   assert.equal(actual.potential,Math.max(actual.rating,ssa[i].players[j].potential));
=======
   assert.equal(actual.rating,ssa[i].players[j].overall);
   assert.equal(actual.potential,ssa[i].players[j].potential);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 }
}
const open=ct.valid.find(t=>t.id==='t12'),league=ct.valid.find(t=>t.id==='t19');
assert.deepEqual(open.excluded,['Pioneers']);assert.equal(open.teams,36);assert.equal(open.regions[0].count,36);
assert.equal(league.qualify[0].places,7);assert.equal(league.qualify[0].from,open.id);assert.deepEqual(league.invited,['Pioneers']);
const stage=require('../src/engine/ct-engine').buildStage({seed:i=>({seed:i}),winnerOf:w=>({w}),loserOf:l=>({l})},open.stages[0],all.map(t=>t.name));
const results={},losses=new Map();
for(const slot of stage.slots){
 const resolve=ref=>ref.seed!=null?stage.seeds[ref.seed]:ref.w?results[ref.w].win:results[ref.l].loss;
 const a=resolve(slot.a),b=resolve(slot.b);
 results[slot.id]={win:a||b,loss:a&&b?b:null};
 if(a&&b)losses.set(b,(losses.get(b)||0)+1);
}
assert.equal(all.filter(t=>(losses.get(t.name)||0)<2).length,32);
console.log('SSA 37 teams, 117 imported players, first stage 36 -> 32, 7 qualifiers and Pioneers passed');

<<<<<<< HEAD
assert.deepEqual(first[0].players.map(p=>p.baseStrength),[145,157,151]);
assert.equal(all.length,36);
assert(all.every(t=>t.strength<first[0].strength && t.players.every(p=>p.baseStrength>=1 && p.baseStrength<145)));
assert(all.every(t=>t.strength===Math.round(t.players.slice().sort((a,b)=>b.baseStrength-a.baseStrength).slice(0,3).reduce((a,p)=>a+p.baseStrength,0)/3)));
console.log('Pioneers 145/157/151 and 36 challengers verified');
=======
assert.deepEqual(first[0].players.map(p=>p.baseStrength),[76,84,80]);
assert.equal(all.length,36);
assert(all.every(t=>t.strength<70 && t.players.every(p=>p.baseStrength>=40 && p.baseStrength<=69)));
assert(all.every(t=>t.strength===Math.round(t.players.slice(0,3).reduce((a,p)=>a+p.baseStrength,0)/3)));
console.log('Pioneers 76/84/80 and 36 challengers verified');
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
const db=require('../src/engine/kickoff-data');
const protectedTags=[
'Vatira,Atow.,zen','diaz,nass,Oski','M0nkey M00n,bibbaba,reyyn','stizzy,crr,prozy','Archie,Joyo,oaly.','accro,TempoH,rise.','AtomiK,ajg,Dorito','Firstkiller,Atomic,Daniel','reveal,zach,solar','Lj,jstn.,CHEESE.,gear','Chronic,BeastMode,Tawk','Wahvey,2Piece,frosty','crn,Lostt.,Bemmz','swiftt.,yANXNZ,kv1','Rw9,Kiileerrz,dralii,d7oom-24','Nwpo,trk511,Ghaazi','Fiberr,gus,Fever','caleb,Hntr,bananahead','Kevin,Catalysm,Sphinx','Sweaty,tehqoz,gunz'];
const fixture=JSON.parse(JSON.stringify(original));
let index=0;
for(const [id,groups] of Object.entries(cfg.protected)){
 const r=fixture.regions.find(x=>x.id===id);
 groups.forEach((g,i)=>{r.teams[i].players=protectedTags[index++].split(',').map(name=>({name,baseStrength:74}));});
}
const merged=K.merge(U.poolReal(withExtraA(fixture)));
const fullRows=KRows();
function KRows(){return require('../src/engine/kickoff-world').split(withExtraA(fixture))}
const read=require('fs').readFileSync;
const vm=require('vm');
const teamsAll=merged.real.regions.flatMap(r=>r.teams.map(t=>({...t,region:r.id}))).map((t,id)=>({...t,id,playerIds:[1,2,3]}));
assert.equal(new Set(teamsAll.map(t=>t.name)).size,teamsAll.length);
const fieldApi=require('../src/engine/ct-engine');
const ev={seed:seed=>({seed}),winnerOf:w=>({w}),loserOf:l=>({l}),resolveRef(slots,ref,seeds){
 if(ref.seed!=null)return seeds[ref.seed];
 const x=slots.find(t=>t.id===(ref.w||ref.l));
 return ref.w?x.winner:x.teamA===x.winner?x.teamB:x.teamA;
}};
const api=fieldApi.install({simulateFixture(s,f){assert(Number.isInteger(f.homeId)&&Number.isInteger(f.awayId));f.homeWins=f.id%2?3:0;f.awayWins=3-f.homeWins;f.played=true;},fixtureById:(s,id)=>s.fixtures.find(x=>x.id===id)},ev);
for(const id of ['eu','na']){
 const n=db[id].length,group=teamsAll.filter(t=>t.region===id),inv=cfg.protected[id].length;
 const imported=group.slice(inv);
 assert.equal(group.length,n+inv);
 assert.deepEqual(imported.map(t=>t.kickoffId),db[id].map(t=>t.id));
 assert.equal(fullRows.find(r=>r.id===id+'_b').teams.length,n+inv-32);
 imported.forEach((t,i)=>{assert.equal(t.players.length,db[id][i].players.length);assert.deepEqual(t.players.map(p=>p.baseStrength).sort(),db[id][i].players.map(p=>p.overall).sort());});
 const handlers={};
 const clubs=list.find(x=>x.id===id).clubs;
 const mock={window:{},document:{head:{appendChild(){}},createElement(){return {}},addEventListener(k,h){handlers[k]=h}},preClub:0,preMode:'manager',C:()=>null,tl:s=>s,esc:s=>s,render(){},preRegionNow:()=>({clubs}),preClubHtml:()=>'<div class="pick-left"></div>'};
 vm.runInNewContext(read(__dirname+'/../src/ui/u64-ui.js','utf8'),mock);
 assert(mock.preClubHtml().includes('data-kickoff-pages'));
 handlers.change({target:{matches:()=>true,value:Math.floor((clubs.length-1)/32)},stopImmediatePropagation(){}});
 assert(mock.preClubHtml().includes('–'+clubs.length));
 assert.equal(mock.preClub,Math.floor((clubs.length-1)/32)*32);
 for(const leagueOpen of [false,true]){
  const def=ct.valid.find(t=>t.name===id.toUpperCase()+(leagueOpen?' - League Open':' - Kick Off Open'));
  const count=n-Number(leagueOpen);
  assert.equal(def.teams,count);assert.equal(def.regions[0].count,count);
  const event={id:1,k:0,defId:def.id,at:0,plan:def.stages,startDate:def.stages[0].start,endDate:def.stages.at(-1).end,status:'pending'};
  const events=[event];
  if(leagueOpen)events.push({status:'done',k:0,defId:def.resultExclusions[0].from,endDate:'2026-01-01',standings:[{placement:1,teamId:imported[0].id}]});
  const sim={currentDate:def.stages[0].end,teams:teamsAll,fixtures:[],userTeamId:-999,nextId:1,customTournaments:{defs:[def],events}};
  require('./watch-first-round')(sim,def,ev);
  require('./check-two-days')(sim,def,ev);
  api.step(sim,Math.random);
  assert.equal(event.field.length,count);
  assert.deepEqual(new Set(event.field),new Set(imported.slice(Number(leagueOpen)).map(t=>t.id)));
  assert.equal(event.stages[1].seeds.length,32);
  const lost=new Map(),seen=new Set();
  for(const slot of event.stages[0].slots){
   if(slot.teamA===-1||slot.teamB===-1)continue;
   seen.add(slot.teamA);seen.add(slot.teamB);
   const id=slot.winner===slot.teamA?slot.teamB:slot.teamA;lost.set(id,(lost.get(id)||0)+1);
  }
  assert.equal(seen.size,count);
  assert.deepEqual(new Set(event.stages[1].seeds),new Set(event.field.filter(id=>(lost.get(id)||0)<2)));
  console.log(def.name,count,'to Swiss 32 passed');
 }
}
