'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const compact=require('../src/engine/compact-save');
const backup=require('../../Save-Backup'),{recover}=require('../../Recover-Save');
const s={season:1,currentDate:'2026-10-01',players:[{id:7}],teams:Array.from({length:1741},(_,id)=>({id})),fixtures:[],u64:{},rosterYear:2027};
const data={state:s,savedAt:'2026-10-01',name:'test'};
test('compact career payload round trips and restores serializer on error',()=>{
 const orig=JSON.stringify,normal=orig(data,null,1);
 const result=compact(()=>JSON.stringify(data,null,1),null,[]);
 assert.equal(result,orig(data));assert.deepStrictEqual(JSON.parse(result),JSON.parse(normal));
 assert.equal(compact(()=>JSON.stringify(s,null,1),null,[]),orig(s,null,1));
 assert.throws(()=>compact(()=>{throw Error('interrupted')},null,[]));
 assert.equal(orig,JSON.stringify);
});
test('recover truncated primary and incomplete temp without overwriting original or corrupt backups',()=>{
 const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'circuit-')),file=path.join(dir,'career.json');
 try{
 fs.writeFileSync(file,JSON.stringify(data));backup(dir,[file]);
 fs.writeFileSync(file,'{"state":');fs.writeFileSync(file+'.tmp','{}');
 const copy=recover(dir,file);assert.deepEqual(JSON.parse(fs.readFileSync(copy)),data);
 assert.equal(fs.readFileSync(file,'utf8'),'{"state":');
 const store=path.join(dir,'Save-backups'),folder=path.join(store,fs.readdirSync(store)[0]);
 fs.writeFileSync(path.join(folder,fs.readdirSync(folder)[0],'career.json'),JSON.stringify({...data,name:'tampered'}));
 assert.throws(()=>recover(dir,file),/No readable/);
 fs.writeFileSync(file+'.bak',JSON.stringify(s));
 assert.deepEqual(JSON.parse(fs.readFileSync(recover(dir,file))),s);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('custom watch rerender preserves blue side, game count and OT after fixture copies',()=>{
 const f={id:77,homeId:2,awayId:3,blueId:3,bestOf:5,games:[{homeGoals:2,awayGoals:4,otSeconds:0}]};
 const state={fixtures:[f],pendingMatch:77,userTeamId:1};
 const ctx={C:()=>state,teamById:id=>({id}),sideOf:()=>1,__circuitBlue:require('../src/injector/native-board').blue,document:{querySelector:()=>null}};
 ctx.window=ctx;ctx.matchScreenHtml=()=>ctx.sideOf({...f})+'<div class="ml-load"></div>';
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/native-loading.js'),'utf8'),ctx);
 let h=ctx.matchScreenHtml();assert.match(h,/^3.*GAME 1.*4 – 2.*Series 1 to 0/);assert.doesNotMatch(h,/OT/);
 f.games[0].otSeconds=77;assert.match(ctx.matchScreenHtml(),/OT \+1:17/);
 ctx.__circuitFinal({fixture:[77,2,3,''],winner:0,game:2,score:[2,1]});
 ctx.__circuitFinal({fixture:[88,2,3,''],winner:1,game:2,score:[3,7]});
 assert.match(ctx.matchScreenHtml(),/GAME 2.*1 – 2.*Series 1 to 1/);
 assert.equal(ctx.sideOf(f),1);
});
test('Kickoff unassigned free agents play all queues without modifying their home or known regional results',()=>{
 const R=require('../src/engine/ux-ranked');
 const players=Array.from({length:24},(_,id)=>({id:id+1,teamId:-1,real:true,freeAgent:true,rating:70,...(id<12?{home:'eu'}:{})}));
 const a={...s,players:structuredClone(players.slice(0,12)),startDate:s.currentDate,userTeamId:0},b={...s,players,startDate:s.currentDate,userTeamId:0};
 R.worldDaily(a,false);R.worldDaily(b,false);
 assert.deepEqual(b.uxRanked.worldErrors,[]);
 for(const p of players){
  if(p.home)assert.deepEqual(a.uxRanked.players[p.id],b.uxRanked.players[p.id]);
  else for(const mode of R.FORMATS)assert.ok(Number.isFinite(b.uxRanked.players[p.id][mode]));
 }
 assert.equal(players.filter(p=>p.home).length,12);
});
