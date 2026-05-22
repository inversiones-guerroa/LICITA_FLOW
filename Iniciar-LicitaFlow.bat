@echo off
title LicitaFlow
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo Node.js no esta instalado o no esta en el PATH.
  echo Instalalo desde https://nodejs.org y vuelve a ejecutar este archivo.
  pause
  exit /b 1
)

if not exist "out\renderer\index.html" (
  echo Primera ejecucion: compilando la aplicacion...
  call npm run build
  if errorlevel 1 (
    echo Error al compilar. Revisa que hayas ejecutado "npm install" antes.
    pause
    exit /b 1
  )
)

echo Iniciando LicitaFlow...
start "" npm run launch
