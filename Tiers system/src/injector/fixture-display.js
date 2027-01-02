'use strict';
// Local Career Hub windows only. Presentation changes are independent of match data.
function display(f,host){
 window.__circuitLabels?.stop();
 if(!f)return;
 const norm=v=>String(v||'').trim().replace(/\s+/g,' ').toUpperCase();
 const sides=f.awayBlue?[f.clubs[1],f.clubs[0]]:f.clubs;
 const names=new Set([...sides,f.manager].filter(Boolean).map(c=>norm(c.name)));
 const changed=new Map();
 let scheduled=false,dead=false;
 function put(el,k,v){
  if(el[k]===v)return;
  if(!changed.has(el)||changed.get(el).next!==el[k])changed.set(el,{k,prev:el[k]});
  el[k]=v;changed.get(el).next=el[k];
 }
 function refresh(){
  scheduled=false;
  if(dead||!document.body)return;
  if(host&&!/GETTING GAME\s*\d+\s*READY/i.test(document.body.textContent))return;
  const leaves=[...document.body.querySelectorAll('h1,h2,h3,h4,b,span,strong,p,div,small,label,em')].filter(el=>!el.childElementCount&&el.textContent.length<180);
  const title=leaves.find(el=>host?/GETTING GAME\s*\d+\s*READY/i.test(el.textContent):norm(el.textContent)==='MATCH DAY'||el.dataset.circuitHeading==='1');
  if(!title)return;
  const centre=e=>{const r=e.getBoundingClientRect();return (r.left+r.width/2)/innerWidth};
  const ys=e=>{const r=e.getBoundingClientRect();return (r.top+r.height/2)/innerHeight};
  const labels=leaves.filter(e=>names.has(norm(e.textContent))&&ys(e)>(host ? .30 : .58)&&ys(e)<.82&&e.getBoundingClientRect().width>0);
  const left=labels.filter(e=>centre(e)<.44),right=labels.filter(e=>centre(e)>.56);
  if(left.length!==1||right.length!==1||Math.abs(ys(left[0])-ys(right[0]))>.055)return;
  if(!host&& !leaves.some(e=>/BEST OF\s*\d+/i.test(e.textContent)))return;
  if(!host){
    title.dataset.circuitHeading='1';
    put(title,'textContent',f.event+' | '+f.compact);
  }
  for(const [i,el] of [left[0],right[0]].entries()){
   const c=sides[i],x=centre(el),y=ys(el);
   put(el,'textContent',c.name);
   const nearby=e=>Math.abs(centre(e)-x)<.07&&ys(e)<y&&ys(e)>y-.39;
   const images=[...document.images].filter(e=>e.getBoundingClientRect().width>35&&nearby(e));
   if(images.length===1&&/^data:image\//i.test(c.logo))put(images[0],'src',c.logo);
   const tags=leaves.filter(e=>nearby(e)&&[...sides,f.manager].some(t=>t&&norm(t.abbr)===norm(e.textContent)));
   if(tags.length===1)put(tags[0],'textContent',c.abbr);
  }
 }
 const observer=new MutationObserver(()=>{
  if(!scheduled&&!dead){scheduled=true;setTimeout(refresh,100)}
 });
 window.__circuitLabels={stop(){
  dead=true;observer.disconnect();
  for(const [el,{k,prev,next}] of changed)if(el.isConnected&&el[k]===next){el[k]=prev;if(el.dataset)delete el.dataset.circuitHeading}
  changed.clear();delete window.__circuitLabels;
 }};
 observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 refresh();
}
function attach(a,f,{app,BrowserWindow},log){
 const windows=new Set(),pending=new Map();
 const apply=wc=>{
  if(a.stopped||wc.isDestroyed()||wc===a.win.webContents)return;
  const url=wc.getURL();
  if(!url.startsWith('file:')||!url.match(/\.html?(?:[?#]|$)/i)||wc!==a.wc&&!/overlay|hud|broadcast|match|scoreboard|spectat|intro/i.test(url.split('/').pop()))return;
  windows.add(wc);
  wc.executeJavaScript('('+display.toString()+')('+JSON.stringify(f)+','+(wc===a.wc)+')').catch(()=>log('Fixture label view unavailable'));
 };
 const created=(_,win)=>{
  const wc=win.webContents;
  if(wc===a.win.webContents)return;
  const onload=()=>apply(wc);pending.set(wc,onload);wc.once('did-finish-load',onload);
 };
 a.release=()=>{
  a.stopped=true;app.removeListener('browser-window-created',created);
  for(const [wc,fn] of pending)if(!wc.isDestroyed())wc.removeListener('did-finish-load',fn);
  for(const wc of windows)if(!wc.isDestroyed())wc.executeJavaScript('window.__circuitLabels?.stop()').catch(()=>{});
  pending.clear();windows.clear();
 };
 app.on('browser-window-created',created);
 for(const win of BrowserWindow.getAllWindows())apply(win.webContents);
}
module.exports={attach,display};
