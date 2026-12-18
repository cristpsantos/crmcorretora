@echo off
setlocal
cd /d "%~dp0"
title SeguroCRM - popular dados de exemplo

if not exist "%~dp0node\node.exe" (
  echo [ERRO] O arquivo node\node.exe nao foi encontrado.
  echo Extraia o ZIP completo para uma pasta antes de executar.
  echo.
  pause
  exit /b 1
)

if not defined TZ set "TZ=America/Sao_Paulo"

echo Populando o banco com dados de demonstracao...
echo Recomendado: feche a janela do SeguroCRM antes de continuar.
echo.
"%~dp0node\node.exe" "%~dp0seed.js"
echo.
pause
