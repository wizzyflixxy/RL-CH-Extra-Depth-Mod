const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../src/engine/depth-core'),A=require('../src/engine/circuit-awards');
const state=()=>({currentDate:'2027-10-01',season:1,players:[{id:1,name:'A'},{id:2,name:'B'}],teams:[{id:1,name:'Blue',region:'eu'},{id:2,name:'Orange',region:'na'}],customTournaments:{defs:[{id:'t5',name:'Kick Off',invited:['Blue','Orange']}],events:[]}});
test('Regional invite and draw bands stay aligned with eligibility',()=>{
 const s=state(),r=D.routes(s);
 assert.deepEqual(r.bands('eu').map(x=>x[0]),[1,2,13,33,65,129,257]);
 assert.deepEqual(r.bands('na').map(x=>x[3]),['#c595ff','#ff6476','#ff923f','#ffdb52','#51db90','#59abff','#f4f7ff']);
 assert.equal(r.bands('sam').length,1);
});
test('LAN results survive archiving and exclude huge monthly and Open scores',()=>{
 const s=state();function record(defId,pts){
 const row=(id,score)=>Object.assign([2,0,0,0,0,score],{19:id});
 const e={id:defId,defId,name:defId,status:'done',championId:1,standings:[{teamId:1,placement:1},{teamId:2,placement:2}],depthPlayers:{1:row(1,100),2:row(2,pts)}};
 s.customTournaments.events.push(e);A.capture(s,e);A.preserve(s,e);return e;
 }
 record('t21',1e7);record('t1',1e7);assert.equal(A.annual(s).length,0);
 const win=record('t5',200);A.capture(s,win);assert.equal(A.honours(s).length,3);
 assert.equal(A.annual(s)[0].p.name,'A');A.close(s);s.customTournaments.events=[];
 assert.equal(A.annual(s)[0].v,136);assert.equal(A.honours(s).length,3);
 const engine={startNextSeason(s){s.season++}};require('../src/engine/ux-awards').install(engine,{}, {log:()=>{}});
 engine.startNextSeason(s);assert.equal(s.uxAwards.poty[0].name,'A');
});
test('Next Kick-Off uses the prior regional order and preserves unrelated exclusions',()=>{
 const s=state();s.teams.push({id:3,name:'New',region:'eu_b'});
 s.customTournaments.defs.push({id:'t1',name:'EU - Kick Off Open',excluded:['Blue','External']});
 s.customTournaments.events.push({defId:'t5',name:'Kick Off',status:'done',endDate:'2027-01-02',standings:[{teamId:3,placement:1},{teamId:1,placement:2}]});
 const plan=D.nextInvites(s);D.applyInvites(s,plan);
 assert.deepEqual(s.customTournaments.defs[0].invited,['New','Orange']);
 assert.deepEqual(s.customTournaments.defs[1].excluded,['External','New']);
});
