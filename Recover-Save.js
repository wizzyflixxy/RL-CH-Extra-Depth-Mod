'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function verify(bytes){
 const data=JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));
 const s=data?.state||data;
 if(!s||!Array.isArray(s.players)||!s.players.length||!Array.isArray(s.teams)||!s.teams.length||
 !Array.isArray(s.fixtures)||!Number.isInteger(s.season)||!/^\d{4}-\d\d-\d\d$/.test(s.currentDate))throw Error('Incomplete career');
 return s;
}
function recover(root,source){
 const file=path.resolve(source||JSON.parse(fs.readFileSync(path.join(root,'backup-source.local.json'))).file);
 if(!/\.json$/i.test(file))throw Error('Select the original career JSON file.');
 const dir=path.join(root,'Save-backups',crypto.createHash('sha256').update(file).digest('hex').slice(0,12));
 const versions=fs.existsSync(dir)?fs.readdirSync(dir).filter(n=>/^\d{13}-[a-f0-9]{64}$/.test(n)).map(n=>[path.join(dir,n,path.basename(file)),n.slice(14)]):[];
 const options=[[file+'.bak'],[file+'.tmp'],...versions].flatMap(([name,hash])=>{
  try{const st=fs.lstatSync(name);return st.isFile()?[{name,hash,time:st.mtimeMs}]:[]}catch{return []}
 }).sort((a,b)=>b.time-a.time);
 for(const {name,hash} of options){
   let buf,s;
   try{
    buf=fs.readFileSync(name);
    if(hash&&hash!==crypto.createHash('sha256').update(buf).digest('hex'))continue;
    s=verify(buf);
   }catch{continue}
   const out=path.join(path.dirname(file),'recovered-'+Date.now()+'-'+crypto.randomBytes(3).toString('hex')+'.json');
   const tmp=out+'.partial';
   fs.writeFileSync(tmp,buf,{flag:'wx',flush:true});
   if(!buf.equals(fs.readFileSync(tmp)))throw Error('Copy verification failed');
   fs.copyFileSync(tmp,out,fs.constants.COPYFILE_EXCL);
   if(!buf.equals(fs.readFileSync(out)))throw Error('Recovery verification failed');
   fs.unlinkSync(tmp);
   console.log('Recovered S'+s.season+' '+s.currentDate+' from '+name+' to '+out);
   return out;
 }
 throw Error('No readable backup found. Original untouched.');
}
module.exports={recover,verify};
if(require.main===module)try{recover(__dirname,process.argv[2])}catch(e){console.error(e.message);process.exitCode=1}
