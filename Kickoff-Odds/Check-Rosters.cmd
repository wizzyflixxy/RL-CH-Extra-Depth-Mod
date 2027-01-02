@echo off
if exist "%TEMP%\RLCS-Kickoff-check.json" (
 start "" notepad.exe "%TEMP%\RLCS-Kickoff-check.json"
) else (
 echo No report yet. Open the new Manager Career club list first.
 pause
)
