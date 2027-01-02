(()=>{
'use strict';
if(window.__depthGetCast)return;
const tag=t=>String(t.abbrev||t.abbr||t.shortName||((t.name.split(/\s+/).length>1?t.name.split(/\s+/).map(w=>w[0]).join(''):t.name).slice(0,4))).slice(0,6).toUpperCase();
async function badge(t){
 const packed=window.__kickoffLogos?.[t.name];
 if(!t.national&&packed?.packed&&packed.image)return packed.image;
 try{
   const temp=document.createElement('template');temp.innerHTML=crest(t);
   const img=temp.content.querySelector('img'),svg=temp.content.querySelector('svg');
   const src=img?.src||(svg?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg)):logoSrc(t.logo));
   if(/^data:image\//i.test(src))return src;
   if(src&&new URL(src,location.href).protocol==='file:'){
     const original=new Image();original.src=src;await original.decode();
     const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
     const w=original.naturalWidth,h=original.naturalHeight,k=192/Math.max(w,h);
     canvas.getContext('2d').drawImage(original,(192-w*k)/2,(192-h*k)/2,w*k,h*k);return canvas.toDataURL();
   }
 }catch{}
 return window.__koMissing||'';
}
function fixture(id){
 const s=C(),f=s?.fixtures?.find(m=>String(m.id)===String(id));
 if(!f||f.homeId==null||f.awayId==null||f.homeId===f.awayId)return;
 return {s,f};
}
window.__depthGetCast=async id=>{
 const match=fixture(id);if(!match||match.f.played)return null;
 const {s,f}=match;
 const event=f.ctId!=null?s.customTournaments?.events?.find(e=>e.id===f.ctId):s.events?.find(e=>e.id===f.eventId);
 const stage=event?.stages?.[f.ctStage];
 const slot=stage?.slots?.find(m=>(f.id!=null&&m.fixtureId===f.id)||(f.slotId!=null&&m.id===f.slotId));
 const final=(slot?.stage||f.stage)==='final'&&(!stage||event.stages.at(-1)===stage);
 let label='';
 if(slot)try{label=window.__depthStage(stage,f)}catch{}
 const raw=event?.name||f.eventName||(f.scrimId!=null?'Scrimmage':'Rocket League');
 const regional=/^(EU|NA|SAM|MENA|OCE|APAC|SSA)\s*-\s*(Kick[ -]Off Open|League Open|League)$/i.exec(raw);
 const ewc=/^(?:ewc|esports? world cup)(?:\s*[-–:]?\s*(qual(?:ifier)?s?))?$/i.exec(raw.trim());
 const rlcs=!!regional||/^(?:Kick[ -]Off|Finals|Club (?:Kick[ -]Off|League|Finale)\b.*|RLCS\b.*)$/i.test(raw);
 const eventName=ewc?(ewc[1]?'EWC Qualifier':'EWC'):regional?'Club '+regional[2].replace(/Kick Off/i,'Kick-Off')+' '+regional[1]:
   ({'Kick Off':'Club Kick-Off','Kick-Off':'Club Kick-Off','Finals':'Club Finale'})[raw]||raw.replace(/^RLCS\s*[|:-]?\s+/i,'');
 label=label.replace(/^Swiss · Swiss /,'Swiss ').replace(/^GSL groups · /,'GSL · ').replace(/^Double elimination · /,'');
 if(/^Club League (EU|NA|SAM|MENA|OCE|APAC|SSA)$/i.test(eventName)){
   label=Number.isInteger(slot?.r)?'Round '+(slot.r+1):label.replace(/^League\s*[·|]\s*/i,'');
 }
 // Keep the region independent of the competition name on both HUD sizes.
 const suffix=/^(.*?)\s+(EU|NA|SAM|MENA|OCE|APAC|SSA)$/i.exec(eventName);
 const def=s.customTournaments?.defs?.find(d=>d.id===event?.defId);
 const configured=def?.regions?.length===1?def.regions[0].id:null;
 const monthly=/^(Redirect|Frost) Monthly\b/i.exec(raw);
 const code=suffix?.[2]||(!ewc&&!event?.regionalSeeds&&(configured|| (monthly&&(/^Redirect/i.test(raw)?'eu':'na'))));
 const region=String(code||'').replace(/_b$/i,'').toUpperCase();
 const display=/^(EU|NA|SAM|MENA|OCE|APAC|SSA)$/.test(region)?(suffix?.[1]||eventName)+' | '+region:eventName;
 label=label.replace(/^(Day [12]) · Double elimination · (Pool [^·]+) · D[12] · /i,'$1 · $2 · ');
 let round=(label|| (final?'Grand Final':String(f.stage||'Series')+(f.round?' · R'+f.round:''))).replace(/\b(Upper|Lower) R?(\d+)\b/gi,'$1 Round $2');
 // Preserve group context only in the expanded header.
 if(slot&&window.__circuitRound){
   const stageName=window.__circuitRound(stage,slot);
   round=[...round.split(' · ').filter(x=>/^(Day [12]|Pool |Group )/.test(x)),stageName].join(' · ');
 }
 let compactSwiss='';
 if(stage?.type==='swiss'){
   const n=Number.isInteger(slot?.r)?slot.r+1:round.match(/\bR(?:ound\s*)?(\d+)\b/i)?.[1];
   const group=round.match(/\bGroup [A-Z]\b/i)?.[0];
   if(n){
     compactSwiss='Swiss Round '+n;
     round=group?'Swiss · '+group+' · Round '+n:compactSwiss;
   }
 }
 const ids=[f.homeId,f.awayId],teams=ids.map(tid=>s.teams.find(t=>t.id===tid));
 if(!teams.every(Boolean))return null;
 const players=new Map(s.players.map(p=>[p.id,p.name]));
 const clubs=await Promise.all(teams.map(async(t,i)=>{
   const squad=f.sq?.[i?'away':'home']||t.lineup||[];
   const order=[...new Set([...squad,...(t.playerIds||[])])];
   return {id:t.id,name:t.name,abbr:tag(t),seed:event?.regionalSeeds?.[t.id],players:order.map(id=>players.get(id)).filter(Boolean),logo:await badge(t)};
 }));
 const managed=s.teams.find(t=>t.id===s.userTeamId);
 const manager=managed&&!ids.includes(managed.id)?{name:managed.name,abbr:tag(managed)}:null;
 return {manager,id:f.id,rlcs,event:display,short:display,stage:round,compact:compactSwiss||round.match(/Lower Round 1 · [12]$/i)?.[0]||round.split(' · ').slice(-1)[0],final,bo:f.bestOf||slot?.bestOf||1,clubs,wins:[f.homeWins||0,f.awayWins||0],awayBlue:f.blueId!=null?f.blueId===f.awayId:f.awayId===s.userTeamId&&s.uxWatchFixtureId!==f.id};
};
window.__depthCastStart=id=>{if(Number.isInteger(+id))console.info('DepthCast/start/'+Number(id))};
window.__depthCastStop=id=>console.info('DepthCast/stop/'+(Number(id)||0));
window.__depthCastSwitch=()=>console.info('DepthCast/swap/0');
})();
