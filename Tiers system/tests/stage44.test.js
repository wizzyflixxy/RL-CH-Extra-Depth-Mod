'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const plan=['double','swiss','gsl','hybrid'].map((type,i)=>({type,start:'2026-10-'+(20+i),end:'2026-10-'+(20+i)}));
const e={id:44,at:1,plan,stages:plan.map(c=>({type:c.type,seeds:[],groups:[],slots:[{}]})),name:'EU - Kick Off Open',status:'live',startDate:'2026-10-20'};
let click;
const page={C:()=>({customTournaments:{events:[e]}}),window:{__ctFormat:require('../src/engine/ct-format')},document:{head:{appendChild(){}},createElement:()=>({}),addEventListener:(k,fn)=>{if(k==='click')click=fn}},
customElements:{get:()=>true},esc:String,tl:String,fmtDateShort:String};
for(const key of ['calEventById','calEventNow','eventDayMap','shortEventName','eventColour','eventMeaningHtml','eventPanelHtml','groupsArtHtml','bracketArtHtml','eventsViewHtml','calEventList','compOf'])page[key]=()=>null;
vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui/ct-career-ui.js'),'utf8'),page);
const view=()=>page.bracketArtHtml({id:44,ctEv:true});
const before=JSON.stringify(e);
assert.match(view(),/data-stage="1"/);
assert.equal(view().split('<ko-bracket').length,2);
const body={},root={dataset:{c44Event:'44'},querySelector:()=>body,querySelectorAll:()=>[]};
function select(n){
 const b={closest:()=>root,dataset:{c44Stage:String(n)},getAttribute:()=>null,focus(){},scrollIntoView(){}};
 click({target:{closest:sel=>sel==='[data-c44-stage]'?b:null},preventDefault(){},stopPropagation(){}});
 return body.innerHTML;
}
for(const i of [0,2,3,1]){assert(select(i).includes('data-stage="'+i+'"'));assert(view().includes('data-stage="'+i+'"'))}
assert.equal(select('all').split('<ko-bracket').length,5);
assert.equal(before,JSON.stringify(e));
e.stages.length=2;assert(select(3).includes('Drawn when'));
e.at=2;assert(view().includes('data-c44-stage="2" aria-pressed="true"'));
