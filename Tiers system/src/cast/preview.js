'use strict';
// Local preview only. Never loaded by the live window.
(()=>{
 const $=id=>document.getElementById(id);
 const clubs=[{id:1,name:'Detect Esports',abbr:'DCT',players:['Frost','Cloud','Wave'],seed:'EU4',logo:demoArt[0]},
 {id:2,name:'Team Vision',abbr:'VIS',players:['Ray','Mist','Pulse'],seed:'MENA2',logo:demoArt[1]}];
 let event='Club Kick-Off';
 let seconds=139,played=true,swapped=false,n=0;
 const state={Game:{Target:{Name:"Wave"},TimeSeconds:seconds,Teams:[{TeamNum:1,Score:2},{TeamNum:0,Score:3}],bBallInPlay:true},
 Players:clubs.flatMap((c,i)=>c.players.map((Name,j)=>({Name,TeamNum:i,Boost:20+j*20,Saves:0,Goals:0})))};
 function reset(){
  startBoard({id:42,event,rlcs:event==='Club Kick-Off',stage:event==='EWC Qualifier'?'Upper Round 2':'Grand Final',final:event!=='EWC Qualifier',bo:7,clubs,wins:[3,2]});
  state.Game.bBallInPlay=true;played=true;castEvent('RoundStarted');castEvent('UpdateState',state);
 }
 reset();
 $('panel').onclick=e=>{
   const a=e.target.dataset.op;if(!a)return;
   if(['rlcs','ewc','qual'].includes(a)){
     event={rlcs:'Club Kick-Off',ewc:'EWC',qual:'EWC Qualifier'}[a];
     state.Game.bReplay=false;reset();played=false;castEvent('MatchPaused');
   }else if(a==='replay'){
     state.Game.bReplay=false;castEvent('RoundStarted');castEvent('GoalScored',{Scorer:state.Players[3],GoalSpeed:26,Assister:state.Players[5]});
     state.Game.bReplay=true;played=false;
   }else if(a==='demo'){
    for(const [x,y] of [[4,0],[1,3]])castEvent('StatfeedEvent',{EventName:'Demolition',MainTarget:state.Players[x],SecondaryTarget:state.Players[y]});
   }else if(a==='save'||a==='epic')castEvent('StatfeedEvent',{EventName:a==='epic'?'EpicSave':'Save',MainTarget:state.Players[a==='save'?1:4]});
   else if(a==='goal'){
     state.Game.Teams[1].Score++;castEvent('GoalScored',{Scorer:state.Players[2]});played=false;
   }else if(a==='swap'){swapped=!swapped;castEvent('Swap');}
   else if(a==='region'){
    clubs[0].seed=clubs[0].seed?'':'EU4';clubs[1].seed=clubs[0].seed?'MENA2':'';reset();played=false;
   }else if(a==='ot'){state.Game.bOvertime=!state.Game.bOvertime;seconds=0;played=true;castEvent('RoundStarted');}
   else{state.Game.bReplay=false;played=a==='play';castEvent(played?'RoundStarted':'MatchPaused');}
   state.Game.bBallInPlay=played;castEvent('UpdateState',state);
 };
 setInterval(()=>{
   n++;if(played){
    if(n%10===0)seconds=state.Game.bOvertime?seconds+1:Math.max(0,seconds-1);
    state.Game.TimeSeconds=seconds;
    state.Players.forEach((p,i)=>p.Boost=50+49*Math.sin(n/14+2*i));
    castEvent('UpdateState',state);
   }
 },100);
})();
