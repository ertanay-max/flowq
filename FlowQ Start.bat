@echo off
setlocal enabledelayedexpansion

echo 🚀 FlowQ Development Setup
echo ==========================
echo.

REM Check if we're in the right directory
if not exist "docker-compose.yml" (
    echo ❌ Error: Please run this script from the FlowQ root directory
    echo    Make sure docker-compose.yml file exists in current directory
    pause
    exit /b 1
)

REM Check if .env exists
if not exist ".env" (
    echo 📋 Creating .env from template...
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo ✅ .env created. Please review and update the values if needed.
    ) else (
        echo ⚠️  .env.example not found, please create .env manually
    )
    echo.
)

REM Stop any existing containers
echo 🛑 Stopping existing containers...
docker-compose down -v 2>nul || echo    No containers to stop

REM Clean up Docker
echo 🧹 Cleaning Docker system...
docker system prune -f

REM Build and start services
echo 🏗️ Building and starting services...
docker-compose up --build -d

REM Wait for services to be ready
echo ⏳ Waiting for services to be ready...
timeout /t 30 /nobreak >nul

REM Check service health
echo 🔍 Checking service health...
echo.

REM Check PostgreSQL
docker exec flowq-postgres pg_isready -U flowq_user -d flowq >nul 2>&1
if !errorlevel! equ 0 (
    echo ✅ PostgreSQL is ready
) else (
    echo ❌ PostgreSQL is not ready
    goto :error
)

REM Check Redis
docker exec flowq-redis redis-cli ping >nul 2>&1
if !errorlevel! equ 0 (
    echo ✅ Redis is ready
) else (
    echo ❌ Redis is not ready
    goto :error
)

REM Check Backend
curl -f http://localhost:3001/health >nul 2>&1
if !errorlevel! equ 0 (
    echo ✅ Backend is ready
) else (
    echo ⚠️ Backend health check failed ^(this might be normal if health endpoint is not implemented yet^)
)

REM Check Frontend
curl -f http://localhost:3000 >nul 2>&1
if !errorlevel! equ 0 (
    echo ✅ Frontend is ready
) else (
    echo ⚠️ Frontend is not ready yet
)

echo.
echo 🎉 FlowQ Development Environment Setup Complete!
echo.
echo 📊 Services:
echo    Frontend:  http://localhost:3000
echo    Backend:   http://localhost:3001
echo    API Docs:  http://localhost:3001/api-docs
echo    Health:    http://localhost:3001/health
echo    Database:  localhost:5432
echo    Redis:     localhost:6379
echo.
echo 🔄 Sync System:
echo    Dashboard: http://localhost:3000/en/dashboard ^(Sync button top-right^)
echo    Status:    http://localhost:3001/api/v1/sync/status
echo    Logs:      http://localhost:3001/api/v1/sync/logs
echo.
echo 📝 Useful commands:
echo    docker-compose logs -f           # View all logs
echo    docker-compose logs backend      # View backend logs ^(sync system^)
echo    docker-compose restart           # Restart services
echo    docker-compose down -v           # Stop and remove all data
echo.
echo 🔑 Default credentials:
echo    Email:    admin@flowq.com
echo    Password: password
echo.
echo 🌐 Opening dashboard in browser...
timeout /t 3 /nobreak >nul
start http://localhost:3000/en/dashboard
echo.
echo ✅ FlowQ is now running! Press any key to view logs...
pause >nul
docker-compose logs -f

goto :end

:error
echo.
echo ❌ Setup failed! Check the errors above.
echo    Try running: docker-compose logs
pause
exit /b 1

:end
endlocal