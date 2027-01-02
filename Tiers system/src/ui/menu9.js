(()=>{
 if(window.__menu9)return;
 window.__menu9=true;
 let audio,air,last=-Infinity;
 function cue(back){
  if(document.hidden||performance.now()-last<65)return;
  try{
   if(localStorage.getItem('cr9-muted')==='1')return;
   last=performance.now();
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   // A soft filtered rush and a rounded tonal layer share one envelope.
   const t=audio.currentTime, duration=back ? .36 : .29, end=t+duration;
   if(!air){
    air=audio.createBuffer(1,Math.ceil(audio.sampleRate*.38),audio.sampleRate);
    const data=air.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
   }
   const rush=audio.createBufferSource(),filter=audio.createBiquadFilter();
   const tone=audio.createOscillator(),body=audio.createGain(),mix=audio.createGain();
   rush.buffer=air;
   filter.type='bandpass';filter.Q.value=1.35;
   filter.frequency.setValueAtTime(back?2350:620,t);
   filter.frequency.exponentialRampToValueAtTime(back?480:2600,t+duration*.62);
   filter.frequency.exponentialRampToValueAtTime(back?320:1450,end);
   tone.frequency.setValueAtTime(back?340:170,t);
   tone.frequency.exponentialRampToValueAtTime(back?135:370,t+duration*.65);
   body.gain.value=.19;
   mix.gain.setValueAtTime(0,t);
   mix.gain.linearRampToValueAtTime(.14,t+.032);
   mix.gain.exponentialRampToValueAtTime(.065,t+duration*.42);
   mix.gain.exponentialRampToValueAtTime(.0001,end);
   rush.connect(filter).connect(mix);
   tone.connect(body).connect(mix);
   mix.connect(audio.destination);
   for(const node of [rush,tone]){node.start(t);node.stop(end)}
  }catch{}
 }
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat)cue(true)},true);
 window.addEventListener('click',e=>{
  const b=e.target.closest?.('button,[role="button"],[data-action],.clickable');
  if(!b||!e.isTrusted||b.disabled||b.closest('#btier-music'))return;
  cue(/back|exit|close|cancel|done|return|leave|×/i.test([b.dataset.action,b.dataset.do,b.className,b.ariaLabel,b.innerText.slice(0,20)].join(' ')));
 },true);
 if(typeof preWorldPickHtml==='function'){
  const picker=preWorldPickHtml;
  preWorldPickHtml=function(){return picker.apply(this,arguments).replace(/(<span class="pick-leagues-k">)[^<]*/,'$1World');};
 }
 if(typeof regionTableHtml==='function'){
  const original=regionTableHtml;
  regionTableHtml=function(id){
   const s=C(),D=window.__depth;
   if(!D?.routes||!window.__circuitAwards?.circuit(s))return original.apply(this,arguments);
   const reg=id.replace(/_b$/,''),zones=D.routes(s).bands(reg),clubs=new Map(s.teams.map(t=>[t.id,t]));
   return '<table class="tbl roomy r9-table r9-map"><thead><tr><th>#</th><th class="l">Club</th><th>RLCS pts</th></tr></thead><tbody>'+
    D.coefficient(s,'9999-12-31',reg).slice(0,32).map(r=>{
     const team=clubs.get(r.id),z=zones.find(x=>r.rank<=x[1]);
     return '<tr style="--zone:'+z[3]+'" title="'+z[2]+'"><td>'+r.rank+'</td><td class="l"><span class="c62-name"><span class="c62-badge">'+crest(team,'small')+'</span>'+esc(team.name)+'</span></td><td>'+r.points+'</td></tr>';
    }).join('')+'</tbody></table>';
  };
 }
})();
