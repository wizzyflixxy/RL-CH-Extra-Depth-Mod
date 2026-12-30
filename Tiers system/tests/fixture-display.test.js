const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {display}=require('../src/injector/fixture-display');
function run(host,ambiguous=false){
 const el=(textContent,x,y)=>({textContent,isConnected:true,dataset:{},getBoundingClientRect:()=>({left:x-40,top:y-10,width:80,height:20})});
 const title=el(host?'GETTING GAME 1 READY':'MATCH DAY',960,40);
 const left=el('GEEKAY ESPORTS',580,558),right=el('FJV',1340,558),tag=el('GK',580,400),other=el('FJV',1340,400);
 if(!host){
  left.getBoundingClientRect=()=>({left:540,top:735,width:80,height:20});
  right.getBoundingClientRect=()=>({left:1300,top:735,width:80,height:20});
 }
 const rows=[title,left,right,el('Best of 3',960,605),el('Cancel match',960,820)];
 if(!host){tag.getBoundingClientRect=()=>({left:540,top:455,width:80,height:20});other.getBoundingClientRect=()=>({left:1300,top:455,width:80,height:20});rows.push(tag,other)}
 if(ambiguous)rows.push(el('FJV',1400,600));
 const images=host?[el('',580,455),el('',1340,455)]:[];
 const document={body:{textContent:title.textContent,querySelectorAll:()=>rows},images};
 const window={};
 const f={manager:{name:'Geekay Esports',abbr:'GK'},clubs:[{name:'FJV',abbr:'FJV',logo:'data:image/png;base64,abc'},{name:"Biomix's kittens",abbr:'BX'}],event:'Club Kick-Off Open | EU',compact:'Upper 1'};
 vm.runInNewContext('('+display.toString()+')(f,host)',{document,window,host,innerWidth:1920,innerHeight:1080,f,MutationObserver:class{observe(){}disconnect(){}}});
 return {window,left,right,tag,other,title,images};
}
test('loading panel shows selected clubs and restores originals on close',()=>{
 const r=run(true);assert.equal(r.left.textContent,'FJV');assert.equal(r.right.textContent,"Biomix's kittens");assert.match(r.images[0].src,/data:image/);
 r.window.__circuitLabels.stop();assert.equal(r.left.textContent,'GEEKAY ESPORTS');assert.equal(r.right.textContent,'FJV');
});
test('recognized intro shows team tags and competition, ambiguous view unchanged',()=>{
 const r=run(false);assert.equal(r.tag.textContent,'FJV');assert.equal(r.other.textContent,'BX');assert.equal(r.title.textContent,'Club Kick-Off Open | EU | Upper 1');
 assert.equal(run(true,true).left.textContent,'GEEKAY ESPORTS');
});
