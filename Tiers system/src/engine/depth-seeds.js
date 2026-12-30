'use strict';
// Preserve entry decisions. Rank each region first, then merge by overall rank for elimination draws.
function seed(field,byId,entries,force=false,elimination=false){
 const regions=new Set(),rows=field.map((id,i)=>{
   const region=String(byId.get(id)?.t.region||'').replace(/_b$/i,'').toUpperCase();
   if(region)regions.add(region);
   return {id,i,region,...entries.get(id)};
 });
 if(regions.size<2&&!force)return {field};
 const counters=new Map(),labels={};
 rows.sort((a,b)=>Number(!!a.qualifier)-Number(!!b.qualifier)||(a.priority??0)-(b.priority??0)||a.i-b.i);
 for(const r of rows){
   r.seed=(counters.get(r.region)||0)+1;counters.set(r.region,r.seed);
   if(r.region)labels[r.id]=r.region+r.seed;
 }
 if(elimination){
   // The input is already sorted by points, strength and club ID. Compare
   // the highest remaining entrant in each region, retaining feeder order.
   const queues=new Map();
   for(const row of rows){
     if(!queues.has(row.region))queues.set(row.region,{list:[],at:0});
     queues.get(row.region).list.push(row);
   }
   const order=[];
   while(queues.size){
     let next;
     for(const q of queues.values()){
       const candidate=q.list[q.at];
       if(!next||candidate.i<next.i)next=candidate;
     }
     order.push(next.id);
     const q=queues.get(next.region);
     if(++q.at===q.list.length)queues.delete(next.region);
   }
   return {field:order,labels};
 }
 rows.sort((a,b)=>a.seed-b.seed||a.i-b.i);
 return {field:rows.map(x=>x.id),labels};
}
module.exports=seed;
