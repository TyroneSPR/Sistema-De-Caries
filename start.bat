@echo off
title Dental CDSS Launcher
echo =====================================================================
echo Iniciando Servidores de Dental CDSS (Backend FastAPI + Frontend React)
echo =====================================================================

set ROOT_DIR=%~dp0

:: Iniciar el Backend en una ventana separada
echo [1/2] Iniciando Backend en puerto 8000...
start "Dental CDSS - Backend (FastAPI)" cmd /k "cd /d %ROOT_DIR%backend && .\venv_dental\Scripts\activate.bat && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

:: Esperar 2 segundos para dar tiempo de inicializacion
timeout /t 2 /nobreak >nul

:: Iniciar el Frontend en la ventana actual
echo [2/2] Iniciando Frontend React (Vite)...
cd /d %ROOT_DIR%frontend
npm run dev
