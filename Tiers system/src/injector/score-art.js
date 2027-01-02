'use strict';
// This function runs in the sandboxed, offscreen Beta.38 texture generator.
// Only the first capture is the static board. Live glyphs belong to the plugin.
async function paint(data){
 const old=document.querySelector('.bug');
 if(!old||old.querySelectorAll('.tile').length!==2||old.offsetWidth!==1170||old.offsetHeight!==336)return false;
 const canvas=document.createElement('canvas');
 canvas.width=1170;canvas.height=336;
 canvas.id='circuit-native-board';
 canvas.style.cssText='display:block;width:1170px;height:336px';
 const ctx=canvas.getContext('2d');
 const plate='#090c0f',white='#ffffff',blue='#29c6ac',orange='#ef602b',gold='#ffd46b';
 function rect(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
 function text(str,x,y,size,limit,fill,spacing=0){
   ctx.font=spacing===2?'normal 800 '+size+'px "Segoe UI", Arial, sans-serif':'normal 700 '+size+'px "Segoe UI", Arial, sans-serif';
   ctx.letterSpacing=spacing+'px';ctx.textBaseline='middle';ctx.textAlign='center';
   ctx.fillStyle=fill;ctx.fillText(String(str).toUpperCase(),x,y,limit);
 }
 rect(0,0,1170,336,plate);rect(0,0,1170,78,'#15191b');
 const header=String(data.title).toUpperCase();
 if(data.final&&header.endsWith('GRAND FINAL')){
   const lead=header.slice(0,-11);
   ctx.save();ctx.translate(585,0);
   text('',0,40,46,1002,white,2);
   const full=ctx.measureText(header).width;
   ctx.scale(Math.min(1,1002/full),1);
   const start=-full/2;
   ctx.textAlign='left';ctx.fillText(lead,start,40);
   ctx.fillStyle=gold;ctx.fillText('GRAND FINAL',start+ctx.measureText(lead).width,40);ctx.restore();
 }else text(header,585,40,46,1002,'#f4f6f7',2);
 // These three apertures exactly match the clock and score coordinates.
 rect(196,78,194,202,blue);rect(390,78,390,202,white);rect(780,78,194,202,orange);
 const tiles=Array.from(old.querySelectorAll('.tile'));
 await Promise.all(tiles.map(async(tile,i)=>{
   const x=i?1072:98;
   const tag=data.tags[i]||'—';
   const image=tile.querySelector('.crest img');
   if(image){
     try{
       if(!image.complete)await image.decode();
       if(image.naturalWidth&&image.naturalHeight){
         const style=image.style,win=tile.querySelector('.window');
         let sx=0,sy=0,w=image.naturalWidth,h=image.naturalHeight;
         if(win&&parseFloat(style.width)>0&&parseFloat(style.height)>0){
           const kx=w/parseFloat(style.width),ky=h/parseFloat(style.height);
           sx=-parseFloat(style.left)*kx||0;sy=-parseFloat(style.top)*ky||0;
           w=parseFloat(win.style.width)*kx;h=parseFloat(win.style.height)*ky;
         }
         const scale=Math.min(168/w,164/h);
         ctx.save();
         try{
           if(tile.querySelector('.crest.white'))ctx.filter='brightness(0) invert(1)';
           ctx.drawImage(image,sx,sy,w,h,x-w*scale/2,179-h*scale/2,w*scale,h*scale);
         }finally{ctx.restore()}
         text(tag,x,307,37,175,white,1);return;
       }
     }catch{}
   }
   text(tag,x,206,62,168,white,1);
 }));
 // Preserve the actual timeout markers requested by Career Hub.
 for(const el of old.querySelectorAll('.emb')){
   const right=!!el.style.right,x=right?1130:40,colour=right?orange:blue;
   ctx.strokeStyle=colour;ctx.lineWidth=4;ctx.beginPath();
   for(let j=0;j<6;j++){
     const a=j*Math.PI/3;ctx.lineTo(x+23*Math.sin(a),39+23*Math.cos(a));
   }
   ctx.closePath();ctx.stroke();rect(x-7,30,4,18,colour);rect(x+3,30,4,18,colour);
 }
 for(const q of data.pips){
   const fill=q.fill==='blue'?blue:q.fill==='orange'?orange:'#42464a';
   rect(q.x,293,q.w,27,fill);
   if(q.ring){
     ctx.lineWidth=4;ctx.strokeStyle=data.final?gold:'#d5d9de';
     if(data.final&&!q.fill)rect(q.x,293,q.w,27,'#65572f');
     ctx.strokeRect(q.x+2,295,q.w-4,23);
   }
 }
 old.replaceWith(canvas);
 return true;
}
function install(board,log){
 const render=board.render;
 board.render=function(options){
  const s=options?.spec;
  if(!s?.circuitArt||typeof options.BrowserWindow!=='function')return render.apply(this,arguments);
  const data={title:(s.header||[]).join(' | '),final:!!s.circuitArt.final,
   tags:[s.left?.abbrev,s.right?.abbrev],
   pips:board.pipsOf(s.bestOf,s.left?.wins||0,s.right?.wins||0)};
  function Capture(opts){
   const win=new options.BrowserWindow(opts);
   const load=win.loadFile;
   win.loadFile=async function(...args){
    win.loadFile=load;
    const result=await load.apply(win,args);
    try{
     const applied=await win.webContents.executeJavaScript('('+paint.toString()+')('+JSON.stringify(data)+')');
     log(applied?'Circuit 04.6 native texture replaced':'Unrecognized native base, keeping default');
    }catch(err){log('Native texture fallback '+err.message)}
    return result;
   };
   return win;
  }
  return render.call(this,{...options,BrowserWindow:Capture});
 };
}
module.exports={install,paint};
