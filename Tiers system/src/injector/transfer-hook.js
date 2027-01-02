'use strict';

const fs = require('fs');
const path = require('path');
const Module = require('module');
const rules = require('../engine/ux-transfer-windows');
let installed = false, ready = false;

function install(log) {
  if (installed) return;
  installed = true;
  globalThis.__uxTransferWindow = rules.status;
  globalThis.__uxSignedThisWindow = rules.signedThisWindow;
<<<<<<< HEAD
  globalThis.__uxTransferCalendar = rules.withSeasonCalendar;
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  const compile = Module.prototype._compile;
  let handled = false;
  Module.prototype._compile = function transferWindowCompile(source, filename) {
    if (handled || !/[\\/]engine[\\/]league\.js$/i.test(filename)) return compile.apply(this, arguments);
    handled = true;
    if (Module.prototype._compile === transferWindowCompile) Module.prototype._compile = compile;
    const updated = patch(source, log);
    if (!updated) return compile.apply(this, arguments);
    const result = compile.call(this, updated, filename);
    ready = true;
    log('transfer windows: game engine hook installed');
    return result;
  };
}

function patch(source, log) {
    const transfer = [...source.matchAll(/function transferWindow\(([^,()]+),([^()]+)\)\{/g)];
    const signed = [...source.matchAll(/function signedThisWindow\(([^,()]+),([^()]+)\)\{/g)];
    if (transfer.length !== 1 || signed.length !== 1 || [transfer[0][1], transfer[0][2], signed[0][1], signed[0][2]].some((arg) => !/^[$\w]+$/.test(arg.trim()))) {
      log('transfer windows: incompatible game engine; custom windows disabled');
      return null;
    }
    const inserts = [
<<<<<<< HEAD
      { match: transfer[0], code: (state, date) => state + '=globalThis.__uxTransferCalendar(' + state + ');const __uxWindow=globalThis.__uxTransferWindow(' + state + ',' + date + ');if(__uxWindow!==null){if(__uxWindow.open){const __uxNative=transferWindow(Object.assign({},' + state + ',{uxTransferWindows:null}),' + date + ');if(__uxNative.kind==="off-season"||__uxNative.kind==="pre-season")__uxWindow.kind=__uxNative.kind;}return __uxWindow;}' },
=======
      { match: transfer[0], code: (state, date) => 'const __uxWindow=globalThis.__uxTransferWindow(' + state + ',' + date + ');if(__uxWindow!==null){if(__uxWindow.open){const __uxNative=transferWindow(Object.assign({},' + state + ',{uxTransferWindows:null}),' + date + ');if(__uxNative.kind==="off-season"||__uxNative.kind==="pre-season")__uxWindow.kind=__uxNative.kind;}return __uxWindow;}' },
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
      { match: signed[0], code: (state, player) => 'if(Array.isArray(' + state + '.uxTransferWindows)){const __uxNative=transferWindow(Object.assign({},' + state + ',{uxTransferWindows:null}));return globalThis.__uxSignedThisWindow(' + state + ',' + player + ',__uxNative.kind);}' }
    ].sort((a, b) => b.match.index - a.match.index);
    let updated = source;
    for (const { match, code } of inserts) {
      const end = match.index + match[0].length;
      updated = updated.slice(0, end) + code(match[1].trim(), match[2].trim()) + updated.slice(end);
    }
<<<<<<< HEAD
    // Only optimize the tested beta.38 implementation. Keep the native fallback for special teams and unknown IDs.
    if(require('node:crypto').createHash('sha256').update(source).digest('hex')==='d257c305db83a6cd58e3df14a9bb878b1622db75cf11c820da9fa7624e6fb278'){
      // Older saves can lack the retained calendar. A round-zero-only fixture list has no mid-season break.
      updated = updated.replace(
        "'reduce']((_0x58e28c,_0x27ee71)=>_0x58e28c>_0x27ee71?_0x58e28c:_0x27ee71),_0x2552cc=addDays(_0x384082,0x1),_0x21a6be=addDays(_0x384082,0xe)",
        "'reduce']((_0x58e28c,_0x27ee71)=>!_0x58e28c||_0x27ee71>_0x58e28c?_0x27ee71:_0x58e28c,null),_0x2552cc=_0x384082?addDays(_0x384082,0x1):null,_0x21a6be=_0x384082?addDays(_0x384082,0xe):null");
      globalThis.__crLiveId=require('../engine/live-index');
      updated=updated.replace(/function (player|team|fixture)ById\((\w+),(\w+)\)\{/g,
        (head,type,s,id)=>head+'const crHit=globalThis.__crLiveId('+s+'.'+type+'s,'+id+');if(crHit)return crHit;');
      // Per-table index prevents a scan of all regional clubs for each finished fixture.
      updated=updated.replace("_0x4fffef=_0x52e54d=>_0x46ca75[_0x518ae2(0x8c7)](_0x2cff25=>_0x2cff25[_0x518ae2(0x792)]===_0x52e54d)",
        "crRows=new Map(_0x46ca75.map(r=>[r.teamId,r])),_0x4fffef=id=>crRows.get(id)");
      // Exact beta.38 build only. Keep native stat accounting and RNG draws.
      globalThis.__crProfile47=require('../engine/competitive').traits;
      globalThis.__crRates48=require('../engine/competitive').rates;
      const call="simModel['rates'](simCars(_0x39336a,_0x1d5460,_0x33715b),simCars(_0x39336a,_0x201510,_0x33715b))";
      updated=updated.replace(call,'globalThis.__crRates48(_0x39336a,_0x33715b,_0x1d5460,_0x201510,playerById,'+call+')');
      updated=updated.replace('function weightedPick(_0x5ed69e,_0x73ac67,_0x5e9d6f)', 'function weightedPick(_0x5ed69e,_0x73ac67,_0x5e9d6f,crKind)')
        .replace("effRating(_0x18c96e)-0x32):0x5","effRating(_0x18c96e)-0x32)*(crKind?globalThis.__crProfile47(_0x18c96e)[crKind]:1):0x5")
        .replace('weightedPick(_0x220419,_0x2197dc,_0x3ab4f8);',"weightedPick(_0x220419,_0x2197dc,_0x3ab4f8,'goal');")
        .replace('_0x532dba!==_0xcbd7f2)))',"_0x532dba!==_0xcbd7f2),'assist'))")
        .replace('poisson(_0x1cbf9e[_0x7dfb73(0x774)],','poisson(_0x1cbf9e[_0x7dfb73(0x774)]*globalThis.__crProfile47(_0x3c503e).save,')
        .replace("poisson(_0x1cbf9e['shots'],","poisson(_0x1cbf9e['shots']*globalThis.__crProfile47(_0x3c503e).shot,");
      log('Circuit beta.38 live indexes enabled');
    }
    return require('./ovr200').league(updated);
=======
    return updated;
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
}

// The game loads its engine before the injector can attach, so load a patched copy and move its functions onto the live exports.
function loadLate(file, live, log) {
  const updated = patch(fs.readFileSync(file, 'utf8'), log);
  if (!updated) return false;
  globalThis.__uxTransferWindow = rules.status;
  globalThis.__uxSignedThisWindow = rules.signedThisWindow;
<<<<<<< HEAD
  globalThis.__uxTransferCalendar = rules.withSeasonCalendar;
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
  const copy = new Module(file, null);
  copy.filename = file;
  copy.paths = Module._nodeModulePaths(path.dirname(file));
  copy._compile(updated, file);
  for (const key of Object.keys(copy.exports)) {
    const d = Object.getOwnPropertyDescriptor(live, key);
    if (d && (d.get || !d.writable)) continue;
    try { live[key] = copy.exports[key]; } catch (e) { /* read-only export */ }
  }
  ready = true;
  log('transfer windows: game engine hook installed late');
  return true;
}

module.exports = { install, loadLate, ready: () => ready };
