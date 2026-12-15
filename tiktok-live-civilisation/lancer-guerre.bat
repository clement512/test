@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Live TikTok - guerre
if not exist node_modules (
  echo Installation des modules, patiente...
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo Erreur pendant l installation. Verifie que Node.js est installe.
    pause
    exit /b 1
  )
)
echo Lancement du jeu (guerre)... Laisse cette fenetre ouverte pendant le live.
call npm.cmd run guerre
echo.
echo Le jeu s est arrete.
pause
