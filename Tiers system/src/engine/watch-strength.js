'use strict';
// Beta.38 passes a botSystem only when assembling watched cars. Leave engine
// simulations, player records and the native match launcher in control.
const fs=require('fs'),path=require('path');
function install(engine,bots,ready,report,trickster=false){
 if(engine.__circuit464)return;
 const eff=engine.effRating,rate=engine.botRating,own=bots.playerStrength,group=bots.switchStrengths;
 if(![eff,rate,own,group].every(f=>typeof f==='function'))throw Error('Missing watched-match API');
 const choices=new WeakMap(),contexts=new WeakMap(),identity=require('./competitive');
 const dynamic=trickster==='dynamic';
 if(dynamic&&typeof engine.botSystemOf==='function'&&engine.BOT_SYSTEMS?.some(mode=>mode.id==='switching')){
  // The Beta.38 launcher reads the exported mode for watched car setup.
  // Its internal simulation mode and each career's saved preference stay intact.
  const automatic=Object.freeze({
   id:'switching',
   name:'Automatic',
   blurb:'Circuit assigns watched bots automatically based on player rating.'
  });
  engine.botSystemOf=()=>automatic;
  // Beta.38 renders the two bot pickers only when this list has entries.
  engine.BOT_SYSTEMS=[];
 }
 if(dynamic)for(const method of ['lineupFor','sideLineup']){
  const fn=engine[method];if(!fn)continue;
  engine[method]=function(s,t,fixture){
   const ids=fn.apply(this,arguments),f=method==='sideLineup'?t:fixture;
   if(f?.ctId!=null&&!f.played&&Array.isArray(ids)&&ids.length===3&&engine.playerById){
    const ps=ids.map(id=>engine.playerById(s,id));
    if(ps.every(p=>Number.isFinite(p?.rating))){
     const chem=identity.chemistry(s,ps[0].teamId,ps);
     for(const p of ps)contexts.set(p,{chem,f});
    }
   }
   return ids;
  };
 }
 let last=null;
 const available=id=>{try{return !!ready(bots.ladderFor(id))}catch{return false}};
 const max=id=>bots.ladderFor(id)?.rungs?.[0]?.rating||0;
 const round=x=>Math.round(x*1000)/1000;
 engine.effRating=function(p){
  const n=eff.apply(this,arguments);last=p;
  if(p?.rating<40&&(p.isUser||p.custom||p.rating<20))return Math.max(1,p.rating+(p.form||0));
  return n;
 };
 engine.botRating=function(n,opt){
  const original=rate.apply(this,arguments),p=last;last=null;
  if(!p||!['classic','players','switching'].includes(opt?.botSystem))return original;
  choices.delete(p);
  try{
   const legacy=opt.botSystem==='classic';
   const selected={player:p.name,ovr:p.rating,effective:n,system:opt.botSystem,target:original};
   const row={selected,override:null};
   if(Number.isFinite(p.rating) && p.rating>=1 && p.rating<40){
    // Use base OVR for the interpolation so 1 matches the prior 20.
    // Evaluate the upper anchor with the same form and difficulty as a 40.
    const anchor=eff.call(this,{...p,rating:40,form:p.form||0});
    const top=rate.call(this,anchor,opt);
    const fraction=(19+20*(p.rating-1)/39)/39;
    // Classic Ripple clamps at 70 in beta.38. The two pack variants
    // use the independent player-bots ladder and still go down to 40.
    const floor=legacy&&opt.bot==='ripple'?Math.min(top,70):40;
    selected.target=round(floor+fraction*Math.max(0,top-floor));
   }else if(p.rating>99 && n>99){
    const baseline=rate.call(this,99,opt);
    const top=legacy?(opt.bot==='ripple'?112:90):['galactus','chronos','ripple-1.1','megabyte','ripple-1.0','dice','seerv6','fury','rain','ducky']
     .filter(available).sort((a,b)=>max(b)-max(a))[0];
    const ceiling=legacy?top:(top?max(top):90);
    const target=round(baseline+Math.max(0,ceiling-baseline)*Math.min(1,(n-99)/101));
    selected.target=target;
    if(!legacy){
     const assigned=bots.botIdFor(p);
     const id=assigned&&max(assigned)>=target&&available(assigned)?assigned:top;
     if(id){
      const choice=own.call(bots,{...p,custom:true,bot:id},target);
      if(!choice||choice.id!==id)return original;
      row.override=choice;
     }
    }
   }
   if(dynamic&&!legacy&&p.rating>=55){
    const ctx=contexts.get(p),f=ctx&&!ctx.f.played?ctx.f:null;
    const a=identity.traits(p);
    const bonus=f?identity.edge(p,ctx.chem,f):identity.form(p)*1.25+(a.speed-p.rating)*.06;
    selected.target=round(Math.min(118.6,Math.max(40,selected.target+bonus*.18)));
    selected.modifier=round(bonus);
    if(f)selected.chemistry=ctx.chem;
   }
   if(trickster&&!legacy&&p.rating>=55){
    if(available('galactus')){
     const x=own.call(bots,{...p,custom:true,bot:'galactus'},selected.target);
     if(x?.id==='galactus'){
      row.override=x;selected.trickster=true;selected.rotation=[x.id];
     }
    }
    if(!selected.trickster)selected.fallback='Galactus unavailable';
   }
   if(legacy)selected.bot=opt.bot==='ripple'?'Ripple':'Nexto';
   else choices.set(p,row);
   report(selected);
   return selected.target;
  }catch{return original}
 };
 bots.playerStrength=function(p,n){
  const row=choices.get(p);
  if(!row||row.selected.target!==n)return own.apply(this,arguments);
  const x=row.override||own.apply(this,arguments);
  row.selected.bot=x&&available(x.id)?x.id:(n>90&&available('ripple-1.1')?'Ripple fallback':'Nexto fallback');
  if(x)row.selected.settings=x.strength;
  return x;
 };
 bots.switchStrengths=function(p,n){
  const row=choices.get(p);
  if(!row||row.selected.target!==n)return group.apply(this,arguments);
  const x=row.override;
  if(row.selected.trickster)return [x];
  const list=x?group.call(this,{...p,custom:true,bot:x.id},n).filter(v=>max(v.id)>=n):group.apply(this,arguments);
  const options=list.filter(v=>available(v.id));
  if(options.length>=2)row.selected.rotation=options.map(v=>v.id);
  return list;
 };
 engine.__circuit464=true;
}
function attach(engine,leagueFile,app,root,log){
 const dir=path.resolve(path.dirname(leagueFile),'../setup');
 const bots=require(path.join(dir,'player-bots')),assets=require(path.join(dir,'assets')),health=require(path.join(dir,'bot-health'));
 const paths=assets.layout({repoRoot:path.dirname(dir),packaged:app.isPackaged,resourcesPath:process.resourcesPath,userData:app.getPath('userData')});
 const ready=l=>l.kind==='pack'?assets.playerBotsReady(paths,l.folder)&&!health.unusable(paths,l.folder):assets.rippleReady(paths,[l.variant]);
 const rows=[];let pending=false;
 install(engine,bots,ready,entry=>{
  rows.push({time:new Date().toISOString(),entry});if(rows.length>120)rows.shift();
  if(pending)return;pending=true;
  setImmediate(()=>{pending=false;try{
   fs.writeFileSync(path.join(root,'Watched-Bots.json'),JSON.stringify(rows,null,2));
  }catch(e){log('Watched report unavailable: '+e.message)}});
 },'dynamic');
 log('Circuit Build 04.7 automatic Galactus V2 assignment loaded');
}
module.exports={install,attach};
