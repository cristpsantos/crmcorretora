@echo off
setlocal
cd /d "%~dp0"
title SeguroCRM - janela do servidor (nao feche enquanto usar)

if not exist "%~dp0node\node.exe" (
  echo [ERRO] O arquivo node\node.exe nao foi encontrado.
  echo Extraia o ZIP completo para uma pasta antes de executar.
  echo.
  pause
  exit /b 1
)

if not defined TZ set "TZ=America/Sao_Paulo"

"%~dp0node\node.exe" "%~dp0iniciar.js"
set "EXITCODE=%ERRORLEVEL%"

echo.
if not "%EXITCODE%"=="0" (
  echo O SeguroCRM foi encerrado com erro ^(codigo %EXITCODE%^).
) else (
  echo O SeguroCRM foi encerrado.
)
echo Para abrir novamente, de duplo clique em "Iniciar CRM.bat".
echo.
pause
exit /b %EXITCODE%
