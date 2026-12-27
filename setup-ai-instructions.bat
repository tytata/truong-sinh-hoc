@echo off
setlocal
title AI Project Instructions Setup

REM Use the folder containing this BAT file as the target project folder.
set "PROJECT_DIR=%~dp0."
set "SCRIPT=%~dp0setup-ai-instructions.ps1"

if not exist "%SCRIPT%" (
  echo ERROR: Cannot find setup-ai-instructions.ps1 beside this BAT file.
  pause
  exit /b 1
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" -ProjectDir "%PROJECT_DIR%"
if errorlevel 1 (
  echo.
  echo Setup failed. Review the error above.
  pause
)
endlocal
