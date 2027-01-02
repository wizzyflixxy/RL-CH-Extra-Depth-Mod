// Limit the calendar legend without changing the events used by the grid or other screens.
(function () {
  'use strict';
  if (window.__uxCalendarYearUI) return;
  if (typeof calendarBigHtml !== 'function' || typeof calEventList !== 'function' || typeof C !== 'function') return;
  window.__uxCalendarYearUI = true;

  const addDays = (date, n) => { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const addYear = (date) => { const d = new Date(date + 'T12:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() + 1); return d.toISOString().slice(0, 10); };
  function seasonEvents(all) {
    const c = C(), official = c.events || [], native = (c.baseTournaments && c.baseTournaments.nativeEvents) || [];
    const starts = official.concat(native).map((e) => e.startDate).filter(Boolean).sort();
    const anchor = starts.length ? addDays(starts[0], -31) : (c.startDate ? addYearOffset(c.startDate, (c.season || 1) - 1) : c.currentDate.slice(0, 4) + '-01-01');
    const end = addYear(anchor);
    const from = c.season === 1 && c.startDate ? c.startDate : anchor;
    const officialIds = new Set(official.filter((e) => e.id != null).map((e) => e.id));
    return all.filter((e) => {
      if (e.scrim || e.kind === 'scrim' || e.kind === 'duel' || e.kind === 'show' || e.kind === 'smatch') return false;
      if (e.season != null && e.season !== c.season) return false;
      if (officialIds.has(e.id)) return true;
      return !!e.startDate && e.startDate >= from && e.startDate < end;
    });
  }
  function addYearOffset(date, n) {
    const d = new Date(date + 'T12:00:00Z');
    d.setUTCFullYear(d.getUTCFullYear() + n);
    return d.toISOString().slice(0, 10);
  }

  // Only fold repeated event controls. The calendar cells and event detail panel stay native.
  let legendEvents;
  const normalize = v => String(v || '').replace(/\s+/g,' ').trim().toLowerCase();
  function findLegend(root,events) {
    const names = new Set(events.map(e=>normalize(e.name)).filter(Boolean));
    const hits = new Map();
    for(const node of root.querySelectorAll('button,[data-action],[role="button"],span,div,a,label,li')){
      if(node.closest('.cb-grid,.cb-head,.cb-art,.ar-events,ko-bracket') || node.childElementCount>6) continue;
      const name=normalize(node.textContent);
      if(!names.has(name))continue;
      let item=node;
      while(item.parentElement && item.parentElement!==root && normalize(item.parentElement.textContent)===name)item=item.parentElement;
      const parent=item.parentElement;
      if(!parent || parent===root)continue;
      if(!hits.has(parent))hits.set(parent,new Set());
      hits.get(parent).add(item);
    }
    const group=[...hits].sort((a,b)=>b[1].size-a[1].size)[0];
    if(!group || group[1].size<6)return null;
    const [list,items]=group;
    if(list.querySelector('.cb-grid,.cb-cell,.cb-head,.cb-nav,.cb-art,ko-bracket'))return null;
    if([...list.children].some(el=>!items.has(el)&&normalize(el.textContent)))return null;
    return list;
  }
  function foldLegend(html,events){
    if(!events || events.length<6 || typeof html!=='string' || typeof document==='undefined' || !html.includes('cb-grid'))return html;
    try{
      const t=document.createElement('template');
      t.innerHTML=html;
      const list=findLegend(t.content,events);
      if(!list)return html;
      const box=document.createElement('details');
      box.className='ar-events';
      box.innerHTML='<summary>Season events <b>'+list.children.length+'</b></summary><section><input type="search" aria-label="Search season events" placeholder="Search events" autocomplete="off"><p hidden>No results found</p></section>';
      list.replaceWith(box);
      list.classList.add('ar-event-list');
      box.querySelector('section').appendChild(list);
      return t.innerHTML;
    } catch(e){return html;}
  }
  if(typeof document!=='undefined' && document.addEventListener){
    document.addEventListener('input',e=>{
      if(!e.target.matches?.('.ar-events input'))return;
      const section=e.target.parentElement, query=normalize(e.target.value);
      let count=0;
      for(const row of section.querySelector('.ar-event-list').children){
        row.hidden=!normalize(row.textContent).includes(query);
        if(!row.hidden)count++;
      }
      section.querySelector('p').hidden=!!count;
    });
    document.addEventListener('click',e=>{
      for(const box of document.querySelectorAll('.ar-events[open]')){
        if(!box.contains(e.target)||e.target.closest?.('.ar-event-list'))box.open=false;
      }
    });
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape')return;
      const box=document.querySelector('.ar-events[open]');
      if(box){box.open=false;box.querySelector('summary').focus();e.preventDefault();e.stopPropagation();}
    },true);
  }
<<<<<<< HEAD
  let legendPending = false, renderLists = null;
  const oList = calEventList;
  calEventList = function () { // eslint-disable-line no-global-assign
    let all;
    if (renderLists && !arguments.length) {
      if (!renderLists.all) renderLists.all = oList.call(this);
      all = renderLists.all.slice();
    } else all = oList.apply(this, arguments);
=======
  let legendPending = false;
  const oList = calEventList;
  calEventList = function () { // eslint-disable-line no-global-assign
    const all = oList.apply(this, arguments);
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    if (!legendPending) return all;
    legendPending = false;
    legendEvents=seasonEvents(all); return legendEvents;
  };
  const oPage = calendarBigHtml;
  calendarBigHtml = function () { // eslint-disable-line no-global-assign
<<<<<<< HEAD
    const previous = legendPending, priorEvents=legendEvents, previousLists=renderLists; renderLists={}; legendEvents=null;
    legendPending = true;
    try { const html=oPage.apply(this, arguments); return foldLegend(html,legendEvents); } finally { legendPending = previous; legendEvents=priorEvents; renderLists=previousLists; }
=======
    const previous = legendPending, priorEvents=legendEvents; legendEvents=null;
    legendPending = true;
    try { const html=oPage.apply(this, arguments); return foldLegend(html,legendEvents); } finally { legendPending = previous; legendEvents=priorEvents; }
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  };
  try { if(!window.__crBoot)render(); } catch (e) { /* no career open yet */ }
})();

;(()=>{
 if(typeof document==='undefined'||typeof calendarBigHtml!=='function'||!window.hub?.placeBet||window.__circuitJump)return;
 window.__circuitJump=true;
 if(typeof advanceCardHtml==='function'){
  const advance=advanceCardHtml;
  advanceCardHtml=function(){
   const html=advance.apply(this,arguments);
   return html.includes('adv-run')?html:html.replace('<span class="card-meta">','<button type="button" class="cr-run" data-action="circuit-sim">Sim to…</button><span class="card-meta">');
  };
 }
 const page=calendarBigHtml;
 calendarBigHtml=function(){
  const html=page.apply(this,arguments);
  return html.replace(/(<[^>]+class=["'][^"']*\bcb-nav\b[^"']*["'][^>]*>)/i,'<button type="button" class="cr-run">Sim to…</button>$1');
 };
 document.addEventListener('click',e=>{
  if(!e.target.closest?.('.cr-run'))return;
  e.stopImmediatePropagation();e.preventDefault();
  const dlg=document.createElement('dialog'),first=C().currentDate,year=C().season;
  dlg.className='cr-plan';
  dlg.innerHTML='<small>CIRCUIT &nbsp; / &nbsp; CALENDAR</small><h2>Simulate ahead</h2><label>Target <select><option value="0">Specific date</option><option value="1">End of this season</option><option value="2">Two seasons</option><option value="3">Three seasons</option><option value="5">Five seasons</option></select></label><input type="date"><p>Matches will be simulated, including your own. This advances your save. Queued matches and decisions can pause the run.</p><progress hidden></progress><output></output><footer><button>Close</button><button>Start simulation</button></footer>';
  document.body.append(dlg);dlg.showModal();
  const input=dlg.querySelector('input'),mode=dlg.querySelector('select'),out=dlg.querySelector('output'),bar=dlg.querySelector('progress'),[stop,go]=dlg.querySelectorAll('button');
  const date=d=>new Date(Date.parse(first)+86400000*d).toISOString().slice(0,10);
  input.min=date(1);input.value=date(7);input.required=true;
  mode.onchange=()=>input.hidden=mode.value!=='0';
  let running=false,cancel=false;
  stop.onclick=()=>{if(running){cancel=true;stop.textContent='Stopping…'}else dlg.close()};
  dlg.oncancel=e=>{if(running){e.preventDefault();stop.click()}};
  dlg.onclose=()=>dlg.remove();
  go.onclick=async()=>{
   if(running||(!input.hidden&&!input.reportValidity()))return;
   const target=input.hidden?{season:year+Number(mode.value)-1}:{date:input.value};
   running=go.disabled=input.disabled=mode.disabled=true;bar.hidden=false;stop.textContent='Stop';
   let status='Paused',count=0,stalls=0;
<<<<<<< HEAD
   const samples=[];
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
   const startTime=Date.now(),startDay=Date.parse(first);
   const length=target.date?(Date.parse(target.date)-startDay)/86400000:Math.max(1,(target.season-year+1)*365-((startDay-Date.parse(C().startDate||first))/86400000%365));
   try{
    while(!cancel&&count++<6000){
     const c=C(),from=c.currentDate;
     const elapsed=(Date.now()-startTime)/1000,days=(Date.parse(from)-startDay)/86400000;
     const progress=Math.min(.99,Math.max(0,days/length));
     bar.max=1;bar.value=progress;
<<<<<<< HEAD
     samples.push({days,elapsed});
     while(samples.length>2 && days-samples[1].days>=21)samples.shift();
     const windowDays=days-samples[0].days;
     const speed=windowDays>0?(elapsed-samples[0].elapsed)/windowDays:0;
     const eta=days>=7 && count>=3 && speed>0?Math.ceil(Math.max(0,length-days)*speed):0;
     out.textContent='S'+c.season+'  /  '+from+'   ·   '+(target.season?'≈':'')+Math.floor(progress*100)+'%'+(eta>0?'   ·   ~'+Math.floor(eta/60)+'m '+Math.floor(eta%60)+'s left':days<7?'   ·   Estimating…':'');
     await new Promise(resolve=>setTimeout(resolve,0));
=======
     const eta=days>0&&elapsed>=2?Math.ceil((length-days)*elapsed/days):0;
     out.textContent='S'+c.season+'  /  '+from+'   ·   '+(target.season?'≈':'')+Math.floor(progress*100)+'%'+(eta>0?'   ·   ~'+Math.floor(eta/60)+'m '+Math.floor(eta%60)+'s left':'');
     await new Promise(resolve=>setTimeout(resolve,35));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
     if(cancel)break;
     const req={a:'calendar-run',from,careerSeason:c.season,...target};
     const r=await window.hub.placeBet({kind:'uxwatch:'+JSON.stringify(req),ref:0,teamId:0,stake:0});
     if(!r?.ok||!r.career)throw Error(r?.error||'Calendar unavailable');
     S=r;
     const reason=r.reason||C().circuitRunStop;
     stalls=C().currentDate===from?stalls+1:0;
     if(reason||target.date&&C().currentDate>=target.date||stalls>=8){status=reason||(target.date&&C().currentDate>=target.date?'Target reached':'Simulation stopped');break}
    }
   }catch(err){status=err.message}
   finally{
    running=false;bar.hidden=true;stop.textContent='Close';go.hidden=true;
    out.textContent=(cancel?'Stopped':status)+' · '+C().currentDate;
    render();
   }
  };
 },true);
})();
