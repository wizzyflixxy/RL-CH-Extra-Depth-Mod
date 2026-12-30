@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "RLCH_LEGACY_HUD=0"
set "ROOT=%~dp0Tiers system"
if not exist "%ROOT%\launcher\start.js" goto folder
if not exist "%ROOT%\src\engine\kickoff-data.json" goto folder
echo [1/3] Mod files found.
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
set "GAME=%ProgramFiles%\RL Career Hub\RL Career Hub.exe"
if exist "%LOCALAPPDATA%\Programs\RL Career Hub\RL Career Hub.exe" set "GAME=%LOCALAPPDATA%\Programs\RL Career Hub\RL Career Hub.exe"
if not "%~1"=="" set "GAME=%~f1"
if not exist "%GAME%" goto game
if exist "%~dp0backup-source.local.json" (
  "%NODEEXE%" "%~dp0Save-Backup.js"
  if errorlevel 1 goto backupfailed
)
echo [3/3] Game found. Continue through the normal game startup screen.
if exist "%TEMP%\RLCS-Kickoff-check.json" move /Y "%TEMP%\RLCS-Kickoff-check.json" "%TEMP%\RLCS-Kickoff-check.previous.json" >nul
"%NODEEXE%" "%ROOT%\launcher\start.js" "%GAME%"
if errorlevel 1 goto failed
echo Open Check-Rosters.cmd before importing your world.
pause
exit /b 0
:folder
echo The extracted mod folder is missing or incomplete.
echo Expected "%ROOT%\launcher\start.js"
echo Right-click the ZIP, choose Extract All, and open Start-Kickoff.cmd in the extracted folder.
goto stop
:node
echo Node.js is missing or incompatible. Install Node.js 24 LTS for Windows.
echo https://nodejs.org/en/download
echo Then close this window and reopen Start-Kickoff.cmd.
goto stop
:game
echo Game not found at "%GAME%"
echo Drag the installed RL Career Hub.exe onto Start-Kickoff.cmd to select it.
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
