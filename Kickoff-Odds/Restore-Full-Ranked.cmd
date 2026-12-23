@echo off
setlocal
> "%~dp0Sim-Speed.txt" echo full
if errorlevel 1 (
 echo Could not write Sim-Speed.txt.
) else (
 echo Background AI ranked mode set to full. Restart RL Career Hub with Start-Kickoff.cmd.
)
pause
