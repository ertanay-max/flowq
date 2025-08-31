@echo off
setlocal enabledelayedexpansion

echo 🛑 FlowQ Stop Script
echo ===================
echo.

REM Check if we're in the right directory
if not exist "docker-compose.yml" (
    echo ❌ Error: Please run this script from the FlowQ root directory
    echo    Make sure docker-compose.yml file exists in current directory
    pause
    exit /b 1
)

echo 🔍 Checking current service status...
docker-compose ps

echo.
echo 🛑 Stopping FlowQ services...
docker-compose down

echo.
echo 🧹 Optional: Clean up Docker resources? ^(y/N^)
set /p cleanup="Enter choice: "

if /i "!cleanup!" equ "y" (
    echo 🧹 Cleaning up Docker system...
    docker system prune -f
    docker volume prune -f
    echo ✅ Docker cleanup completed
) else (
    echo ℹ️  Docker cleanup skipped
)

echo.
echo ✅ FlowQ services stopped successfully!
echo.
echo 📝 To start again, run: FlowQ Start.bat
echo 📝 To view logs of stopped containers: docker-compose logs
echo.
pause