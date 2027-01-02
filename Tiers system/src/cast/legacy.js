'use strict';
// Local Rocket Cast state stream. Only consume named state events. No panel or score overrides.
(()=>{
 let ws,last=0;
 function connect(){
  const socket=ws=new WebSocket('ws://127.0.0.1:3000/socket.io/?EIO=4&transport=websocket');
  socket.onmessage=({data})=>{
    if(socket!==ws||typeof data!=='string')return;
    if(data.startsWith('0{'))return socket.send('40');
    if(data==='2')return socket.send('3');
    if(!data.startsWith('42['))return;
    try{
      const [type,m]=JSON.parse(data.slice(2));
      if(type!=='state'||!m?.Event||!window.castEvent)return;
      if(m.Event==='UpdateState'&&m.Data?.Game){
        if(!last||Date.now()-last>5000){console.info('DepthCast/live');last=Date.now();}
      }
      window.castEvent(m.Event,m.Data||{});
    }catch{}
  };
  socket.onclose=()=>{if(ws===socket)setTimeout(connect,1800)};
 }
 connect();
})();
