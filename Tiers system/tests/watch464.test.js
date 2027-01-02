'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const app=process.env.RLCH_TEST_APP||path.resolve(__dirname,'../../app_extracted');
test('watched strength through 200, original settings, missing packs and simulation isolation',{skip:!fs.existsSync(path.join(app,'engine/league.js'))},()=>{
 const file=require.resolve(path.join(app,'engine/league.js')),e=require(file),b=require(path.join(app,'setup/player-bots.js'));
 require('../src/injector/transfer-hook').loadLate(file,e,()=>{});
 const normal=e.difficultyOf({}),rate=e.botRating,own=b.playerStrength,group=b.switchStrengths;
 const rows=[];let active=()=>true;
 require('../src/engine/watch-strength').install(e,b,l=>active(l),row=>rows.push(row));
 function watch(p,botSystem='players'){
  const opt={...normal,botSystem};
  const n=e.botRating(e.effRating(p),opt);
  if(botSystem==='classic')return {n};
  const selected=b.playerStrength(p,n),pool=botSystem==='switching'?b.switchStrengths(p,n):[];
  return {n,selected,pool};
 }
 for(const bot of b.load().assignments.random){
  for(const rating of [40,80,90,98,99]){
   const p={name:'Trial',rating,form:0,bot,custom:true};
   const n=rate(rating,normal),orig=own(p,n),pool=group(p,n);
   assert.deepEqual(watch(p,'switching'),{n,selected:orig,pool});
  }
 }
 const p={rating:99,form:0,bot:'galactus',custom:true,name:'Trial'};
 let last=-Infinity,delay=Infinity;
 for(let r=99;r<=200;r++){
  p.rating=r;const {n,selected}=watch(p);
  assert(n>last);last=n;assert(selected.strength.delay<=delay);delay=selected.strength.delay;
  assert.equal(e.botRating(e.effRating(p),normal),rate(r,normal));
 }
 assert.equal(last,118.6);assert.equal(delay,0);
 assert.equal(rows.at(-1).settings.hesitate,0);
 p.bot='fury';
 assert.equal(watch(p,'switching').selected.id,'galactus');
 active=l=>l.kind!=='pack';assert.equal(watch(p).selected.id,'ripple-1.1');assert.equal(rows.at(-1).target,112);
 active=()=>false;assert.equal(watch(p).n,90);
 assert.equal(watch(p,'classic').n,90);
});
