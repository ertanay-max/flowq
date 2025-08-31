# FlowQ Production Deployment Guide

## 📋 Prerequisites

### System Requirements
- **OS**: Linux (Ubuntu 20.04+ recommended)
- **RAM**: Minimum 4GB, Recommended 8GB+
- **Storage**: Minimum 20GB SSD
- **CPU**: 2+ cores recommended

### Software Requirements
- Docker 20.10+
- Docker Compose 2.0+
- Git
- curl
- openssl

### Network Requirements
- Port 80 (HTTP)
- Port 443 (HTTPS)
- Port 3000 (Frontend - can be internal)
- Port 3001 (Backend - can be internal)
- Port 5432 (PostgreSQL - internal only)
- Port 6379 (Redis - internal only)

## 🚀 Deployment Steps

### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Reboot or logout/login to apply docker group changes
```

### 2. Clone Repository

```bash
git clone <your-repository-url> flowq
cd flowq
```

### 3. Environment Configuration

```bash
# Copy environment template
cp .env.production.template .env.production

# Generate secure secrets
./scripts/generate-secrets.sh

# Edit environment file with your values
nano .env.production
```

#### Required Environment Variables

```env
# Database (Use strong passwords!)
POSTGRES_PASSWORD=your-secure-db-password-64-chars-minimum
JWT_SECRET=your-secure-jwt-secret-64-chars-minimum
DATABASE_URL=postgresql://flowq_user:your-password@localhost:5432/flowq

# URLs
FRONTEND_URL=https://your-domain.com
NEXT_PUBLIC_API_URL=https://api.your-domain.com

# External Turkish Business System API
API_BASE_URL=http://10.12.15.4:8098
API_USERNAME=apiuser_local
API_PASSWORD=x6TZluUgNl3zlMyt

# Rate Limiting
RATE_LIMIT_WINDOW=60
RATE_LIMIT_MAX=100

# Redis (optional for production)
REDIS_URL=redis://localhost:6379
```

### 4. SSL Certificate Setup

```bash
# Using Let's Encrypt (recommended)
sudo apt install certbot

# Generate certificates
sudo certbot certonly --standalone -d your-domain.com -d api.your-domain.com

# Or use your own certificates
# Copy to: /etc/ssl/certs/domain.crt
#         /etc/ssl/private/domain.key
```

### 5. Deploy Application

```bash
# Make scripts executable
chmod +x scripts/*.sh

# Run deployment
./scripts/deploy-production.sh
```

### 6. Verify Deployment

```bash
# Check service status
./scripts/deploy-production.sh --status

# Check health endpoints
curl https://api.your-domain.com/health
curl https://your-domain.com/api/health

# View logs
./scripts/deploy-production.sh --logs
```

## 🔧 Configuration Details

### Docker Compose Production

The production setup uses `docker-compose.prod.yml` with:
- Resource limits and reservations
- Health checks for all services
- Proper networking
- Volume management
- Restart policies

### Database Configuration

- PostgreSQL 15 with optimized settings
- Automated backups
- Connection pooling
- Performance tuning

### Redis Configuration

- Memory limits: 256MB
- LRU eviction policy
- Persistence enabled
- Health checks

### Security Features

- JWT authentication with secure secrets
- Rate limiting (100 req/min default)
- Security headers (Helmet.js)
- CORS configuration
- Input validation
- SQL injection protection

## 📊 Monitoring & Logging

### Health Endpoints

- `GET /health` - Basic health check
- `GET /health/live` - Liveness probe  
- `GET /health/ready` - Readiness probe
- `GET /health/detailed` - Detailed system status

### Sync System Monitoring

- `GET /api/v1/sync/status` - Real-time sync status
- `GET /api/v1/sync/logs` - Sync operation history
- `GET /api/v1/sync/last-sync` - Last successful sync timestamp
- `POST /api/v1/sync/external` - Manual sync trigger (admin only)

### Logging

- Structured JSON logs
- Log rotation (daily, 14 days retention)
- Log levels: error, warn, info, debug
- Request/response logging
- Business event logging

### Metrics

- Response time tracking
- Error rate monitoring
- Business metrics
- System resource usage

## 🧪 Load Testing

```bash
# Install k6
sudo apt-key adv --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update && sudo apt-get install k6

# Run load tests
cd load-tests
./run-tests.sh
```

### Performance Targets

- Response time: < 200ms (95th percentile)
- Error rate: < 0.1%
- Concurrent users: 1000+
- Memory usage: < 1GB total

## 🔄 Maintenance

### Regular Tasks

```bash
# Update application
git pull
./scripts/deploy-production.sh

# Backup database
docker-compose -f docker-compose.prod.yml exec postgres pg_dump -U flowq_user flowq > backup.sql

# View logs
docker-compose -f docker-compose.prod.yml logs -f

# Restart services
docker-compose -f docker-compose.prod.yml restart

# Clean up old images
docker system prune -f
```

### Database Maintenance

```bash
# Connect to database
docker-compose -f docker-compose.prod.yml exec postgres psql -U flowq_user flowq

# Run migrations
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

# Reset database (DANGER!)
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate reset
```

## 🆘 Troubleshooting

### Common Issues

#### Service Won't Start
```bash
# Check logs
docker-compose -f docker-compose.prod.yml logs service-name

# Check system resources
docker stats
df -h
free -m
```

#### Database Connection Issues
```bash
# Test database connection
docker-compose -f docker-compose.prod.yml exec postgres psql -U flowq_user flowq

# Check environment variables
docker-compose -f docker-compose.prod.yml config

# Verify sync system database tables
docker-compose -f docker-compose.prod.yml exec postgres psql -U flowq_user flowq -c "SELECT COUNT(*) FROM sales; SELECT COUNT(*) FROM purchases; SELECT COUNT(*) FROM sync_logs;"
```

#### Sync System Issues
```bash
# Check sync status
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" https://api.your-domain.com/api/v1/sync/status

# View sync logs
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" https://api.your-domain.com/api/v1/sync/logs

# Manual sync trigger
curl -X POST -H "Authorization: Bearer YOUR_JWT_TOKEN" https://api.your-domain.com/api/v1/sync/external

# Check sync service logs
docker-compose -f docker-compose.prod.yml logs backend | grep -i sync
```

#### High Memory Usage
```bash
# Check container resources
docker stats

# Restart services
docker-compose -f docker-compose.prod.yml restart
```

#### SSL Certificate Issues
```bash
# Renew Let's Encrypt certificate
sudo certbot renew

# Test certificate
openssl x509 -in /etc/ssl/certs/domain.crt -text -noout
```

### Emergency Procedures

#### Rollback Deployment
```bash
./scripts/deploy-production.sh --rollback
```

#### Stop All Services
```bash
./scripts/deploy-production.sh --stop
```

#### Restore Database Backup
```bash
# Stop services
docker-compose -f docker-compose.prod.yml down

# Start only database
docker-compose -f docker-compose.prod.yml up -d postgres

# Restore backup
docker-compose -f docker-compose.prod.yml exec -T postgres psql -U flowq_user flowq < backup.sql

# Start all services
docker-compose -f docker-compose.prod.yml up -d
```

## 📈 Scaling

### Horizontal Scaling

For high-traffic scenarios:

1. **Load Balancer**: Use nginx or AWS ALB
2. **Multiple Instances**: Scale backend/frontend containers
3. **Database**: Consider read replicas
4. **Caching**: Redis cluster or external cache

### Vertical Scaling

Increase resources in `docker-compose.prod.yml`:

```yaml
deploy:
  resources:
    limits:
      memory: 2G
      cpus: '2.0'
```

## 🔒 Security Best Practices

1. **Regular Updates**: Keep all components updated
2. **Secret Management**: Use secure secret storage
3. **Network Security**: Firewall configuration
4. **Access Control**: Limited SSH access
5. **Monitoring**: Set up alerts for suspicious activity
6. **Backups**: Regular automated backups
7. **SSL/TLS**: Keep certificates updated

## 📞 Support

For issues and support:
1. Check logs first: `./scripts/deploy-production.sh --logs`
2. Review health status: `./scripts/deploy-production.sh --status`
3. Check this documentation
4. Create GitHub issue with logs and error details