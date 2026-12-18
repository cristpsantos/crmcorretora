@echo off
setlocal
cd /d "%~dp0"
title SeguroCRM - backup dos dados

if not exist "%~dp0node\node.exe" (
  echo [ERRO] O arquivo node\node.exe nao foi encontrado.
  echo Extraia o ZIP completo para uma pasta antes de executar.
  echo.
  pause
  exit /b 1
)

"%~dp0node\node.exe" "%~dp0backup.js"
echo.
pause
