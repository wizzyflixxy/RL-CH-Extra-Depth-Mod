const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const patch=fs.readFileSync(path.join(__dirname,'../src/ui/native-loading.js'),'utf8');
const teams={1:'Geekay Esports',2:'Gentle Mates',3:'Team Falcons'};
function setup(){
 const f={id:41,homeId:2,awayId:3,played:true,homeWins:1,awayWins:2,bestOf:3,
  games:[{homeGoals:3,awayGoals:0},{homeGoals:1,awayGoals:2},{homeGoals:1,awayGoals:4,homeScorers:[2],awayScorers:[3]}]};
 const s={userTeamId:1,fixtures:[f]};
 const c={C:()=>s,ftFx:41,ftGame:2,teamById:id=>({id,name:teams[id]}),__circuitBlue:require('../src/injector/native-board').blue,
  matchScreenHtml:()=>'',sideOf:()=>1,esc:String,tl:(t,v)=>t.replace(/\{(\w+)\}/g,(_,k)=>v[k]),tln:(_,t,n)=>t.replace('{n}',n),
  compOf:()=>null,crest:t=>'badge-'+t.id,HEX_PLAY:'',mpTileHtml:()=>'',tabStripHtml:()=>'',playerById:id=>({name:id===2?'Vatira':'Rw9'})};
 c.window=c;vm.createContext(c);return {c,s,f};
}
test('result and simulation resolve only the viewed fixture and restore manager on errors',()=>{
 const {c,s,f}=setup(),old=c.sideOf;
 c.seriesSimFixture=()=>f;c.seriesSimHtml=c.fullTimeHtml=()=>[c.sideOf(f),c.sideOf({id:83})];
 vm.runInContext(patch,c);assert.deepEqual(c.fullTimeHtml(),[2,1]);assert.deepEqual(c.seriesSimHtml(),[2,1]);
 f.blueId=3;assert.deepEqual(c.fullTimeHtml(),[3,1]);delete f.blueId;
 f.duelId=9;assert.deepEqual(c.fullTimeHtml(),[1,1]);delete f.duelId;
 f.awayId=1;assert.deepEqual(c.fullTimeHtml(),[1,1]);assert.equal(c.sideOf,old);
 const b=setup();b.c.fullTimeHtml=()=>{throw Error('render')};const prior=b.c.sideOf;vm.runInContext(patch,b.c);
 assert.throws(()=>b.c.fullTimeHtml(),/render/);assert.equal(b.c.sideOf,prior);
});
test('Beta.38 Full Time with cleared queue, game tabs, reversed sides and manager fixture',{skip:!process.env.RLCH_TEST_APP},()=>{
 const {c,s,f}=setup(),src=fs.readFileSync(path.join(process.env.RLCH_TEST_APP,'renderer/app.js'),'utf8');
 function fn(name){const i=src.indexOf('function '+name+'(');assert.ok(i>=0);return src.slice(i,src.indexOf('function ',i+11)).trim().replace(/async$/,'')}
 vm.runInContext(src.slice(0,src.indexOf('let S=null'))+['_0x1f43','_0x10d3','sideOf','mySideTeam','ftGames','iWonFixture','ftRowHtml','ftSheetHtml','fullTimeHtml'].map(fn).join('\n'),c,{timeout:3000});
 assert.match(c.fullTimeHtml(),/Geekay/);
 const old=c.sideOf,initial=JSON.stringify(s);vm.runInContext(patch,c);
 let h=c.fullTimeHtml();assert.doesNotMatch(h,/Geekay/);assert.match(h,/Team Falcons win the series/);
 assert.match(h,/badge-2.*Gentle Mates.*series 1&ndash;2.*1 <span>:<\/span> 4.*Vatira.*Rw9.*badge-3.*Team Falcons/s);
 c.ftGame=0;assert.match(c.fullTimeHtml(),/3 <span>:<\/span> 0/);
 assert.equal(JSON.stringify(s),initial);assert.equal(c.sideOf,old);
 f.blueId=3;assert.match(c.fullTimeHtml(),/badge-3.*series 2&ndash;1.*0 <span>:<\/span> 3.*badge-2/s);
 delete f.blueId;f.homeId=3;f.awayId=2;assert.match(c.fullTimeHtml(),/Gentle Mates win the series/);
 f.awayId=1;assert.match(c.fullTimeHtml(),/Series won.*Geekay/s);
});
