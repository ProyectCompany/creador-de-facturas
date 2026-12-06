@echo off
title FacturaPro - Servidor Local
cd /d "%~dp0"
echo Iniciando FacturaPro en http://localhost:5180 ...
start "" http://localhost:5180
npm run dev -- --port 5180 --host
pause
