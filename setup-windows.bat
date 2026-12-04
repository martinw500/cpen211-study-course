@echo off
setlocal
title CPEN 211 course setup
echo.
echo   CPEN 211 course setup
echo   Installs Git, Python, Java, Icarus Verilog and a C compiler, then downloads the course.
echo   Takes about 10 minutes. Click Yes on any "make changes to your device" prompt.
echo.

where winget >nul 2>nul
if errorlevel 1 (
  echo winget is missing. Install "App Installer" from the Microsoft Store, then run this again.
  if not defined CI pause
  exit /b 1
)

set "W=winget install -e --silent --accept-source-agreements --accept-package-agreements --id"
rem Each tool is skipped when a working one is already installed (any Java 8+ runs RARS; any gcc works).
echo [1/7] Git
git --version >nul 2>nul && echo       already installed || %W% Git.Git
echo [2/7] Python 3.9 or newer
set "PYOK=import sys; sys.exit(sys.version_info < (3, 9))"
(py -3 -c "%PYOK%" || python -c "%PYOK%") >nul 2>nul && echo       already installed || %W% Python.Python.3.12
echo [3/7] Java, for RARS, the RISC-V simulator
java -version >nul 2>nul && echo       already installed || %W% EclipseAdoptium.Temurin.21.JRE
echo [4/7] C compiler: gcc from WinLibs, about 300 MB
gcc --version >nul 2>nul && echo       already installed || %W% BrechtSanders.WinLibs.POSIX.UCRT

rem Always our own copy in C:\iverilog, even if another is installed: start.bat puts it first on PATH,
rem so every lesson runs on a tested version (13 or 14; older versions miss SystemVerilog the checks use).
rem C:\iverilog is also the installer's default folder, so an old v11/v12 there gets replaced, not kept.
echo [5/7] Icarus Verilog 13 or newer
set "IVOK="
if exist "C:\iverilog\bin\iverilog.exe" (
  "C:\iverilog\bin\iverilog.exe" -V 2>nul | findstr /R /C:"version 1[3-9]" >nul && set "IVOK=1"
)
if defined IVOK echo       already installed
if not defined IVOK (
  curl -fL -o "%TEMP%\iverilog-setup.exe" https://bleyer.org/icarus/iverilog-v14-20260804-x64_setup.exe
  rem An NSIS installer: /S is silent, /D= must come last and has no quotes.
  "%TEMP%\iverilog-setup.exe" /S /D=C:\iverilog
)
if not exist "C:\iverilog\bin\iverilog.exe" %W% Icarus.Verilog
if not exist "C:\iverilog\bin\iverilog.exe" (
  echo Icarus Verilog did not install. Download it by hand from https://bleyer.org/icarus/ into C:\iverilog, then run this again.
  if not defined CI pause
  exit /b 1
)
powershell -NoProfile -Command "$u = [Environment]::GetEnvironmentVariable('Path','User'); if (-not $u) { $u = '' }; if ($u -notlike '*C:\iverilog\bin*') { [Environment]::SetEnvironmentVariable('Path', ($u.TrimEnd(';') + ';C:\iverilog\bin').TrimStart(';'), 'User') }"

rem Pick up the PATH changes the installers just made.
for /f "usebackq delims=" %%p in (`powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"`) do set "PATH=%%p"

echo [6/7] The course
if exist "%~dp0app\server.py" (set "COURSE=%~dp0") else (set "COURSE=%USERPROFILE%\cpen211-study-course")
if "%COURSE:~-1%"=="\" set "COURSE=%COURSE:~0,-1%"
if exist "%COURSE%\app\server.py" (
  git -C "%COURSE%" pull --ff-only
) else (
  echo A browser window may open and ask you to sign in to GitHub. Sign in, then come back here.
  git clone https://github.com/martinw500/cpen211-study-course.git "%COURSE%"
)
if not exist "%COURSE%\app\server.py" (
  echo Downloading the course failed. Check that you are signed in to GitHub, then run this again.
  if not defined CI pause
  exit /b 1
)

echo [7/7] Desktop shortcut
powershell -NoProfile -Command "$s = (New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop') + '\CPEN 211 course.lnk'); $s.TargetPath = '%COURSE%\start.bat'; $s.WorkingDirectory = '%COURSE%'; $s.Save()"

if defined CI goto :eof
where claude >nul 2>nul
if errorlevel 1 (
  choice /C YN /M "Also install Claude Code, for the Ask Claude panel? It needs a Claude Pro or Max plan"
  if not errorlevel 2 powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://claude.ai/install.ps1 | iex"
)

echo.
echo   Done. The course is in %COURSE%
echo   From now on, double-click "CPEN 211 course" on your desktop.
echo   Starting it now...
start "" "%COURSE%\start.bat"
pause
