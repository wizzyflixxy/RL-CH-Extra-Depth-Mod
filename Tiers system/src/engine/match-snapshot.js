'use strict';
// Same estimate as bracket-browser. No random draws or simulation writes.
function projections(c,format='3v3',indexes={}){
 const n=format==='1v1'?1:format==='2v2'?2:3;
 function lookup(list,key){
   return {get(id){
     if(list[id]?.id===id)return list[id];
     if(list[id-1]?.id===id)return list[id-1];
     indexes[key]??=new Map(list.map(x=>[x.id,x]));
     return indexes[key].get(id);
   }};
 }
 const teams=lookup(c.teams||[],'teams'),players=lookup(c.players||[],'players');
 const cache=new Map();
 function roster(id,squad){
   if(!squad&&cache.has(id))return cache.get(id);
   const t=teams.get(id);
   if(!t)return null;
   const pool=new Set(t.playerIds||[]);
   const fit=[...pool].map(x=>players.get(x)).filter(p=>p&&!p.retired&&!p.absence&&Number.isFinite(p.rating)&&p.rating>0&&(p.teamId==null||p.teamId===id));
   const saved=squad?squad:n===3?t.lineup:id===c.userTeamId?c.uxClub?.lineups?.[format]:[];
   const priority=new Map((Array.isArray(saved)?saved:[]).slice(0,n).map((x,i)=>[x,i]));
   const selected=fit.sort((a,b)=>(priority.get(a.id)??n)-(priority.get(b.id)??n)||b.rating-a.rating).slice(0,n);
   const r=selected.length===n?{selected,avg:selected.reduce((sum,p)=>sum+p.rating,0)/n}:null;
   if(!squad)cache.set(id,r);return r;
 }
 function pair(a,b,bo,sq){
   const sides=[roster(a,sq?.home),roster(b,sq?.away)];
   const result=sides.map(r=>({ovr:r?r.avg.toFixed(1):'—',game:'—',series:'—',players:r?.selected||[]}));
   if(!sides.every(Boolean)||a===b)return result;
   // A 20-point average rating gap gives 10:1 single-game odds.
   const p=1/(1+10**((sides[1].avg-sides[0].avg)/20));
   function share(k,v){
     const x=Math.min(999,Math.max(1,Math.round(v*1000)));
     [x,1000-x].forEach((value,i)=>result[i][k]=(value/10)+'%');
   }
   share('game',p);
   const count=Number(bo);
   if(Number.isInteger(count)&&count>0&&count<=99&&count%2===1){
     const target=(count+1)/2;
     let term=p**target,total=term;
     for(let k=1;k<target;k++){term*=(target+k-1)/k*(1-p);total+=term;}
     share('series',total);
   }
   return result;
 }
 return {roster,pair};
}

module.exports=function snapshot(state,format,indexes){
 const model=projections(state,format,indexes);
 return (slot,fx)=>{
   if(slot.preMatch||fx.played||fx.games?.length||fx.homeWins||fx.awayWins)return;
   const pair=model.pair(slot.teamA,slot.teamB,slot.bestOf??fx.bestOf,fx.sq);
   if(pair.some(x=>x.ovr==='—'))return;
   slot.preMatch=pair.map(x=>[x.ovr,x.game,x.series,x.players.map(p=>[p.id,p.rating])]);
 };
};
