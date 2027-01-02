'use strict';
(()=>{
 if(location.search==='?legacy=1'){
   const script=document.createElement('script');script.src='legacy.js';document.head.appendChild(script);return;
 }
 const port=Number(new URLSearchParams(location.search).get('port'))||49124;
 const allowed=new Set('UpdateState GoalScored GoalReplayStart GoalReplayEnd MatchPaused MatchUnpaused StatfeedEvent CountdownBegin RoundStarted MatchEnded MatchDestroyed'.split(' '));
 let ws,last=0,retry;
 const label=document.getElementById('feed-status');
 function status(msg){label.textContent=msg;label.hidden=!msg;}
 function connect(){
  status('WAITING FOR ROCKET LEAGUE  /  '+port);
  const s=ws=new WebSocket('ws://127.0.0.1:'+port);
  s.binaryType='arraybuffer';
  s.onopen=()=>status('CONNECTED  /  WAITING FOR MATCH');
  s.onmessage=({data})=>{
   if(ws!==s||!window.castEvent)return;
   try{
    const msg=JSON.parse((typeof data==='string'?data:new TextDecoder().decode(data)).replace(/\0+$/,''));
    if(!allowed.has(msg.Event))return;
    const d=typeof msg.Data==='string'?JSON.parse(msg.Data):msg.Data||{};
    if(!d||typeof d!=='object')return;
    if(msg.Event==='UpdateState'){
     if(!Array.isArray(d.Game?.Teams)||!d.Game.Teams.every(t=>t&&typeof t==='object'))return;
     if(!last||Date.now()-last>5000){console.info('DepthCast/live');last=Date.now();status('');}
    }
    // Honor explicit units. Unlabelled legacy packets can carry cm/s.
    if(msg.Event==='GoalScored'&&Number.isFinite(d.GoalSpeed)){
     const unit=String(d.GoalSpeedUnit||d.SpeedUnit||'').trim().toLowerCase();
     if(['cm/s','uu/s','cmps'].includes(unit)||(!unit&&d.GoalSpeed>=500))d.GoalSpeed*=0.036;
     else if(unit==='m/s')d.GoalSpeed*=3.6;
    }
    window.castEvent(msg.Event,d);
   }catch{}
  };
  s.onclose=()=>{if(ws===s){last=0;status('NO LIVE FEED  /  CHECK SETUP-SCOREBOARD');retry=setTimeout(connect,1500)}};
 }
 window.addEventListener('pagehide',()=>{clearTimeout(retry);const s=ws;ws=null;s?.close()});
 connect();
})();
