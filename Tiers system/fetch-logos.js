'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),{execFile}=require('child_process');
const {entries,picture,root,read,sync}=require('./src/engine/kickoff-logos');
const {size}=require('./src/engine/image-size');
const art=require('./src/engine/kickoff-art.json'),folder=path.join(root,'Originals');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const hosts=['liquipedia.net','images.start.gg'];
async function load(url){
 const u=new URL(url);
 if(u.protocol!=='https:'||!hosts.includes(u.host)||u.username||u.password)throw Error('Unsupported address');
 const res=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(13000),headers:{'User-Agent':'CareerHubLocalLogoImport/2.0','Accept':'image/png,image/jpeg,image/webp'}});
 if(!res.ok)throw Error('HTTP '+res.status);
 let len=0,parts=[];
 for await(const part of res.body){len+=part.length;if(len>3500000)throw Error('Too large');parts.push(part);}
 const buf=Buffer.concat(parts),d=size(buf);
 if(!picture(buf))throw Error(d?'Rejected dimensions '+d.slice(1).join('x'):'Unsupported image');
 return [buf,d[0].replace('jpeg','jpg')];
}
function extract(html){
 const found=new Map(),seen=new Set();
 for(const [,attrs,content] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
  const id=attrs.match(/\shref=["'][^"']*\/entrant\/(\d+)(?:[?#/][^"']*)?["']/i)?.[1];
  if(!id)continue;
  seen.add(id);
  const src=content.match(/<img\b[^>]*?\ssrc=["'](https:\/\/images\.start\.gg\/images\/team\/[^"']+)["']/i)?.[1];
  if(src)found.set(id,src.replaceAll('&amp;','&').split('?')[0]);
 }
 return {found,seen};
}
function urls(link){
 const list=[];
 if(!link)return list;
 if(link.startsWith('https://liquipedia.net/commons/images/thumb/')){
   const file=link.slice(0,link.lastIndexOf('/')).replace('/thumb/','/');
   if(!file.endsWith('.svg'))list.push(file);
   else list.push(link.replace(/\/\d+px-/,'/256px-'));
 }
 if(!link.endsWith('.svg'))list.push(link);
 else list.push(link.replace('/images/','/images/thumb/')+'/256px-'+link.split('/').pop()+'.png');
 return [...new Set(list)];
}
function browser(){
 for(const base of [process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean)){
  for(const f of ['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe']){
    const exe=path.join(base,f);if(fs.existsSync(exe))return exe;
  }
 }
}
function page(exe,profile,url){
 return new Promise((resolve,reject)=>execFile(exe,['--headless=new','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'--window-size=1440,3200','--virtual-time-budget=16000','--dump-dom',url],{windowsHide:true,timeout:48000,maxBuffer:16000000},(err,out)=>err?reject(Error('Browser could not load standings')):resolve(out)));
}
const covered=t=>t.id==='eu-06'?read('Logos',t.id):read('Logos',t.id)||read('Originals',t.id)||read('Logo-cache',t.id)||art[t.id];
async function main(){
 fs.mkdirSync(folder,{recursive:true});
 const records=new Map(),blocked=new Set(),byId=new Map(entries.filter(t=>t.id!=='eu-06'&&t.entrantId).map(t=>[t.entrantId,t]));
 const report=()=>{
  const lines=entries.map(t=>[t.id,t.name,records.get(t.id)||'No matching full-size image'].join('\t'));
  fs.writeFileSync(path.join(folder,'Results.txt'),lines.join('\r\n'));
 };
 let saved=0;
 records.set("eu-06","Standard missing-logo graphic");
 for(const t of entries)if(covered(t))records.set(t.id,'Existing image');
 async function download(t,list){
  if(covered(t))return;
  for(const link of list){
   const host=new URL(link).host;if(blocked.has(host))continue;
   try{
    const [buf,ext]=await load(link);
    const target=path.join(folder,t.id+'.'+ext);
    fs.writeFileSync(target,buf);
    const line='Saved '+size(buf).slice(1).join('x');
    records.set(t.id,line+' '+link);saved++;console.log(t.id,t.name,line);return;
   }catch(e){records.set(t.id,e.message);if(/HTTP (403|429)/.test(e.message))blocked.add(host);}
   finally{await sleep(host==='liquipedia.net'?1200:450);}
  }
 }
 const exe=browser();
 if(exe){
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'KickoffLogoBrowser-'));
  try{
   let empty=0;
   const pages=[];
   for(const [id,region] of [['eu','europe'],['na','north-america']]){
    const count=Math.ceil(entries.filter(t=>t.id.startsWith(id+'-')).length/25);
    for(let i=1;i<=count;i++)pages.push([region,i]);
   }
   pages.unshift(pages.splice(26,1)[0]);
   for(const [region,i] of pages){
    const url='https://www.start.gg/tournament/club-championship-'+region+'-club-kick-off-open/event/3v3-bracket-'+region+'-kick-off-open/standings?page='+i;
    console.log('Checking '+region+' standings page '+i+'...');
    const html=await page(exe,profile,url);
    const {found,seen}=extract(html);
    if(![...seen].some(id=>byId.has(id))){
     if(/<title[^>]*>[^<]*(just a moment|access denied|verification|captcha)/i.test(html)||++empty>=2){console.log('Standings unavailable. Continuing with existing links.');break;}
    }else empty=0;
    for(const [id,src] of found)if(byId.has(id))await download(byId.get(id),[src]);
    console.log('Team images linked on page:',found.size);
    report();
    if(blocked.has('images.start.gg'))break;
    await sleep(1200);
   }
  }catch(e){console.log(e.message);}
  finally{try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}}
 }else console.log('Edge or Chrome not found. Checking direct links only.');
 console.log('Checking original image links...');
 for(const t of entries)if(t.id!=='eu-06'&&t.logo?.startsWith('https://'))await download(t,urls(t.logo));
 report();
 sync();
 console.log(saved+' new files. '+entries.filter(t=>covered(t)).length+' imported clubs have usable images.');
 console.log('Team Rose:',records.get('eu-668')||'No full-size image available');
 console.log('See Originals/Results.txt. Close this window and launch Start-Kickoff.cmd.');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports=Object.assign(load,{extract,urls});
