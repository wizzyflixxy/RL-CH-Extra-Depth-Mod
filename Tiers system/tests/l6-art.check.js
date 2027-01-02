'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const ev={seed:seed=>({seed}),winnerOf:from=>({from,take:'winner'}),loserOf:from=>({from,take:'loser'})};
const teams=require('../src/engine/kickoff-data.json').eu.map((t,id)=>({...t,source:t.id,id,playerIds:[1,2,3]}));
const art=require('../src/engine/kickoff-art.json'),logos=require('../src/engine/kickoff-logos');
for(const t of teams)t.img=logos.read('Logos',t.source)||art[t.source]||'';
const defs=JSON.parse(fs.readFileSync('../Kickoff-2027-Full.rlworld')).tournaments;
const cfg=defs[0].stages[0],stage=require('../src/engine/ct-engine').buildStage(ev,cfg,teams.map(t=>t.id)),fixtures=[];
stage.openDays=true;
for(const s of stage.slots.filter(s=>s.r===0)){
 s.teamA=stage.seeds[s.a.seed]??-1;s.teamB=stage.seeds[s.b.seed]??-1;
 if(s.teamB===-1){s.winner=s.teamA;continue;}
 s.fixtureId=fixtures.length+1;
 fixtures.push({homeId:s.teamA,awayId:s.teamB,id:s.fixtureId,date:cfg.start,ctId:42});
}
const event={id:42,name:defs[0].name,stages:[stage],at:0,plan:[cfg],status:'live',startDate:cfg.start,endDate:cfg.end,standings:[],field:stage.seeds};
const c={missing:require('../src/engine/question-mark.json'),userTeamId:0,teams,fixtures,currentDate:cfg.start,customTournaments:{events:[event],defs:[]}};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1200,height:790}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.setContent('<style>body{background:#071225;color:white;margin:24px;font:16px Arial}</style><main></main>');
 await p.evaluate(c=>{
   window.missing=c.missing;window.S={career:c};window.C=()=>S.career;window.crest=t=>'<img src="'+(t.img||window.missing)+'">';window.esc=String;window.tl=String;window.fmtDateShort=String;
   window.calls=[];window.hub={placeBet:async x=>{calls.push(JSON.parse(x.kind.slice(8)));return {ok:true,career:c}},playMatch:async id=>{calls.push(id);return {ok:true}}};
   for(const k of ['calEventById','calEventNow','eventDayMap','shortEventName','eventColour','eventMeaningHtml','eventPanelHtml','groupsArtHtml','bracketArtHtml','eventsViewHtml','calEventList','compOf'])window[k]=()=>null;
   window.render=()=>{document.querySelector('main').innerHTML=bracketArtHtml({id:42,ctEv:true})||'';};
 },c);
 await p.addScriptTag({content:'window.__ctFormat=(()=>{const module={exports:{}};'+fs.readFileSync('src/engine/ct-format.js','utf8')+'\nreturn module.exports})()'});
 const image='data:image/png;base64,'+fs.readFileSync('../Menu-Art/KarmineCorp.png','base64');
 await p.evaluate(image=>{
  window.__crBoot=true;window.logoSrc=name=>'logos/'+name;window.__kickoffLogos={};
  for(let t of C().teams)window.__kickoffLogos[t.name]={image,packed:true};
  window.crest=()=>'<img src="bad.png">';
 },image);
 for(const f of ['logos-ui','bracket-browser','ct-career-ui'])await p.addScriptTag({path:'src/ui/'+f+'.js'});
 await p.evaluate(()=>render());
 await p.locator('ko-bracket .ko-emblem img').first().waitFor({state:'attached',timeout:3000});
 const test=async sel=>{
   const count=await p.locator(sel).evaluateAll(async a=>{
     const list=a.slice(0,40);
     await Promise.all(list.map(i=>i.decode()));
     return list.filter(i=>i.naturalWidth===384&&i.width>0&&i.height>0).length;
   });
   assert(count>1,sel);console.log(sel,count,'decoded and sized');
 };
 await test('ko-bracket .ko-emblem img');
 await p.evaluate(()=>{
  let e=C().customTournaments.events[0];e.status='done';
  const m=e.stages[0].slots.find(s=>s.fixtureId!=null);m.winner=m.teamA;m.score=[2,1];
  window.__circuitRun(e,m.teamA);
 });
 await test('dialog .emblem img');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
