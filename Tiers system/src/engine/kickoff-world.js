'use strict';
const K=require('./kickoff');
const L=require('./btier-loader');
const target=id=>['eu','na','sam','mena','ssa'].includes(id.replace(/_b$/,''));
const sizes={eu:require('./kickoff-data.json').eu.length+7,na:require('./kickoff-data.json').na.length+5,ssa:37};
const selected=w=>/^Kickoff 2027 Full/.test(w?.name||'') && Number(w.rosterYear)===2027;
function split(base){
  const pool=require('./u64-pool').poolReal(base);
  const x=K.apply(pool);
  if(!x.imports) return null;
  const rows=[];
  for(const r of x.real.regions.filter(r=>target(r.id))){
    if(r.teams.length!==(sizes[r.id]||L.activeOf(r.id)))throw Error('Incorrect Kickoff field size for '+r.id);
    rows.push({...r,teams:r.teams.slice(0,32)},{id:r.id+'_b',short:r.id.toUpperCase()+' 33+',name:r.id.toUpperCase()+' 33+',teams:r.teams.slice(32)});
  }
<<<<<<< HEAD
  return rows.map(r=>({...r,teams:r.teams.map(require('./lan-update').updateTeam).map(require('./global-ratings').club)}));
=======
  return rows.map(r=>({...r,teams:r.teams.map(require('./lan-update').updateTeam)}));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
}
function replace(base,original){
  const rows=split(base);
  if(!rows)throw Error('Kickoff roster check failed. Review RLCS-Kickoff-check.json');
<<<<<<< HEAD
  return {...original,__kickoffSplit:true,regions:original.regions.map(r=>rows.find(x=>x.id===r.id)||{...r,teams:r.teams.map(require('./lan-update').updateTeam).map(require('./global-ratings').club)})};
=======
  return {...original,__kickoffSplit:true,regions:original.regions.map(r=>rows.find(x=>x.id===r.id)||{...r,teams:r.teams.map(require('./lan-update').updateTeam)})};
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
}
function combined(base,pool){
  if(!base.__kickoffSplit)return pool;
  const imports=[];
  const invites=new Set(Object.values(require('./kickoff-config.json').protected).flatMap(a=>a.flatMap(s=>s.split('|'))));
  const regions=pool.real.regions.map(r=>{
    if(!target(r.id))return r;
    const a=base.regions.find(x=>x.id===r.id).teams;
    const b=base.tierBWorld.regions.find(x=>x.id===r.id).teams;
    const teams=a.concat(b);
    if(a.length!==32||teams.length!==(sizes[r.id]||L.activeOf(r.id)))throw Error('Incomplete Kickoff region '+r.id);
    for(const t of teams)if(!invites.has(t.origName||t.name))imports.push({...t,region:r.id,homeRegion:r.id});
    return {...r,teams};
  });
  return {...pool,real:{...pool.real,regions},imports,mods:pool.mods.filter(t=>!target(t.homeRegion)).concat(imports),
    reserve:pool.reserve.filter(t=>!target(t.homeRegion)),report:{protected:[...invites].map(name=>({name}))}};
}
function ranked(pool,r){
  if(!pool.real.__kickoffSplit||!target(r.id))return null;
  const teams=pool.real.regions.find(x=>x.id===r.id).teams;
  return new Map(teams.map((t,i)=>[t.name,i]));
}
module.exports={target,selected,split,replace,combined,ranked};
