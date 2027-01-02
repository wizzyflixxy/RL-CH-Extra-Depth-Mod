const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const F=require('../src/engine/ct-format'),CT=require('../src/engine/ct-engine');
const defs=JSON.parse(fs.readFileSync(require('path').join(__dirname,'../../Kickoff-2027-Full.rlworld'))).tournaments;
const c={players:[],teams:[],customTournaments:{defs,events:[]}};
const box={window:{__ctFormat:F},customElements:{get(){}},C:()=>c,HTMLElement:class{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui/bracket-browser'),'utf8').replace("customElements.define('ko-bracket',Explorer);","globalThis.api={Explorer,layout,standings};"),box);
const {Explorer,layout,standings}=box.api;
test('Custom scheduler writes estimates before auto simulation, and preserves them after reload and transfers',()=>{
 const cfg={type:'groups',bestOf:5,advance:1,groups:1,start:'2027-01-01',end:'2027-01-03'};
 const st=CT.buildStage({},cfg,[0,1,2,3]),e={id:1,k:0,defId:'ex',stages:[st],plan:[cfg],status:'live',at:0};
 c.teams=st.seeds.map(id=>({id,playerIds:[id*3,id*3+1,id*3+2]}));
 c.players=Array.from({length:12},(_,id)=>({id,rating:70+id,name:'Player '+id}));
 const s={...c,customTournaments:{defs:[{id:'ex',awards:[]}],events:[e]},currentDate:cfg.start,fixtures:[],nextId:2,userTeamId:-1};
 const engine={simulateFixture(s,f){assert(st.slots.find(x=>x.fixtureId===f.id).preMatch);f.played=true;f.homeWins=3;f.awayWins=0;},fixtureById:(s,id)=>s.fixtures.find(x=>x.id===id)};
 CT.install(engine,{}).step(s,Math.random);
 const slot=JSON.parse(JSON.stringify(st.slots[0]));assert(slot.preMatch);assert(slot.winner!=null);
 const v=new Explorer();v.fx=new Map();const g={s:slot,a:slot.teamA,b:slot.teamB,winner:slot.winner};
 c.players.forEach(p=>p.rating=99);
 const pair=v.forecast(g);assert.equal(pair[0].ovr,'71.0');assert.equal(pair[0].series,slot.preMatch[0][2]);assert.equal(pair[0].players[0].rating,72);
 delete slot.preMatch;delete g.forecast;assert.equal(v.forecast(g)[0].series,'—');
});
test('Extra spot belongs to the winning region even when its champion is below the cutoff',()=>{
 const e={defId:'t13',name:'EU - League',standings:Array.from({length:12},(_,teamId)=>({teamId}))};
 const lan={name:'Kick Off',defId:'t5',status:'done',standings:[{teamId:1}]};
 c.customTournaments.events=[lan];
 const read=()=>box.window.__koRoutes(c,e);
 assert.match(read().label(4),/pass bonus/);assert.match(read().label(1),/pass in/);
 lan.standings[0].teamId=6;assert.match(read().label(4),/pass bonus/);lan.standings[0].teamId=900;assert.doesNotMatch(read().label(4),/bonus/);assert.match(read().label(4),/Missed Club Finale/);
});
test('EU League Open clinches two spots per quarterfinal path before the semifinals',()=>{
 const ev={seed:seed=>({seed}),winnerOf:w=>({w}),loserOf:l=>({l})};
 const cfg=defs.find(d=>d.id==='t6').stages[3],stage=CT.buildStage(ev,cfg,[0,1,2,3,4,5,6,7]);
 const e={defId:'t6',at:0,stages:[stage],plan:[cfg]};
 const map=new Map();
 for(const x of stage.slots.filter(x=>x.r<2)){
  const resolve=q=>q.seed??(q.l?map.get(q.l).teamB:map.get(q.w).teamA);
  x.teamA=resolve(x.a);x.teamB=resolve(x.b);x.winner=x.teamA;map.set(x.id,x);
 }
 const route=standings(c,e,stage,layout(stage));
 assert.equal([...route.rows.values()].filter(rs=>rs[0]?.kind==='in').length,4);
 assert.equal([...route.rows.values()].filter(rs=>rs[0]?.kind==='out').length,4);
});
test('Combined hybrid includes all nine games, eight winner routes and two drop routes',()=>{
 const ev={seed:seed=>({seed}),winnerOf:from=>({from,take:'winner'}),loserOf:from=>({from,take:'loser'})};
 const st=CT.buildStage(ev,defs[0].stages[3],[0,1,2,3,4,5,6,7]),graph=layout(st);
 assert.equal(graph.lanes.length,1);assert.equal(graph.lanes[0].lane,'hybrid');assert.equal(graph.games.length,9);
 assert.equal(graph.paths.filter(p=>p.drop).length,2);
 assert.equal(graph.paths.filter(p=>!p.drop).length,8);
});
test('LAN ratings cover 72 starters and 24 clubs, respect roster membership and cannot reapply',()=>{
 const update=require('../src/engine/lan-update'),data=require('../src/engine/lan-ratings.json');
 const state={teams:[],players:[]};
 for(const [club,line] of Object.entries(data)){
  const id=state.teams.length;
  state.teams.push({id,name:club.split('|')[0]});
  for(const name of Object.keys(line))state.players.push({name,teamId:id,rating:1,ratingExact:1,potential:70});
 }
 state.players.push({name:'Vatira',teamId:1,rating:61});
 assert.equal(state.teams.length,24);assert.equal(update.apply(state).count,72);
 assert.equal(state.players[0].rating,99);assert.equal(state.players.at(-1).rating,61);
 assert(state.players.slice(0,72).every(p=>p.rating<=99&&p.potential>=p.rating&&p.rating===p.ratingExact));
 assert.equal(update.apply(state).ok,false);
});
test('Original patch migration changes Pioneers and preserves Vatira progression',()=>{
 const update=require('../src/engine/lan-update');
 const state={koLan2027:72,teams:[{id:1,name:'Pioneers'},{id:2,name:'Gentle Mates'}],players:['Sweaty','tehqoz','gunz','Reserve','Vatira'].map((name,i)=>({name,teamId:i===4?2:1,rating:[78,87,82,60,98][i]}))};
 assert.equal(update.apply(state).count,3);
 assert.deepEqual(state.players.map(p=>p.rating),[76,84,80,60,98]);
 assert.equal(state.koLan2027,72);assert.equal(update.apply(state).ok,false);
});

test('v2 migration preserves growth and caps OVR, skips transfers, custom and user',()=>{
 const update=require('../src/engine/lan-update');
 const state={koLan2027:72,koLanBalance2:3,teams:[{id:1,name:'Team Falcons'},{id:2,name:'Pioneers'}],players:[
 {name:'Rw9',teamId:1,rating:90,ratingExact:90.2,potential:92},
 {name:'Kiileerrz',teamId:1,rating:95},{name:'dralii',teamId:1,rating:89,isUser:true},
 {name:'Sweaty',teamId:2,rating:79},{name:'dralii',teamId:2,rating:55},{name:'Rw9',teamId:1,rating:60,custom:true}]};
 assert.equal(update.apply(state).count,2);
 assert.deepEqual(state.players.map(p=>p.rating),[98,99,89,79,55,60]);
 assert.equal(state.players[0].ratingExact,98.2);assert.equal(state.players[0].potential,98);
 assert.equal(update.apply(state).ok,false);
});
test('Manual rating update can be recovered after reload and refuses subsequent changes',()=>{
 const mod=require('../src/engine/lan-update');
 const s={currentDate:'2026-12-26',teams:[{id:2,name:'Team Falcons'}],players:[{id:23,name:'Rw9',teamId:2,rating:82,potential:92}]};
 const before=structuredClone(s);
 assert(mod.apply(s,true).ok);
 const copy=JSON.parse(JSON.stringify(s));
 assert(mod.restore(copy).ok);assert.deepEqual(copy,before);
 s.players[0].rating--;assert.equal(mod.restore(s).ok,false);
});
