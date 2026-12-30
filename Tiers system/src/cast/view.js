'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const sides=['blue','orange'];
 const bomb='<svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="17" cy="25" r="13"/><path d="M20 12l6-6 7 6-7 6zM33 1l2 5 6-1-4 4 4 4-6-1-2 5-1-6-5-2 5-2z"/><path d="M8 26q0-8 9-10" fill="none" stroke="#1119" stroke-width="2.4"/></svg>';
 const resize=()=>document.documentElement.style.setProperty('--zoom',Math.min(innerWidth/1920,innerHeight/1080));
 addEventListener('resize',resize);resize();
 const put=(el,v)=>{v=String(v);if(el.textContent!==v)el.textContent=v;};
 const fit=(el,width)=>{el.style.transform='';const size=el.scrollWidth;if(size>width)el.style.transform='scaleX('+(width/size)+')';};
 const categories=['left','right'];
 function plate(player){
   const el=document.createElement('div');el.className='plate';el.dataset.name=player;
   el.innerHTML='<span class="nick"></span><strong>–</strong><span class="track"><i></i></span><div class="flash"></div>';
   el.firstChild.textContent=player;return el;
 }
 function animate(el,item){
   const flash=el.lastChild;
   flash.className='flash';flash.replaceChildren();
   const label=n=>{const b=document.createElement('b');b.textContent=n;flash.appendChild(b);};
   label(item.other||item.name);
   if(item.kind==='DEMO')flash.insertAdjacentHTML('beforeend',bomb);
   label(item.kind==='DEMO'?item.name:item.kind);
   void flash.offsetWidth;flash.className='flash on'+(item.kind==='DEMO'?' demo':'');
   for(const b of flash.querySelectorAll('b'))fit(b,b.clientWidth);
   clearTimeout(el.timer);el.timer=setTimeout(()=>flash.className='flash',2260);
 }
 function logo(box,c){
   box.replaceChildren();if(!c.logo?.startsWith('data:image/')){put(box,c.abbr);return;}
   const img=new Image();img.alt=c.name;
   img.onerror=()=>{if(img.parentNode===box)put(box,c.abbr);};
   box.appendChild(img);img.src=c.logo;
 }
 window.startBoard=f=>{
   const reduce=CastModel.create(f),hud=$('hud'),outer=$('hud-outer'),title=$('hud-header-text');
   hud.className='visible'+(f.final?' final':'');
   title.innerHTML='<b id="prefix"></b><b id="competition"></b>&nbsp;|&nbsp;<b id="decider"></b>';
   put($('prefix'),f.rlcs?'RLCS | ':'');
   put($('competition'),f.event);
   const media=window.depthMedia||{};
   if(media.sponsor){$('sponsor').src=media.sponsor;$('sponsor').hidden=false;}
   let lastCam='',lastTarget='',lastReview='',lastBoost;
   const arc=$('boost-wheel-arc');
   for(const id of ['boost-wheel-arc','boost-wheel-placeholder'])$(id).setAttribute('d','M62.5 108.5 A46 46 0 1 1 108.5 62.5');
   arc.setAttribute('pathLength','100');arc.setAttribute('stroke-dasharray','100 100');
   function lower(v){
     const root=$('stage'),pl=v.players.find(p=>p.Name===v.target),goal=v.scorer;
     root.classList.toggle('review',v.replay);
     root.classList.toggle('extended',v.expanded);
     if(v.replay){
       const signature=JSON.stringify(goal);
       if(lastReview!==signature){
         root.style.setProperty('--score-color',goal?.team===1?'#ed5927':'#21afd7');
         put($('scorer'),goal?.name?'⚽  '+goal.name:'');
         put($('speed'),Number.isFinite(goal?.speed)?'➤  '+Math.round(goal.speed)+' KPH':'');
         put($('assist'),goal?.assist?'✋︎  '+goal.assist:'');
         lastReview=signature;
       }
     }
     const show=!!pl&&!v.replay&&v.live&&!v.finished;
     $('player-card').classList.toggle('show',show);
     if(show){
       const color=pl.TeamNum===1?'#fd5b00':'#21afd7';
       if(lastTarget!==pl.Name+color){
         lastTarget=pl.Name+color;
         put($('pc-name'),pl.Name);fit($('pc-name'),254);
         root.style.setProperty('--pc-team-color',color);$('pc-boost-box').style.background=color;arc.style.stroke=color;
       }
       for(const [id,val] of Object.entries({goals:pl.Goals,shots:pl.Shots,assists:pl.Assists,saves:pl.Saves,demos:pl.Demolitions??pl.Demos}))put($('pc-'+id),val??'–');
       const amount=Number.isFinite(pl.Boost)?Math.round(Math.max(0,Math.min(100,pl.Boost))):null;
       if(lastBoost!==amount){
         lastBoost=amount;put($('boost-wheel-text'),amount??'–');arc.style.strokeDashoffset=100-amount;
         $('pc-boost-fill-bar').style.width=(amount||0)+'%';
       }
     }
     if(!media.players)return;
     const names=v.clubs.map((c,i)=>{const a=v.players.filter(p=>p.TeamNum===i).map(p=>p.Name);return (a.length?a:c.players).slice(0,3)});
     if(lastCam!==JSON.stringify(names)){
       lastCam=JSON.stringify(names);
       names.forEach((list,i)=>{
        const col=$('cams'+i);col.replaceChildren();
        for(const name of list){
          const file=media.players[name];if(typeof file!=='string')continue;
          const item=document.createElement(/\.(webm|mp4)$/i.test(file)?'video':'img');
          item.muted=true;item.loop=true;item.autoplay=true;item.src=file;item.title=name;
          item.onerror=()=>item.remove();col.appendChild(item);
        }
       });
     }
   }
   const pips=$('series-pips');pips.replaceChildren();
   for(let i=0;i<f.bo;i++){const pip=document.createElement('i');pip.className='pip'+(i===Math.floor(f.bo/2)?' match-point':'');pips.appendChild(pip);}
   categories.forEach(k=>$(k).replaceChildren());
   document.fonts?.ready.then(()=>{if(window.castEvent===update){prev=undefined;update('Fonts');}});
   let prev,prevWins,expanded;
   const update=(event,data)=>{
     const v=reduce(event,data);if(!v)return;
     lower(v);
     const change=prev!==v.swapped;
     if(expanded!==v.expanded||change){
       expanded=v.expanded;outer.classList.toggle('expanded',expanded);
       put($('decider'),f.final?'Grand Final':expanded?f.stage:f.compact||f.stage);
       title.style.width='max-content';title.style.flexShrink=0;
       const adjust=()=>fit(title,expanded?816:344);
       adjust();clearTimeout(title.timer);title.timer=setTimeout(adjust,500);
     }
     sides.forEach((side,i)=>{
       const c=v.clubs[i],column=$(categories[i]),slide=$(side+'-slide');
       slide.classList.toggle('open',expanded);
       if(change){
         logo($(side+'-logo-box'),c);
         const tag=$(side+'-abbrev');tag.replaceChildren();tag.className=c.seed?'seeded':'';
         for(const [cls,t] of [['short',c.abbr],['seed',c.seed]]){
           if(!t)continue;
           const b=document.createElement('b');b.className='tag '+cls;b.textContent=t;tag.appendChild(b);
           b.style.fontSize=Math.min(14,Math.floor(82/t.length))+'px';
         }
         const name=$(side+'-slide-name');put(name,c.name);
         name.style.fontSize=Math.min(31,Math.max(14,370/c.name.length))+'px';
         name.style.flexShrink=0;
         name.style.setProperty('transform','scaleX('+Math.min(1,217/Math.max(1,name.scrollWidth))+')','important');
       }
       const digit=$(side+'-score'),value=v.goals[i]??'–';
       if(digit.textContent!==String(value)){
         put(digit,value);digit.style.fontSize=value>=10?'46px':'';
         if(v.live)digit.animate?.([{scale:'1.2'},{scale:'1'}],250);
       }
       const people=v.players.filter(p=>p.TeamNum===i&&p.Name).slice(0,4);
       const roster=people.length?people:c.players.slice(0,3).map(Name=>({Name}));
       const names=JSON.stringify(roster.map(p=>p.Name).sort());
       if(column.dataset.names!==names||change){
         column.dataset.names=names;column.replaceChildren(...roster.map(p=>plate(p.Name)));
         for(const el of column.children)fit(el.firstChild,210);
       }
       for(const el of column.children){
         const p=roster.find(x=>x.Name===el.dataset.name);
         const n=Number.isFinite(p?.Boost)?Math.max(0,Math.min(100,Math.round(p.Boost))):null;
         if(el.boost!==n){el.boost=n;put(el.children[1],n??'–');el.children[2].firstChild.style.transform='scaleX('+(n/100)+')';}
         for(const flash of v.notices)if(flash.n===i&&flash.name===el.dataset.name)animate(el,flash);
       }
     });
     prev=v.swapped;
     const time=v.clock==null?null:Math.ceil(Math.abs(v.clock));
     put($('wizzy-digits'),time==null?'–:––':(v.ot?'+':'')+Math.floor(time/60)+':'+String(time%60).padStart(2,'0'));
     $('clock-time').classList.toggle('ot',v.ot);
     if(prevWins!==v.wins.join()){
       prevWins=v.wins.join();
       [...pips.children].forEach((el,i)=>{
         el.classList.toggle('blue-win',i<v.wins[0]);el.classList.toggle('orange-win',i>=f.bo-v.wins[1]);
       });
     }
   };
   window.castEvent=update;update('Loading');
 };
})();
