(()=>{
 if(window.__circuitLoading||typeof matchScreenHtml!=='function'||typeof sideOf!=='function')return;
 const render=matchScreenHtml;
 // Full Time can render again after both pendingMatch and the watch queue clear.
 // Resolve its own fixture on every render, including individual game tabs.
 function watchedView(original,fixture){
  return function(){
   const state=C(),f=fixture(state);
   if(!f||f.homeId==null||f.awayId==null||f.homeId===f.awayId||
      [f.homeId,f.awayId].includes(state?.userTeamId)||f.kickoff||
      ['wcId','duelId','nationId','natId','countryId'].some(key=>f[key]!=null))
     return original.apply(this,arguments);
   const id=window.__circuitBlue(state,{...f,spectating:true});
   const home=teamById(f.homeId),away=teamById(f.awayId);
   if(id==null||!home||!away)return original.apply(this,arguments);
   const old=sideOf;
   try{
<<<<<<< HEAD
    sideOf=function(x){return (x===f||(f.id!=null&&x?.id===f.id&&x.homeId===f.homeId&&x.awayId===f.awayId))?id:old.apply(this,arguments)};
=======
    sideOf=function(x){return x===f?id:old.apply(this,arguments)};
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    const html=original.apply(this,arguments);
    if(typeof html!=='string'||!f.played)return html;
    const series=!!(f.homeWins||f.awayWins);
    const h=series?f.homeWins||0:f.homeGoals,a=series?f.awayWins||0:f.awayGoals;
    if(!Number.isFinite(h)||!Number.isFinite(a)||h===a)return html;
    const winner=h>a?home:away;
    return html.replace(/(<div class="ft-verdict [^"]*">)[^<]*(<\/div>)/,(_,start,end)=>
      start+tl('{club} win the series',{club:esc(winner.name)})+end);
   }finally{sideOf=old}
  };
 }
 if(typeof fullTimeHtml==='function')
  fullTimeHtml=watchedView(fullTimeHtml,s=>s?.fixtures?.find(x=>x.id===ftFx));
 if(typeof seriesSimHtml==='function'&&typeof seriesSimFixture==='function')
  seriesSimHtml=watchedView(seriesSimHtml,()=>seriesSimFixture());
 let recent=null;
 function series(f,id){
  const flip=Number(id===f.awayId),bo=Number(f.bestOf);
  if(!Number.isInteger(bo)||bo<2||bo>15)return '';
<<<<<<< HEAD
  const count=[f.homeWins||0,f.awayWins||0],bonus=Number(f.upperAdvantage===1);
  const completed=[bonus,0];
  for(const game of f.games||[]){
    if(game?.played===false||!Number.isInteger(game?.homeGoals)||!Number.isInteger(game.awayGoals)||game.homeGoals===game.awayGoals||Math.max(...completed)>=Math.ceil(bo/2))break;
    completed[Number(game.homeGoals<game.awayGoals)]++;
  }
  if(completed.every((v,i)=>v>=count[i]))count.splice(0,2,...completed);
  const n=count[0]+count[1];
  const r=recent&&JSON.stringify(recent.fixture)===JSON.stringify([f.id,f.homeId,f.awayId,String(f.date||'')])&&[n,n+1].includes(recent.game)?recent:null;
  if(r&&r.game===n+1)count[r.winner]++;
  const number=count[0]+count[1],g=f.games?.[number-1-bonus];
  if(!number||number>bo)return '';
  const scores=g&&g.played!==false&&[g.homeGoals,g.awayGoals].every(Number.isInteger)?[g.homeGoals,g.awayGoals]:r?.score;
  const valid=scores?.every(Number.isInteger)&&scores[0]!==scores[1];
  const seconds=[g?.overtimeSeconds,g?.otSeconds,r?.ot].find(x=>Number.isFinite(x)&&x>0);
=======
  const count=[f.homeWins||0,f.awayWins||0],n=count[0]+count[1];
  const r=recent&&JSON.stringify(recent.fixture)===JSON.stringify([f.id,f.homeId,f.awayId,String(f.date||'')])&&[n,n+1].includes(recent.game)?recent:null;
  if(r&&r.game===n+1)count[r.winner]++;
  const number=count[0]+count[1],g=f.games?.[number-1];
  if(!number||number>bo)return '';
  const scores=g&&[g.homeGoals,g.awayGoals].every(Number.isInteger)?[g.homeGoals,g.awayGoals]:r?.score;
  const valid=scores?.every(Number.isInteger)&&scores[0]!==scores[1];
  const seconds=[g?.overtimeSeconds,g?.otSeconds,r?.ot].find(x=>Number.isFinite(x)&&x>=0);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  const ot=seconds!=null?'OT +'+Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0'):g?.overtime?'OT':'';
  const label=valid?'GAME '+number+' &nbsp; '+scores[flip]+' – '+scores[1-flip]:'SERIES &nbsp; '+count[flip]+' – '+count[1-flip];
  return '<div class="ct-results"><b>'+label+'</b>'+(ot?'<em>'+ot+'</em>':'')+'<div class="ct-pips" aria-label="Series '+count[flip]+' to '+count[1-flip]+'">'+Array.from({length:bo},(_,i)=>'<i class="'+(i<count[flip]?'blue':i>=bo-count[1-flip]?'orange':'')+'"></i>').join('')+'</div></div>';
 }
 window.__circuitFinal=r=>{
<<<<<<< HEAD

   const s=C(),f=s?.fixtures?.find(x=>x.id===s.pendingMatch),id=window.__circuitBlue(s,f);
   if(id==null||!r||JSON.stringify(r.fixture)!==JSON.stringify([f.id,f.homeId,f.awayId,String(f.date||'')]))return;
   recent=r;
=======
   recent=r;
   const s=C(),f=s?.fixtures?.find(x=>x.id===s.pendingMatch),id=window.__circuitBlue(s,f);
   if(id==null)return;
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   const el=document.querySelector('.match-lock .ml-load'),html=series(f,id);
   if(el&&html){document.querySelector('.match-lock .ct-results')?.remove();el.insertAdjacentHTML('beforebegin',html)}
 };
 matchScreenHtml=function(){
  const s=C(),f=s?.fixtures?.find(x=>x.id===s.pendingMatch);
  const id=window.__circuitBlue(s,f);
  if(id==null||!teamById(id))return render.apply(this,arguments);
  const old=sideOf;
  try{
<<<<<<< HEAD
   sideOf=function(x){return (x===f||(f.id!=null&&x?.id===f.id&&x.homeId===f.homeId&&x.awayId===f.awayId))?id:old.apply(this,arguments)};
=======
   sideOf=function(x){return x===f?id:old.apply(this,arguments)};
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   const html=render.apply(this,arguments);
   if(typeof html!=='string')return html;
   return html.replace(/<(?:div|section) class=["']ml-load(?:["']|\s)/,m=>series(f,id)+m);
  }finally{sideOf=old}
 };
 window.__circuitLoading=true;
})();
