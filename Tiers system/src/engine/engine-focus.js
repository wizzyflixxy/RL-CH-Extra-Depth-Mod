'use strict';
// Bounded in-process sampling of the synchronous engine. No source, game data or raw profiles saved.
const fs=require('node:fs'),path=require('node:path'),sampler=require('./post-engine');
const root=path.resolve(__dirname,'../../..');
function create(api,save,enabled=true){
 let count=0,slow=0,normal=0,queued=false;
 const rows=[];
 function start(){
  if(!enabled||count>=8||(slow>=2&&normal>=1))return;
  const item={id:++count};
  api.begin(item,1,true);
  return item;
 }
 function finish(item,used,ranked,days,stats){
  if(!item)return;
  api.end(item);
  const duration=Math.round(used);
  const type=!days?'Stopped':duration>=950?'Slow':'Regular';
  if(days&&item.hot&&item.hot!=='unavailable'){
    if(type==='Slow')slow++;else normal++;
  }
  rows.push({item,stats,type,duration,ranked:Math.round(ranked)});
  if(queued)return;
  queued=true;
  setImmediate(()=>{
    queued=false;
    const picked=new Set(['Slow','Regular'].flatMap(label=>rows.filter(r=>r.type===label).sort((a,b)=>label==='Slow'?b.duration-a.duration:a.duration-b.duration).slice(0,label==='Slow'?2:1)));
    const out=['CIRCUIT 04.6 | engine ms including ranked | main-thread samples only'];
    for(const row of rows){
      out.push('#'+row.item.id+' '+row.type+' '+row.duration+' ms | ranked '+row.ranked+' ms'+(row.stats?' | ID hits '+row.stats.hits+' | scans '+row.stats.scans+' | other '+row.stats.other:' | standard searches'));
      if(picked.has(row))out.push(row.item.hot||'Samples unavailable');
    }
    try{save(out.join('\r\n')+'\r\n')}catch{}
  });
 }
 return {start,finish};
}
const file=path.join(root,'Engine-Focus.txt');
<<<<<<< HEAD
const enabled=fs.existsSync(path.join(root,'Focus-On.txt'))&&!fs.existsSync(path.join(root,'Profile-On.txt'));
=======
const enabled=!fs.existsSync(path.join(root,'Focus-Off.txt'))&&!fs.existsSync(path.join(root,'Profile-On.txt'));
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
let busy=false,next;
function write(text){
 if(busy){next=text;return}
 busy=true;
 fs.writeFile(file,text,()=>{busy=false;if(next){const data=next;next=null;write(data)}});
}
module.exports={create,...create(sampler,write,enabled)};
