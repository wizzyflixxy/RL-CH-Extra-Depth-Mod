'use strict';
// Catch missing files and positional mistakes before the game process starts.
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function checkUI(){
 const file=require.resolve('../src/injector/inproc');
 const {UI,guard}=require(file);
 const source=fs.readFileSync(file,'utf8');
 const mapping=source.match(/const \[([^\]]+)\] = UI\.map/);
 if(!mapping||mapping[1].split(',').length!==UI.length)throw Error('Mismatched menu scripts. Extract the full ZIP into an empty folder.');
 for(const f of UI)new vm.Script(guard(path.basename(f),fs.readFileSync(f,'utf8')),{filename:f});
 for(const name of ['injector/ovr200.js','engine/watch-strength.js','ui/arena.css','ui/menu9.js']){
  fs.accessSync(path.join(__dirname,'../src',name),fs.constants.R_OK);
 }
 return UI.length;
};
