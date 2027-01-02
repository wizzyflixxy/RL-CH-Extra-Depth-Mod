const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const logos=require('../src/engine/kickoff-logos');
test('C4 club artwork wins over saved crests and keeps unrelated clubs intact',()=>{
 const map=logos.collect([{teams:[{name:'NRG'},{name:'Rex Esports',kickoffId:'eu-109'}]}]);
 const ctx={__kickoffLogos:map,__btierLogos:{},logoSrc:l=>l,crest:t=>ctx.logoSrc(t.logo)};
 ctx.window=ctx;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/logos-ui.js'),'utf8'),ctx);
 for(const [name,{file,old,ref}] of Object.entries(require('../../Club-Art/index.json'))){
 assert.equal(ctx.logoSrc(old),map[name].image);
 if(name==='Frites Esports Club')assert.equal(ctx.logoSrc('bd803ef2d80cc31ca7e2'),map[name].image);
 if(ref)assert.equal(ctx.logoSrc(ref),map[name].image);
 const bytes=fs.readFileSync(path.join(logos.root,'Club-Art',file));
 assert.equal(ctx.crest({name,logo:'old.png'}),logos.picture(bytes));
 assert.equal(map[name].custom,true);
 }
 assert.equal(ctx.logoSrc('NRG.png'),map.NRG.image);
 assert.equal(ctx.crest({name:'Other',logo:'old.png'}),'old.png');
});
