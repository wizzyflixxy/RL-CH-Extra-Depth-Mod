'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('fs'),vm=require('vm'),path=require('path');
test('interactive preview runs through the broadcast controls in a DOM stub',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../../Scoreboard-Preview.html'),'utf8');
 const ids=new Map();
 class Elem{
  constructor(){this.style={setProperty(k,v){this[k]=v}};this.dataset={};this.children=[];this.classList={toggle:(k,on)=>{this[k]=on}};this.scrollWidth=100;this.clientWidth=100;}
  get firstChild(){return this.children[0]}
  get lastChild(){return this.children.at(-1)}
  set innerHTML(html){
   for(const hit of html.matchAll(/id="([^"]+)"/g))ids.set(hit[1],new Elem());
   if(html.includes('nick')){this.children=Array.from({length:4},()=>new Elem());this.children[2].children.push(new Elem());}
  }
  replaceChildren(...c){this.children=c}
  appendChild(c){this.children.push(c)}
  querySelectorAll(){return this.children}
  setAttribute(n,v){this[n]=v}
  insertAdjacentHTML(){}
 }
 const doc=new Elem();doc.innerHTML=html.split('<script>')[0];
 const page={document:{getElementById:id=>ids.get(id),createElement:()=>new Elem(),documentElement:doc},innerHeight:1080,innerWidth:1920,Image:Elem,addEventListener(){},setTimeout(){},clearTimeout(){},setInterval(fn){page.step=fn}};
 page.window=page;vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],page);
 const click=op=>ids.get('panel').onclick({target:{dataset:{op}}});
 assert.equal(ids.get('blue-score').textContent,'3');
 assert.equal(ids.get('blue-abbrev').lastChild.textContent,'EU4');
 for(const op of ['pause','play','save','epic','demo','goal','replay'])click(op);
 assert.equal(ids.get('stage').review,true);
 assert.match(ids.get('speed').textContent,/26 KPH/);
 assert.equal(ids.get('hud-outer').expanded,true);
 click('play');page.step();
 assert.equal(ids.get('stage').review,false);
 assert.equal(ids.get('hud-outer').expanded,false);
 click('swap');assert.equal(ids.get('blue-abbrev').lastChild.textContent,'MENA2');
 for(const [op,title,prefix] of [['qual','EWC Qualifier',''],['ewc','EWC',''],['rlcs','Club Kick-Off','RLCS | ']]){
  click(op);
  assert.equal(ids.get('competition').textContent,title);
  assert.equal(ids.get('prefix').textContent,prefix);
  assert(ids.get('hud-outer').expanded);
  click('play');assert.equal(ids.get('competition').textContent,title);
  assert.equal(ids.get('hud-outer').expanded,false);
 }
 click('region');assert.equal(ids.get('blue-abbrev').children.length,1);
});
