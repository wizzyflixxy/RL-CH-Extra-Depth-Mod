const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
require('node:test')('Editor uses Top 32 and 33+ for all seven regions without changing club assignments',async()=>{
 const ids=['eu','na','sam','mena','oce','apac','ssa'];
 const rows=ids.concat(ids.map(x=>x+'_b')).map(id=>({id,short:id.toUpperCase(),name:id,teams:[{name:'Club '+id}]}));
 const ctx={window:{__btierWorldBase:rows.slice(7)},wEd:{base:rows.slice(0,7)},openWorld:async()=>true,render(){}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/../src/ui/world-ui.js','utf8'),ctx);
 await ctx.openWorld();await ctx.openWorld();
 assert.equal(ctx.wEd.base.length,14);
 ctx.wEd.base.forEach((r,i)=>{
 assert.equal(r.short,ids[i%7].toUpperCase()+(i<7?' Top 32':' 33+'));
 assert.equal(JSON.stringify({...r,short:rows[i].short}),JSON.stringify(rows[i]));
 assert.equal(rows[i].short,rows[i].id.toUpperCase());
 });
});
