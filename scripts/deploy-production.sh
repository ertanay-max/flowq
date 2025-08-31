#!/bin/bash

# FlowQ Production Deployment Script
# This script handles the complete production deployment process

set -e

echo "🚀 FlowQ Production Deployment"
echo "==============================="

# Configuration
COMPOSE_FILE="docker-compose.prod.yml"
BACKUP_DIR="./backups"
LOGS_DIR="./logs"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check requirements
check_requirements() {
    log_info "Checking requirements..."
    
    # Check if Docker is installed and running
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        log_error "Docker daemon is not running"
        exit 1
    fi
    
    # Check if docker-compose is installed
    if ! command -v docker-compose &> /dev/null; then
        log_error "docker-compose is not installed"
        exit 1
    fi
    
    # Check if production environment file exists
    if [[ ! -f .env.production ]]; then
        log_warning "Production environment file not found"
        log_info "Please copy .env.production.template to .env.production and fill in the values"
        exit 1
    fi
    
    log_success "All requirements satisfied"
}

# Create necessary directories
create_directories() {
    log_info "Creating necessary directories..."
    mkdir -p "$BACKUP_DIR" "$LOGS_DIR"
    log_success "Directories created"
}

# Backup current data
backup_data() {
    log_info "Creating backup..."
    
    local timestamp=$(date +%Y%m%d-%H%M%S)
    local backup_file="$BACKUP_DIR/flowq-backup-$timestamp.sql"
    
    if docker-compose -f "$COMPOSE_FILE" exec -T postgres pg_dump -U flowq_user flowq > "$backup_file" 2>/dev/null; then
        log_success "Database backup created: $backup_file"
    else
        log_warning "Database backup failed (service might not be running)"
    fi
}

# Pull latest images
pull_images() {
    log_info "Pulling latest Docker images..."
    docker-compose -f "$COMPOSE_FILE" pull
    log_success "Images pulled successfully"
}

# Run database migrations
run_migrations() {
    log_info "Running database migrations..."
    
    # Start only postgres and redis first
    docker-compose -f "$COMPOSE_FILE" up -d postgres redis
    
    # Wait for postgres to be ready
    log_info "Waiting for database to be ready..."
    sleep 10
    
    # Run migrations
    docker-compose -f "$COMPOSE_FILE" run --rm backend npx prisma migrate deploy
    
    log_success "Database migrations completed"
}

# Start services
start_services() {
    log_info "Starting production services..."
    
    # Start all services
    docker-compose -f "$COMPOSE_FILE" up -d
    
    log_success "Services started"
}

# Health checks
health_checks() {
    log_info "Performing health checks..."
    
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        log_info "Health check attempt $attempt/$max_attempts..."
        
        # Check backend health
        if curl -f http://localhost:3001/health > /dev/null 2>&1; then
            log_success "Backend health check passed"
            
            # Check frontend
            if curl -f http://localhost:3000/api/health > /dev/null 2>&1; then
                log_success "Frontend health check passed"
                log_success "All health checks passed!"
                return 0
            fi
        fi
        
        sleep 10
        ((attempt++))
    done
    
    log_error "Health checks failed after $max_attempts attempts"
    return 1
}

# Show status
show_status() {
    log_info "Current service status:"
    docker-compose -f "$COMPOSE_FILE" ps
    
    echo ""
    log_info "Service URLs:"
    echo "🌐 Frontend:  http://localhost:3000"
    echo "🔧 Backend:   http://localhost:3001"
    echo "📊 Health:    http://localhost:3001/health"
    echo "📋 API Docs:  http://localhost:3001/api-docs"
    
    echo ""
    log_info "🔄 Sync System URLs:"
    echo "📊 Dashboard: http://localhost:3000/en/dashboard (Sync button)"
    echo "⚡ Status:    http://localhost:3001/api/v1/sync/status"
    echo "📋 Logs:      http://localhost:3001/api/v1/sync/logs"
    echo "🔄 Manual:    POST http://localhost:3001/api/v1/sync/external"
    
    echo ""
    log_info "Logs location: $LOGS_DIR"
    log_info "Backups location: $BACKUP_DIR"
}

# Rollback function
rollback() {
    log_warning "Rolling back deployment..."
    
    # Stop current services
    docker-compose -f "$COMPOSE_FILE" down
    
    # Restore from backup if needed
    local latest_backup=$(ls -t "$BACKUP_DIR"/flowq-backup-*.sql 2>/dev/null | head -n1)
    if [[ -n "$latest_backup" ]]; then
        log_info "Restoring from backup: $latest_backup"
        docker-compose -f "$COMPOSE_FILE" up -d postgres
        sleep 10
        docker-compose -f "$COMPOSE_FILE" exec -T postgres psql -U flowq_user -d flowq < "$latest_backup"
    fi
    
    log_warning "Rollback completed"
}

# Main deployment process
main() {
    echo "Starting deployment process..."
    echo ""
    
    # Trap to handle errors
    trap 'log_error "Deployment failed!"; rollback; exit 1' ERR
    
    check_requirements
    create_directories
    backup_data
    pull_images
    run_migrations
    start_services
    
    if health_checks; then
        show_status
        log_success "🎉 Production deployment completed successfully!"
    else
        log_error "Health checks failed"
        rollback
        exit 1
    fi
}

# Check if script is run directly
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    # Parse command line arguments
    case "${1:-}" in
        --help|-h)
            echo "FlowQ Production Deployment Script"
            echo ""
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --help, -h          Show this help message"
            echo "  --rollback          Rollback to previous version"
            echo "  --logs              Show service logs"
            echo "  --status            Show service status"
            echo "  --stop              Stop all services"
            echo ""
            exit 0
            ;;
        --rollback)
            log_warning "Manual rollback initiated"
            rollback
            ;;
        --logs)
            docker-compose -f "$COMPOSE_FILE" logs -f
            ;;
        --status)
            show_status
            ;;
        --stop)
            log_info "Stopping all services..."
            docker-compose -f "$COMPOSE_FILE" down
            log_success "All services stopped"
            ;;
        "")
            main
            ;;
        *)
            log_error "Unknown option: $1"
            log_info "Use --help for usage information"
            exit 1
            ;;
    esac
fi