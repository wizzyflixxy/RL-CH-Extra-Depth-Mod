'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const board=require('../src/injector/native-board');
const f={id:37,homeId:2,awayId:3,ctId:8,ctStage:0,homeWins:1,awayWins:0,bestOf:3};
const state={userTeamId:1,uxWatchFixtureId:37,pendingMatch:37,fixtures:[f],customTournaments:{events:[{id:8,name:'EU - Kick Off Open',stages:[{type:'double',openDays:true,slots:[{fixtureId:37,r:0,side:'upper'}]}]}]}};
test('Custom Watch, manager away, explicit side and unrelated fixtures',()=>{
 assert.equal(board.blue(state,f),2);
 assert.equal(board.blue({...state,userTeamId:3},f),3);
 assert.equal(board.blue(state,{...f,blueId:3}),3);
 assert.equal(board.blue(state,{...f,wcId:1}),undefined);
 assert.equal(board.blue(state,{...f,id:12}),undefined);
 assert.equal(board.title(state,f),'CLUB KICK-OFF OPEN | EU | UB ROUND 1');
 for(const [name,label] of [['Esport World Cup - Qual','EWC QUALIFIER'],['Frost Monthly #1','FROST MONTHLY #1 | NA'],['EU - League','CLUB LEAGUE | EU']]){
  const e={id:8,name,stages:[{type:'groups',slots:[{fixtureId:37,r:4}]}]};
  assert.equal(board.title({customTournaments:{events:[e]}},f),label+' | ROUND 5');
 }
});
test('loading screen uses the selected fixture only during render',()=>{
 const old=()=>1,ctx={C:()=>state,sideOf:old,teamById:id=>({id}),__circuitBlue:board.blue};
 ctx.window=ctx;ctx.matchScreenHtml=()=>ctx.sideOf(f);
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/native-loading.js'),'utf8'),ctx);
 assert.equal(ctx.matchScreenHtml(),2);assert.equal(ctx.sideOf,old);
});
test('Beta.38 scorebug spec and HTML with simulated teams',{skip:!process.env.RLCH_TEST_APP},()=>{
 const ctx=vm.createContext({module:{},require:n=>n==='path'?path:{}});
 vm.runInContext(fs.readFileSync(path.join(process.env.RLCH_TEST_APP,'setup/scorebug.js'),'utf8'),ctx,{timeout:2000});
 const m=ctx.module.exports,dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'circuit-'));
 try{
 const args={state,fx:f,teamById:id=>({id,name:['','Geekay','FJV',"Biomix's kittens"][id]})};
 assert.equal(m.specFor(args).left.name,'Geekay');
 board.install(m,{},dir,()=>{});
 const spec=m.specFor(args);
 assert.equal(spec.left.name,'FJV');assert.equal(spec.right.name,"Biomix's kittens");
 assert.equal(spec.left.wins,1);assert.equal(spec.right.wins,0);
 assert.match(m.baseHtml(spec),/CLUB KICK-OFF OPEN \| EU \| UB ROUND 1/);
 const swapped=m.specFor({...args,fx:{...f,blueId:3}});
 assert.equal(swapped.left.wins,0);assert.equal(swapped.right.wins,1);assert.equal(state.userTeamId,1);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('replace the native base exactly once and keep clock and score textures',async()=>{
 const calls=[];
 class Window{
  constructor(){this.webContents={executeJavaScript:async code=>{assert.match(code,/old.replaceWith\(canvas\)/);calls.push('replace');return true}}}
  async loadFile(file){calls.push(file)}
 }
 const host={pipsOf:()=>[],async render({BrowserWindow}){const w=new BrowserWindow();await w.loadFile('base');await w.loadFile('glyph')}};
 require('../src/injector/score-art').install(host,()=>{});
 await host.render({BrowserWindow:Window,spec:{header:['Grand Final'],circuitArt:{final:true}}});
 assert.deepEqual(calls,['base','replace','glyph']);
});
test('native board uses one tag per missing logo, gold decider and exact apertures',async()=>{
 const labels=[],boxes=[],rings=[],ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},fillRect(...a){boxes.push(a)},fillText(a){labels.push(a)},strokeRect(){rings.push(this.strokeStyle)},measureText:s=>({width:s.length*20}),save(){},restore(){},translate(){},scale(){}};
 const tile={querySelector:()=>null},canvas={style:{},getContext:()=>ctx};let replaced=0;
 const bug={offsetWidth:1170,offsetHeight:336,querySelectorAll:s=>s==='.tile'?[tile,tile]:[],replaceWith(c){assert.equal(c,canvas);replaced++}};
 const document={querySelector:()=>bug,createElement:()=>canvas};
 const paint=vm.runInNewContext('('+require('../src/injector/score-art').paint.toString()+')',{document});
 const data={title:'CLUB FINALE | GRAND FINAL',tags:['ABC','XYZ'],pips:[{ring:true,x:540,w:90}],final:true};
 assert(await paint(data));assert.equal(replaced,1);
 assert.deepEqual(boxes.slice(2,5),[[196,78,194,202],[390,78,390,202],[780,78,194,202]]);
 assert.deepEqual(rings,['#ffd46b']);assert.deepEqual(labels.slice(-2),data.tags);
 bug.offsetWidth=500;assert.equal(await paint(data),false);assert.equal(replaced,1);
});
