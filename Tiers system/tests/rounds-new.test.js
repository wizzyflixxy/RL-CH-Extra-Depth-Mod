const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs');
const R=require('../src/engine/round-label'),C=require('../src/engine/ct-engine'),F=require('../src/engine/ct-format'),ev=require('../../app_extracted/engine/events'),board=require('../src/injector/native-board');
const defs=F.cleanTournaments(JSON.parse(fs.readFileSync(__dirname+'/../../Kickoff-2027-Full.rlworld')).tournaments).tournaments;
test('Complete tournament and HUD stage matrix',()=>{
 const rows=['World event,Stage,Round,Native scoreboard,Extended scoreboard'];
 for(const d of defs){
  let n=d.teams;
  for(const cfg of d.stages){
   const st=C.buildStage(ev,cfg,Array.from({length:n},(_,i)=>i+1));
   if(cfg.type==='swiss')st.slots=Array.from({length:2*cfg.wins-1},(_,r)=>({id:'s'+r,r,stage:'group'}));
   if(cfg.type==='double'&&n>500)st.openDays=true;
   const e={id:5,name:d.name,stages:[st]},s={customTournaments:{events:[e]}};
   const labels=new Set();
   for(const m of st.slots){
    const l=R(st,m);if(labels.has(l))continue;
    labels.add(l);
    const h=board.title(s,{ctId:5,id:99,slotId:m.id,ctStage:0});
    A(h.endsWith(l.toUpperCase()),h);
    rows.push([d.name,cfg.type,l,h,(/^CLUB /.test(h)?'RLCS | ':'')+h].join(','));
   }
   if(cfg.type==='hybrid')A.deepEqual([...labels],['UB Quarterfinals','LB Round 1','LB Quarterfinals','Semifinals','Grand Final']);
   if(cfg.type==='double'&&cfg.advance===1)for(const x of ['UB Quarterfinals','LB Quarterfinals','LB Semifinal','Upper Final','Grand Final'])A(labels.has(x));
   if(process.env.WRITE_LABELS)console.log(d.name,[...labels].join(', '));
   n=cfg.advance;
  }
 }
 if(process.env.WRITE_LABELS)fs.writeFileSync(__dirname+'/../../Scoreboard-Labels.csv','\ufeff'+rows.join('\r\n')+'\r\n');
});
test('Series recovery preserves completed games, side order and monthly head start',()=>{
 const score=require('../src/engine/series-score'),f={bestOf:5,games:[{homeGoals:3,awayGoals:2},{homeGoals:0,awayGoals:2}]};
 A.deepEqual(score(f),[1,1]);A.deepEqual(score({...f,upperAdvantage:1}),[2,1]);A.deepEqual(score({...f,awayWins:2}),[0,2]);
});
test('Old Nokar records keep separate identities',()=>{
 const E={generateLeague(){},advance(){},makeCustomPlayer(){},migrateState(s){return s}};require('../src/engine/world-rosters').install(E);
 const s={teams:[{name:'NOKAR Esport [eu-22]',region:'eu'},{name:'NOKAR Esport',region:'oce_b'}],players:[]};
 E.migrateState(s);E.migrateState(s);A.deepEqual(s.teams.map(x=>x.name),['Nokar Esports','Nokar Esports [OCE]']);
});
test('Multi season boundary and date batch',()=>{
 const go=require('../src/engine/calendar-run'),s={currentDate:'2026-12-30',season:1,uxWatchCustom:true};
 const E={advance(s){s.currentDate=new Date(Date.parse(s.currentDate)+86400000).toISOString().slice(0,10);return {stopped:'day'}}};
 const run=q=>go(E,s,{from:s.currentDate,careerSeason:s.season,...q});
 A.equal(run({date:'2027-01-02'}).reason,'Target reached');A.equal(s.currentDate,'2027-01-02');A.equal(s.uxWatchCustom,true);
 E.advance=()=>({stopped:'season-end'});E.startNextSeason=s=>s.season++;
 A.equal(run({season:3}).reason,'Season complete');A.equal(s.season,3);
});
test('Calendar adds a separate launch button and runs to the selected date',async()=>{
 const vm=require('vm'),parts={},listeners={},buttons=[{},{}];
 const dlg={querySelector:key=>parts[key]??={reportValidity:()=>true},querySelectorAll:()=>buttons,showModal(){}};
 const doc={body:{append(){}},createElement:()=>dlg,addEventListener:(k,fn)=>(listeners[k]??=[]).push(fn)};
 const ctx={document:doc,S:{career:{season:1,currentDate:'2026-10-01'}},C:()=>ctx.S.career,render(){},setTimeout,calEventList:()=>[],calendarBigHtml:()=>'<div class="cb-head"><button class="cb-nav">Back</button></div>',hub:{placeBet:async q=>({ok:true,career:{season:1,currentDate:JSON.parse(q.kind.slice(8)).date}})}};
 ctx.window=ctx;
 vm.runInNewContext(fs.readFileSync(__dirname+'/../src/ui/ux-calendar-year-ui.js','utf8'),ctx);
 A.match(ctx.calendarBigHtml(),/cr-run">Sim to…<\/button><button class="cb-nav"/);
 listeners.click.at(-1)({target:{closest:()=>true},stopImmediatePropagation(){},preventDefault(){}});
 await buttons[1].onclick();A.equal(ctx.C().currentDate,'2026-10-08');
});
