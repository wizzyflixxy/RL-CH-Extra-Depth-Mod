'use strict';
(function(root){
const key=n=>String(n||'').normalize('NFKC').toLowerCase().trim();
const side=x=>x===0||x==='0'?0:x===1||x==='1'?1:-1;
function orientation(teams,players,clubs,prior){
 let vote=0,teamVote=0;
 for(const p of players){
   const n=side(p.TeamNum);if(n<0||!p.Name)continue;
   const hit=clubs.map(c=>c.players.some(x=>key(x)===key(p.Name)));
   if(hit[0]!==hit[1])vote+=hit[n]?1:-1;
 }
 for(const t of teams){
   const n=side(t.TeamNum);if(n<0||!t.Name)continue;
   const hit=clubs.map(c=>[c.name,c.abbr].some(x=>key(x)===key(t.Name)));
   if(hit[0]!==hit[1])teamVote+=hit[n]?1:-1;
 }
 return vote?vote<0:teamVote?teamVote<0:prior;
}
function create(f){
 let swapped=!!f.awayBlue,locked=false,manual=false,paused=false,goal=false,countdown=true,replay=false,finished=false;
 let target=null,scorer=null;
 let lastClock=null,ot=false,live=false;
 let resultPending=false;
 const goals=[null,null],wins=f.wins.slice(),seen=new Map(),demos=new Map();
 let players=[],notices=[];
 function add(kind,n,name,other,now){
   if(!name||replay||finished)return;
   if(n<0)n=side(players.find(p=>p.Name===name)?.TeamNum);
   if(n<0)return;
   const id=n+'|'+name+'|'+kind;
   if(now-(seen.get(id)??-Infinity)<1200)return;
   if(kind==='SAVE'&&now-(seen.get(n+'|'+name+'|EPIC SAVE')??-Infinity)<1200)return;
   seen.set(id,now);notices.push({kind,n,name,other});
 }
 function update(ev,data={},now=Date.now()){
   notices=[];
   if(ev==='Series'){
     if(data.id!==f.id)return;
     // Series counts are absolute home/away totals from Career Hub, never goal deltas.
     if([data.homeWins,data.awayWins].every(x=>Number.isInteger(x)&&x>=0)&&data.homeWins+data.awayWins>=wins[0]+wins[1]){
       if(data.homeWins+data.awayWins>wins[0]+wins[1])resultPending=true;
       wins[0]=data.homeWins;wins[1]=data.awayWins;
     }
   }
   if(ev==='Swap'){manual=true;swapped=!swapped;}
   if(ev==='MatchPaused')paused=true;
   if(ev==='MatchUnpaused')paused=false;
   if(ev==='GoalScored'&&!replay&&!finished){goal=true;scorer={name:data.Scorer?.Name,team:side(data.Scorer?.TeamNum),speed:Number.isFinite(data.GoalSpeed)&&data.GoalSpeed>=0?data.GoalSpeed:undefined,assist:data.Assister?.Name};if(data.Assister?.Name&&data.Assister.Name!==data.Scorer?.Name)add('ASSIST',side(data.Assister.TeamNum??data.Scorer?.TeamNum),data.Assister.Name,null,now);add('GOAL',side(data.Scorer?.TeamNum),data.Scorer?.Name,null,now);}
   if(ev==='GoalReplayStart')replay=true;
   if(ev==='GoalReplayEnd'){replay=false;goal=false;countdown=true;}
   if(ev==='CountdownBegin'){if(finished){goals.fill(null);resultPending=false;players=[];lastClock=null;ot=false;locked=false;scorer=null;}countdown=true;goal=false;replay=false;finished=false;}
   if(ev==='RoundStarted'){if(finished){goals.fill(null);resultPending=false;lastClock=null;ot=false;players=[];locked=false;}scorer=null;goal=replay=paused=countdown=finished=false;}
   if(ev==='MatchEnded'){
     const official=side(data.WinnerTeamNum);
     if(!finished&&!resultPending&&(official>=0||goals.every(Number.isInteger)&&goals[0]!==goals[1])){
       const winner=(official>=0?official:Number(goals[1]>goals[0]))^Number(swapped);
       if(Math.max(...wins)<Math.ceil(f.bo/2))wins[winner]++;
       resultPending=true;
     }
     finished=true;
   }
   if(ev==='MatchDestroyed'){
     resultPending=false;target=scorer=null;live=false;locked=paused=goal=replay=finished=false;countdown=true;players=[];goals.fill(null);lastClock=null;ot=false;seen.clear();demos.clear();
   }
   if(ev==='StatfeedEvent'&&!replay){
     const type=key((data.EventName||'')+' '+(data.Type||'')),a=data.MainTarget,b=data.SecondaryTarget;
     if(/demol|demo\b/.test(type)&&a?.Name&&b?.Name){
       demos.set(b.Name,[a.Name,now]);add('DEMO',side(b.TeamNum),b.Name,a.Name,now);
     }else if(/\bshot\b/.test(type))add('SHOT',side(a?.TeamNum),a?.Name,null,now);
     else if(/assist/.test(type))add('ASSIST',side(a?.TeamNum),a?.Name,null,now);
     else if(/save|goal\b/.test(type))add(/epic/.test(type)?'EPIC SAVE':/save/.test(type)?'SAVE':'GOAL',side(a?.TeamNum),a?.Name,null,now);
   }
   if(ev==='UpdateState'&&data.Game){
     const g=data.Game,teams=Array.isArray(g.Teams)?g.Teams:[],ps=Array.isArray(data.Players)?data.Players:[];
     target=g.Target?.Name||null;
     const wasReplay=replay;replay=!!g.bReplay;
     if(!manual&&!locked){
       swapped=orientation(teams,ps,f.clubs,swapped);
       locked=ps.filter(p=>p.Name&&f.clubs.some(c=>c.players.some(x=>key(x)===key(p.Name)))).length>=2;
     }
     if(wasReplay&&!replay){goal=false;countdown=true;}
     if(typeof g.bPaused==='boolean')paused=g.bPaused;
     if(!replay&&!finished){
       if(g.bBallHasBeenHit===false||g.bBallInPlay===false||g.bCountdown===true)countdown=true;
       else if(g.bBallInPlay===true||g.bBallHasBeenHit===true||Number.isFinite(g.TimeSeconds)&&lastClock!=null&&g.TimeSeconds!==lastClock){countdown=false;goal=false;}
       for(const team of teams){
         const n=side(team.TeamNum);
         if(n>=0&&Number.isInteger(team.Score)&&team.Score>=0){
           if(goals[n]!=null&&team.Score>goals[n])goal=true;
           goals[n]=team.Score;live=true;
         }
       }
       if(Number.isFinite(g.TimeSeconds))lastClock=g.TimeSeconds;
       if(typeof g.bOvertime==='boolean')ot=g.bOvertime;
       else if(typeof g.bIsOvertime==='boolean')ot=g.bIsOvertime;
       for(const p of ps){
         const n=side(p.TeamNum),prev=players.find(x=>x.Name===p.Name&&side(x.TeamNum)===n);
         if(!prev||n<0)continue;
         if(p.Goals>prev.Goals)add('GOAL',n,p.Name,null,now);
         if(p.Saves>prev.Saves)add('SAVE',n,p.Name,null,now);
         if(p.bDemolished&&!prev.bDemolished){
           const pair=demos.get(p.Name),attacker=p.Attacker?.Name||(pair&&now-pair[1]<2500?pair[0]:null);
           if(attacker)add('DEMO',n,p.Name,attacker,now);
         }
       }
       if(ps.length)players=ps.map(p=>({...p,TeamNum:side(p.TeamNum)}));
     }
   }
   const order=swapped?[1,0]:[0,1];
   return {target,scorer,replay,clubs:order.map(i=>f.clubs[i]),wins:order.map(i=>wins[i]),goals:goals.slice(),players,notices,swapped,clock:lastClock,ot,
     expanded:!live||countdown||paused||replay||goal||finished,live,finished};
 }
 return update;
}
const api={create,orientation};
if(typeof module!=='undefined')module.exports=api;else root.CastModel=api;
})(globalThis);
