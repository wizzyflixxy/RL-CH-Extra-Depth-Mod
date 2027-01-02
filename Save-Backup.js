'use strict';
// Copies only the single save file explicitly selected by the user.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function run(root,args){
 const config=path.join(root,'backup-source.local.json'),dir=path.join(root,'Save-backups');
 if(!args.length&&!fs.existsSync(config))return;
 if(args[0]==='--off'){fs.rmSync(config,{force:true});return;}
 const file=path.resolve(args[0]||JSON.parse(fs.readFileSync(config,'utf8')).file);
 if(!fs.lstatSync(file).isFile()||file.startsWith(dir+path.sep))throw Error('Choose a regular save file outside Save-backups.');
<<<<<<< HEAD
 const {verify,recover}=require('./Recover-Save');
 try{verify(fs.readFileSync(file))}
 catch(err){
   if(args[0])throw Error('Choose a readable career save to enable backups.');
   console.warn('Career save failed validation. Recovering a separate copy.');
   return recover(root,file);
 }
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
 const before=hash(file),name=path.basename(file),folder=path.join(dir,crypto.createHash('sha256').update(file).digest('hex').slice(0,12));
 fs.mkdirSync(folder,{recursive:true});
 const versions=fs.readdirSync(folder).filter(n=>/^\d{13}-[a-f0-9]{64}$/.test(n)).sort();
 const previous=versions.at(-1),latest=previous&&path.join(folder,previous,name);
 if(!latest||!fs.existsSync(latest)||hash(latest)!==before){
   const dest=path.join(folder,Date.now()+'-'+before);
   fs.mkdirSync(dest);
   const target=path.join(dest,name);
   fs.copyFileSync(file,target,fs.constants.COPYFILE_EXCL);
   if(hash(target)!==before||hash(file)!==before)throw Error('File changed during backup. Close Career Hub and try again.');
   console.log('Verified backup',target);
 }else console.log('Already backed up',latest);
 if(args[0])fs.writeFileSync(config,JSON.stringify({file}));
}
module.exports=run;
if(require.main===module)try{run(__dirname,process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
