'use strict';
// Local diagnostic only. Never include player, account or save data.
const fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../../../Day-Timing.txt');
const matches=require('./match-lookups');
const optimize=!fs.existsSync(path.resolve(__dirname,'../../../Standard-Match-Lookups.txt'));
const focus=require('./engine-focus');
let active=null,writing=false,dirty=false;
const lines=[];
const now=()=>performance.now();
function flush(){
  if(writing)return;
  writing=true;dirty=false;
  fs.writeFile(file,'Latest engine calls in milliseconds. Excludes UI and disk saves.\r\n'+lines.join('\r\n')+'\r\n',()=>{
    writing=false;if(dirty)flush();
  });
}
function ranked(fn){
  if(!active)return fn();
  const t=now();
  try{return fn();}finally{active.ranked+=now()-t;active.days++;}
}
function install(engine){
  const advance=engine.advance;
  if(typeof advance!=='function')return;
  engine.advance=function timedAdvance(){
    if(active)return advance.apply(this,arguments);
    active={days:0,ranked:0};
    let sample;
    try{sample=focus.start()}catch{}
    const wall=Date.now(),t=now();
    let search;
<<<<<<< HEAD
    try{if(optimize&&!globalThis.__crLiveId)search=matches.begin(arguments[0])}catch{}
=======
    try{if(optimize)search=matches.begin(arguments[0])}catch{}
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
    try{return advance.apply(this,arguments);}
    finally{
      try{search?.close()}catch{}
      const used=now()-t,{ranked,days}=active;active=null;
      try{focus.finish(sample,used,ranked,days,search?.stats)}catch{}
      try{require('./calendar-trace').engine(wall,used,ranked,days,arguments[0])}catch{}
      lines.push('Days '+days+' | Engine '+Math.round(used)+' | Ranked '+Math.round(ranked)+' | Other engine '+Math.round(used-ranked)+(search?' | ID hits '+search.stats.hits+' | scans '+search.stats.scans+' | other '+search.stats.other:' | standard searches'));
      if(lines.length>24)lines.shift();
      dirty=true;
      try{flush();}catch{writing=false;}
    }
  };
}
module.exports={install,ranked};
