'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),D=require('../src/engine/depth-core'),F=require('../src/engine/ct-format');
const fs=require('node:fs'),path=require('node:path');
test('results, reverse sweep, player lines, archive continuity and decay',()=>{
 const s={currentDate:'2027-01-03',teams:[{id:0,name:'A'},{id:1,name:'B'}]},e={defId:'t5',id:10,standings:[{teamId:0,placement:1},{teamId:1,placement:2}]};
 const slot={preMatch:[[80,'20%','10%',[[1,80]]],[90,'80%','90%',[[2,90]]]]};
 const f={played:true,bestOf:5,homeWins:3,awayWins:2,homeId:0,awayId:1,mvpId:1,games:[0,0,1,1,1].map((n,i)=>({homeGoals:n,awayGoals:1-n,overtime:i===4,homeLines:[{id:1,points:100,shots:1,goals:n}]}))};
 D.record(s,e,slot,f);D.record(s,e,slot,f);D.finish(s,e);
 assert.equal(e.depthStats[0][7],1);assert.equal(e.depthStats[0][4],1);
 assert.deepEqual(e.depthPlayers[1].slice(9,18),[5,500,1,1,1,1,0,0,1]);
 assert.equal(D.ranks(s)[0].points,1020);
 const copy=JSON.parse(JSON.stringify(s));copy.currentDate='2028-01-03';
 assert(D.ranks(copy)[0].points<1020);
 assert.equal(D.score(.99,5),'3–0');
 assert.equal(D.score(.01,7),'0–4');
});
test('league hypotheticals never write into existing slots',()=>{
 const stage={seeds:[1,2],slots:[{teamA:1,teamB:2,bestOf:5}]};
 const prior=JSON.stringify(stage);
 assert.deepEqual(D.project(stage,{0:[0,3]},F.ranked),[2,1]);
 assert.deepEqual(D.project(stage,{0:[0,4]},F.ranked),[1,2]);
 assert.equal(JSON.stringify(stage),prior);
});
test('verified single save copies, deduplication and opt out',()=>{
 const run=require('../../Save-Backup.js'),root=fs.mkdtempSync(path.join(require('os').tmpdir(),'d4-'));
 try{
 const file=path.join(root,'user save');fs.writeFileSync(file,'A');run(root,[file]);run(root,[]);
 fs.writeFileSync(file,'B');run(root,[]);run(root,['--off']);run(root,[]);
 assert.equal(fs.readdirSync(path.join(root,'Save-backups'),{recursive:true}).filter(x=>x.endsWith('user save')).length,2);
 assert.equal(fs.readFileSync(file,'utf8'),'B');
 }finally{fs.rmSync(root,{recursive:true});}
});
test('custom effects apply within AI match and unwind on an exception',()=>{
 const state={players:[{id:1,teamId:0,rating:80,ratingExact:80.5}],depthEffects:true,currentDate:'2027-01-01',customTournaments:{events:[{defId:'t5',id:2,format:'3v3'}]}};
 const eng={simulateFixture(s){assert.equal(s.players[0].rating,79);throw Error('fixture aborted')}};
 require('../src/engine/ux-development').installMatches(eng);
 assert.throws(()=>eng.simulateFixture(state,{ctId:2,homeId:0,awayId:1}),/fixture aborted/);
 assert.equal(state.players[0].rating,80);assert.equal(state.players[0].ratingExact,80.5);
});
test('desk renders all tabs against representative career via DOM stub',()=>{
 const st={seeds:[0,1],type:'groups',slots:[{teamA:0,teamB:1,bestOf:5,r:0,fixtureId:4}]};
 const s={currentDate:'2027-02-02',userTeamId:0,customTournaments:{events:[{id:1,name:'Test',startDate:'2027-02-01',stages:[st],field:[0,1]}]},teams:[{id:0,name:'A',region:'eu',playerIds:[1,2,3]},{id:1,name:'B',region:'eu_b',playerIds:[]}],players:[1,2,3].map(id=>({id,name:'p'+id,teamId:0,rating:80})),fixtures:[]};
 const before=JSON.stringify(s);
 let launch;const box={querySelector(){return {}},showModal(){}};
 const doc={addEventListener(_,fn){launch=fn},createElement(){return box},body:{appendChild(){}}};
 require('vm').runInNewContext(fs.readFileSync('src/ui/depth-desk.js','utf8'),{C:()=>s,window:{__depth:D,__ctFormat:F,__koRoutes:()=>({label:()=>''})},document:doc});
 launch({target:{closest:()=>true},preventDefault(){},stopPropagation(){}});
 return (async()=>{
 for(const id of ['Rankings','Teams','Players','What if','H2H','Clubs','Market','Lineup','System','Watch']){
  await box.onclick({target:{closest:()=>({dataset:{do:'tab',id}})}});
  if(id==='What if'){box.onchange({target:{dataset:{set:'pick0'},value:'0,3'}});assert.match(box.innerHTML,/Position bounds/);}
 }
 assert.equal(JSON.stringify(s),before);
 })();
});
