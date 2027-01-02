'use strict';
// Persist only the original displayed estimates when normal history discards a stage.
module.exports=function archive(state,e){
 const rows=[];
 for(const [i,st] of (e.stages||[]).entries())for(const g of st.slots||[]){
   if(!g.preMatch||g.preMatch.length!==2)continue;
   rows.push([i+1,g.r+1,g.teamA,g.teamB,...g.preMatch[0].slice(0,3),...g.preMatch[1].slice(0,3)]);
 }
 if(!rows.length)return;
 const ids=new Set(rows.flatMap(r=>[r[2],r[3]]));
 const teams=Object.fromEntries((state.teams||[]).filter(t=>ids.has(t.id)).map(t=>[t.id,t.name]));
 const records=state.depthHistory??={};
 records[JSON.stringify([e.defId,e.k,e.startDate])]={name:e.name,date:e.startDate,teams,rows};
};
