const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const A=require('../src/engine/kickoff-logos'),art=require('../src/engine/kickoff-art.json');
const used=new Set();const teams=A.entries.map(t=>({name:({'eu-22':'Nokar Esports','sam-51':'Corta Pa [sam-51]','na-01':'M80'})[t.id]||t.name,kickoffId:t.id}));
for(const t of teams){if(used.has(t.name))t.name+=' ['+t.kickoffId+']';used.add(t.name)}
const K=A.collect([{teams}]);
assert.equal(used.size,1596);
assert.deepEqual(new Set(Object.keys(K)),new Set([...used,...Object.keys(require('../../Club-Art/index.json'))]));
const ctx={window:{__koMissing:require("../src/engine/question-mark.json"),__kickoffLogos:K,__btierLogos:{}},logoSrc:l=>'old:'+l,crest:t=>ctx.logoSrc(t.logo)};
vm.runInNewContext(fs.readFileSync(__dirname+'/../src/ui/logos-ui.js','utf8'),ctx);
let images=[];
for(const t of teams){
 const u=ctx.logoSrc('ko:'+t.name);
 assert.match(u,/^data:image\//);
 assert.equal(ctx.crest(t),u);assert.equal(ctx.crest({...t,logo:'btier:'+t.name}),u);
 images.push(u);
}
assert.equal(ctx.crest({name:'Team Vitality',logo:'game'}),K['Team Vitality'].image);
assert.equal(ctx.crest({name:'Other club',logo:'game'}),'old:game');
assert.equal(ctx.crest({name:'Ikkaku',logo:'art:247a5573ba3da56aac2c'}),ctx.logoSrc('ko:Ikkaku'));
assert.equal(ctx.crest({name:'Ikkaku',logo:'art:new'}),'old:art:new');
console.log('Verified',images.length,'logos and custom art priority');
if(process.argv[2])fs.writeFileSync(process.argv[2],'<body style="background:#192233"><script>const urls='+JSON.stringify(images)+';Promise.all(urls.map(src=>{let i=new Image();i.width=i.height=72;i.src=src;document.body.append(i);return i.decode().then(()=>1,()=>0)})).then(v=>document.title="decoded "+v.reduce((a,b)=>a+b,0))</script>');
const load=require('../fetch-logos');
global.fetch=async()=>new Response(Buffer.from(art['eu-02'].split(',')[1],'base64'));
(async()=>{assert.equal((await load('https://liquipedia.net/test'))[1],'png');await assert.rejects(load('https://other.invalid/example'));console.log('Downloader mock passed')})();
assert.equal(ctx.crest({name:'Pirate Token',logo:'art:old'}),ctx.window.__koMissing);
assert.equal(ctx.logoSrc('ko:Pirate Token'),ctx.window.__koMissing);
assert.equal(ctx.logoSrc('btier:Pirate Token'),ctx.window.__koMissing);
