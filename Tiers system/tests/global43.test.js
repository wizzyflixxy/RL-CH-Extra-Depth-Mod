const test=require('node:test'),assert=require('node:assert/strict');
const db=require('../src/engine/global43.json'),g=require('../src/engine/global-ratings');
test('04.3 coverage, rating bounds, active and reserve changes',()=>{
 assert.equal(Object.keys(db).length,1770);
 const vs=Object.values(db).flatMap(Object.values);
 assert.equal(vs.length,5797);
 assert(vs.every(([a,b])=>Number.isInteger(b)&&b>=20&&b<=99));
 assert.equal(Math.min(...vs.map(x=>x[1])),20);
 assert.equal(vs.filter(x=>x[1]===99).length,1);
 assert.equal(db['Gentle Mates'].Vatira[1],99);
 for(const [club,players] of Object.entries(db))assert(Object.values(players).some(([a,b])=>a!==b),club);
});
test('existing career applies differences once, skips custom players and supports undo',()=>{
 const s={koForm26:72,currentDate:'2026-11-02',teams:[{id:3,name:'Gentle Mates',playerIds:[1,2]}],players:[{id:1,name:'zen',teamId:3,rating:96,ratingExact:96.25},{id:2,name:'Atow.',teamId:3,custom:true,rating:62}]};
 const before=structuredClone(s);
 assert(g.apply(s,true).ok);assert.equal(s.players[0].ratingExact,97.25);assert.equal(s.players[1].rating,62);
 assert(!g.apply(s,true).ok);
 assert(require('../src/engine/lan-update').restore(s).ok);assert.deepEqual(s,before);
});
test('daily floor repair preserves legitimate growth above 40',()=>{
 const engine={advance(s){for(const p of s.players){p.rating=40;p.ratingExact=Math.max(40,p.ratingExact+.1)}}};
 const state={circuit43:1,players:[{rating:20,ratingExact:20.3},{rating:39,ratingExact:39.99}]};
 g.guard(engine);engine.advance(state);assert.equal(state.players[0].ratingExact,20.3);assert.equal(state.players[1].rating,40);
});
