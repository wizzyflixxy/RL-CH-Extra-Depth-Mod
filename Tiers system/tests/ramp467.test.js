'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const app=process.env.RLCH_TEST_APP||path.resolve(__dirname,'../../app_extracted');
test('watched 1–40 ramp across difficulties, form and bot systems',()=>{
 const e={...require(path.join(app,'engine/league'))},b={...require(path.join(app,'setup/player-bots'))};
 const rate=e.botRating,eff=e.effRating,own=b.playerStrength,group=b.switchStrengths;
 require('../src/engine/watch-strength').install(e,b,()=>true,()=>{});
 for(const level of e.DIFFICULTIES)for(const botSystem of ['classic','players','switching'])for(const form of [-3,0,3]){
  const opt={...level,botSystem},top=rate(eff({rating:40,form}),opt);
  const floor=botSystem==='classic'&&level.bot==='ripple'?Math.min(70,top):40;
  let prev=floor;
  for(let rating=1;rating<=99;rating++){
   const p={name:'Trial',rating,form,custom:rating%2===1,bot:'galactus'};
   const target=e.botRating(e.effRating(p),opt);
   if(rating<=40){
    assert.ok(target>=prev && target<=top);
    assert.ok(Math.abs(target-(floor+(top-floor)*(19+20*(rating-1)/39)/39))<0.00051);
    prev=target;
   }
   if(rating>=40)assert.equal(target,rate(eff(p),opt));
   const n=e.effRating(p);
   assert.equal(e.botRating(n,level),rate(n,level));
  }
 }
 for(const bot of Object.keys(b.load().ladders.bots)){
  for(const level of e.DIFFICULTIES)for(let rating=1;rating<=40;rating++){
   const p={name:'Trial',rating,form:0,custom:true,bot};
   const n=e.botRating(e.effRating(p),{...level,botSystem:'switching'});
   assert.ok(b.playerStrength(p,n));
   assert.deepEqual(b.playerStrength(p,n),own(p,n));
   assert.deepEqual(b.switchStrengths(p,n),group(p,n));
   for(const v of b.switchStrengths(p,n))assert.deepEqual(v.strength,own({...p,bot:v.id},n).strength);
  }
 }
});
