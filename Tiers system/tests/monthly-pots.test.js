'use strict';
const A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const C=require('../src/engine/ct-engine'),F=require('../src/engine/ct-format'),D=require('../src/engine/depth-core'),ev=require('../../app_extracted/engine/events.js');
const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'../../Kickoff-2027-Full.rlworld'))).tournaments;
const clean=F.cleanTournaments(raw);A.deepEqual(clean.errors,[]);
const teams=['eu','na'].flatMap((reg,i)=>Array.from({length:i?519:929},(_,j)=>({name:reg+' Club '+(j+1),id:1000*i+j+1,region:reg,u64Rank:j+1,playerIds:[1,2,3],strength:99-j/20,budget:0})));
let seed=55;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
for(let index=20;index<40;index++){
 const eu=index<30,n=eu?111:52,byes=eu?17:12,reg=eu?'eu':'na';
 const orig=raw[index],def=structuredClone(clean.tournaments[index]);A.equal(def.teams,n);
 const e={id:100000,k:0,defId:def.id,name:def.name,at:0,format:'3v3',plan:structuredClone(orig.stages),startDate:orig.stages[0].start,endDate:orig.stages[0].end,status:'pending'};
 const s={currentDate:new Date(Date.parse(e.startDate)-86400000).toISOString().slice(0,10),season:1,nextId:1,userTeamId:-999,teams,players:[],fixtures:[],customTournaments:{defs:[structuredClone(orig)],events:[e]}};
 const api=C.install({fixtureById:(s,id)=>s.fixtures.find(x=>x.id===id),playerById:()=>null,teamById:(s,id)=>teams.find(x=>x.id===id),simulateFixture(s,f){
 const need=(f.bestOf+1)/2;
 if(f.stage==='final'){A.equal(f.bestOf,7);A.equal(f.homeWins,1);A.equal(f.awayWins,0);A.equal(f.games.length,0);}
 const upset=f.stage==='final'?index%2:rand()<.5;
 if(upset)f.awayWins=need;else f.homeWins=need;
 f.played=true;
 }},ev);
 api.step(s,rand);
 A.equal(e.status,'live');A.equal(e.field.length,n);A.equal(new Set(e.field).size,n);
 const d=e.potDraw;A.equal(d.byes,byes);A.equal(d.seeded,Math.ceil(n/2));
 A.deepEqual(D.monthlyPots[reg].map((p,i)=>d.picks.filter(x=>x[1]===i+1).length),eu?[3,12,20,31,45]:[1,5,10,15,21]);
 A(d.picks.every(([id,p,r,k])=>r>=13&&e.field[k-1]===id&&id===(eu?0:1000)+r));
 const rs=e.field.map(x=>e.monthlyRanks[x]);
 A.deepEqual(rs.slice(0,d.seeded),rs.slice().sort((a,b)=>a-b).slice(0,d.seeded));
 A(rs.slice(d.seeded).some((r,i,v)=>i&&r<v[i-1]));
 const snapshot=JSON.stringify(e.field);
 const saved=JSON.parse(JSON.stringify(s));saved.currentDate=e.startDate;
 api.step(saved,rand);
 const event=saved.customTournaments.events[0];A.equal(JSON.stringify(event.field),snapshot);
 A.equal(event.status,'done');A.equal(event.standings.length,n);
 const st=event.stages[0],first=st.slots.filter(g=>g.r===0),played=st.slots.filter(g=>g.score);
 A.equal(played.length,n*2-2);
 A.equal(first.filter(g=>g.score).length,eu?47:20);
 A.deepEqual(first.filter(g=>!g.score).map(g=>e.field.indexOf(g.winner)+1).sort((a,b)=>a-b),Array.from({length:byes},(_,j)=>j+1));
 A(!first.some(g=>g.score&&[g.teamA,g.teamB].every(x=>e.field.indexOf(x)<d.seeded)));
 const series=side=>[...new Map(st.slots.filter(g=>g.stage===side).map(g=>[g.r,g.bestOf])).values()];
 A.deepEqual(series('upper'),Array(eu?6:5).fill(3).concat(5));
 A.deepEqual(series('lower'),eu?[...Array(9).fill(1),3,3,5]:[...Array(8).fill(1),3,3]);
 const final=st.slots.at(-1);A.equal(final.teamA,st.slots.filter(g=>g.stage==='upper').at(-1).winner);
 A.deepEqual(final.score,index%2?[1,4]:[4,0]);A.equal(event.championId,final.winner);
 A(D.coefficient(saved).every(r=>!r.points));
 if(process.env.DRAW_FIXTURES&&(index===20||index===30))fs.writeFileSync('/tmp/monthly'+index+'.json',JSON.stringify(saved));
}
console.log('All 20 monthly draws, saves, brackets, byes, series lengths and both grand final outcomes passed');
