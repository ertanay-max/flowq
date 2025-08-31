@echo off
setlocal enabledelayedexpansion

echo 📊 FlowQ Status Check
echo ====================
echo.

REM Check if we're in the right directory
if not exist "docker-compose.yml" (
    echo ❌ Error: Please run this script from the FlowQ root directory
    pause
    exit /b 1
)

echo 🔍 Checking Docker services status...
docker-compose ps
echo.

echo 🌐 Service URLs:
echo    Frontend:  http://localhost:3000
echo    Backend:   http://localhost:3001
echo    Health:    http://localhost:3001/health
echo    API Docs:  http://localhost:3001/api-docs
echo.

echo 🔄 Sync System URLs:
echo    Dashboard: http://localhost:3000/en/dashboard ^(Sync button top-right^)
echo    Status:    http://localhost:3001/api/v1/sync/status
echo    Logs:      http://localhost:3001/api/v1/sync/logs
echo.

echo 🔍 Testing service connectivity...

REM Test Frontend
curl -f http://localhost:3000 >nul 2>&1
if !errorlevel! equ 0 (
    echo ✅ Frontend: ONLINE
) else (
    echo ❌ Frontend: OFFLINE
)

REM Test Backend Health
curl -f http://localhost:3001/health >nul 2>&1
if !errorlevel! equ 0 (
    echo ✅ Backend: ONLINE
) else (
    echo ❌ Backend: OFFLINE
)

REM Test Sync Status (requires authentication)
echo ⚡ Sync Status: ^(Requires login to check^)

echo.
echo 📝 Quick Actions:
echo    [1] Open Dashboard
echo    [2] View Logs
echo    [3] Restart Services
echo    [4] Exit
echo.

set /p choice="Enter choice (1-4): "

if "!choice!" equ "1" (
    echo 🌐 Opening dashboard...
    start http://localhost:3000/en/dashboard
) else if "!choice!" equ "2" (
    echo 📋 Viewing logs...
    docker-compose logs -f
) else if "!choice!" equ "3" (
    echo 🔄 Restarting services...
    docker-compose restart
    echo ✅ Services restarted
    pause
) else (
    echo 👋 Goodbye!
)

endlocal