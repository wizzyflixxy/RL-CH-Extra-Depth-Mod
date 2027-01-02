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
 for(const f of ['bracket-browser','ct-career-ui'])await p.addScriptTag({path:'src/ui/'+f+'.js'});
 await p.evaluate(()=>render());
 p.setDefaultTimeout(2200);
 const q=x=>p.locator(x),input=q('ko-bracket input');
 await input.fill('abcdefghNONEXISTENT');assert.equal(await q('.results').innerText(),'No results found');
 await input.fill('esport');assert(await q('[data-choice]').count()>5);
 await input.fill('geek');await q('[data-choice]').first().click();assert((await q('.game.hit').innerText()).includes('Geekay'));
 await p.screenshot({path:'/tmp/ko.png'});
 const v=q('.view');
 const box=await v.boundingBox();
 await p.mouse.move(box.x+750,box.y+245);await p.mouse.down();await p.mouse.move(box.x+240,box.y+32,{steps:10});await p.mouse.up();
<<<<<<< HEAD
 assert(await v.evaluate(x=>x.scrollWidth>x.clientWidth&&x.scrollLeft>=Math.min(300,x.scrollWidth-x.clientWidth)-1&&x.scrollTop>100));assert.equal(await q('dialog[open]').count(),0);
=======
 assert(await v.evaluate(x=>x.scrollLeft>300&&x.scrollTop>100));assert.equal(await q('dialog[open]').count(),0);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 await q('[data-act=lower]').click();await q('[data-act=expand]').click();await q('[data-act=out]').click();
 let t=teams[fixtures[275].homeId];
 await input.fill(t.name);await input.press('Enter');
 assert(await q('.game.hit').isVisible());assert((await q('.game.hit').innerText()).includes(t.name));
 await q('.game.hit').click();await q('[data-act=watch]').click();
 assert.deepEqual(await p.evaluate(()=>calls),[{a:'watch',fixtureId:276},276]);
 await p.evaluate(()=>{C().currentDate='2026-10-29';render()});
 await input.fill(t.name);await input.press('Enter');await q('.game.hit').click();await q('[data-act=queue]').click();
 assert.equal(await p.evaluate(()=>calls.length),3);
 assert.deepEqual(errors,[]);
 console.log('922 team UI tested, live, future queue, drag, no results, partial search, zoom and expand passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
