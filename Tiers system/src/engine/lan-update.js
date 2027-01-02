'use strict';
const ratings=require('./lan-042.json');
function key(n){return String(n||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');}
function catalog(ratings){
const clubs=new Map();
for(const [aliases,list] of Object.entries(ratings)){
 const row=new Map(Object.entries(list).map(([name,value])=>[key(name),value]));
 for(const name of aliases.split('|'))clubs.set(key(name),row);
}
return clubs;
}
const clubs=catalog(ratings),previous=catalog(require("./lan-v2.json"));
function get(team,player,clubsArg=clubs){
 const clubsMap=clubsArg;
 const row=clubsMap.get(key(team.origName))||clubsMap.get(key(team.name))||clubsMap.get(key(team.baseName));
 return row?.get(key(String(player.name).replace(/^Ghaazi511$/i,"Ghaazi").replace(/ \[[a-z]+-\d+\]$/i,'')));
}
function updateTeam(team){
 if(!team.players?.length)return team;
 let changed=false;
 const players=team.players.map(p=>{
   const value=get(team,p);
   if(value==null||p.custom)return p;
   changed=true;
   return {...p,baseStrength:value,...(Number.isFinite(p.potential)?{potential:Math.max(p.potential,value)}:{})};
 });
 if(!changed)return team;
 const core=players.filter(p=>get(team,p)!=null);
 return {...team,players,strength:Math.round(core.reduce((a,p)=>a+p.baseStrength,0)/core.length)};
}
<<<<<<< HEAD
const fields=['rating','ratingExact','potential'], markers=['koLan2027','koLanBalance2','koForm26','circuit43','circuitRex49'];
=======
const fields=['rating','ratingExact','potential'], markers=['koLan2027','koLanBalance2','koForm26','circuit43'];
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
function restore(s){
 const backup=s.depthRatingsBackup;
 if(!backup||backup.date!==s.currentDate)return {ok:false,error:'Undo is only available on the update date.'};
 const index=new Map(s.players.map(p=>[p.id,p]));
 for(const r of backup.rows){
  const p=index.get(r.id);
  if(!p||p.name!==r.name||p.teamId!==r.teamId||JSON.stringify(pick(p,fields))!==JSON.stringify(r.after))
   return {ok:false,error:'A roster or rating has changed. Use your saved copy.'};
 }
 function reset(obj,keys,before){for(const k of keys)if(k in before)obj[k]=before[k];else delete obj[k];}
 for(const r of backup.rows)reset(index.get(r.id),fields,r.before);
 reset(s,markers,backup.markers);
 delete s.depthRatingsBackup;return {ok:true,count:backup.rows.length};
}
function apply(s,manual=false){
 const prior=!!(s.koLan2027||s.koLanBalance2);
 if(s.koForm26)return {ok:false,error:'The LAN update has already been applied.'};
 const index=new Map(s.teams.map(t=>[t.id,t]));
 const matches=[];
 for(const p of s.players||[]){
   const team=index.get(p.teamId);
   if(!team||team.nation||team.national||team.duelSide||p.retired||p.isUser)continue;
   if(p.custom)continue;
   const ovr=get(team,p);
   if(ovr==null)continue;
   let before=get(team,p,previous);
   if(prior&&!s.koLanBalance2&&previous.get('pioneers')?.has(key(p.name))&&before===previous.get('pioneers').get(key(p.name))){
     before=({sweaty:78,tehqoz:87,gunz:82})[key(p.name)];
   }
   const delta=ovr-before;
   if(prior&&!delta)continue;
   const current=Number.isFinite(p.ratingExact)?p.ratingExact:p.rating;
<<<<<<< HEAD
   const value=prior&&Number.isFinite(current)?Math.min(200,Math.max(40,current+delta)):ovr;
=======
   const value=prior&&Number.isFinite(current)?Math.min(99,Math.max(40,current+delta)):ovr;
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   matches.push([p,value]);
 }
 if(!matches.length)return {ok:false,error:'No matching players need a rating change.'};
 if(manual){
   if(matches.some(([p])=>p.id==null)||new Set(matches.map(([p])=>p.id)).size!==matches.length)return {ok:false,error:'Missing or duplicate player IDs.'};
   s.depthRatingsBackup={date:s.currentDate,markers:pick(s,markers),rows:matches.map(([p])=>({id:p.id,name:p.name,teamId:p.teamId,before:pick(p,fields)}))};
 }
 for(const [p,ovr] of matches){
   p.rating=Math.round(ovr);
   if(p.ratingExact!=null)p.ratingExact=ovr;
   if(Number.isFinite(p.potential))p.potential=Math.max(p.potential,p.rating);
 }
 if(manual)matches.forEach(([p],i)=>s.depthRatingsBackup.rows[i].after=pick(p,fields));
 if(!prior)s.koLan2027=matches.length;
 s.koLanBalance2 ||= matches.length;
 s.koForm26=matches.length;
 return {ok:true,count:matches.length};
}
module.exports={get,updateTeam,apply,restore};
