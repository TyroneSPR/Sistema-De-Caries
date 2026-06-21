@echo off
title Subir Dental CDSS a GitHub/GitLab
echo =====================================================================
echo       Herramienta de Automatizacion para Git - Dental CDSS
echo =====================================================================
echo.

:: Verificar si git esta instalado
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Git no esta instalado o no se encuentra en el PATH.
    echo Por favor, instala Git desde: https://git-scm.com/
    pause
    exit /b
)

:: Verificar si ya existe un repositorio de git
if not exist .git (
    echo [1/4] Inicializando repositorio Git local...
    git init
    git branch -M main
) else (
    echo [1/4] Repositorio Git ya inicializado.
)

:: Añadir todos los archivos
echo [2/4] Agregando archivos al area de preparacion (Staging)...
git add .

:: Mostrar estado actual
echo.
echo Archivos listos para confirmar (excluyendo lo indicado en .gitignore):
echo.
git status -s
echo.

:: Confirmacion del commit
set /p commit_msg="Introduce el mensaje de commit [por defecto: 'Primer commit - Dental CDSS']: "
if "%commit_msg%"=="" (
    set commit_msg="Primer commit - Dental CDSS"
)

echo.
echo [3/4] Creando confirmacion (commit)...
git commit -m "%commit_msg%"

:: Preguntar por la URL del repositorio remoto
echo.
git remote get-url origin >nul 2>nul
if %errorlevel% neq 0 (
    echo No tienes un repositorio remoto configurado.
    set /p remote_url="Introduce la URL de tu repositorio de Git (ej: https://github.com/usuario/proyecto.git): "
    if not "%remote_url%"=="" (
        git remote add origin %remote_url%
    )
) else (
    echo Repositorio remoto ya configurado:
    git remote -v
    echo.
    set /p change_remote="Deseas cambiar la URL del repositorio remoto? (s/n): "
    if /I "%change_remote%"=="s" (
        set /p remote_url="Introduce la nueva URL del repositorio remoto: "
        if not "%remote_url%"=="" (
            git remote remove origin
            git remote add origin %remote_url%
        )
    )
)

:: Subir cambios
echo.
echo [4/4] Subiendo cambios a la rama principal (main)...
git push -u origin main

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Hubo un problema al subir los cambios a Git.
    echo Asegurate de tener permisos en el repositorio remoto y de haber introducido la URL correcta.
) else (
    echo.
    echo =====================================================================
    echo    Exito! El codigo se ha subido correctamente a tu repositorio.
    echo =====================================================================
)

pause
