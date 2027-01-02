'use strict';
const fs=require('node:fs'),path=require('node:path');
const {layout,encode}=require('./arena');
function start(f,root){
 const view=layout(f,result=>{if(process.connected)process.send(result,()=>{})}),udp=require('node:dgram').createSocket('udp4');
 const log=s=>{try{fs.writeFileSync(path.join(root,'Arena-Feed.txt'),new Date().toISOString()+' '+s+'\r\n')}catch{}};
 let port=49124,last=Date.now(),online=false,socket,retry,ended=false,visible=false;
 try{const p=Number(fs.readFileSync(path.join(root,'Scoreboard-Port.txt'),'utf8'));if(Number.isInteger(p)&&p>0&&p<65536)port=p}catch{}
 const allowed=new Set('UpdateState GoalScored GoalReplayStart GoalReplayEnd MatchPaused MatchUnpaused StatfeedEvent CountdownBegin RoundStarted MatchEnded MatchDestroyed'.split(' '));
 udp.on('error',e=>log(e.message));
 function connect(){
  if(ended)return;
  log('Waiting for local stats on '+port+' / '+f.title);
  socket=new WebSocket('ws://127.0.0.1:'+port);socket.binaryType='arraybuffer';
  socket.onerror=e=>{log('Local stats '+e.message);if(process.env.ARENA_DEBUG)console.error(e.error)};
  socket.onmessage=({data})=>{
   try{
    const msg=JSON.parse((typeof data==='string'?data:Buffer.from(data).toString()).replace(/\0+$/,''));
    if(ended||!allowed.has(msg.Event))return;
    if(msg.Event==='UpdateState')last=Date.now();
    const d=typeof msg.Data==='string'?JSON.parse(msg.Data):msg.Data||{};
    // Honor explicit units. Unlabelled legacy packets can carry cm/s.
    if(msg.Event==='GoalScored'&&Number.isFinite(d.GoalSpeed)){
     const unit=String(d.GoalSpeedUnit||d.SpeedUnit||'').trim().toLowerCase();
     if(['cm/s','uu/s','cmps'].includes(unit)||(!unit&&d.GoalSpeed>=500))d.GoalSpeed*=0.036;
     else if(unit==='m/s')d.GoalSpeed*=3.6;
    }
    view.update(msg.Event,d);
<<<<<<< HEAD
    if(msg.Event==='MatchEnded')last=Date.now();
=======
    if(msg.Event==='MatchEnded'){visible=false;udp.send(encode([]),49146,'127.0.0.1')}
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    if(msg.Event==='MatchDestroyed'){visible=false;udp.send(encode([]),49146,'127.0.0.1')}
   }catch(e){if(!online)log('Feed error '+e.message)}
  };
  socket.onclose=()=>{if(!ended)retry=setTimeout(connect,1500)};
 }
 function stop(){
  if(ended)return;ended=true;clearInterval(timer);clearTimeout(retry);
  socket?.close();udp.send(encode([]),49146,'127.0.0.1',()=>udp.close());log('Stopped');if(require.main===module)process.stdin.unref?.();
 }
 const timer=setInterval(()=>{
  if(!visible&&Date.now()-last>1000)return;
  try{
   const rows=view.frame();
   if(rows.length){
    last=Date.now();
    if(!visible)log('Matched fixture, sending frames to native plugin / '+f.title);
    visible=online=true;udp.send(encode(rows),49146,'127.0.0.1');
   }else{
    if(visible){udp.send(encode([]),49146,'127.0.0.1');visible=false;log('Waiting for fresh fixture stats')}
    // The parent owns this fixture. Stay subscribed during long intermissions.
    if(Date.now()-last>45000&&online){online=false;log('Waiting for next game')}
   }
  }catch(e){if(visible)log('Frame skipped '+e.message);visible=false}
 },16);
 connect();return stop;
}
if(require.main===module){
 process.stdin.setEncoding('utf8');let input='';
 process.stdin.on('data',chunk=>{
  input+=chunk;
  if(input.includes('\n')){start(JSON.parse(input),path.resolve(__dirname,'../../..'));process.stdin.removeAllListeners('data')}
 });
 process.stdin.on('end',()=>process.exit());
 process.on('disconnect',()=>process.exit());
}
module.exports={start};
