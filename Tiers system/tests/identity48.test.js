'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),I=require('../src/engine/competitive');
const roster=()=>Array.from({length:6},(_,id)=>({name:'Trial'+id,id,rating:120,potential:145,age:19,teamId:Math.floor(id/3)}));
test('focus permissions, breakthrough, save reload, duplicate series and growth',()=>{
 const s={season:1,players:roster(),userTeamId:0,userPlayerId:0};
 assert(I.train(s,{id:1,key:'speed'}).ok);assert(!I.train(s,{id:3,key:'defense'}).ok);
 s.mode='player';assert(!I.train(s,{id:1,key:'speed'}).ok);assert(I.train(s,{id:0,key:'speed'}).ok);
 const p=s.players[0],before=I.traits(p).speed;
 for(let i=0;i<12;i++){
  const f={played:true,homeId:0,awayId:1,homeWins:3,awayWins:0,games:Array.from({length:3},()=>({homeGoals:1,awayGoals:0,overtime:true,homeLines:[{id:0,points:400}],awayLines:[{id:3,points:100}]}))};
  for(let n=0;n<2;n++)I.learn(s,{id:10,defId:'t5'},f,(s,id)=>s.players[id]);
 }
 assert.equal(p.cr48.series,12);assert.equal(p.cr48.lan,36);assert.equal(p.potential,148);assert.equal(p.rating,120);
 assert.equal(s.players[3].potential,144);assert.equal(I.form(p),2);assert.equal(I.form(s.players[3]),-2);
 const copy=JSON.parse(JSON.stringify(p));assert(I.traits(copy).speed>before);assert.equal(I.traits(copy).speed,I.traits(p).speed);
 assert(I.traits({...p,age:32}).mechanics<I.traits(p).mechanics);
});
test('chemistry, pressure and simulated OT bounded to 3v3',()=>{
 const players=roster(),s={players,depth4:{clubs:{0:{line:'0,1,2',run:12,form:'WWWWW'}}}};
 const c=I.chemistry(s,0,players.slice(0,3));assert(c>I.chemistry(s,0,[players[0],players[1],players[3]]));
 const f={ctId:1,stage:'final',crLan:true,bestOf:7,homeWins:3,awayWins:3,homeId:0,awayId:1};
 assert(I.pressure(f)>I.pressure({...f,homeWins:2}));
 const raw={home:3,away:3,share:.5},run=()=>I.rates(s,f,[0,1,2],[3,4,5],(s,id)=>players[id],raw);
 const result=run();assert(result.home>0&&result.away>0&&result.share>0&&result.share<1);assert.notEqual(result.home,3);
 f.ctFormat='2v2';assert.equal(run(),raw);
});
test('Galactus only from 55 OVR for all ten assignments, with pack fallback',()=>{
 const path=require('path'),app=path.resolve(__dirname,'../../app_extracted');
 const e={...require(path.join(app,'engine/league'))},b={...require(path.join(app,'setup/player-bots'))};
 let packs=true;
 require('../src/engine/watch-strength').install(e,b,l=>packs||l.name!=='GalactusV2',()=>{},'dynamic');
 function match(p,botSystem='switching'){
  const n=e.botRating(e.effRating(p),{...e.DIFFICULTIES[3],botSystem});
  const first=b.playerStrength(p,n),pool=b.switchStrengths(p,n);return {first,pool};
 }
 for(const bot of Object.keys(b.load().ladders.bots)){
  const p={name:'Trial',rating:54,form:0,bot,custom:true,season:{games:0}};
  assert.equal(match(p).first.id,bot);
  p.rating=55;assert.equal(match(p,'players').first.id,'galactus');
  for(let i=0;i<12;i++){
   p.season.games=i;
   p.name='Trial '+i;
   const {first,pool}=match(p);
   assert.equal(first.id,'galactus');
   assert.deepEqual(pool.map(v=>v.id),['galactus']);
  }
 }
 packs=false;
 assert.equal(match({rating:60,form:0,custom:true,bot:'dice',name:'Trial'}).first.id,'dice');
});

test('Circuit watched selection is automatic for every saved bot preference',()=>{
 const path=require('path'),app=path.resolve(__dirname,'../../app_extracted');
 const e={...require(path.join(app,'engine/league'))},b={...require(path.join(app,'setup/player-bots'))};
 require('../src/engine/watch-strength').install(e,b,()=>true,()=>{},'dynamic');
 assert.deepEqual(e.BOT_SYSTEMS,[]);
 for(const botSystem of ['classic','players','switching',undefined]){
  const save={schemaVersion:46,botSystem};
  const automatic=e.botSystemOf(save);
  assert.equal(automatic.name,'Automatic');
  const player={id:77,name:'Trial',rating:55,form:0,bot:'dice',custom:true};
  const target=e.botRating(e.effRating(player),{...e.DIFFICULTIES[3],botSystem:automatic.id});
  const pool=b.switchStrengths(player,target);
  assert.deepEqual(pool.map(x=>x.id),['galactus']);
  assert.equal(b.playerStrength(player,target).id,pool[0].id);
  assert.equal(save.botSystem,botSystem);
 }
});
