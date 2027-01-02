const test=require('node:test'),assert=require('node:assert/strict');
const {layout,encode}=require('../src/injector/arena');
const names=['ATOW','VATIRA','ZEN','GHAAZI511','NWPO','TRK511'];
const f={title:'CLUB KICK-OFF | GRAND FINAL',rlcs:true,clubs:[{name:'Gentle Mates',abbr:'M8',seed:'EU1',players:names.slice(0,3)},{name:'Twisted Minds',abbr:'TWIS',seed:'MENA2',players:names.slice(3)}],wins:[1,1],bo:7};
const data=()=>({Game:{TimeSeconds:71,bBallInPlay:true,Target:{Name:'TRK511'},Teams:[0,1].map(TeamNum=>({TeamNum,Score:1}))},Players:names.map((Name,i)=>({Name,TeamNum:i<3?0:1,Boost:80}))});
test('mirrored roster entrance, stable player order, shot and focus animations',()=>{
 const v=layout(f),d=data();v.update('UpdateState',d,0);
 const by=(t,n)=>v.frame(t).find(r=>r[6]===n);
 assert(by(125,'ATOW')[0]<8&&by(125,'NWPO')[0]>1677);
 assert.equal(by(520,'ZEN')[1],115);
 d.Players.reverse();v.update('UpdateState',d,600);assert.equal(by(601,'ZEN')[1],115);
 v.update('StatfeedEvent',{EventName:'Shot',MainTarget:{TeamNum:0,Name:'ATOW'}},650);
 assert(by(800,'SHOT'));assert(v.frame(800).some(r=>r[4]===0x29c6ac));
 assert(v.frame(800).some(r=>r[4]===0xef602b));
});
test('full six-player HUD fits the existing DLL packet limits at every transition',()=>{
 const v=layout(f),d=data();let count=0;
 for(let t=0;t<3100;t+=10){
  if(t===500)d.Game.bCountdown=true;
  if(t===1300)d.Game.bReplay=true;
  if(t===2000){d.Game.bReplay=false;d.Game.bCountdown=false;}
  d.Game.bOvertime=t>500;
  v.update('UpdateState',d,t);
  if(t===510)for(const MainTarget of d.Players)v.update('StatfeedEvent',{MainTarget,EventName:'Save'},t);
  const items=v.frame(t);count=Math.max(count,items.length);
  assert(items.length<=128);assert(encode(items).length<16384);
  for(const [x,y,w,h] of items)assert(x>=-310&&x<=2230&&y>=0&&y<=1080&&w>=0&&w<=1920&&h>=0&&h<=1080);
  if(process.env.MOTION_DIR)require('fs').writeFileSync(process.env.MOTION_DIR+'/'+t,encode(items));
 }
 assert(count>75);
});
test('maximum HUD load preserves all six names and the final stat cell',()=>{
 const v=layout(f),d=data();d.Game.bCountdown=true;d.Game.bOvertime=true;
 for(let t=0;t<2700;t+=10){
  v.update('UpdateState',d,t);
  if(t===500)for(const MainTarget of d.Players)v.update('StatfeedEvent',{MainTarget,EventName:'Save'},t);
  const rows=v.frame(t);
  assert(rows.length<=128);
  if(t>600){
   const labels=rows.map(r=>r[6]);assert(labels.includes('DEMOS'));for(const n of names)assert(labels.includes(n));
  }
 }
});
test('broadcast portraits follow names and retract on live play',()=>{
 const v=layout(f),d=data();d.Game.Target.Name='ZEN';v.update('UpdateState',d,0);
 const photos=t=>v.frame(t).filter(a=>a[6].startsWith('\x01CT49P')).map(a=>a[6].slice(6));
 assert.deepEqual(photos(490),['ZEN']);
 d.Game.bReplay=true;v.update('UpdateState',d,500);assert.deepEqual(photos(850),names);
 d.Game.bReplay=false;v.update('UpdateState',d,900);v.update('RoundStarted',{},910);assert.deepEqual(photos(1330),['ZEN']);
});
