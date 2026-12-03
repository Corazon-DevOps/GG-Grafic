@echo off
setlocal
title GG-Grafic - Agente Windows
cd /d "%~dp0"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -File "%~dp0GG-Agent.ps1"
if errorlevel 1 echo Nao foi possivel iniciar. Consulte README.md antes de mudar permissoes.
pause
