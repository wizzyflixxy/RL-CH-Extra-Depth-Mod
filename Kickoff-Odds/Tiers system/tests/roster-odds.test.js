const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const sandbox={window:{},customElements:{get(){},define(){}},HTMLElement:class{}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../src/ui/bracket-browser.js','utf8'),sandbox);
const project=sandbox.window.__koProjections;
function sample(){return {teams:[{id:0,playerIds:[0,1,2,3],lineup:[0,1,2]},{id:1,playerIds:[4,5,6]}],players:[74,71,70,95,65,66,67].map((rating,id)=>({id,rating,teamId:id<4?0:1}))};}
test('Selected starters take priority and ratings refresh after lineup changes',()=>{
 const c=sample(),before=JSON.stringify(c);
 assert.equal(project(c).pair(0,1,5)[0].ovr,'71.7');
 assert.equal(JSON.stringify(c),before);
 c.players[2].absence=true;assert.equal(project(c).pair(0,1,5)[0].ovr,'80.0');
 c.players[3].retired=true;assert.equal(project(c).pair(0,1,5)[1].series,'—');
 assert.equal(project(c).pair(null,1,5)[0].game,'—');
});
test('Symmetric series forecasts total 100 percent for BO1 to BO9',()=>{
 const c=sample(),m=project(c);let last=0;
 for(const n of [1,3,5,7,9]){
   const [a,b]=m.pair(0,1,n);
   for(const k of ['game','series'])assert.equal(parseFloat(a[k])+parseFloat(b[k]),100);
   assert.equal(a.series,m.pair(1,0,n)[1].series);
   assert(parseFloat(a.series)>last);last=parseFloat(a.series);
   if(n===1)assert.equal(a.series,a.game);
 }
 c.players.forEach(p=>p.rating=75);
 assert.equal(project(c).pair(0,1,7)[0].series,'50%');
});
test('Format-specific squads and missing series lengths',()=>{
 const c=sample();
 assert.equal(project(c,'1v1').pair(0,1,3)[0].ovr,'95.0');
 assert.equal(project(c,'2v2').pair(0,1,3)[0].ovr,'84.5');
 assert.equal(project(c).pair(0,1,null)[0].series,'—');
});
