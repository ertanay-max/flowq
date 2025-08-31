# FlowQ - Turkish Retail Analytics Platform

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+
- PostgreSQL 15

### Installation
```bash
# Clone repository
git clone [repository-url]
cd flowq

# Setup environment
cp .env.example .env
# Edit .env with your credentials

# Start services
docker-compose up -d

# Run migrations
cd backend
npm install
npx prisma migrate deploy
npx prisma db seed

# Start backend (port 3005)
PORT=3005 npm run start:dev

# Start frontend (port 3003)
cd ../frontend
npm install
PORT=3003 npm run dev
```

## Default Credentials

- Admin: admin@flowq.com / password
- Database: flowq_user / flowq_secure_password_123

## 📊 Features

- Real-time sales dashboard
- Inventory management
- Purchase tracking
- Turkish language support
- CSV data export
- External API integration

## 🏗 Architecture

- Backend: NestJS + Prisma + PostgreSQL
- Frontend: Next.js 14 + Tailwind CSS
- Cache: Redis
- API: RESTful + WebSocket

## 📝 Version
v1.0-stable-early - First stable release with 98,810+ records
