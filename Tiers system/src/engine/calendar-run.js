'use strict';
// Bound each IPC request so the renderer can show progress and accept cancellation.
module.exports=function run(E,s,q,rand=Math.random){
 const target=q.date,season=q.season;
 if(q.from!==s.currentDate||q.careerSeason!==s.season)return {ok:false,error:'Calendar changed. Reopen simulation.'};
 if(target?!/^\d{4}-\d\d-\d\d$/.test(target)||target<=s.currentDate||!Number.isFinite(Date.parse(target)):!Number.isInteger(season)||season<s.season||season>s.season+9)return {ok:false,error:'Invalid target'};
 const start=Date.now(),watch=s.uxWatchCustom;
<<<<<<< HEAD
 // Amortize native autosave and IPC for long jumps. Keep short skips responsive.
 const long=target ? Date.parse(target)-Date.parse(s.currentDate)>14*86400000 : season>s.season;
 const budget=long?3000:1800;
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 const done=reason=>{s.circuitRunStop=reason;return {ok:true,reason}};
 if(s.uxWatchFixtureId!=null||s.pendingMatch!=null)return done('Finish your queued match first');
 try{
  s.uxWatchCustom=false;
<<<<<<< HEAD
  // Reduce full career snapshots and saves during long skips. Return control
  // between batches, before another average day would exceed the time budget.
  for(let i=0;i<32;i++){
=======
  for(let i=0;i<12;i++){
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   if(s.sacked||s.retired||s.pendingMatch!=null)return done('Career needs attention');
   if(s.fixtures?.some(f=>!f.played&&f.date<=s.currentDate&&(f.games?.length||f.simmingGames||s.depthWatch?.queue?.includes(f.id))))return done('Saved or unfinished match');
   const before=s.currentDate;
   const r=E.advance(s,rand,'day');
   if(target&&s.currentDate>=target)return done('Target reached');
   if(r?.stopped==='season-end'){
    if(!target&&s.season>=season)return done('Season complete');
    const old=s.season;
    E.startNextSeason(s,rand);
    if(s.season===old)return done('Season review required');
    if(target&&s.currentDate>=target)return done('Season rollover reached');
   }else if(r?.stopped==='matchday'){
    const f=E.fixtureById(s,r.fixtureId);
    if(!f||f.played||f.games?.length||s.depthWatch?.queue?.includes(f.id))return done('Match needs attention');
    E.simulateFixture(s,f,rand);
    if(!f.played)return done('Finish current match');
    // Never auto-chain past the selected date. CT resolves subsequent rounds in step.
    if(f.ctId!=null&&E.customTournaments?.step)E.customTournaments.step(s,rand);
    else E.nextUserSeries(s,rand,f.id);
   }else if(r?.stopped!=='day'||s.currentDate===before)return done(r?.stopped||'Decision required');
   if(target&&s.currentDate>=target)return done('Target reached');
<<<<<<< HEAD
   const elapsed=Date.now()-start;
   if(elapsed+elapsed/(i+1)>budget)break;
=======
   if(Date.now()-start>700)break;
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  }
  return done('');
 }finally{if(watch===undefined)delete s.uxWatchCustom;else s.uxWatchCustom=watch;}
};
