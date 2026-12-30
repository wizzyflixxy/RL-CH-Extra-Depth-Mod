@echo off
setlocal EnableExtensions
cd /d "%~dp0Native"
set "BM=%APPDATA%\bakkesmod\bakkesmod"
if defined BAKKESMOD_DIR set "BM=%BAKKESMOD_DIR%"
set "SDK=%BM%\bakkesmodsdk"
if defined BAKKESMOD_SDK set "SDK=%BAKKESMOD_SDK%"
if not exist "%SDK%\include\bakkesmod\plugin\bakkesmodplugin.h" goto sdkerror
set "LIBBM=%SDK%\lib\pluginsdk.lib"
if not exist "%LIBBM%" set "LIBBM=%SDK%\lib\x64\pluginsdk.lib"
if not exist "%LIBBM%" goto sdkerror
if not exist "%BM%\plugins\" goto sdkerror
if /I "%VSCMD_ARG_TGT_ARCH%"=="x64" goto build
set "FINDER=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
if not exist "%FINDER%" goto tools
for /f "usebackq tokens=*" %%I in (`"%FINDER%" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VSROOT=%%I"
if not defined VSROOT goto tools
call "%VSROOT%\Common7\Tools\VsDevCmd.bat" -arch=x64 -host_arch=x64
if errorlevel 1 goto tools
:build
cl /nologo /std:c++20 /EHsc /MD /O2 /LD /I"%SDK%\include" CircuitArena.cpp /link /LIBPATH:"%SDK%\lib" "%LIBBM%" ws2_32.lib /OUT:CircuitArena.dll >Build.log 2>&1
set "RC=%errorlevel%"
type Build.log
if not "%RC%"=="0" goto fail
findstr /i /c:"error " Build.log >nul && goto fail
if not exist CircuitArena.dll goto fail
if exist "%BM%\plugins\CircuitArena.dll" if not exist "%BM%\plugins\CircuitArena.dll.previous" copy /y "%BM%\plugins\CircuitArena.dll" "%BM%\plugins\CircuitArena.dll.previous" || goto fail
copy /y CircuitArena.dll "%BM%\plugins\CircuitArena.dll" || goto fail
echo 04.6>"%~dp0Arena.enabled"
echo Built. Launch Start-Circuit.cmd. In the Rocket League F6 console use plugin load CircuitArena
goto done
:sdkerror
echo Check the BakkesMod folder and SDK. See START-HERE.txt
goto done
:tools
echo Install Visual Studio 2022 Build Tools with Desktop development with C++ and Windows SDK.
goto done
:fail
echo Build or copy failed. See Native\Build.log
:done
pause
