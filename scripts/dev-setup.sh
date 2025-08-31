#!/bin/bash
set -e

echo "🚀 FlowQ Development Setup"
echo "=========================="

# Check if we're in the right directory
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ Error: Please run this script from the FlowQ root directory (~/Desktop/flowq)"
    exit 1
fi

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "📋 Creating .env from template..."
    cp .env.example .env
    echo "✅ .env created. Please review and update the values if needed."
fi

# Stop any existing containers
echo "🛑 Stopping existing containers..."
docker-compose down -v || true

# Clean up Docker
echo "🧹 Cleaning Docker system..."
docker system prune -f

# Build and start services
echo "🏗️ Building and starting services..."
docker-compose up --build -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 30

# Check service health
echo "🔍 Checking service health..."

# Check PostgreSQL
if docker exec flowq-postgres pg_isready -U flowq_user -d flowq > /dev/null 2>&1; then
    echo "✅ PostgreSQL is ready"
else
    echo "❌ PostgreSQL is not ready"
    exit 1
fi

# Check Redis
if docker exec flowq-redis redis-cli ping > /dev/null 2>&1; then
    echo "✅ Redis is ready"
else
    echo "❌ Redis is not ready"
    exit 1
fi

# Check Backend
if curl -f http://localhost:3001/health > /dev/null 2>&1; then
    echo "✅ Backend is ready"
else
    echo "⚠️ Backend health check failed (this might be normal if health endpoint is not implemented yet)"
fi

# Check Frontend
if curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ Frontend is ready"
else
    echo "⚠️ Frontend is not ready yet"
fi

echo ""
echo "🎉 FlowQ Development Environment Setup Complete!"
echo ""
echo "📊 Services:"
echo "   Frontend:  http://localhost:3000"
echo "   Backend:   http://localhost:3001"  
echo "   API Docs:  http://localhost:3001/api-docs"
echo "   Health:    http://localhost:3001/health"
echo "   Database:  localhost:5432"
echo "   Redis:     localhost:6379"
echo ""
echo "🔄 Sync System:"
echo "   Dashboard: http://localhost:3000/en/dashboard (Sync button top-right)"
echo "   Status:    http://localhost:3001/api/v1/sync/status"
echo "   Logs:      http://localhost:3001/api/v1/sync/logs"
echo ""
echo "📝 Useful commands:"
echo "   docker-compose logs -f           # View all logs"
echo "   docker-compose logs backend      # View backend logs (sync system)"
echo "   docker-compose restart           # Restart services"
echo "   docker-compose down -v           # Stop and remove all data"
echo ""
echo "🔑 Default credentials:"
echo "   Email:    admin@flowq.com"
echo "   Password: password"
echo ""