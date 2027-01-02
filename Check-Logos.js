'use strict';
const fs=require('node:fs'),path=require('node:path');
const {entries,read,root,sync,shared}=require('./Tiers system/src/engine/kickoff-logos');
const art=require('./Tiers system/src/engine/kickoff-art.json');
const pack=require('./Tiers system/src/engine/kickoff-logos').collect([]);
const report=Object.keys(require('./Club-Art/index.json')).map(n=>(pack[n]?.packed?'OK  ':'MISSING  ')+n);
<<<<<<< HEAD
console.log('Build 04.8 DevTest - '+Object.keys(pack).length+' / 81 packaged crest files');
=======
console.log('DevTest L5 - '+Object.keys(pack).length+' / 80 packaged crest files');
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
const info=sync(process.argv[2]);
console.log('Shared folder',info.dir,'Imported',info.imported,'Rejected',info.invalid);
for(const err of info.errors)console.error(err);
let found=0;
const rows=entries.map(t=>{
 let source='';
<<<<<<< HEAD
 if(pack[t.name]?.packed||pack[t.name+' ['+t.id+']']?.packed)source='Build 04.8 DevTest';
=======
 if(pack[t.name]?.packed||pack[t.name+' ['+t.id+']']?.packed)source='DevTest L5';
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 else if(shared.get(t.id,true))source='Shared custom';
 else if(t.id!=='eu-06'){
  for(const name of ['Logos','Originals','Logo-cache'])if(read(name,t.id)){source=name==='Originals'&&shared.get(t.id,false)?'Shared club':name;break}
  if(!source&&art[t.id])source='Bundled';
 }
 if(source)found++;
 const result=t.id+'  '+t.name+'  '+(source||'Default crest');
 if(['eu-01','eu-391','eu-396'].includes(t.id))console.log(result);
 return result;
});
console.log('Usable logos '+found+' / '+entries.length);
fs.writeFileSync(path.join(root,'Logo-Report.txt'),[root,...report,'',...rows].join('\r\n')+'\r\n');
console.log('Details saved to Logo-Report.txt.');
