'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {picture}=require('./image-size');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const base=path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'.local','share'),'RLCH Circuit','Logo-cache');
const shipped=new Set(["8426c5c649dfe4e0203a60c3bcaea3ef933843697d63b45f63f6263f06a9d124","33cea888d6aaebe9e1a425b5e48f325de72b058b9ce95bc774f34c8aa1798ba9","b65e3cc58676d8237730e1aa34bb9666479b6af2e787f8f8a5f1568880084be7", "82fb0cf917515111e4f9ab658360af22eb01b0a1358c4d75a752790a7a9544ad", "0fd6baaa458d9f9116572b661f289e8e830a52ea2651e0990e40f800a69a47b3"]);
const names=d=>{try{return fs.readdirSync(d,{withFileTypes:true})}catch{return []}};
const norm=n=>String(n).normalize('NFKC').trim().toLowerCase();
function cache(root,entries,dir=base){
 const clubs=new Map(entries.map(t=>[t.id,t]));
 const key=id=>id+'-'+hash(norm(clubs.get(id).name)).slice(0,16);
 const report={dir,imported:0,invalid:0,errors:[],sources:[]};
 const files=new Map();
 function add(folder,id,src,custom,force){
  try{
   const b=fs.readFileSync(src);if(!picture(b)){report.invalid++;return}
   const digest=hash(b);
   if(custom&&shipped.has(digest))return;
   const dest=path.join(dir,custom?'Custom':'Clubs',key(id)+'.img');
   if(fs.existsSync(dest)){
    const old=fs.readFileSync(dest);
    if(hash(old)===digest||(!force&&picture(old)))return;
   }
   const tmp=dest+'.'+process.pid+'.tmp';
   fs.writeFileSync(tmp,b);fs.renameSync(tmp,dest);report.imported++;
  }catch(e){if(report.errors.length<5)report.errors.push(e.message)}
 }
 function source(src,force=false){
  const one=/^(Logos|Originals|Logo-cache)$/i.test(path.basename(src));
  const folder=one?path.dirname(src):src;
  const manifest=path.join(folder,'Logos','Team-list.txt');
  let known;
  if(fs.existsSync(manifest))known=new Map(fs.readFileSync(manifest,'utf8').split(/\r?\n/).map(line=>{const [file,n]=line.split('\t');return [file.split('.')[0],norm(n)]}));
  if(!force&&!known)return;
  report.sources.push(folder);
  for(const name of one?[path.basename(src)]:['Logos','Originals','Logo-cache']){
   for(const f of names(path.join(folder,name))){
    const m=/^([a-z]+-\d+)\.(png|jpe?g|webp)$/i.exec(f.name);
    if(!m||!f.isFile())continue;
    const id=m[1].toLowerCase();
    if(!clubs.has(id)||known&&known.get(id)!==norm(clubs.get(id).name))continue;
    const full=path.join(folder,name,f.name);
    if(fs.statSync(full).size<=3500000)add(folder,id,full,/^logos$/i.test(name),force&&name!=='Logo-cache');
   }
  }
 }
 function sync(extra){
  Object.assign(report,{imported:0,invalid:0,errors:[],sources:[]});
  try{
   for(const type of ['Clubs','Custom'])fs.mkdirSync(path.join(dir,type),{recursive:true});
   const marker=path.join(dir,'migration-v1');
   if(!fs.existsSync(marker)){
    const parent=path.dirname(root),parents=new Set([parent]);
    const locations=new Set([path.join(os.homedir(),'Documents')]);
    if(/^test[ _-]*\d+$/i.test(path.basename(parent)))locations.add(path.dirname(parent));
    for(const docs of locations){
     parents.add(docs);
     for(const e of names(docs))if(e.isDirectory()&&/^(test[ _-]*\d+|RLCH[ _-]+Circuit.*)$/i.test(e.name))parents.add(path.join(docs,e.name));
    }
    const builds=[];
    for(const p of parents)for(const e of names(p))if(e.isDirectory()&&/^RLCH[ _-]+Circuit/i.test(e.name)){
     const d=path.join(p,e.name);if(d!==root&&fs.existsSync(path.join(d,'Start-Circuit.cmd')))builds.push(d);
    }
    for(const d of builds.sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs))source(d);
    if(!report.errors.length)fs.writeFileSync(marker,'1');
   }
   source(root,true);
   if(extra)source(path.resolve(extra),true);
   files.clear();
   for(const type of ['Clubs','Custom'])for(const f of names(path.join(dir,type)))if(f.isFile())files.set(type+'/'+f.name,path.join(dir,type,f.name));
   report.stored=files.size;
   fs.writeFileSync(path.join(root,'Logo-Sync.txt'),JSON.stringify({...report,stored:files.size},null,2));
  }catch(e){report.errors.push(e.message)}
  return report;
 }
 function get(id,custom){
  if(!clubs.has(id))return null;
  const file=files.get((custom?'Custom':'Clubs')+'/'+key(id)+'.img');
  try{return file?picture(fs.readFileSync(file)):null}catch{return null}
 }
 return {get,sync,report};
}
module.exports={cache,base};
