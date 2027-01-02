// Circuit 04.6 L8. Keep the editor's native action routing and save model.
(function(){
 'use strict';
 if(typeof wLeftHtml!=='function'||typeof wBaseTeam!=='function'||window.__wed8)return;
 window.__wed8=true;
 const nativeBase=wBaseTeam,nativeLeft=wLeftHtml,nativePlayer=wBasePlayer;
 let base,teams,agents,free;
 function index(){
   if(base===wEd.base)return;
   base=wEd.base;teams=new Map();
   for(const r of base)for(const t of r.teams)if(!teams.has(t.name))teams.set(t.name,t);
 }
 wBaseTeam=function(name){
   index();
   return teams.get(name)||nativeBase(name);
 };
 wBasePlayer=function(ref){
   if(ref?.startsWith('f:')&&wEd.freeAgents){
     if(agents!==wEd.freeAgents){agents=wEd.freeAgents;free=new Map(agents.map(p=>[p.ref,p]));}
     return free.get(ref)||nativePlayer(ref);
   }
   return nativePlayer(ref);
 };
 const nativeView=wPlayerView;
 wPlayerView=function(ref){
   const p=nativeView(ref);
   if(!p||p.made||p.custom||wEd.world.rosterYear!=2027||!/^Kickoff 2027 Full/.test(wEd.world.name))return p;
   const d=window.__crProfiles?.[p.name];
   if(!d||!Object.hasOwn(window.__crProfiles,p.name))return p;
   if(d.club?!ref.startsWith('r:'+d.club+'|'):!ref.startsWith('f:'))return p;
   if(p.nation&&p.nation!==d.previous&&p.nation!==d.nation&&p.nation!=='Unknown')return p;
   const pic=window.__circuitPortraits?.[p.name]?.src;
   return {...p,nation:d.nation||p.nation,age:d.born?2026-Number(d.born.slice(0,4))-Number(d.born.slice(5)>'10-01'):p.age,
     ...(!p.face&&pic?{face:pic,x:50,y:50}:{})};
 };
 const size=40,fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 let region,query='',page=0,selected;
 function results(){
   const q=fold(query.trim());
   const list=q?region.teams.filter(t=>{
     const edit=wEd.world.teams[t.name];
     return fold([t.name,t.abbrev,edit?.name,edit?.abbrev].join(' ')).includes(q)||
       wRoster(t.name).some(ref=>fold((ref.startsWith('c:')?wPlayerView(ref):wBasePlayer(ref))?.name).includes(q));
   }):region.teams;
   if(selected!==wTeam){
     const n=list.findIndex(t=>t.name===wTeam);
     if(n>=0)page=Math.floor(n/size);
     selected=wTeam;
   }
   page=Math.min(Math.max(0,page),Math.max(0,Math.ceil(list.length/size)-1));
   const start=page*size,rows=list.slice(start,start+size);
   return '<div class="wed-list">'+(rows.map(t=>{
     const v=wTeamView(t.name);
     return '<button class="wed-team'+(wTeam===t.name?' on':'')+'" data-action="w-team" data-team="'+esc(t.name)+'">'+wCrest(v,'small')+
     '<span class="wed-team-name">'+esc(v.name||tl('Unnamed club'))+(v.custom?'<small>'+esc(t.name)+'</small>':'')+'</span>'+
     (v.custom?'<span class="wed-mark">'+tl('Yours')+'</span>':'')+(wEd.world.rosters[t.name]?'<span class="wed-mark dim">'+tl('Squad')+'</span>':'')+'</button>';
   }).join('')||'<div class="wed-empty">No matches in this division</div>')+'</div>'+
   '<div class="cr8-nav"><button data-cr8="-1" aria-label="Previous page" '+(!page?'disabled':'')+'>‹</button><span aria-live="polite">'+(rows.length?start+1:0)+' – '+(start+rows.length)+' / '+list.length+'</span><button aria-label="Next page" data-cr8="1" '+(start+rows.length>=list.length?'disabled':'')+'>›</button></div>';
 }
 wLeftHtml=function(){
   if(wTab!=='clubs'||!wEd?.base?.length)return nativeLeft.apply(this,arguments);
   const r=wEd.base[wRegion]||wEd.base[0];
   if(region!==r){region=r;selected=null;query='';page=0;}
   return '<section class="cr8"><header>Club directory <b>'+r.teams.length+'</b></header><div class="wed-chips">'+wEd.base.map((a,i)=>
   '<button class="wed-chip'+(a===r?' on':'')+'" data-action="w-region" data-i="'+i+'" title="'+esc(a.name)+'">'+esc(a.short||a.name)+'</button>').join('')+
   '</div><input id="cr8-find" type="search" aria-label="Search this division" placeholder="Find a club, tag or player" value="'+esc(query)+'"><div id="cr8-results">'+results()+'</div></section>';
 };
 function refresh(){const el=document.getElementById('cr8-results');if(el)el.innerHTML=results();}
 document.addEventListener('input',e=>{if(e.target.id==='cr8-find'){query=e.target.value;page=0;refresh();}});
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-cr8]');if(b&&!b.disabled){page+=Number(b.dataset.cr8);refresh();}});
})();
