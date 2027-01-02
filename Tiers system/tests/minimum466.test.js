'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),fs=require('node:fs');
const app=process.env.RLCH_TEST_APP||path.resolve(__dirname,'../../app_extracted');
test('manual selections, original default and limits',()=>{
 const player={},c={preRating:null,preRatingRange:()=>({min:45,max:92,usual:60,now:60}),wInput(){},wPlayer:'c1',wMade:()=>player,wNum:(v,min,max)=>Math.min(max,Math.max(min,+v)),wRefresh(){},wSaveSoon(){},document:{addEventListener(k,f){c.focus=f}}};
 c.window=c;
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../src/ui/ovr200.js'),'utf8'),c);
 assert.equal(c.preRatingRange().now,60);
 const target={id:'w-p-rating'};c.focus({target});assert.equal(target.min,'1');
 for(const v of [0,1,20,40,99,200,201]){
  c.preRating=v;c.wInput({...target,value:String(v)});
  assert.equal(player.rating,Math.max(1,Math.min(v,200)));
  assert.equal(c.preRatingRange().now,player.rating);
 }
});
test('Beta.38 low OVR world and watched setup',()=>{
 const file=require.resolve(path.join(app,'engine/league.js')),E=require(file);
 const wfile=require.resolve(path.join(app,'engine/world.js')),W=require(wfile);
 const base=require(path.join(app,'data/rlcs-2027.json'));
 require('../src/injector/ovr200').world(wfile);
 require('../src/injector/transfer-hook').loadLate(file,E,()=>{});
 assert.equal(E.START_RATING.min,1);assert.equal(E.START_RATING.default,60);
 const world=W.blankWorld('Test',2027);world.players=[{id:'c1',name:'Probe',age:20,rating:1,potential:200}];
 const checked=W.checkWorld(world,{base,bases:{2027:base},reserved:new Set(),nations:new Set(),fixedAbbrevs:{}});
 assert.equal(checked.world.players[0].rating,1);
 const p=E.makeCustomPlayer(checked.world.players[0],{id:1,teamId:1,used:new Set()});
 assert.equal(p.rating,1);
 require('../src/engine/watch-strength').install(E,require(path.join(app,'setup/player-bots')),()=>true,()=>{});
 assert.equal(E.effRating(p),1);
 E.shiftRating(p,-1);assert.equal(p.rating,1);E.shiftRating(p,1);assert.equal(p.rating,2);
});
