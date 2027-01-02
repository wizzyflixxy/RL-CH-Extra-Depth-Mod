@echo off
@echo off
cd /d "%~dp0" || exit /b 1
setlocal EnableExtensions DisableDelayedExpansion
set "RLCH_LEGACY_HUD=0"
set "ROOT=%~dp0Tiers system"
if not exist "%ROOT%\launcher\start.js" goto folder
if not exist "%ROOT%\src\engine\kickoff-data.json" goto folder
<<<<<<< HEAD
echo [1/3] Build 04.7 - "%~dp0"
=======
echo [1/3] DevTest L5 - "%~dp0"
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
set "NODEEXE=%ProgramFiles%\nodejs\node.exe"
if exist "%NODEEXE%" goto check
set "NODEEXE=%ProgramW6432%\nodejs\node.exe"
if exist "%NODEEXE%" goto check
set "NODEEXE="
for %%N in (node.exe) do set "NODEEXE=%%~$PATH:N"
if not defined NODEEXE goto node
:check
set "RLCH_NODE=%NODEEXE%"
"%NODEEXE%" -e "if(typeof WebSocket!=='function')process.exit(1);console.log('[2/3] Node.js '+process.version)"
if errorlevel 1 goto node
if /i "%~1"=="/undo" goto undo
"%NODEEXE%" -e "const fs=require('fs');const s=fs.readFileSync(process.argv[1],'utf8');const code=s.slice(s.lastIndexOf('rem ===JS===')+12);new Function('require','module',code)(require,{exports:{}})" "%~f0"
if errorlevel 1 goto stop
if exist "%~dp0Play-Circuit-46.cmd" (
<<<<<<< HEAD
 powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $p=Join-Path ([Environment]::GetFolderPath('Desktop')) 'Play RLCH Circuit Build 04.7.lnk'; $w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut($p); if(!(Test-Path -LiteralPath $p) -or $s.TargetPath -eq (Join-Path $pwd.Path 'Play-Circuit-Fix.cmd') -or $s.TargetPath -eq (Join-Path $pwd.Path 'Play-Circuit.cmd') -or ([IO.Path]::GetFileName($s.TargetPath) -eq 'Play-Circuit-46.cmd')){ $s.Arguments=''; $s.TargetPath=Join-Path $pwd.Path 'Play-Circuit-46.cmd'; $s.WorkingDirectory=$pwd.Path; $s.Description='Play RLCH Circuit Build 04.7'; $i=Join-Path $env:LOCALAPPDATA 'Programs\RL Career Hub\RL Career Hub.exe'; if(Test-Path -LiteralPath $i){$s.IconLocation=$i}; $s.Save(); Set-Content -LiteralPath 'Shortcut-46.txt' -Value $p }"
=======
 powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $p=Join-Path ([Environment]::GetFolderPath('Desktop')) 'Play RLCH Circuit 04.6 DevTest L5.lnk'; $w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut($p); if(!(Test-Path -LiteralPath $p) -or $s.TargetPath -eq (Join-Path $pwd.Path 'Play-Circuit-Fix.cmd') -or $s.TargetPath -eq (Join-Path $pwd.Path 'Play-Circuit.cmd') -or ([IO.Path]::GetFileName($s.TargetPath) -eq 'Play-Circuit-46.cmd')){ $s.Arguments=''; $s.TargetPath=Join-Path $pwd.Path 'Play-Circuit-46.cmd'; $s.WorkingDirectory=$pwd.Path; $s.Description='Play RLCH Circuit 04.6'; $i=Join-Path $env:LOCALAPPDATA 'Programs\RL Career Hub\RL Career Hub.exe'; if(Test-Path -LiteralPath $i){$s.IconLocation=$i}; $s.Save(); Set-Content -LiteralPath 'Shortcut-46.txt' -Value $p }"
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
)
set "GAME=%ProgramFiles%\RL Career Hub\RL Career Hub.exe"
if exist "%LOCALAPPDATA%\Programs\RL Career Hub\RL Career Hub.exe" set "GAME=%LOCALAPPDATA%\Programs\RL Career Hub\RL Career Hub.exe"
if /i "%~nx1"=="RL Career Hub.exe" if exist "%~f1" set "GAME=%~f1"
if not exist "%GAME%" goto game
if exist "%~dp0backup-source.local.json" (
  "%NODEEXE%" "%~dp0Save-Backup.js"
  if errorlevel 1 goto backupfailed
)
echo [3/3] Starting "%GAME%". Continue through the normal game startup screen.
if exist "%TEMP%\RLCS-Kickoff-check.json" move /Y "%TEMP%\RLCS-Kickoff-check.json" "%TEMP%\RLCS-Kickoff-check.previous.json" >nul
"%NODEEXE%" "%ROOT%\launcher\start.js" "%GAME%"
if errorlevel 1 goto failed
exit /b 0
:folder
echo The extracted mod folder is missing or incomplete.
echo Expected "%ROOT%\launcher\start.js"
echo Move Play-Circuit-46.cmd into your existing RLCH Circuit 04.6 folder next to Start-Circuit.cmd.
goto stop
:node
echo Node.js is missing or incompatible. Install Node.js 24 LTS for Windows.
echo https://nodejs.org/en/download
echo Then close this window and reopen Play-Circuit-46.cmd.
goto stop
:game
echo Game not found at "%GAME%"
echo Drag the installed RL Career Hub.exe onto Play-Circuit-46.cmd to select it.
goto stop
:failed
echo Startup failed. Close the game before retrying. Check the message above.
:stop
pause
exit /b 1

:backupfailed
echo Backup failed. Check the selected file or use Disable-Backup.cmd.
pause
exit /b 1

:undo
"%NODEEXE%" -e "const fs=require('fs');const s=fs.readFileSync(process.argv[1],'utf8');const code=s.slice(s.lastIndexOf('rem ===JS===')+12);new Function('require','module',code)(require,{exports:{}})" "%~f0" /undo
pause
exit /b
rem ===JS===
const fs=require('node:fs'),path=require('node:path');
function apply(root,bm,remove=false){
 const cfg=path.join(bm,'cfg'),file=path.join(cfg,'autoexec.cfg'),undo=path.join(root,'Arena-startup.json');
 const line='plugin load CircuitArena';
 if(!fs.existsSync(cfg))throw Error('BakkesMod cfg folder missing: '+cfg);
 const data=fs.existsSync(file)?fs.readFileSync(file):Buffer.alloc(0);
 if(data.includes(0))throw Error('Unsupported autoexec.cfg encoding. File unchanged.');
 if(remove){
  if(!fs.existsSync(undo))return 'No automatic load added by this launcher.';
  const old=JSON.parse(fs.readFileSync(undo,'utf8'));
  if(old.file!==file)throw Error('BakkesMod path changed. Original configuration left alone.');
  const saved=Buffer.from(old.before,'base64');
  const current=data.toString('latin1');
  const prior=saved.toString('latin1');
  if(current===prior+old.added){
   if(old.existed)fs.writeFileSync(file,saved);else fs.unlinkSync(file);
  }else if(current.includes(old.added)){
   fs.writeFileSync(file,Buffer.from(current.replace(old.added,old.added.startsWith('\r\n')?'\r\n':''),'latin1'));
  }else if(/^\s*plugin\s+load\s+CircuitArena\b/im.test(current))throw Error('Startup entry was edited. Remove plugin load CircuitArena manually from '+file);
  fs.unlinkSync(undo);return 'Automatic load removed. Restart Rocket League.';
 }
 for(const name of ['Start-Circuit.cmd','Tiers system/src/injector/arena-feed.js','Tiers system/launcher/start.js'])if(!fs.existsSync(path.join(root,name)))throw Error('Place Play-Circuit-46.cmd beside Start-Circuit.cmd in the 04.6 folder where Build-Arena succeeded. Missing '+name);
 if(!fs.existsSync(path.join(bm,'plugins','CircuitArena.dll')))throw Error('Missing CircuitArena.dll under '+bm+'\\plugins');
 const dll=fs.statSync(path.join(bm,'plugins','CircuitArena.dll'));
 if(!dll.isFile()||!dll.size)throw Error('CircuitArena.dll is empty or invalid. Run Build-Arena.cmd.');
 const art=path.join(root,'Arena-Art'),target=path.join(bm,'data','CircuitArena');
 if(fs.existsSync(art))try{
  fs.mkdirSync(target,{recursive:true});
  for(const name of fs.readdirSync(art))if(/^CT49[A-Z0-9]+[.]png$/.test(name)){
   const src=path.join(art,name),dst=path.join(target,name);
   if(!fs.existsSync(dst)||!fs.readFileSync(dst).equals(fs.readFileSync(src)))fs.copyFileSync(src,dst);
  }
 }catch(err){console.warn('Optional HUD artwork unavailable',err.message)}
 const marker=path.join(root,'Arena.enabled');
 if(!fs.existsSync(marker)){
  fs.writeFileSync(marker,'04.6\r\n',{flag:'wx'});
  console.log('Restored Arena.enabled for this copy of Circuit 04.6.');
 }
 for(const name of ['plugins.cfg','autoexec.cfg']){
  const p=path.join(cfg,name);
  if(fs.existsSync(p)&&/^[ \t]*plugin[ \t]+load[ \t]+["']?CircuitArena(?:\.dll)?["']?[ \t]*(?:\/\/.*)?\r?$/im.test(fs.readFileSync(p,'latin1')))return 'Circuit Arena automatic loading already configured.';
 }
 const added=(data.length&&data.at(-1)!==10?'\r\n':'')+'// RLCH Circuit 04.6 automatic load\r\n'+line+'\r\n';
 if(fs.existsSync(undo))throw Error('Startup configuration changed. Run Play-Circuit-46.cmd /undo first.');
 fs.writeFileSync(undo,JSON.stringify({file,existed:fs.existsSync(file),before:data.toString('base64'),added}),{flag:'wx'});
 fs.appendFileSync(file,added);
 return 'Circuit Arena startup configured. Original configuration saved locally.';
}
{
 try{console.log(apply(process.cwd(),process.env.BAKKESMOD_DIR||path.join(process.env.APPDATA,'bakkesmod','bakkesmod'),process.argv[2]==='/undo'))}
 catch(e){console.error(e.message);process.exitCode=1}
}
module.exports=apply;
