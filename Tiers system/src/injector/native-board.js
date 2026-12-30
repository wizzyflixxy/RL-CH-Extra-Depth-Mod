'use strict';
const fs=require('node:fs'),path=require('node:path');
function title(state,fx){
 const event=fx.ctId!=null?state.customTournaments?.events?.find(e=>e.id===fx.ctId):state.events?.find(e=>e.id===fx.eventId);
 let name=(event?.name||fx.eventName||'').trim();
 if(!name)return null;
 const regional=/^(EU|NA|SAM|MENA|OCE|APAC|SSA)\s*-\s*(Kick[ -]Off Open|League Open|League)$/i.exec(name);
 if(regional)name='Club '+regional[2].replace(/Kick Off/i,'Kick-Off')+' | '+regional[1];
 else if(/^esports? world cup|^ewc\b/i.test(name))name=/qual/i.test(name)?'EWC Qualifier':'EWC';
 else if(/^Kick[ -]Off$/i.test(name))name='Club Kick-Off';
 else if(/^Finals$/i.test(name))name='Club Finale';
 else if(/^(Redirect|Frost) Monthly/i.test(name)&&!name.includes('|'))name+=/^Redirect/i.test(name)?' | EU':' | NA';
 const st=event?.stages?.[fx.ctStage],slots=st?.slots||[];
 const slot=slots.find(m=>m.fixtureId===fx.id)||slots.find(m=>fx.slotId!=null&&m.id===fx.slotId);
 const round=slot?require('../engine/round-label')(st,slot):fx.stage==='final'?'Grand Final':fx.round?'Round '+fx.round:fx.stage||'';
 return [name,String(round).replace(/\b(Upper|Lower) (?:R)?(\d+)\b/gi,'$1 Round $2')].filter(Boolean).join(' | ').toUpperCase();
}
function blue(s,f){
 if(!f||f.homeId==null||f.awayId==null||f.homeId===f.awayId||f.wcId!=null||f.duelId!=null||f.nationId!=null||f.natId!=null||f.countryId!=null)return;
 if([f.homeId,f.awayId].includes(f.blueId))return f.blueId;
 if([f.homeId,f.awayId].includes(s.userTeamId))return s.userTeamId;
 if(f.spectating||s.uxWatchFixtureId===f.id||s.pendingMatch===f.id)return f.homeId;
}
function install(board,logos,root,log,publish=()=>{}){
 if(!board?.specFor||!board.render)throw Error('Beta.38 scorebug module unavailable');
 const original=board.specFor;
 const tags=new Map(Object.entries(require('../teams_logos/all_team_abbreviations.json')).map(([tag,n])=>[n,tag]));
 tags.set('Twisted Minds','TWIS');
 let child,previous,revision=0,active,retries=0;


 const status=msg=>{log(msg);try{fs.writeFileSync(path.join(root,'Native-Board.txt'),msg+'\r\n')}catch{}};
 require('./score-art').install(board,message=>{
  log(message);
  try{fs.appendFileSync(path.join(root,'Native-Board.txt'),message+'\r\n')}catch{}
 });
 const capture=board.render;
 board.render=async function(opts){
  const current=++revision;
  const result=await capture.apply(this,arguments);
  if(current!==revision)return result;
  try{
   const info=opts?.spec?.circuitArt?.arena;
   const key=info&&JSON.stringify([info.fixture,info.wins,info.leftHome,info.title]);
   if(child&&key===active&&child.exitCode==null&&child.connected)return result;
   if(child){child.stdin.end();child=null}
   active=key;
   retries=0;
   function launch(){
   if(info&&process.env.RLCH_NODE&&fs.existsSync(path.join(root,'Arena.enabled'))){
    child=require('node:child_process').spawn(process.env.RLCH_NODE,[path.join(__dirname,'arena-feed.js')],{windowsHide:true,stdio:['pipe','ignore','ignore','ipc']});
    child.on('error',e=>log('Arena '+e.message));child.stdin.on('error',()=>{});
    const owner=child;
    owner.once('exit',(code,signal)=>{
      if(child!==owner)return;
      child=null;
      if((code||signal)&&retries<2){
       retries++;log('Arena reconnect '+retries);
       const stamp=revision;
       setTimeout(()=>{if(!child&&stamp===revision&&active===key)try{launch()}catch(err){log('Arena recovery '+err.message)}},650);
      }
    });
    child.on('message',r=>{
     if(child!==owner)return;
     if(!r||JSON.stringify(r.fixture)!==JSON.stringify(info.fixture)||![0,1].includes(r.winner)||!Array.isArray(r.score))return;
     previous=r;try{publish(r)}catch(e){log(e.message)}
    });
    child.stdin.write(JSON.stringify(info)+'\n');
   }
  }
  launch();
  }catch(e){log('Arena feed '+e.message)}
  return result;
 };
 function crest(side){
  const entry=Object.hasOwn(logos,side.name)&&logos[side.name];
  const match=/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/.exec(entry?.image||'');
  if(!match||side.logoPath&&!entry.custom&&!/247a5573ba3da56aac2c/.test(side.logoPath))return;
  const bytes=Buffer.from(match[2],'base64');
  const folder=path.join(require('../engine/shared-art').base,'HUD');
  fs.mkdirSync(folder,{recursive:true});
  const file=path.join(folder,'hud-'+require('node:crypto').createHash('sha256').update(bytes).digest('hex')+'.'+match[1]);
  if(!fs.existsSync(file)||fs.statSync(file).size!==bytes.length)fs.writeFileSync(file,bytes);
  side.logoPath=file;side.crop=null;
 }
 board.specFor=function(args){
   const {state:s,fx:f}=args||{},id=s&&blue(s,f);
   if(f&&id!=null){
    const [homeWins,awayWins]=require('../engine/series-score')(f);
    args={...args,fx:{...f,homeWins,awayWins}};
   }
   const spec=id==null?original.apply(this,arguments):original.call(this,{...args,state:{...s,userTeamId:id}});
   if(!spec?.left||!spec.right)return original.apply(this,arguments);
   try{
    const header=s&&f?title(s,f):null;
    if(header)spec.header=[header];
    spec.circuitArt={final:/grand final/i.test(header||(spec.header||[]).join(' '))};
    for(const side of [spec.left,spec.right])try{side.abbrev=tags.get(side.name)||side.abbrev;crest(side)}catch(e){log('Native logo '+e.message)}
    if(s&&f&&spec.header)spec.circuitArt.arena=require('./arena').match(s,f,spec);
    const info=spec.circuitArt.arena;
    if(info&&previous&&JSON.stringify(info.fixture)===JSON.stringify(previous.fixture)&&previous.game===info.wins[0]+info.wins[1]){
      info.previous=previous;
    }
    status(['CIRCUIT 04.6 | Native specification',(spec.header||[]).join(' | '),...[spec.left,spec.right].map((t,i)=>(i?'Orange ':'Blue ')+t.name+' | wins '+t.wins+' | '+(t.logoPath?'logo':'abbreviation'))].join('\r\n'));
   }catch(e){log('Native display '+e.message)}
   return spec;
 };
 status('CIRCUIT 04.6 | Native scoreboard ready. Waiting for a fixture.');
}
module.exports={install,blue,title};
