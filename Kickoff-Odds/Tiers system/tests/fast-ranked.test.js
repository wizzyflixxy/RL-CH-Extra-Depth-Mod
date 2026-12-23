'use strict';
const path=require('node:path');
const root=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../src/engine');
const R=require(path.join(root,'ux-ranked'));
const s={currentDate:'2027-01-03',startDate:'2027-01-01',teams:[],players:[],userTeamId:0};
for(let i=0;i<1741;i++){
 const playerIds=[3*i,3*i+1,3*i+2];
 s.teams.push({id:i,region:i<929?'eu':i<1448?'na':'sam',playerIds});
 for(const id of playerIds)s.players.push({id,teamId:i,name:'p'+id,rating:50+id%30,ratingExact:50+id%30+0.1});
}
for(const date of ['2027-01-03','2027-01-04','2027-01-05']){
 s.currentDate=date;
 const start=performance.now(),stats=R.worldDaily(s);
 console.log(date,Math.round(performance.now()-start),'ms',stats.reduce((n,r)=>n+r.players.reduce((k,p)=>k+p.played,0)/(2*Number(r.format[0])),0),'matches');
}
require('node:assert/strict').equal(s.uxRanked.worldDay,s.currentDate);
if(process.argv[3])require('node:fs').writeFileSync(process.argv[3],JSON.stringify(s));
