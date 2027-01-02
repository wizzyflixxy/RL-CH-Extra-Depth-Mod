const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('Circuit Player picker preserves full lists, changes pages and waits for mode before joining',async()=>{
 const events={},starts=[],ctx={C:()=>null,S:{},preMode:'player',preRegion:0,preClub:0,preRegions:[929,519,37].map((n,i)=>({id:['eu','na','ssa'][i],clubs:Array.from({length:n},(_,j)=>({u64Rank:j+1}))})),document:{head:{appendChild(){}},createElement(){return {}},addEventListener(k,f){(events[k]??=[]).push(f)}},render(){},tl:s=>s,esc:s=>s,__crBoot:true,preRegionNow:()=>ctx.preRegions[ctx.preRegion],preClubHtml:()=>'<div class="pick-left"><div class="pick-club-name">Club</div></div>',hub:{placeBet:async a=>{starts.push(JSON.parse(a.kind.slice(4)).ext);return {ok:true}}}};
 ctx.window=ctx;
 for(const n of ['u64-ui','player-vanilla-ui','u64-ui','player-vanilla-ui']) vm.runInNewContext(fs.readFileSync(__dirname+'/../src/ui/'+n+'.js','utf8'),ctx);
 const click=async dataset=>{const el={dataset,isConnected:true,click(){starts.push(ctx.preClub+1)}};await events.click.at(-1)({target:{closest:()=>el},preventDefault(){},stopImmediatePropagation(){}})};
 for(const [i,n] of [929,519,37].entries()){
  ctx.preRegion=i;const html=ctx.preClubHtml();
  assert.doesNotMatch(html,/player-mode|Normal|Extended/);
  assert.equal(html.match(/data-kickoff-pages/g).length,1);
  assert.equal(ctx.preRegionNow().clubs.length,n);
 }
 ctx.preRegion=0;ctx.preClubHtml();
 const arrow=step=>{events.click[0]({target:{closest:()=>({dataset:{action:'circuit-club',step}})},preventDefault(){},stopImmediatePropagation(){}});ctx.preClubHtml()};
 for(let i=1;i<=929;i++){arrow(1);assert.equal(ctx.preClub,i%929)}
 arrow(-1);assert.equal(ctx.preClub,928);arrow(1);
 events.change[0]({target:{matches:()=>true,value:29},stopImmediatePropagation(){}});
 await click({action:'pre-start'});assert.deepEqual(starts,[1,929]);
 const player=ctx.preClubHtml();ctx.preMode='manager';assert.equal(ctx.preClubHtml(),player);
});
