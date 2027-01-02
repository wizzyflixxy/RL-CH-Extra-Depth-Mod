'use strict';
const db=require('./global43.json');
const row=name=>{
 const list=Object.hasOwn(db,name)?db[name]:null;
 return name==='Twisted Minds'&&list?.Ghaazi?{...list,Ghaazi511:list.Ghaazi}:list;
};
<<<<<<< HEAD
// Previous 04.9 roster values for one-time save compatibility.
const rexPrevious = Object.freeze({ CatalysmForehead: 69, 'platoon-peaky464': 35, jhdr: 64, 'Oh Win': 50 });
const clamp=n=>Math.min(200,Math.max(1,n));
=======
const clamp=n=>Math.min(99,Math.max(20,n));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
function club(t){
 const list=row(t.origName)||row(t.name);
 if(!list||!Array.isArray(t.players))return t;
 const players=t.players.map(p=>{
  const v=list[p.name]?.[1];
  if(!Number.isFinite(v)||p.custom)return p;
  return {...p,baseStrength:v,...(Number.isFinite(p.potential)?{potential:Math.max(p.potential,v)}:{})};
 });
 const top=players.map(p=>p.baseStrength).sort((a,b)=>b-a).slice(0,3);
 return {...t,players,strength:top.length===3?Math.round((top[0]+top[1]+top[2])/3):t.strength};
}
function prepare(pool){
 if(!pool.real.__kickoffSplit)return pool;
 return {...pool,real:{...pool.real,regions:pool.real.regions.map(r=>({...r,teams:r.teams.map(club)}))},reserve:pool.reserve.map(club)};
}
<<<<<<< HEAD
const fields=['rating','ratingExact','potential'],markers=['koLan2027','koLanBalance2','koForm26','circuit43','circuitRex49'];
=======
const fields=['rating','ratingExact','potential'],markers=['koLan2027','koLanBalance2','koForm26','circuit43'];
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
const pick=(p,ks)=>Object.fromEntries(ks.filter(k=>p[k]!==undefined).map(k=>[k,p[k]]));
function apply(s,manual=false){
 if(s.circuit43)return {ok:false,error:'Global ratings already applied.'};
 if(manual&&s.depthRatingsBackup?.date===s.currentDate)return {ok:false,error:'An earlier rating backup is still active. Advance one day or undo it first.'};
 const index=new Map(s.players.map(p=>[p.id,p])),changes=[];
 const seen=new Set();
 for(const t of s.teams){
  const roster=row(t.name);
  if(!roster||t.nation||t.national||t.duelSide)continue;
  const squad=(t.playerIds||[]).map(id=>index.get(id)).filter(p=>p&&p.teamId===t.id&&!p.isUser&&!p.retired&&!p.custom);
  const known=squad.filter(p=>Object.hasOwn(roster,p.name));
  if(!known.length)continue;
  const lowest=Math.min(...known.map(p=>roster[p.name][1]));
  for(const p of squad){
   const pair=Object.hasOwn(roster,p.name)?roster[p.name]:null;
   const current=Number.isFinite(p.ratingExact)?p.ratingExact:p.rating;
   if(!Number.isFinite(current)||seen.has(p.id))continue;
   let v;
   if(pair)v=manual?clamp(current+pair[1]-pair[0]):pair[1];
   else if((!manual||s.currentDate==="2026-10-01")&&!p.real&&known.length>=3)v=clamp(Math.min(p.rating,lowest-3));
   else continue;
   seen.add(p.id);changes.push([p,v]);
  }
 }
 if(!changes.length)return {ok:false,error:'No corresponding Circuit players found.'};
 if(manual)s.depthRatingsBackup={date:s.currentDate,markers:pick(s,markers),rows:changes.map(([p])=>({id:p.id,name:p.name,teamId:p.teamId,before:pick(p,fields)}))};
 for(const [p,v] of changes){
   p.rating=Math.round(v);
   if(p.ratingExact!=null)p.ratingExact=v;
   if(Number.isFinite(p.potential))p.potential=Math.max(p.potential,p.rating);
 }
 if(manual)changes.forEach(([p],i)=>s.depthRatingsBackup.rows[i].after=pick(p,fields));
 s.circuit43=changes.length;
<<<<<<< HEAD
 s.circuitRex49=true;
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 return {ok:true,count:changes.length};
}
function install(engine){
 // Beta.38 privately floors effective skill at 40. Retain the native car's
 // system, fatigue and tactics, adding the missing low-end strength difference.
 const key=Object.keys(require.cache).find(k=>/engine[\\/]sim-model\.js$/.test(k));
 const model=key&&require.cache[key].exports;
 if(model?.carFor&&!model.circuit43){
  const orig=model.carFor;
  model.carFor=function(p){
   const car=orig.apply(this,arguments);
<<<<<<< HEAD
   // Preserve the original scale through 99. The beta maps one high OVR
   // point to roughly 0.5 bot points. Extend the simulator past stock bot limits.
   if(p?.rating>99 && Number.isFinite(arguments[1]) && Number.isFinite(car?.theta)){
    const pivot=engine.botRating(99,{}),extra=arguments[1]-pivot;
    if(extra>0){
     const args=Array.from(arguments);args[1]=pivot;
     const anchor=orig.apply(this,args);
     return {...car,theta:anchor.theta+extra*.020};
    }
   }
   if(p?.rating<40&&Number.isFinite(car?.theta)){
    const gap=Math.min(20,Math.max(0,40-(20+(p.rating-1)*20/39)-(p.form||0)));
=======
   if(p?.rating<40&&Number.isFinite(car?.theta)){
    const gap=Math.min(20,Math.max(0,40-p.rating-(p.form||0)));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    return {...car,theta:car.theta-gap*0.022};
   }
   return car;
  };
  model.circuit43=true;
 }
 const ts=engine.teamStrength;
 if(ts&&engine.playerById)engine.teamStrength=function(s,ids){
  const base=ts.apply(this,arguments);
  if(!s?.circuit43||!ids?.length)return base;
  let gap=0;
  for(const id of ids){
   const p=engine.playerById(s,id);
<<<<<<< HEAD
   if(p?.rating<40)gap+=Math.max(0,40-(20+(p.rating-1)*20/39)-(p.form||0));
=======
   if(p?.rating<40)gap+=Math.max(0,40-p.rating-(p.form||0));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  }
  return base-gap/ids.length;
 };
}
module.exports={apply,prepare,club,install};
<<<<<<< HEAD
function updateRexSave(s){
 if(!s?.circuit43||s.circuitRex49||!Array.isArray(s.teams)||!Array.isArray(s.players))return;
 const club=s.teams.find(t=>t.name==='Rex Esports'&&!t.nation&&!t.national&&!t.duelSide);
 const ids=new Set(club?.playerIds||[]);
 for(const p of s.players){
  if(!ids.has(p.id)||p.teamId!==club.id||p.isUser||p.retired||p.custom||!Object.hasOwn(rexPrevious,p.name))continue;
  const previous=rexPrevious[p.name],current=p.ratingExact??p.rating;
  if(!Number.isFinite(current))continue;
  const rating=clamp(current+db['Rex Esports'][p.name][1]-previous);
  p.rating=Math.floor(rating+1e-9);
  if(p.ratingExact!=null)p.ratingExact=rating;
  if(Number.isFinite(p.potential))p.potential=Math.max(p.potential,p.rating);
 }
 s.circuitRex49=true;
}

=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
// Wrap the base engine before training, fatigue and ranked work are added.
// Beta.38 shiftRating can discard the raw delta at its hard-coded floor.
// Preserve the previous fractional value on that exact reset.
function guard(engine){
 for(const op of ['advance','startNextSeason','migrateState']){
  const original=engine[op];if(typeof original!=='function')continue;
  engine[op]=function(s){
<<<<<<< HEAD
   if(op!=='migrateState')updateRexSave(s);
   if(!s?.circuit43||!s.players)return original.apply(this,arguments);
   const under=[];
   for(const p of s.players)if(p.rating<40)under.push(p,p.ratingExact??p.rating,p.rating);
   let result;
   try{result=original.apply(this,arguments);return result}
=======
   if(!s?.circuit43||!s.players)return original.apply(this,arguments);
   const under=[];
   for(const p of s.players)if(p.rating<40)under.push(p,p.ratingExact??p.rating,p.rating);
   try{return original.apply(this,arguments)}
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   finally{
    for(let i=0;i<under.length;i+=3){
     const p=under[i],prior=under[i+1];
     if(p.rating===40&&p.ratingExact===40&&prior<40){
      p.rating=under[i+2];p.ratingExact=prior;
<<<<<<< HEAD
     }else if(p.rating===40&&p.ratingExact<40)p.rating=Math.max(1,Math.floor(p.ratingExact));
     if(p.rating<1){p.rating=1;p.ratingExact=1}
    }
    if(op==='migrateState')updateRexSave(result?.players?result:s);
=======
     }else if(p.rating===40&&p.ratingExact<40)p.rating=Math.max(20,Math.floor(p.ratingExact));
     if(p.rating<20){p.rating=20;p.ratingExact=20}
    }
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   }
  };
 }
}
module.exports.guard=guard;
