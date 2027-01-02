const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/engine/ux-ranked');
test('optimized ranked preserves original game-by-game ratings, fatigue and progression',()=>{
 for(const size of [100,251,512,2911]){
 const players=Array.from({length:size},(_,i)=>({id:i,name:'p'+i,age:16+i%20,potential:70+i%29,rating:40+i%60,ratingExact:40+i%60+0.125}));
 const state={currentDate:'2026-10-14',uxRanked:{version:3,players:{}},players};
 const fast=structuredClone(state);
 for(let d=14;d<=16;d++){
 state.currentDate=fast.currentDate='2026-10-'+d;
 R.simulateRegion(state,'eu',players,undefined,true);
 R.simulateRegion(fast,'eu',fast.players,undefined,false);
 assert.deepStrictEqual(fast,state);
 }
 }
});
test('indexes tolerate reorders, appends, removals and missing keys',()=>{
 const get=require('../src/engine/live-index'),a=Array.from({length:333},(_,id)=>({id}));
 for(const change of [()=>{},()=>a.reverse(),()=>a.push({id:900}),()=>a.shift(),()=>a.splice(9,1,{id:3330})]){
 change();for(const id of [1,9,3330,332,900,-1])assert.equal(get(a,id)||a.find(p=>p.id===id),a.find(p=>p.id===id));
 }
});
test('calendar stops for saved and unfinished matches and restores watch preferences',()=>{
 const run=require('../src/engine/calendar-run');
 for(const f of [{games:[{homeGoals:1,awayGoals:0}]},{id:1}]){
 const s={season:1,currentDate:'2026-10-01',fixtures:[{...f,date:'2026-10-01'}],depthWatch:{queue:[1]},uxWatchCustom:true};
 const r=run({advance(){throw Error('skipped fixture')}},s,{careerSeason:1,from:s.currentDate,date:'2026-10-15'});
 assert.match(r.reason,/Saved/);assert.equal(s.uxWatchCustom,true);
 }
});
test('Kickoff profiles use career date, apply once and skip custom players',()=>{
 const {ageAt,sync}=require('../src/engine/circuit-profiles');
 assert.equal(ageAt('2005-10-14','2026-10-13'),20);
 assert.equal(ageAt('2005-10-14','2026-10-14'),21);
 const player={id:1,name:'Ghaazi511',real:true,age:18,nation:'Saudi Arabia',teamId:1};
 const s={rosterYear:2027,u64:{},teams:Array.from({length:1741},(_,id)=>({name:'Twisted Minds',id,region:'mena'})),currentDate:'2026-10-14',players:[player,{...player,id:2,custom:true}]};
 sync(s);assert.equal(player.age,21);assert.equal(s.players[1].age,18);
 player.age=22;sync(s);assert.equal(player.age,22);
});
test('photo fallback respects existing game and user pictures',()=>{
 const vm=require('vm'),fs=require('fs'),photos=require('../src/engine/portraits.json');
 const [name]=Object.keys(photos),s={rosterYear:2027,u64:{},teams:Array(1741),players:[{id:3,name,real:true,nation:photos[name].nation},{id:4,name,real:true,isUser:true}]};
 const ctx={window:{__circuitPortraits:photos},photoOf:id=>id===2?{file:'custom.png'}:null,C:()=>s};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../src/ui/circuit-portraits.js','utf8'),ctx);
 assert.equal(ctx.photoOf(2).file,'custom.png');assert.match(ctx.photoOf(3).src,/^data:image\/jpeg;base64,/);assert.equal(ctx.photoOf(4),null);
});
