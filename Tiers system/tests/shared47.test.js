'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm');
const {cache}=require('../src/engine/shared-art'),A=require('../src/engine/circuit-awards');
const line=(pts,club)=>{const a=Array(20).fill(0);a[0]=4;a[1]=3;a[5]=pts;a[19]=club;return a};
const match=(id,status='done')=>({id,status,defId:'t5',startDate:'2026-10-10',name:'Kick Off',depthPlayers:{1:line(1100,5),2:line(1200,7)},standings:status==='done'?[{teamId:5,placement:1},{teamId:7,placement:2}]:[]});
const save=()=>({season:1,players:[{id:1,name:'A<1>'},{id:2,name:'B'}],teams:[{id:5,name:'Mates'},{id:7,name:'Twisted'}],customTournaments:{events:[match(1),match(2,'live')]}});
test('completed events counted once, pending events excluded, archived totals survive',()=>{
 const s=save(),e=s.customTournaments.events[0];A.capture(s,e);
 assert.equal(e.circuitWinner.playerId,1);
 assert.equal(A.summary(s,1).top[0].gp,4);
 A.preserve(s,e);A.preserve(s,e);
 assert.equal(A.summary(s,1).top[0].gp,4);
 s.customTournaments.events.shift();A.close(s);s.season=2;
 assert.equal(A.summary(s,1).top[0].name,'A<1>');
 assert.equal(A.summary(s,2).top.length,0);
});
test('official winner, live leader, missing data and safe names',()=>{
 const window={__circuitAwards:A};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/ui/award-panel.js'),'utf8'),{window,console});
 const s=save(),panel=event=>window.__awardPanel(s,{kind:'custom',event},1);
 assert.match(panel(match(4,'live')),/Tournament MVP leader.*?>B<.*?A&#60;1&#62;/);
 assert.match(panel({...match(4),awards:[{type:'mvp',name:'Official',teamId:5}]}),/Official/);
 assert.match(panel({status:'done'}),/No recorded stats/);
 s.uxAwards={poty:[{season:1,name:'Year winner'}],mvp:[{season:1,key:'e8',name:'Cup winner'}]};
 assert.match(window.__awardPanel(s,{kind:'base',event:{id:8}},1),/Cup winner.*Year winner/);
});
test('logos migrate across numbered testing folders, custom priority, broken files, changed identities',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'circuit-'));
 try{
 const old=path.join(tmp,'Test 9','RLCH Circuit 04.6'),root=path.join(tmp,'Test 10','RLCH Circuit 04.6B');
 const entries=[{id:'eu-01',name:'Mates'}],dir=path.join(tmp,'shared');
 for(const b of [root,old]){
  for(const name of ['Logos','Originals'])fs.mkdirSync(path.join(b,name),{recursive:true});
  fs.writeFileSync(path.join(b,'Start-Circuit.cmd'),'');
  fs.writeFileSync(path.join(b,'Logos','Team-list.txt'),'eu-01.png\tMates\t1');
 }
 const buf=Buffer.from(require('../src/engine/kickoff-art.json')['eu-02'].split(',')[1],'base64');
 fs.writeFileSync(path.join(old,'Originals/eu-01.png'),buf);
 let c=cache(root,entries,dir);assert.equal(c.sync().imported,1);
 fs.rmSync(old,{recursive:true});assert(c.get('eu-01',false));
 fs.writeFileSync(path.join(root,'Logos/eu-01.png'),buf);assert.equal(c.sync().imported,1);
 fs.writeFileSync(path.join(root,'Logos/eu-01.png'),'invalid');
 c=cache(root,entries,dir);c.sync();assert(c.get('eu-01',true));assert.equal(c.report.invalid,1);
 const other=cache(root,[{id:'eu-01',name:'Changed'}],dir);other.sync();assert(!other.get('eu-01',true));
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

test('monthlies keep event MVPs but never count for Circuit season awards',()=>{
 const s=save(),event=match(3);event.defId='t21';event.name='Redirect Monthly #1';event.depthPlayers[2][5]=900000;
 const frost={...event,id:4,defId:'t31',name:'Frost Monthly #8'};
 s.customTournaments.events.push(event,frost);
 A.capture(s,event);assert.equal(event.circuitWinner.playerId,2);
 A.preserve(s,event);A.preserve(s,frost);assert(!s.circuitAwards);
 const clean=A.summary(s,1);assert.equal(clean.history.length,1);assert.equal(clean.top[0].id,'1');assert.equal(clean.top[0].gp,4);
 A.close(s);assert.deepEqual(A.summary(s,1).top.map(x=>x.gp),[4,4]);
 const mixed={history:[{event:frost.name}],top:[{id:'2',gp:999}],pool:{2:{gp:999}}};
 for(const old of [mixed,{closed:mixed}]){
  s.circuitAwards={1:old};const r=A.summary(s,1);assert(r.partial);assert.equal(r.top[0].gp,4);assert.equal(r.history.length,1);
 }
 s.circuitAwards={};s.customTournaments.events=[event,frost];assert.equal(A.summary(s,1).top.length,0);
});

test('only the three LAN finals score across the entire world calendar',()=>{
 const world=JSON.parse(fs.readFileSync(path.join(__dirname,'../../Kickoff-2027-Full.rlworld'),'utf8'));
 const s=save();s.customTournaments.events=world.tournaments.map((t,i)=>({...match(i),defId:t.id,name:t.name}));
 assert.deepEqual(A.summary(s,1).history.map(h=>h.event),['Kick Off','Finals','Esport World Cup']);
 for(const e of s.customTournaments.events)A.preserve(s,e);
 assert.equal(A.summary(s,1).top[0].gp,12);
 s.customTournaments.events=[];A.close(s);assert.equal(A.summary(s,1).top[0].gp,12);
});
test('Open MVP still awarded while the season excludes the Open and previous mixed scores',()=>{
 const s=save(),e=s.customTournaments.events[0];e.defId='t1';e.name='EU - Kick Off Open';
 A.capture(s,e);assert(e.circuitWinner);assert.equal(A.summary(s,1).top.length,0);
 const old={history:[{key:JSON.stringify([1,'date','t1']),event:e.name}],top:[{id:'2',gp:999}]};
 s.circuitAwards={1:{closed:old}};assert.equal(A.summary(s,1).top.length,0);
 const lan=match(9);s.customTournaments.events.push(lan);
 assert.equal(A.summary(s,1).top[0].gp,4);
});
