'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path');
const app=path.resolve(__dirname,'../../app_extracted');
const {profile,power}=require('../src/engine/competitive');
test('balanced profiles and power including ID zero',()=>{
 for(let rating=1;rating<=200;rating++)for(const name of ['a','b','c','Vatira','Oh Win','zen']){
  const p={name,rating},a=profile(p),v=[a.shooting,a.positioning,a.mechanics,a.defense];
  assert(v.every(n=>n>=1&&n<=200));assert.equal(v.reduce((x,y)=>x+y),rating*4);
  assert.deepEqual(profile({...p}),a);
 }
 const players=new Map(Array.from({length:6},(_,i)=>[String(i),{rating:100}]));
 const s={teams:[{id:0,lineup:[0,1,2]},{id:1,lineup:[3,4,5]}]};
 assert.equal(power(s,players,[{id:1,t:{form:'WW'},points:1024}])[0].id,1);
});
test('all beta.38 assignments, 1–200, systems, difficulty and no pack fallback',()=>{
 const file=require.resolve(path.join(app,'engine/league')),e=require(file),b={...require(path.join(app,'setup/player-bots'))};
 require('../src/injector/transfer-hook').loadLate(file,e,()=>{});
 let pack=true;
 require('../src/engine/watch-strength').install(e,b,l=>pack||l.name!==b.ladderFor('galactus').name,()=>{},true);
 for(const bot of Object.keys(b.load().ladders.bots))for(const level of e.DIFFICULTIES)for(const botSystem of ['classic','players','switching']){
  let prev=0;
  for(let rating=1;rating<=200;rating++){
   const p={name:'Trial',rating,bot,form:0,custom:true};
   const n=e.botRating(e.effRating(p),{...level,botSystem});
   assert(n>=prev,bot+': '+rating+' '+botSystem+' '+prev+' -> '+n);prev=n;
   if(botSystem==='classic')continue;
   const car=b.playerStrength(p,n);assert(car);
   if(rating>=55){
    assert.equal(car.id,'galactus');
    if(botSystem==='switching')assert.deepEqual(b.switchStrengths(p,n),[car]);
   }
  }
 }
 pack=false;
 const p={name:'Fallback',bot:'dice',rating:60,custom:true,form:0};
 assert.equal(b.playerStrength(p,e.botRating(e.effRating(p),{...e.DIFFICULTIES[0],botSystem:'players'})).id,'dice');
});
