'use strict';
const fs=require('fs'), path=require('path');
const database={...require('./kickoff-data.json'),ssa:require('./kickoff-ssa.json')}, sizes={eu:database.eu.length,na:database.na.length,mena:62,sam:62,ssa:36};
const entries=Object.entries(database).flatMap(([region,a])=>a.slice(0,sizes[region]));
const root=path.resolve(__dirname,'../../..');
const {picture}=require('./image-size');
function read(folder,id){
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
    if(t.id==='eu-06'){
      map[club.name]={image:null,custom:true,previous:null};
      continue;
    }
    const custom=read('Logos',t.id);
    const cached=!custom && (read('Originals',t.id)||read('Logo-cache',t.id));
    const data=custom||cached||art[t.id]||null;
    map[club.name]={image:data,custom:!!custom,previous:t.logo?.startsWith('https:')?t.logo:null};
  }
  return map;
}
module.exports={root,entries,picture,read,collect};
