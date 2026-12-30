'use strict';
const assert = require('assert');
const path = require('path');
const APP = path.join(__dirname, '..', '..', 'app_extracted');
const real = require(path.join(APP, 'data', 'rlcs-2027.json'));
const rules = require(path.join(APP, 'engine', 'world.js'));
const engine = require(path.join(APP, 'engine', 'league.js'));
require('../src/engine/btier-world').wrapWorld(rules);
require('../src/engine/btier-state').wrapEngine(engine, { events: require(path.join(APP, 'engine', 'events.js')), u64: true });

const ctx = { base: real, bases: { 2027: real }, reserved: new Set(), nations: new Set(), fixedAbbrevs: {} };
const [a, b, c] = real.regions[0].teams;
const refs = (t) => t.players.map((p) => 'r:' + t.name + '|' + p.name);
const world = rules.blankWorld('rosters', 2027);
world.rosters[a.name] = refs(a).concat(refs(b).slice(0, 2));
world.rosters[b.name] = [];
world.rosters[c.name] = refs(c).slice(1);
world.releasedPlayers = [refs(c)[0]];
world.removedPlayers = [refs(b)[2]];
const checked = rules.checkWorld(world, ctx);
assert.deepStrictEqual(checked.errors, []);
assert.strictEqual(checked.world.rosters[a.name].length, 5);
assert.deepStrictEqual(checked.world.rosters[b.name], []);
assert.deepStrictEqual(checked.world.removedPlayers, world.removedPlayers);
assert.deepStrictEqual(checked.world.releasedPlayers, world.releasedPlayers);

const applied = rules.applyWorld(real, checked.world, { players: [] });
assert.deepStrictEqual(applied.worldRemovedNames, [b.players[2].name]);
assert(applied.customFreeAgents.some((p) => p.name === c.players[0].name), 'released base player becomes a free agent');
let seed = 41;
const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const state = engine.generateLeague({ teamName: a.name, real: applied, startDate: engine.careerStartFor(2027), calendar: 'rlcs', economy: 'real' }, rand);
const p=state.players.find(p=>/^ghaazi/i.test(p.name));console.log(p.name,p.rating,p.custom,p.teamId,state.teams.find(x=>x.id===p.teamId).name);assert.equal(p.name,'Ghaazi511');p.name="Ghaazi";engine.migrateState(state);console.log(p.name);assert.equal(p.name,'Ghaazi511')
