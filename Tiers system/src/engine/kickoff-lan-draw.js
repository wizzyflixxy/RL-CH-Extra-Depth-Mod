'use strict';
// Liquipedia RLCS Club Championship 2027 / Kick-Off, overall seeding.
// Null names are Open slots. Never overwrite the winner of a simulated Open.
const slots=[
 ['MENA1','Team Falcons'],['NA1','FUT Esports'],['EU1','Gentle Mates'],['NA2','Gen.G Mobil1 Racing'],
 ['EU2','Team Vitality'],['NA3','Shopify Rebellion'],['EU3','All Gamers Global'],['EU4','Ninjas in Pyjamas'],
 ['NA4','Spacestation Gaming'],['SAM1','FURIA'],['MENA2','Twisted Minds'],['EU5','Man City Esports'],
 ['SAM2','FaZe Clan'],['OCE1','PWR'],['NA5','NRG'],['APAC1','Wolves Esports'],
 ['SSA1','Pioneers'],['SAM3',null],['EU6','Team Heretics'],['MENA3',null],
 ['EU7','Karmine Corp'],['NA6',null],['OCE2','Wildcard'],['EU8',null]
];
module.exports=function kickoffDraw(event,field,byId,entries){
 if(event.startDate!=='2026-12-09'||! /^(?:Club )?Kick[ -]?Off(?: LAN)?$/i.test(event.name)||
    event.plan?.[0]?.type!=='double'||field.length!==24||new Set(field).size!==24)return null;
 const remaining=new Set(field),labels={},order=[];
 for(const [label,name] of slots){
  const region=label.replace(/\d+$/,'');
  const id=field.find(id=>{
   const t=byId.get(id)?.t;
   if(!remaining.has(id)||t?.region?.replace(/_b$/i,'').toUpperCase()!==region)return false;
   return name===null?entries.get(id)?.qualifier:t.name===name&&!entries.get(id)?.qualifier;
  });
  if(id==null)return null;
  remaining.delete(id);order.push(id);labels[id]=label;
 }
 return {field:order,labels};
};

module.exports.slots=slots;
