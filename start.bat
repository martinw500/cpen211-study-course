@echo off
title CPEN 211 course
cd /d "%~dp0"
set "PATH=C:\iverilog\bin;%PATH%"

rem Get the newest lessons. Quietly does nothing when offline.
git pull --ff-only -q >nul 2>nul

curl -s -o nul http://localhost:8211/
if not errorlevel 1 (
  start "" http://localhost:8211/
  exit /b 0
)
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep 2; Start-Process 'http://localhost:8211/'"
set "PY=python"
where py >nul 2>nul && set "PY=py -3"
%PY% app\server.py
pause
