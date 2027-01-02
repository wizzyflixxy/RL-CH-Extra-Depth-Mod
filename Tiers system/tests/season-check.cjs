'use strict';
// Manual Node 24 integration test. Set RLCH_TEST_APP to an extracted beta.38 test engine.
// No Electron, launcher, account or user save is opened. Do not run against live data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.env.RLCH_TEST_APP;
if(!app)throw Error('Set RLCH_TEST_APP to the test engine folder');
const base=n=>require(path.resolve(app,n)),load=n=>require('../src/engine/'+n);
require('../src/injector/transfer-hook').install(console.log);
const W=base('engine/world'),E=base('engine/league'),real=base('data/rlcs-2027.json');
const world=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../Kickoff-2027-Full.rlworld')));
const log=m=>{if(/failed|error/i.test(m))console.warn(m)};
load('btier-state').wrapEngine(E,{events:base('engine/events'),u64:true,log});
load('ux-spectate').install(E,{log});load('roster-lookups').install(E);
load('btier-world').wrapWorld(W,{log});load('ct-format').wrapWorld(W,{log});
let seed=17;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
Math.random=rand;
const s=E.generateLeague({teamName:'Geekay Esports',real:W.applyWorld(real,world),startDate:E.careerStartFor(2027),calendar:'rlcs',economy:'real'},rand);
if(s.uxManager)s.uxManager.unsackable=true;
load('day-timing').install(E);
const go=load('calendar-run'),start=performance.now(),done=new Set();
const total=Number(process.argv[2]||5);
assert(Number.isInteger(total)&&total>0&&total<=5);
for(let count=1;count<=6000;count++){
 const r=go(E,s,{from:s.currentDate,careerSeason:s.season,season:total},rand);
 assert(r.ok,r.error);
 for(const e of s.customTournaments.events){
  if(e.k>=total||e.status!=='done'||done.has(e.id))continue;
  assert(!e.skipped&&e.championId!=null&&e.field.includes(e.championId),e.name+' has no participating champion');
  console.log('Finished',e.k+1,e.name,e.championId);
  done.add(e.id);
 }
 if(r.reason){
  assert.equal(r.reason,'Season complete');
  assert.equal(done.size,42*total);
  console.log(done.size,'completed events in',count,'batches over',Math.round(performance.now()-start),'ms');
  process.exitCode=0;break;
 }
 assert(count<6000,'Simulation stalled');
}
