'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
test('Club directory pages, searches live roster names, leaves other tabs and user data intact',()=>{
 const handlers={},output={};
 const teams=Array.from({length:98},(_,i)=>({name:'Club '+i,players:[{name:'Player '+i,ref:'r:Club '+i+'|Player '+i,age:30,nation:'France'}]}));
 const world={name:'Kickoff 2027 Full',rosterYear:2027,teams:{},rosters:{}};
 const c={wEd:{world,base:[{teams,name:'Europe'}]},wRegion:0,wTab:'clubs',wTeam:teams[0].name,esc:String,tl:String,
 window:{__crProfiles:{'Player 1':{club:'Club 1',born:'2005-10-02',previous:'France',nation:'Belgium'}}},
 wLeftHtml:()=> 'native',wBaseTeam:()=>null,wBasePlayer:ref=>c.wBaseTeam(ref.slice(2,ref.indexOf('|'))).players[0],
 wTeamView:n=>c.wBaseTeam(n),wRoster:n=>world.rosters[n]||c.wBaseTeam(n).players.map(p=>p.ref),
 wPlayerView:ref=>c.wBasePlayer(ref),wCrest:()=>'',document:{getElementById:()=>output,addEventListener:(k,f)=>handlers[k]=f}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/editor8.js'),'utf8'),c);
 assert.equal(c.wLeftHtml().match(/data-team=/g).length,40);
 handlers.click({target:{closest:()=>({dataset:{cr8:'1'}})}});assert.match(output.innerHTML,/data-team="Club 40"/);
 world.rosters['Club 62']=[teams[1].players[0].ref];
 handlers.input({target:{id:'cr8-find',value:'Player 1'}});assert.match(output.innerHTML,/data-team="Club 62"/);
 const p=c.wPlayerView(teams[1].players[0].ref);assert.equal(p.age,20);assert.equal(p.nation,'Belgium');assert.equal(teams[1].players[0].age,30);
 world.name='User world';assert.equal(c.wPlayerView(p.ref).age,30);
 for(const tab of ['tournaments','players']){c.wTab=tab;assert.equal(c.wLeftHtml(),'native')}
 c.wEd.base=[{teams:[{name:'Club 1',flag:1}]}];assert.equal(c.wBaseTeam('Club 1').flag,1);
});
