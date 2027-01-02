'use strict';
const settings = require('./kickoff-config.json');
const db = require('./kickoff-data.json');
const L = require('./btier-loader');
const key = s => String(s||'').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'') || String(s||'').trim();
const regions = new Intl.DisplayNames(['en'],{type:'region'});
function player(p) {
  const age = Number(p.age) || 20;
  const nation = /^[A-Z]{2}$/.test(p.nationality) ? regions.of(p.nationality) : 'Unknown';
  return {name:p.name,age,nation,born:p.birthDate||((2026-age)+'-07-01'),baseStrength:p.overall,
    potential:p.potential,playstyle:p.playstyle,playstyles:p.playstyles||[p.playstyle].filter(Boolean)};
}
function merge(pool,full=settings.fullPool) {
  const report={mode:'full-eu-na',protected:[],errors:[],counts:{},conflicts:[]};
  const keep=new Set(), names=new Set(), people=new Set();
  for(const [id,groups] of Object.entries(settings.protected)){
    const teams=pool.real.regions.find(r=>r.id===id)?.teams||[];
    for(const group of groups){
      const aliases=group.split('|').map(key);
      aliases.forEach(a=>names.add(a));
      const matches=teams.filter(t=>aliases.includes(key(t.name))||aliases.includes(key(t.baseName)));
      const t=matches[0];
      if(matches.length!==1||keep.has(t)||!Array.isArray(t.players)||t.players.length<3||t.players.some(p=>!p.name)){
        report.errors.push({id,club:group.split('|')[0],matches:matches.map(t=>t.name),available:teams.map(t=>t.name)});continue;
      }
      keep.add(t);report.protected.push({id,name:t.name,players:t.players.map(p=>p.name)});
    }
  }
  if(report.errors.length||keep.size!==20)return {...pool,report};
  function claim(t){names.add(key(t.name));for(const p of t.players)people.add(key(p.name));}
  const out=pool.real.regions.map(r=>{
    if(!db[r.id]){r.teams.forEach(claim);return r;}
    const teams=r.teams.filter(t=>keep.has(t));teams.forEach(claim);
    report.counts[r.id]={kept:teams.length,added:0,outsideLimit:0,skipped:0};
    return {...r,teams};
  });
  const preserve=t=>!db[t.homeRegion]||keep.has(t)||[...keep].some(k=>k.name===t.name);
  const reserve=pool.reserve.filter(t=>!db[t.homeRegion]);reserve.forEach(claim);
  const mods=pool.mods.filter(preserve), imports=[];
  const locked=new Set([...keep].flatMap(t=>t.players.map(p=>key(p.name))));
  const lockedClubs=new Set(Object.values(settings.protected).flatMap(groups=>groups.flatMap(g=>g.split('|').map(key))));
  report.renamed=[];
  function unique(s,used,id){
    if(!used.has(key(s)))return s;
    let n=1,tag=s+' ['+id+']';
    while(used.has(key(tag)))tag=s+' ['+id+'-'+(++n)+']';
    report.renamed.push({id,original:s,display:tag});return tag;
  }
  // Visit equal standings rows together so later regions' winners get priority over low seeds.
  for(let i=0;i<Math.max(...Object.values(db).map(a=>a.length));i++)for(const r of out){
    const t=db[r.id]?.[i];if(!t)continue;
    const c=report.counts[r.id];
    const large=r.id==='eu'||r.id==='na';
    if(!large&&r.teams.length>=L.activeOf(r.id)){c.outsideLimit++;continue;}
    let name=t.name==='M80gg'?'M80':t.name;
    const sub=p=>(p.rosterRole||p.startingStatus)==='substitute';
    const ps=t.players.slice().sort((a,b)=>Number(sub(a))-Number(sub(b))||b.overall-a.overall);
    const clashes=ps.filter(p=>locked.has(key(p.name))).map(p=>p.name);
    const available=large?ps:ps.filter(p=>!locked.has(key(p.name)));
    const same=lockedClubs.has(key(name));
    const skip=(!large&&same)||available.length<3;
    if(skip||clashes.length)report.conflicts.push({id:t.id,name,teamNameTaken:same,playerNamesTaken:clashes,skipped:skip});
    if(skip){c.skipped++;continue;}
    // The world editor uses a vertical bar between club and player references.
    if(large)name=name.replace(/\|/g,'｜');
    name=unique(name,names,t.id);
    const players=available.map(p=>{
      const display=unique(p.name.replace(/\|/g,"｜"),people,t.id);
      people.add(key(display));return {...player(p),name:display};
    });
    const club={kickoffId:t.id,name,players,strength:Math.round(players.slice(0,3).reduce((s,p)=>s+p.baseStrength,0)/3)};
    const colors=[t.primaryColor,t.secondaryColor];
    if(colors.every(a=>Array.isArray(a)&&a.length===3))club.colors=colors.map(a=>'#'+a.map(n=>n.toString(16).padStart(2,'0')).join(''));
    club.logo='ko:'+name;
    claim(club);r.teams.push(club);c.added++;
    const mod={...club,homeRegion:r.id,region:r.id};imports.push(mod);mods.push(mod);
  }
  // The original regions are built first so their previously disambiguated names stay stable.
  const region=out.find(r=>r.id==='ssa');
  const pioneer=region.teams.filter(t=>keep.has(t));
  if(pioneer.length!==1)throw Error('Missing protected SSA club');
  const remaining=out.filter(r=>r!==region).flatMap(r=>r.teams).concat(pioneer,reserve.filter(t=>t.homeRegion!=='ssa'));
  people.clear();names.clear();remaining.forEach(claim);
  for(const n of lockedClubs)names.add(n);
  const added=[];
  const data=require('./kickoff-ssa.json');
  for(const t of data){
    const name=unique(t.name,names,t.id);
    names.add(key(name));
    const players=t.players.filter(p=>!locked.has(key(p.name))).map(p=>{
      const display=unique(p.name.replace(/\|/g,"｜"),people,t.id);
      people.add(key(display));return {...player(p),name:display,rosterRole:p.rosterRole};
    });
    if(players.length!==t.players.length||players.length<3)throw Error('Protected player conflict for '+name);
    const colors=[t.primaryColor,t.secondaryColor].map(a=>'#'+a.map(n=>n.toString(16).padStart(2,'0')).join(''));
    const club={name,kickoffId:t.id,players,strength:Math.round(t.teamOverall),colors,logo:'ko:'+name};
    added.push(club);imports.push({...club,homeRegion:'ssa',region:'ssa'});
  }
  report.counts.ssa={kept:1,added:added.length,outsideLimit:0,skipped:0};
  report.ssaPlayers=added.reduce((n,t)=>n+t.players.length,0);
  report.ssaB=added.slice(31).map(t=>t.name);
  return {real:{...pool.real,regions:out.map(r=>r===region?{...r,teams:pioneer.concat(added)}:r)},
    mods:mods.filter(t=>t.homeRegion!=='ssa').concat(imports.filter(t=>t.homeRegion==='ssa')),
    reserve:reserve.filter(t=>t.homeRegion!=='ssa'),report,imports};
}
function apply(pool){
  const result=merge(pool,false);
  try{require('fs').writeFileSync(require('path').join(require('os').tmpdir(),'RLCS-Kickoff-check.json'),JSON.stringify(result.report,null,2));}catch(e){console.warn(e.message);}
  return result;
}
function ratings(state,pool){
  if(!pool.imports)return;
  const map=new Map(pool.imports.map(t=>[t.name,new Map(t.players.map(p=>[p.name,p]))]));
  const byId=new Map(state.teams.map(t=>[t.id,map.get(t.name)]));
  for(const p of state.players){
    const d=byId.get(p.teamId)?.get(p.name);if(!d)continue;
    p.rating=d.baseStrength;if(p.ratingExact!=null)p.ratingExact=p.rating;
    if(Number.isFinite(d.potential))p.potential=d.potential;
  }
  require('./lan-update').apply(state);
}
module.exports={merge,apply,ratings};
