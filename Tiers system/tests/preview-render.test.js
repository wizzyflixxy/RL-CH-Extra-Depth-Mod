'use strict';
// Renderer smoke check with DOM stand-ins. Run after generating the preview.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(require('path').join(__dirname,'../../Bracket-Preview.html'),'utf8').split('<script>')[1].split('</script>')[0];
let Type,current;
function element(){return {click(){this.onclick()},clientWidth:1300,clientHeight:610,style:{},children:[],classList:{toggle(){}},innerHTML:'',addEventListener(){},insertAdjacentHTML(where,h){this.innerHTML+=h;},replaceChildren(v){if(v){current=v;v.connectedCallback();}}};}
const buttons=['Open','Swiss','GSL','Hybrid','League'].map(textContent=>({...element(),textContent}));
class Host{constructor(){this.dataset=new Proxy({},{set(t,k,v){t[k]=String(v);return true;}});}attachShadow(){const map={};return this.shadowRoot={querySelector:s=>map[s]??=element(),querySelectorAll:()=>[],addEventListener(){}};}}
const context={window:{},customElements:{get(){},define(k,c){Type=c;}},HTMLElement:Host,ResizeObserver:class{observe(){}},document:{createElement:t=>t==='ko-bracket'?new Type():{outerHTML:'<img>'},querySelectorAll:()=>buttons,querySelector:element}};
vm.runInNewContext(script,context);
assert.equal(current.lane.lane,'hybrid');assert.equal(current.data.games.length,9);assert.equal(current.lane.finishers.length,1);
assert(current.q('.board').innerHTML.includes('Grand final'));
buttons[0].onclick();assert.equal(current.passed.length,256);assert.equal(current.day,1);
const day2=new Type();day2.dataset={...current.dataset,day:'2'};day2.connectedCallback();
assert.equal(day2.passed.length,32);assert.equal(day2.data.teams.size,256);assert.equal(day2.data.games.length,336);
buttons[1].onclick();assert(current.q('footer').innerHTML.includes('GSL groups'));
buttons[2].onclick();assert.equal(current.lane.qualified.length,4);
buttons[4].onclick();assert(current.q('footer').innerHTML.includes('pass bonus'));assert(current.q('footer').innerHTML.includes('Missed Club Finale'));
console.log('All six preview views rendered with DOM stand-ins');
