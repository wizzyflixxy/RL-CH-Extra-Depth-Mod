<<<<<<< HEAD
=======
(()=>{
 if(window.__depthTools)return;
 window.__depthTools=true;
 document.addEventListener('click',ev=>{
   const trigger=ev.target.closest?.('[data-depth]');
   if(!trigger)return;
   ev.preventDefault();ev.stopPropagation();
   const dlg=document.createElement('dialog');
   dlg.className='depth-dialog';
   dlg.innerHTML='<header><b>RLCH CIRCUIT MOD &nbsp; / &nbsp; BUILD 04.6 DevTest L5</b><button type="button" class="btn" aria-label="Close">Close</button></header><main></main>';
   const main=dlg.querySelector('main');
   const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;main.append(el);return el};
   dlg.querySelector('button').onclick=()=>dlg.close();
   dlg.onclose=()=>dlg.remove();
   if(trigger.dataset.depth==='log'){

     dlg.classList.add('circuit-history');
     dlg.setAttribute('aria-label','Circuit devlog');
     dlg.querySelector('header b').textContent='RL:CH CIRCUIT MOD   /   BUILD 04.6 DevTest';
     const days=window.__depthLog.trim().split(/^# /m).filter(Boolean).map(block=>{
       const [date,...items]=block.trim().split(/^## /m);
       return {date:date.trim(),items:items.map(item=>{
         const [label,...body]=item.trim().split(/\r?\n/);
         const [version,title]=label.split(' | ');
         return {version,title,body:body.join(' ')};
       })};
     });
     const shell=(tag,parent,txt,cls)=>{
       const el=document.createElement(tag);el.className=cls||'';el.textContent=txt;
       parent.append(el);return el;
     };
     const meta=add('div','');meta.className='dl-meta';
     shell('strong',meta,'DEVLOG');shell('span',meta,'RL Career Hub v0.2.0-beta.38');
     const nav=add('nav','');nav.setAttribute('aria-label','Release dates');
     const pane=add('section','');pane.setAttribute('aria-live','polite');pane.tabIndex=0;
     const foot=add('footer','');
     const button=(parent,label,fn)=>{const b=shell('button',parent,label);b.type='button';b.onclick=fn;return b};
     let current=0;
     const buttons=days.map((d,i)=>button(nav,d.date.split(' ')[0]+' Dec',()=>show(i)));
     const latest=button(nav,'Latest',()=>show(days.length-1));
     const prev=button(foot,'‹ Previous',()=>show(current-1)),counter=shell('span',foot,''),next=button(foot,'Next ›',()=>show(current+1));
     function show(i){
       if(!days[i])return;
       current=i;pane.replaceChildren();
       buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
       prev.disabled=i===0;next.disabled=i===days.length-1;
       counter.textContent=(i+1)+' / '+days.length;
       shell('h2',pane,days[i].date);
       for(const entry of days[i].items){
         const row=shell('article',pane,'');
         shell('span',row,'Build '+entry.version);
         const copy=shell('div',row,'');
         shell('strong',copy,entry.title);shell('p',copy,entry.body);
       }
       pane.scrollTop=0;
     }
     show(0);
   }else{
     add('h2','Archived opening odds');
     const records=Object.values(C()?.depthHistory||{}).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
     if(!records.length)add('p','No archived editions yet. Recent odds are on the match cards. Older snapshots appear here when the game clears those brackets.');
     else {
       const select=add('select','');select.setAttribute('aria-label','Event edition');
       records.forEach((r,i)=>select.add(new Option(r.date+' · '+r.name,i)));
       const input=add('input','');input.type='search';input.placeholder='Find team';input.setAttribute('aria-label','Find team');
       const view=add('div',''),more=add('button','Show more');more.className='btn';
       let index=0;
       function draw(reset){
         const {rows,teams}=records[+select.value],term=input.value.trim().toLowerCase();
         if(reset){view.replaceChildren();index=0;}
         let n=0;
         while(index<rows.length&&n<60){
          const [stage,round,a,b,oa,ga,sa,ob,gb,sb]=rows[index++];
          const names=[teams[a]||String(a),teams[b]||String(b)];
          if(!names.some(x=>x.toLowerCase().includes(term)))continue;
          const el=document.createElement('p');
          el.textContent='Stage '+stage+' · R'+round+'   /   '+names[0]+' '+oa+' vs '+names[1]+' '+ob+'   /   Game '+ga+' – '+gb+'   /   Series '+sa+' – '+sb;
          view.append(el);n++;
         }
         if(!view.childElementCount)view.textContent='No results found';
         more.hidden=index>=rows.length;
       }
       select.onchange=input.oninput=()=>draw(true);more.onclick=()=>draw(false);draw(true);
     }
   }
   document.body.append(dlg);dlg.showModal();
 },true);
})();

>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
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
