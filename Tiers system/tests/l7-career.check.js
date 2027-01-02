'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');

const src=n=>require('../src/engine/'+n),logos=src('kickoff-logos');
const career=JSON.parse(fs.readFileSync(process.argv[2])).s;
const e=career.customTournaments.events.findLast(e=>e.name.startsWith('EU - Kick')&&e.stages.length&&e.status==='done');
const c={...career,fixtures:career.fixtures.filter(f=>f.ctId===e.id),players:[],customTournaments:{events:[e],defs:[]}};
for(const key of Object.keys(c))if(!['teams','season','userTeamId','fixtures','customTournaments','currentDate','players'].includes(key))delete c[key];
const rows=src('kickoff-world').split(src('btier-state').withExtraA(require('../../app_extracted/data/rlcs-2027.json')));
const pack=logos.collect(rows);
const native=JSON.parse(fs.readFileSync('../Kickoff-2027-Full.rlworld')).art;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1200,height:790}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.setContent('<style>body{background:#071225;color:white;margin:24px;font:16px Arial}</style><main></main>');
 await p.evaluate(c=>{
   window.ordinal=window.fmtMoney=String;window.teamById=id=>c.teams.find(t=>t.id===id);window.missing=c.missing;window.S={career:c};window.C=()=>S.career;window.crest=t=>'<img src="'+(t.img||window.missing)+'">';window.esc=String;window.tl=String;window.fmtDateShort=String;
   window.calls=[];window.hub={placeBet:async x=>{calls.push(JSON.parse(x.kind.slice(8)));return {ok:true,career:c}},playMatch:async id=>{calls.push(id);return {ok:true}}};
   for(const k of ['calEventById','calEventNow','eventDayMap','shortEventName','eventColour','eventMeaningHtml','eventPanelHtml','groupsArtHtml','bracketArtHtml','eventsViewHtml','calEventList','compOf'])window[k]=()=>null;
   window.render=()=>{document.querySelector('main').innerHTML=bracketArtHtml({id:c.customTournaments.events[0].id,ctEv:true})||'';};
 },c);
 await p.addScriptTag({content:'window.__ctFormat=(()=>{const module={exports:{}};'+fs.readFileSync('src/engine/ct-format.js','utf8')+'\nreturn module.exports})()'});

 await p.evaluate(({pack,native})=>{window.artSrc=id=>native[id]||"";window.__crBoot=true;window.logoSrc=name=>'logos/'+name;window.__kickoffLogos=pack;window.crest=()=>'<img src="bad.png">';},{pack,native});
 for(const f of ['logos-ui','bracket-browser','ct-career-ui'])await p.addScriptTag({path:'src/ui/'+f+'.js'});
 const packed=await p.evaluate(async()=>{
    const names=Object.keys(window.__kickoffLogos).filter(n=>window.__kickoffLogos[n].packed);
    const div=document.createElement('div');
    div.innerHTML=names.map(name=>window.__crTeamMark({name})).join('');
    await Promise.all([...div.querySelectorAll('img')].map(i=>i.decode()));
    const next=window.__crTeamMark({name:'Old name',logo:'ko:'+names[0]});
    if(!next)throw Error('Missing legacy crest');
    return div.querySelectorAll('img').length;
 });
 assert.equal(packed,80);console.log('Packed logos',packed);
 await p.evaluate(()=>render());await p.locator('[data-c44-stage="0"]').first().click({timeout:3000});
 await p.locator('ko-bracket .ko-emblem img').first().waitFor({state:'attached',timeout:3000});
 const test=async sel=>{
   const count=await p.locator(sel).evaluateAll(async a=>{
     const list=a.filter(i=>i.src.startsWith('blob:')||i.src.startsWith('data:'));
     await Promise.all(list.map(i=>i.decode()));
     return list.filter(i=>i.naturalWidth>0&&i.width>0&&i.height>0).length;
   });
   assert(count>0,sel);console.log(sel,count,'decoded and sized');
 };
 await test('ko-bracket .ko-emblem img');
 await p.evaluate(()=>{
  let e=C().customTournaments.events[0];e.status='done';
  window.__circuitRun(e,e.championId);
 });
 await test('dialog .emblem img');
 await p.locator('dialog .track button').last().click({timeout:4000});
 await test('dialog .emblem img');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
