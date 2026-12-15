@echo off
setlocal
cd /d "%~dp0"
set "CDA_NODE=%~dp0runtime\node.exe"
if not exist "%CDA_NODE%" set "CDA_NODE=node"
"%CDA_NODE%" -e "process.exit(Number(process.versions.node.split('.')[0]) < 22 ? 1 : 0)" 
if errorlevel 1 (
  echo Node.js 22+ is required. Use a portable bundle or install Node.js from https://nodejs.org/
  pause
  exit /b 1
)
"%CDA_NODE%" "%~dp0tools\launch.mjs" %*
if errorlevel 1 pause
