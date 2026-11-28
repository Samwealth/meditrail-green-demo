@echo off
set "PORTABLE_NODE=C:\Users\USER\AppData\Local\Temp\opencode\node-portable\node-v22.23.5-win-x64"
if exist "%PORTABLE_NODE%\node.exe" set "PATH=%PORTABLE_NODE%;%PATH%"
cd /d "%~dp0"
call npm.cmd run dev
