'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),fs=require('node:fs');
const app=process.env.RLCH_TEST_APP||path.resolve(__dirname,'../../app_extracted');
test('200 OVR editor and new career controls',()=>{
 const player={},c={preRating:195,preRatingRange:()=>({min:45,max:92,usual:60}),wInput(){},wPlayer:'c1',wMade:()=>player,wNum:(v,min,max)=>Math.min(max,Math.max(min,+v)),wRefresh(){},wSaveSoon(){},document:{addEventListener(){}}};
 c.window=c;
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../src/ui/ovr200.js'),'utf8'),c);
 c.wInput({id:'w-p-rating',value:'175'});c.wInput({id:'w-p-pot',value:'201'});
 assert.deepEqual(player,{rating:175,potential:200});assert.equal(c.preRatingRange().max,200);assert.equal(c.preRatingRange().now,195);
});
test('beta.38 late load, world, player growth and match curve',{skip:!fs.existsSync(path.join(app,'engine/league.js'))},()=>{
 const file=require.resolve(path.join(app,'engine/league.js')),E=require(file);
 const wfile=require.resolve(path.join(app,'engine/world.js')),W=require(wfile);
 const base=require(path.join(app,'data/rlcs-2027.json'));
 const model=require(path.join(app,'engine/sim-model'));
 const normal=E.botRating(99,{}),stock=model.carFor({},normal).theta;
 require('../src/injector/ovr200').world(wfile);
 require('../src/injector/transfer-hook').loadLate(file,E,()=>{});
 require('../src/engine/global-ratings').install(E);
 const world=W.blankWorld('Test',2027);world.players=[{id:'c1',name:'Probe',age:20,rating:175,potential:200}];
 const checked=W.checkWorld(world,{base,bases:{2027:base},reserved:new Set(),nations:new Set(),fixedAbbrevs:{}});
 assert.equal(checked.world.players[0].potential,200);
 assert.equal(checked.world.players[0].rating,175);
 assert.equal(E.START_RATING.max,200);assert.equal(E.userRatingMax({mode:'player'}),200);
 const p={age:21,form:0,morale:50,rating:99,potential:200};
 assert.equal(model.carFor(p,normal).theta,stock);
 let prev=-Infinity;
 for(let i=99;i<=200;i++){
  p.rating=i;assert.equal(E.matchRating(p),i);
  const car=model.carFor(p,E.botRating(E.matchRating(p),{}));
  assert.ok(car.theta>prev,'no gain at '+i);prev=car.theta;
 }
 p.rating=99;E.shiftRating(p,1);assert.equal(p.rating,100);E.shiftRating(p,110);assert.equal(p.rating,200);
 assert.ok(E.realWageBase(200)>E.realWageBase(150));
});
