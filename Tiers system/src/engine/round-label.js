'use strict';
function circuitRound(st,m){
 if(!m||!st)return '';
 const all=st.slots||[],r=m.r,side=m.side==='lower'?'Lower':'Upper';
 if(m.stage==='final')return 'Grand Final';
 if(st.type==='hybrid')return r===0?(side==='Upper'?'UB Quarterfinals':'LB Round 1'):r===1?'LB Quarterfinals':'Semifinals';
 if(st.type==='gsl'){
  const refs=[m.a,m.b].filter(q=>q&&(q.from!=null||q.w!=null||q.l!=null));
  const n=refs.filter(q=>q.take==='loser'||q.l!=null).length;
  return (st.groups?.[m.group]?.length===8?['UB Quarterfinals','UB Semifinal','LB Quarterfinals','LB Semifinal']:['Opening','Winners','Elimination','Decider'])[!refs.length?0:n===2?2:n===1?3:1];
 }
 if(st.type==='swiss')return 'Swiss Round '+(r+1);
 if(st.type==='double'){
  const rounds=[...new Set(all.filter(x=>x.side===m.side&&x.stage!=='final').map(x=>x.r))].sort((a,b)=>a-b);
  const i=rounds.indexOf(r),left=rounds.length-i;
  if(all.some(x=>x.stage==='final')&&left<=3)return left===3?side[0]+'B Quarterfinals':left===2?side[0]+'B Semifinal':side+' Final';
  return side[0]+'B Round '+(st.openDays?(side==='Upper'?Math.floor((r+4)/3):r-Math.floor((r+1)/3)):i+1);
 }
 if(st.type==='single'&&all.some(x=>x.stage==='final')){
  const d=Math.max(...all.map(x=>x.r))-r;
  return d===1?'Semifinals':d===2?'Quarterfinals':'Round of '+2**(d+1);
 }
 return 'Round '+(r+1);
}
module.exports=circuitRound;
