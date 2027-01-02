'use strict';
// Kickoff Full only. Correct metadata once, then return age progression to the game.
const rows=require('./player-profiles.json');
function ageAt(born,date){
 if(!/^\d{4}-\d\d-\d\d$/.test(born)||!/^\d{4}-\d\d-\d\d$/.test(date))return;
 return Number(date.slice(0,4))-Number(born.slice(0,4))-Number(date.slice(5)<born.slice(5));
}
function sync(s){
 if(!s||s.crProfiles6||!s.u64||Number(s.rosterYear)!==2027||!(s.teams?.length>=1000)||!Array.isArray(s.players))return;
 const teams=new Map(s.teams.map(t=>[t.id,t]));
 for(const p of s.players){
  if(!p?.real||p.custom||p.isUser||p.id===s.userPlayerId||p.retired||!Object.hasOwn(rows,p.name))continue;
  const data=rows[p.name],team=teams.get(p.teamId);
  const region=String(team?.region||p.home||'').replace(/_b$/,'');
  if(['apac','oce'].includes(region))continue;
  if(data.club&&data.club!==team?.name&&data.club!==team?.origName&&p.nation!==data.nation)continue;
  if(!data.club&&p.nation!==data.previous&&p.nation!==data.nation)continue;
  if(data.nation&&(p.nation===data.previous||!p.nation||p.nation==='Unknown'))p.nation=data.nation;
  if(data.born){
   const age=ageAt(data.born,s.currentDate);
   if(age>=13&&age<=65&&(!p.born||p.born===data.born||String(p.born).endsWith('-07-01'))){
     p.born=data.born;p.age=age;
   }
  }
 }
 s.crProfiles6=true;
}
module.exports={sync,ageAt};
