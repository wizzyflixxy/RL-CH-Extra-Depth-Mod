'use strict';
// Patch only named beta.38 functions. Leave score limits, ages and random handles alone.
const fs=require('fs'),path=require('path'),Module=require('module');
function league(src){
 const names='applyStartingRating makeCustomPlayer shiftRating nudgeRating makePlayer makeFreeAgent applyFreeAgentOverrides reachableCeiling ownPotentialRange scoutEstimate processScouting settleCeiling trainingGain sessionHeld movePotentials rerollPotential rescaleAges migrateState'.split(' ');
 const selected=new Set(names);
 const patched=src.replace(/function (\w+)\(([^()]*)\)\{[\s\S]*?(?=function |$)/g,(block,name,args)=>{
  const p=args.split(',')[0];
  // Only custom entries and the user's chosen start may bypass normal roster floors.
  if(name==='makeCustomPlayer'||name==='migrateState')block=block.replaceAll('0x28,0x63','1,0x63');
  if(name==='shiftRating'||name==='nudgeRating'){
   const low='('+p+'.rating<40&&('+p+'.custom||'+p+'.isUser||'+p+'.rating<20)?1:40)';
   block=block.replaceAll('0x28,0x63',low+',0x63');
  }
  if(selected.has(name))return block.replace(/\b0x63\b/g,'200');
  if(name==='effRating'||name==='matchRating')return block.replace('0x28,0x63','0x28,('+p+'.rating>99?200:99)');
  if(name==='realWageBase')return block.replace('{','{if('+p+'>99)return realWageBase(99)*(1+2*('+p+'-99)/101);');
  if(name==='gainScale')return block.replace('{','{if('+p+'>99)return gainScale(99)/(1+('+p+'-99)/101);');
  return block;
 }).replace("USER_RATING_MAX=0x5f,CAREER_RATING_MAX=0x63","USER_RATING_MAX=200,CAREER_RATING_MAX=200")
 .replace("START_RATING={'min':0x2d","START_RATING={'min':1")
 .replace("'max':START_MAX,'default':PROSPECT_RATING","'max':200,'default':PROSPECT_RATING")
 .replace('0x28,START_MAX)','0x28,200)');
 return patched;
}
function world(file){
 const live=require.cache[file].exports;
 if(live.__circuit200)return;
 const source=fs.readFileSync(file,'utf8');
 const code=source.replace(/function checkWorld\([\s\S]*?(?=function |$)/,block=>block.replaceAll("0x28,0x63","1,0x63").replace(/\b0x63\b/g,'200'));
 if(code===source)throw Error('World rating controls unavailable');
 const copy=new Module(file,module);
 copy.filename=file;copy.paths=Module._nodeModulePaths(path.dirname(file));copy._compile(code,file);
 for(const key of ['checkWorld','applyWorld'])live[key]=copy.exports[key];
 live.__circuit200=true;
}
module.exports={league,world};
