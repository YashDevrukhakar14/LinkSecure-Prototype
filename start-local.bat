@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo         Starting LinkSecure locally
echo ============================================

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or is not on PATH.
  echo Install Node.js 22 LTS and run this file again.
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [ERROR] npm is not installed or is not on PATH.
  pause
  exit /b 1
)

if not exist "client\node_modules" (
  echo Installing frontend dependencies...
  call npm --prefix client install --no-audit --no-fund
  if errorlevel 1 goto install_failed
)

if not exist "server\node_modules" (
  echo Installing backend dependencies...
  call npm --prefix server install --no-audit --no-fund
  if errorlevel 1 goto install_failed
)

echo Building the backend...
call npm --prefix server run build
if errorlevel 1 (
  echo [ERROR] Backend build failed.
  pause
  exit /b 1
)

echo Starting the backend with temporary local MongoDB...
start "LinkSecure Backend" /D "%~dp0server" cmd /k "npm run dev:local"

echo Starting the frontend...
start "LinkSecure Frontend" /D "%~dp0client" cmd /k "npm run dev"

echo Waiting for backend health endpoint...
set "SERVER_READY="
for /L %%I in (1,1,30) do (
  curl.exe -s --fail http://127.0.0.1:5000/api/health >nul 2>&1
  if not errorlevel 1 (
    set "SERVER_READY=1"
    goto backend_ready
  )
  timeout /t 1 /nobreak >nul
)

:backend_ready
if not defined SERVER_READY (
  echo [WARNING] Backend health check did not respond within 30 seconds.
  echo Check the LinkSecure Backend terminal window for startup errors.
) else (
  echo Backend is ready.
)

timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:8080/"

echo.
echo LinkSecure is being launched at:
echo   http://127.0.0.1:8080/
echo.
echo Keep the backend and frontend terminal windows open.
echo Close this launcher when finished.
pause
exit /b 0

:install_failed
echo [ERROR] Dependency installation failed.
pause
exit /b 1
