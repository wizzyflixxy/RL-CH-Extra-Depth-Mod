const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
try{
const p=await browser.newPage({viewport:{width:1600,height:950}});
p.setDefaultTimeout(3000);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
await p.goto(require('url').pathToFileURL(path.resolve('../Bracket-Preview.html')).href);
await p.addStyleTag({path:'src/ui/arena.css'});
await p.addScriptTag({content:'window.__depth=(()=>{const module={exports:{}};'+fs.readFileSync('src/engine/depth-core.js','utf8')+';return module.exports})();'});
await p.addScriptTag({path:'src/ui/depth-desk.js'});
await p.evaluate(()=>{C().players??=[];document.body.insertAdjacentHTML('afterbegin','<button data-desk>Desk</button>')});
await p.click('[data-desk]');
for(const t of ['Rankings','Teams','Players','What if','H2H','Clubs','Market','Lineup','System','Watch']){
 await p.click('[data-id="'+t+'"]');
 assert.equal(await p.locator('dialog.d4 nav .current').textContent(),t);
 if(t==='System')await p.click('[data-do=measure]');
}
await p.click('[data-do=exit]');
await p.click('[data-act=map]');await p.click('ko-bracket canvas');
await p.click('[data-act=future]');await p.click('[data-act=future]');
await p.click('[data-act=cut]');
await p.locator('[data-game]').filter({visible:true}).first().click();
assert(await p.locator('dialog.detail').isVisible());
assert.deepEqual(errors,[]);
console.log('Chromium desk and bracket passed');
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
