'use strict';
const fs=require('fs'), path=require('path');
const database={...require('./kickoff-data.json'),ssa:require('./kickoff-ssa.json')}, sizes={eu:database.eu.length,na:database.na.length,mena:62,sam:62,ssa:36};
const entries=Object.entries(database).flatMap(([region,a])=>a.slice(0,sizes[region]));
const root=path.resolve(__dirname,'../../..');
const {picture}=require('./image-size');
const shared=require('./shared-art').cache(root,entries);
let ready=false;
function sync(extra){ready=true;return shared.sync(extra)}
function read(folder,id){
  if(!ready)sync();
  if(folder==='Logos'||folder==='Originals'){
    const found=shared.get(id,folder==='Logos');if(found)return found;
  }
  if(!/^(eu|na|mena|sam|ssa)-\d+$/.test(id))return null;
  for(const ext of ['png','jpg','webp'])try{
    const f=path.join(root,folder,id+'.'+ext);
    if(fs.statSync(f,{throwIfNoEntry:false})?.size<3500001){const data=picture(fs.readFileSync(f));if(data)return data;}
  }catch{}
  return null;
}
function collect(rows){
  const byId=new Map(entries.map(t=>[t.id,t])),map=Object.create(null);
  const art=require('./kickoff-art.json');
  for(const r of rows)for(const club of r.teams){
    const t=byId.get(club.kickoffId);if(!t)continue;
    if(t.id==='eu-06'&&!read('Logos',t.id)){
      map[club.name]={image:null,custom:true,previous:null};
      continue;
    }
    const custom=read('Logos',t.id);
    const cached=!custom && (read('Originals',t.id)||read('Logo-cache',t.id));
    const data=custom||cached||art[t.id]||null;
    map[club.name]={image:data,custom:!!custom,previous:t.logo?.startsWith('https:')?t.logo:null};
  }
  // The shipped artwork supersedes pre-C3 thumbnails without touching the cache.
  for(const [name,entry] of Object.entries(require('../../../Club-Art/index.json'))){
    let image;
    try{image=picture(fs.readFileSync(path.join(root,'Club-Art',entry.file)))}catch{}
    if(!image){shared.report.errors.push('Missing or invalid Club-Art/'+entry.file);continue}
    if(image)map[name]={...map[name],image,custom:true,packed:true,region:entry.region,refs:[entry.file,entry.old,entry.ref,entry.c3,entry.c6].filter(Boolean)};
  }
  return map;
}
module.exports={root,entries,picture,read,collect,sync,shared};
