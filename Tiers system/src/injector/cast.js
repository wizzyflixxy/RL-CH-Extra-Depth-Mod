'use strict';
const path=require('node:path');
const fs=require('node:fs');
function media(){
 const root=path.join(__dirname,'../cast/media'),data={players:Object.create(null)};
 if(!fs.existsSync(root))return data;
 for(const n of fs.readdirSync(root)){
   if(!/\.(?:png|webp|jpe?g|webm|mp4)$/i.test(n))continue;
   const file='media/'+encodeURIComponent(n);
   if(/^sponsor\.(png|webp|jpe?g)$/i.test(n))data.sponsor=file;
   else data.players[path.parse(n).name]=file;
 }
 return data;
}
function install(engine,{BrowserWindow,ipcMain,screen,app},log){
 let active,requested=0,disabled=false;
 const message=(first,second,legacy)=>first?.message||second?.message||legacy||second;
 function close(id){
   if(id&&active?.id!==id)return;
   requested++;
   if(!active)return;
   const a=active;active=null;clearTimeout(a.timer);
   if(!a.win.isDestroyed())a.win.destroy();
 }
 function expire(a,ms){
   clearTimeout(a.timer);a.timer=setTimeout(()=>{if(active===a)close(a.id)},ms);
 }
 function send(event,data){
   const a=active;if(!a||a.win.isDestroyed())return;
   a.win.webContents.executeJavaScript('window.castEvent?.('+JSON.stringify(event)+','+JSON.stringify(data)+')').catch(()=>{});
 }
 async function start(wc,id){
   if(disabled||!Number.isSafeInteger(id)||wc.isDestroyed()||!/renderer.index.html/.test(wc.getURL()))return;
   if(active?.id===id&&!active.win.isDestroyed()){expire(active,120000);return;}
   const req=++requested;
   const f=await wc.executeJavaScript('window.__depthGetCast?.('+id+')');
   if(!f||req!==requested||disabled||wc.isDestroyed())return;
   close();
   const host=BrowserWindow.fromWebContents(wc);
   const bounds=(host?screen.getDisplayMatching(host.getBounds()):screen.getPrimaryDisplay()).bounds;
   const win=new BrowserWindow({x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height,title:'IRL Depth Broadcast',show:false,frame:false,transparent:true,focusable:false,skipTaskbar:true,resizable:false,hasShadow:false,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false}});
   const a=active={id,win,wc};
   win.setIgnoreMouseEvents(true);win.setAlwaysOnTop(true,'screen-saver');
   win.on('closed',()=>{a.release?.();clearTimeout(a.timer);if(active===a)active=null;});
   win.webContents.on('console-message',(ev,m,legacy)=>{if(active===a&&!a.done&&message(ev,m,legacy)==='DepthCast/live')expire(a,45000)});
   if(f.manager&&app)try{require('./fixture-display').attach(a,f,{app,BrowserWindow},log)}catch(err){log('Fixture labels '+err.message)}
   expire(a,90000);
   let port=49124;
   const root=path.resolve(__dirname,'../../..');
   try{
     const n=Number(fs.readFileSync(path.join(root,'Scoreboard-Port.txt'),'utf8'));
     if(Number.isInteger(n)&&n>0&&n<=65535)port=n;
   }catch{}
   const query=fs.existsSync(path.join(root,'Use-Rocket-Cast.txt'))?{legacy:'1'}:{port:String(port)};
   await win.loadFile(path.join(__dirname,'../cast/index.html'),{query});
   if(active!==a)return;
   await win.webContents.executeJavaScript('window.depthMedia='+JSON.stringify(media())+';window.startBoard('+JSON.stringify(f)+')');
   if(active===a)win.showInactive();
   log('Depth 04.1 HUD fixture '+id+' · '+f.event+' · '+f.stage);
 }
 const launch=(wc,id)=>start(wc,id).catch(err=>log('HUD unavailable '+err.message));
 function bridge(wc){
   if(wc.__d5)return;wc.__d5=true;
   wc.on('destroyed',()=>{if(active?.wc===wc)close()});
   wc.on('console-message',(ev,m,legacy)=>{
     if(!/renderer.index.html/.test(wc.getURL()))return;
     const hit=/^DepthCast\/(start|stop|swap|off|on)\/(\d+)$/.exec(message(ev,m,legacy));if(!hit)return;
     const [,op,num]=hit;
     if(op==='start')launch(wc,+num);
     if(op==='stop')close(+num);
     if(op==='swap')send('Swap',{});
     if(op==='off'||op==='on'){disabled=op==='off';if(disabled)close();}
   });
 }
 const original=engine.applyUserResult;
 if(typeof original==='function')engine.applyUserResult=function(s,f){
   const result=original.apply(this,arguments);
   if(active&&f?.id===active.id){
     send('Series',{id:f.id,homeWins:f.homeWins,awayWins:f.awayWins});
     active.done=!!f.played;expire(active,active.done?6500:90000);
   }
   return result;
 };
 // Launch detection for normal play when the host exposes a matching named channel.
 const handlers=ipcMain?._invokeHandlers;
 if(handlers)for(const [k,fn] of handlers){
   if(!/(?:^|[:._-])(?:play[-_:]?match|match[-_:]?play)$/i.test(k))continue;
   handlers.set(k,function(ev,arg){
     const id=typeof arg==='object'?arg?.fixtureId??arg?.id:arg;
     if(Number.isSafeInteger(id))launch(ev.sender,id);
     return fn.apply(this,arguments);
   });
   log('Depth 04.1 HUD play channel '+k);
 }
 return {bridge,close};
}
module.exports={install};
