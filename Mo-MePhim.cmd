@echo off
cd /d "%~dp0"
title MePhim
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Khong tim thay Node.js.
  pause
  exit /b 1
)
node.exe server.cjs --open
if errorlevel 1 pause
