(()=>{
 if(typeof photoOf!=='function'||window.__circuitFaces6)return;
 const existing=photoOf,photos=window.__circuitFaces6=window.__circuitPortraits||{};
 let players,index;
 photoOf=function(id){
  const found=existing.apply(this,arguments);
  if(found||id==null)return found;
  const s=typeof C==='function'?C():null;
  if(!s?.u64||Number(s.rosterYear)!==2027||!(s.teams?.length>=1000)||!s.players)return found;
  if(s.players!==players){players=s.players;index=new Map(players.map(p=>[p.id,p]))}
  const p=index.get(id);
  if(!p?.real||p.custom||p.isUser||p.id===s.userPlayerId||!Object.hasOwn(photos,p.name))return found;
  const item=photos[p.name];
  if(item.nation&&p.nation!==item.nation&&p.nation!==item.previous)return found;
  return {src:item.src,x:50,y:35};
 };
})();
