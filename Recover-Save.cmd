@echo off
setlocal DisableDelayedExpansion
echo Close Career Hub first. The original save stays intact.
node "%~dp0Recover-Save.js" "%~f1"
pause
