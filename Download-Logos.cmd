@echo off
setlocal
set "NODEEXE=node.exe"
if exist "%ProgramFiles%\nodejs\node.exe" set "NODEEXE=%ProgramFiles%\nodejs\node.exe"
echo Checking public Start.gg standings with a temporary Edge or Chrome profile.
echo This may take several minutes. New downloads go to Originals and the shared logo cache.
"%NODEEXE%" "%~dp0Tiers system\fetch-logos.js"
pause
