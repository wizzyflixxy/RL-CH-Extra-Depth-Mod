'use strict';
const fs=require('node:fs'),path=require('node:path');
const engine='./Tiers system/src/engine/';
const db={...require(engine+'kickoff-data.json'),ssa:require(engine+'kickoff-ssa.json')},lan=require(engine+'lan-ratings.json');
const errors=[],review=[],ids=new Set(),names=new Map(),tags=new Map(),snapshot={};
const check=(x,msg)=>{if(!x)errors.push(msg)};
function record(map,label,str,id){
 const key=String(str||'').trim().normalize('NFKC').toLowerCase();
 check(key,label+' missing in '+id);
 if(map.has(key))review.push(label+' '+str+' in '+map.get(key)+' and '+id);
 else map.set(key,id);
}
let n=0,unknown=0;
for(const [region,clubs] of Object.entries(db)){
 check(clubs.length===({eu:922,na:514,sam:64,mena:64,ssa:36})[region],region+' source count');
 for(const t of clubs){
  check(t.id&&!ids.has(t.id),'Duplicate or missing ID '+t.id);ids.add(t.id);
  record(names,'Team',t.name,t.id);
  check(t.players?.length>=3,t.id+' short roster');
  snapshot[t.id]={club:t.name,players:(t.players||[]).map(p=>p.name).sort()};
  for(const p of t.players||[]){
   n++;record(tags,'Player tag',p.name,t.id);
   check(!/\(manager\)/i.test(p.name),t.id+' manager '+p.name);
   check(Number.isFinite(p.overall)&&p.overall>=40&&p.overall<=99,t.id+' OVR '+p.name);
   if(!p.age||!p.nationality||p.nationality==='Unknown')unknown++;
   if(!Number.isFinite(p.potential)||p.potential<p.overall||p.potential>99)review.push(t.id+' potential '+p.name);
  }
 }
}
check(Object.keys(lan).length===24,'Expected 24 LAN teams');
for(const [t,row] of Object.entries(lan)){
<<<<<<< HEAD
 const r=Object.values(row);check(r.length===3&&r.every(x=>Number.isInteger(x)&&x>=1&&x<=200),'LAN ratings '+t);
}
check(Object.values(lan).some(x=>x.Vatira===200),'Vatira benchmark');
=======
 const r=Object.values(row);check(r.length===3&&r.every(x=>Number.isInteger(x)&&x>=20&&x<=99),'LAN ratings '+t);
}
check(Object.values(lan).some(x=>x.Vatira===99),'Vatira benchmark');
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
const world=JSON.parse(fs.readFileSync(path.join(__dirname,'Kickoff-2027-Full.rlworld'),'utf8'));
check(world.tournaments.length===42&&new Set(world.tournaments.map(x=>x.id)).size===42,'Event IDs or count');
const base=path.join(__dirname,'docs','Roster-Baseline.json');
if(fs.existsSync(base)){
 const old=JSON.parse(fs.readFileSync(base));
 for(const id of new Set([...Object.keys(old),...Object.keys(snapshot)])){
   if(JSON.stringify(old[id])!==JSON.stringify(snapshot[id]))review.push('Check ID '+id+' before '+JSON.stringify(old[id])+' now '+JSON.stringify(snapshot[id]));
 }
}
if(process.argv.includes('--initial-baseline')&&!errors.length&&!fs.existsSync(base))fs.writeFileSync(base,JSON.stringify(snapshot),{flag:'wx'});
const global43=require(engine+'global43.json');
const values=Object.values(global43).flatMap(Object.values);
<<<<<<< HEAD
check(Object.keys(global43).length===1770&&values.length===5797,'04.8 roster coverage');
check(values.every(([a,b])=>Number.isInteger(b)&&b>=1&&b<=200),'04.8 global range');
check(global43['Gentle Mates'].Vatira[1]===200,'04.8 Vatira');
=======
check(Object.keys(global43).length===1770&&values.length===5797,'04.3 roster coverage');
check(values.every(([a,b])=>Number.isInteger(b)&&b>=20&&b<=99),'04.3 global range');
check(global43['Gentle Mates'].Vatira[1]===99,'04.3 Vatira');
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
for(const [aliases,list] of Object.entries(lan)){
 const club=aliases.split('|')[0];
 for(const [n,v] of Object.entries(list))check(global43[club]?.[n]?.[1]===v,'LAN mismatch '+club+' '+n);
}
const title=Object.keys(global43).length+' rated clubs including reserves, '+values.length+' database ratings. '+ids.size+' source teams, '+n+' player entries, '+unknown+' missing age or nationality fields. '+errors.length+' errors, '+review.length+' review flags.';
fs.writeFileSync(path.join(__dirname,'Database-Report.txt'),[title,'Tag matches are not proof of duplicate identities. Team IDs may reflect seeding. Review edits manually.',...errors,...review].join('\r\n'));
console.log(title,'See Database-Report.txt');if(errors.length)process.exitCode=1;
