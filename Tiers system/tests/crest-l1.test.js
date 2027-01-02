const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
test('Packed artwork survives player UI wrappers and prefixed references',()=>{
const map=require('../src/engine/kickoff-logos').collect([]),ctx={S:{player:true,career:{}},__kickoffLogos:map,logoSrc:r=>r,artSrc:r=>r,crest:t=>ctx.logoSrc(t.logo)};
ctx.__gameFns={logoSrc:ctx.logoSrc,artSrc:ctx.artSrc,crest:ctx.crest};ctx.window=ctx;
for(const f of ['logos-ui','player-vanilla-ui'])vm.runInNewContext(fs.readFileSync(__dirname+'/../src/ui/'+f+'.js','utf8'),ctx);
assert.equal(ctx.__activeCrests,80);
for(let [n,e] of Object.entries(map)){
assert.equal(ctx.crest({name:n,logo:'old'}),e.image);
for(let id of e.refs)if(/^[a-f0-9]{20}$/.test(id)){
assert.equal(ctx.logoSrc('custom:'+id),e.image);assert.equal(ctx.artSrc(id),e.image);
}}
assert.equal(ctx.logoSrc('logos/FaZeClan.png?v=1'),map['FaZe Clan'].image);
assert.equal(ctx.logoSrc('custom:12345678901234567890'),'custom:12345678901234567890');
})
