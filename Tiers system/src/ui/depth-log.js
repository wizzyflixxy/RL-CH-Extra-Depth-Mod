// Keyboard navigation for currently available menu tabs only.
;(()=>{
 if(window.__c44Find)return;
 window.__c44Find=true;
 document.addEventListener('keydown',e=>{
   if(!(e.ctrlKey||e.metaKey)||e.altKey||e.key.toLowerCase()!=='k'||e.repeat)return;
   if(document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
   const targets=[...document.querySelectorAll('.navrow .nav button,.tabstrip .tabstrip-tab,.wed-tab,.ptabs .ptab,.evtabs button,.setup-nav button,.c44-nav button,.c44-actions [data-desk],.c44-actions [data-depth]')].filter(x=>!x.matches(':disabled,[aria-disabled=true]')&&!x.closest('[inert],[hidden]')&&x.getClientRects().length&&getComputedStyle(x).visibility==='visible'&&x.innerText.trim());
   if(!targets.length)return;
   e.preventDefault();e.stopPropagation();
   const dlg=document.createElement('dialog');
   dlg.className='c44-find';dlg.setAttribute('aria-label','Find a tab');
   dlg.innerHTML='<button type="button">Close</button><b>FIND A TAB</b><input type="search" aria-label="Filter available tabs" placeholder="Search this screen…" autofocus><div></div>';
   const input=dlg.querySelector('input'),list=dlg.querySelector('div');
   function fill(){
     list.replaceChildren();
     for(const el of targets){
       const name=el.innerText.trim().replace(/\s+/g,' ');
       if(!name.toLowerCase().includes(input.value.toLowerCase().trim()))continue;
       const item=document.createElement('button');item.type='button';item.textContent=name;
       item.onclick=()=>{dlg.close();if(el.isConnected){el.scrollIntoView({block:'nearest',inline:'nearest'});el.click()}};
       list.append(item);
     }
     if(!list.children.length)list.textContent='No matching tabs';
   }
   dlg.querySelector('button').onclick=()=>dlg.close();
   dlg.onclose=()=>dlg.remove();input.oninput=fill;
   dlg.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter'&&ev.target===input){ev.preventDefault();list.querySelector('button')?.click()}};
   fill();document.body.append(dlg);dlg.showModal();input.focus();
 },true);
})();
