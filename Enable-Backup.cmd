@echo off
setlocal DisableDelayedExpansion
if "%~1"=="" (echo Drag a single save file onto this script. & pause & exit /b 1)
node "%~dp0Save-Backup.js" "%~f1"
pause
