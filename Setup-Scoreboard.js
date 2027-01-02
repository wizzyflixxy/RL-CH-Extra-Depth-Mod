'use strict';
const fs=require('node:fs'),path=require('node:path');
function configure(buf){
 const enc=buf[0]===255&&buf[1]===254?'utf16le':'latin1';
 let s=buf.toString(enc),nl=s.includes('\r\n')?'\r\n':'\n';
 if(enc==='latin1'&&s.includes('\0'))throw Error('Unsupported INI encoding. No changes made.');
 const lines=s.split(nl),sections=lines.map((l,i)=>/^\s*\[TAGame\.MatchStatsExporter_TA\]\s*(?:;.*)?$/i.test(l.replace(/^ï»¿/,''))?i:-1).filter(i=>i>=0);
 if(sections.length!==1)throw Error('Expected one MatchStatsExporter_TA section. No changes made.');
 let start=sections[0]+1,end=start;
 while(end<lines.length&&!/^\s*\[/.test(lines[end]))end++;
 function value(key,def,valid,write=true){
   const rx=new RegExp('^(\\s*'+key+'\\s*=\\s*)([^;#]*?)(\\s*(?:[;#].*)?)$','i');
   const entries=[];
   for(let i=start;i<end;i++)if(rx.test(lines[i]))entries.push(i);
   if(entries.length>1)throw Error('Multiple '+key+' entries. No changes made.');
   if(!entries.length){if(write)lines.splice(end++,0,key+'='+def);return def;}
   const i=entries[0],m=lines[i].match(rx),n=Number(m[2]);
   if(valid(n))return n;
   if(!write)throw Error('Invalid TCP port.');
   lines[i]=m[1]+def+m[3];return def;
 }
 const tcp=value('Port',49123,x=>Number.isInteger(x)&&x>=0&&x<=65535,false);
 const port=value('WebPort',tcp===49124?49125:49124,x=>Number.isInteger(x)&&x>0&&x<=65535&&x!==tcp);
 value('PacketSendRate',30,x=>x>0&&x<=120);
 return {port,bytes:Buffer.from(lines.join(nl),enc)};
}
function locate(input){
 const roots=[];
 if(input){
   const p=path.resolve(input);
   if(/^(?:TA|Default)StatsAPI\.ini$/i.test(path.basename(p)))roots.push(path.dirname(p));
   else if(/^RocketLeague\.exe$/i.test(path.basename(p)))roots.push(path.resolve(path.dirname(p),'../../TAGame/Config'));
   else roots.push(p,path.join(p,'TAGame/Config'));
 }else{
   const epic=path.join(process.env.ProgramData||'C:/ProgramData','Epic/EpicGamesLauncher/Data/Manifests');
   if(fs.existsSync(epic))for(const item of fs.readdirSync(epic).filter(n=>n.endsWith('.item')))try{
     const j=JSON.parse(fs.readFileSync(path.join(epic,item),'utf8').replace(/^\uFEFF/,''));
     if(/RocketLeague\.exe$/i.test(j.LaunchExecutable))roots.push(path.join(j.InstallLocation,'TAGame/Config'));
   }catch{}
   for(const base of [process.env.ProgramFiles,process.env['ProgramFiles(x86)']].filter(Boolean))
     for(const dir of ['Epic Games/rocketleague','Steam/steamapps/common/rocketleague'])roots.push(path.join(base,dir,'TAGame/Config'));
 }
 const found=new Set();
 for(const dir of roots)for(const file of ['TAStatsAPI.ini','DefaultStatsAPI.ini']){
   const p=path.join(dir,file);if(fs.existsSync(p)){found.add(fs.realpathSync.native(p));break;}
 }
 if(found.size!==1)throw Error('Drag your RocketLeague.exe or Stats API INI onto Setup-Scoreboard.cmd to select the installation.');
 return [...found][0];
}
function setup(file){
 const raw=fs.readFileSync(file),{bytes,port}=configure(raw);
 if(!bytes.equals(raw)){
   const bak=file+'.circuit-'+Date.now()+'.bak';
   fs.writeFileSync(bak,raw,{flag:'wx'});
   if(!fs.readFileSync(bak).equals(raw)||!fs.readFileSync(file).equals(raw))throw Error('Backup or source changed.');
   console.log('Backup saved at '+bak);
   const tmp=bak+'.tmp';
   fs.writeFileSync(tmp,bytes,{flag:'wx'});
   try{fs.renameSync(tmp,file)}catch(e){fs.unlinkSync(tmp);throw e}
 }
 fs.writeFileSync(path.join(__dirname,'Scoreboard-Port.txt'),String(port));
 console.log('Ready. Rocket League local WebSocket port '+port+'. Launch Start-Circuit.cmd.');
}
if(require.main===module)(async()=>{
 const file=locate(process.argv[2]);console.log(file);
 const raw=fs.readFileSync(file);
 if(!configure(raw).bytes.equals(raw)){
   const rl=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout});
   try{if(!/^y(es)?$/i.test((await rl.question('Rocket League must be closed. Back up this INI and enable local match stats? [y/N] ')).trim()))return;}finally{rl.close()}
 }
 setup(file);
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={configure,locate};
