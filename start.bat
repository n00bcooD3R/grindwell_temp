@echo off
setlocal EnableExtensions EnableDelayedExpansion
title SCADA Industrial HMI Launcher

echo ========================================================
echo        STARTING INDUSTRIAL SCADA SYSTEM (PORTABLE)
echo ========================================================
echo.

set "APP_DIR=%~dp0"
set "BACKEND_DIR=%APP_DIR%backend"
set "FRONTEND_DIR=%APP_DIR%frontend"
set "VENV_DIR=%BACKEND_DIR%\.venv"
set "VENV_PY=%VENV_DIR%\Scripts\python.exe"
set "TARGET_URL=http://localhost:8000"

:: --------------------------------------------------------
:: [1/4] Verify Python Virtual Environment & Dependencies
:: --------------------------------------------------------
echo [1/4] Checking Python environment...

"%VENV_PY%" -c "import fastapi, uvicorn, snap7, openpyxl, pydantic, websockets" >nul 2>nul
if %ERRORLEVEL%==0 (
    echo       Using existing virtual environment.
    goto :check_frontend
)

echo       Virtual environment missing or needs setup for this PC.
call :find_python
if not defined PY_EXE (
    echo.
    echo [ERROR] Python 3.10+ was not found on this system.
    where winget >nul 2>nul
    if %ERRORLEVEL%==0 (
        echo Attempting to install Python 3.12 via winget...
        winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
        call :find_python
    )
)

if not defined PY_EXE (
    echo.
    echo Please install Python 3.10+ from https://www.python.org/downloads/
    echo Make sure to check "Add Python to PATH" during installation,
    echo then run start.bat again.
    echo.
    pause
    exit /b 1
)

echo       Found Python: %PY_EXE%
if exist "%VENV_DIR%" (
    echo       Refreshing virtual environment for this system...
    rmdir /s /q "%VENV_DIR%"
)

echo       Creating virtual environment in backend\.venv ...
%PY_EXE% -m venv "%VENV_DIR%"
if not exist "%VENV_PY%" (
    echo [ERROR] Failed to create Python virtual environment.
    pause
    exit /b 1
)

echo       Installing backend dependencies (first-time setup)...
"%VENV_PY%" -m pip install --upgrade pip >nul 2>nul
"%VENV_PY%" -m pip install -r "%BACKEND_DIR%\requirements.txt"
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install Python dependencies from requirements.txt.
    pause
    exit /b 1
)

:: --------------------------------------------------------
:: [2/4] Verify Frontend Build
:: --------------------------------------------------------
:check_frontend
echo [2/4] Checking Web UI bundle...

if exist "%FRONTEND_DIR%\dist\index.html" (
    echo       Frontend production bundle found.
    goto :start_servers
)

echo       Frontend dist not found. Checking for Node.js/npm to build it...
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] frontend\dist is missing and Node.js/npm is not installed.
    echo         Copy the built frontend\dist folder or install Node.js LTS.
    pause
    exit /b 1
)

pushd "%FRONTEND_DIR%"
if not exist "node_modules" (
    echo       Installing frontend packages...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        popd
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)
echo       Building frontend production bundle...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    popd
    echo [ERROR] Frontend build failed.
    pause
    exit /b 1
)
popd

:: --------------------------------------------------------
:: [3/4] Start SCADA Backend + Web App Server
:: --------------------------------------------------------
:start_servers
echo [3/4] Starting SCADA Server on %TARGET_URL% ...
start "SCADA Industrial HMI Server (Port 8000)" cmd /k "cd /d "%BACKEND_DIR%" && "%VENV_PY%" main.py"

:: --------------------------------------------------------
:: [4/4] Wait for Server & Open Browser
:: --------------------------------------------------------
echo [4/4] Waiting for SCADA server to become ready...
set /a TRIES=0
:wait_loop
"%VENV_PY%" -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/status', timeout=1)" >nul 2>nul
if %ERRORLEVEL%==0 goto :open_browser
set /a TRIES+=1
if %TRIES% GEQ 25 (
    echo       Server is taking longer than expected, opening browser anyway...
    goto :open_browser
)
ping 127.0.0.1 -n 2 >nul
goto :wait_loop

:open_browser
echo.
echo Launching Web Browser at %TARGET_URL% ...
start "" "%TARGET_URL%"

echo.
echo ========================================================
echo SCADA System started successfully!
echo Keep the SCADA Server terminal window open while using the app.
echo Close that terminal window when you want to stop the server.
echo ========================================================
timeout /t 5 >nul
exit /b 0

:: --------------------------------------------------------
:: Helper: Locate a working Python 3 executable
:: --------------------------------------------------------
:find_python
set "PY_EXE="

python -c "import sys; assert sys.version_info >= (3, 10)" >nul 2>nul
if %ERRORLEVEL%==0 (
    set "PY_EXE=python"
    exit /b 0
)

py -3 -c "import sys; assert sys.version_info >= (3, 10)" >nul 2>nul
if %ERRORLEVEL%==0 (
    set "PY_EXE=py -3"
    exit /b 0
)

for %%D in (
    "%LocalAppData%\Programs\Python\Python314\python.exe"
    "%LocalAppData%\Programs\Python\Python313\python.exe"
    "%LocalAppData%\Programs\Python\Python312\python.exe"
    "%LocalAppData%\Programs\Python\Python311\python.exe"
    "%LocalAppData%\Programs\Python\Python310\python.exe"
    "%ProgramFiles%\Python314\python.exe"
    "%ProgramFiles%\Python313\python.exe"
    "%ProgramFiles%\Python312\python.exe"
    "%ProgramFiles%\Python311\python.exe"
    "%ProgramFiles%\Python310\python.exe"
) do (
    if exist %%~sD (
        "%%~D" -c "import sys" >nul 2>nul
        if !ERRORLEVEL!==0 (
            set "PY_EXE="%%~D""
            exit /b 0
        )
    )
)
exit /b 0
