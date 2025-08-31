# FlowQ Sync System Documentation

## 🔄 Overview

FlowQ uses a comprehensive sync system to integrate with external Turkish business systems, providing real-time data synchronization while maintaining system reliability through a database-first architecture.

## 🏗️ Architecture

### Database-First Pattern
- **Frontend Queries**: Always hit PostgreSQL database
- **External API**: Used only for sync operations
- **Resilience**: System remains functional even when external API is down
- **Performance**: Fast response times through local database queries

### Automated Scheduling
- **Frequency**: Every 5 minutes via cron job
- **Implementation**: `@Cron('*/5 * * * *')` in sync.service.ts
- **Execution**: Runs automatically in background
- **Monitoring**: Real-time status available via API

## 🔌 External API Integration

### Endpoints
- **Sales**: `http://10.12.15.4:8098/api/satis-alis-envanter/get-satislar?beginDate=07.01.2021`
- **Purchases**: `http://10.12.15.4:8098/api/satis-alis-envanter/get-alislar?beginDate=07.01.2021`

### Authentication
```typescript
{
  auth: {
    username: 'apiuser_local',
    password: 'x6TZluUgNl3zlMyt'
  },
  timeout: 120000 // 2 minutes
}
```

## 📊 Database Schema

### Sales Table
```sql
CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  sale_number TEXT UNIQUE NOT NULL,
  external_id TEXT UNIQUE, -- For tracking external records
  customer_name TEXT NOT NULL,
  sale_date TIMESTAMP NOT NULL,
  total_amount DECIMAL NOT NULL,
  status TEXT NOT NULL,
  synced_at TIMESTAMP, -- Last sync timestamp
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Purchases Table
```sql
CREATE TABLE purchases (
  id TEXT PRIMARY KEY,
  purchase_number TEXT UNIQUE NOT NULL,
  external_id TEXT UNIQUE, -- For tracking external records
  supplier_name TEXT NOT NULL,
  purchase_date TIMESTAMP NOT NULL,
  total_amount DECIMAL NOT NULL,
  status TEXT NOT NULL,
  synced_at TIMESTAMP, -- Last sync timestamp
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### SyncLog Table
```sql
CREATE TABLE sync_logs (
  id TEXT PRIMARY KEY,
  sync_type TEXT NOT NULL, -- 'sales', 'purchases', 'inventory'
  records_created INTEGER DEFAULT 0,
  records_updated INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  status TEXT NOT NULL, -- 'running', 'completed', 'failed', 'completed_with_errors'
  error TEXT,
  started_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  last_sync_date TIMESTAMP, -- For differential sync
  created_at TIMESTAMP DEFAULT NOW()
);
```

## 🔧 API Endpoints

### Sync Management
```bash
# Trigger external sync (manual)
POST /api/v1/sync/external
Headers: Authorization: Bearer <token>
Response: { success: boolean, itemsProcessed: number, duration: number }

# Check sync status
GET /api/v1/sync/status
Headers: Authorization: Bearer <token>
Response: {
  isRunning: boolean,
  lastSync: string | null,
  progress: number,
  itemsProcessed: number,
  totalItems: number,
  error: string | null
}

# Get sync operation logs
GET /api/v1/sync/logs
Headers: Authorization: Bearer <token>
Response: Array<SyncLog>

# Get last sync timestamp
GET /api/v1/sync/last-sync
Headers: Authorization: Bearer <token>
Response: { lastSync: string | null }
```

### Data Access (Database-First)
```bash
# Get sales data (from database)
GET /api/v1/sales?page=1&limit=50
Headers: Authorization: Bearer <token>

# Get purchases data (from database)
GET /api/v1/purchases?page=1&limit=50
Headers: Authorization: Bearer <token>
```

## 🛠️ Implementation Details

### Sync Service (sync.service.ts)
```typescript
@Injectable()
export class SyncService {
  @Cron('*/5 * * * *')
  async handleScheduledSync() {
    this.logger.log('🕐 Starting scheduled sync (every 5 minutes)');
    try {
      await this.syncAllExternalData();
    } catch (error) {
      this.logger.error('❌ Scheduled sync failed:', error.message);
    }
  }

  async syncAllExternalData(): Promise<SyncResult> {
    // Sync sales and purchases from external API
    // Update database with new/changed records
    // Log all operations in sync_logs table
  }
}
```

### Frontend Sync Status Component
```typescript
// Real-time sync status display
const SyncButton = ({ locale }) => {
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  
  const handleSync = async () => {
    await syncService.triggerExternalSync();
    // Poll for status updates
    syncService.pollSyncStatus(onProgress, onComplete, onError);
  };
};
```

## 📈 Data Flow

### 1. Scheduled Sync Process
```
Cron Job (5min) → SyncService.handleScheduledSync()
                ↓
              External API Request (Sales + Purchases)
                ↓
              Transform & Validate Data
                ↓
              Upsert to PostgreSQL (by externalId)
                ↓
              Log Operation to sync_logs
                ↓
              Update sync status
```

### 2. Frontend Data Access
```
Frontend Request → Backend Service (sales/purchases)
                 ↓
               PostgreSQL Query (database-first)
                 ↓
               Return Cached Data
```

### 3. Manual Sync Trigger
```
Admin Clicks Sync → POST /api/v1/sync/external
                  ↓
                Trigger syncAllExternalData()
                  ↓
                Real-time Status Updates
                  ↓
                Frontend Progress Display
```

## 🚨 Error Handling

### Resilience Strategies
1. **Timeout Handling**: 2-minute timeout for external API calls
2. **Retry Logic**: Multiple attempts with exponential backoff
3. **Graceful Degradation**: Continue operation when external API fails
4. **Detailed Logging**: All errors logged with context

### Error Scenarios
```typescript
// External API unavailable
if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
  this.logger.error('External API unavailable, using cached data');
  // System continues with database data
}

// Data validation errors
try {
  await this.validateSalesData(item);
} catch (validationError) {
  this.logger.error('Data validation failed', { item, error });
  // Log failed record, continue processing others
}
```

## 📊 Monitoring

### Sync Status Tracking
- **Real-time Status**: Available via `/api/v1/sync/status`
- **Progress Tracking**: Percentage complete, items processed
- **Error Reporting**: Detailed error messages and counts
- **Historical Logs**: All sync operations stored in database

### Key Metrics
```typescript
interface SyncMetrics {
  totalSyncOperations: number;
  successRate: number;
  averageDuration: number;
  recordsProcessed: number;
  errorRate: number;
  lastSuccessfulSync: Date;
}
```

### Logging Examples
```log
2025-08-31 09:15:04 [INFO] 🕐 Starting scheduled sync (every 5 minutes)
2025-08-31 09:15:05 [INFO] 📊 Starting sales data sync...
2025-08-31 09:15:12 [INFO] ✅ Sales sync completed: +245 created, ~12 updated
2025-08-31 09:15:13 [INFO] 📦 Starting purchases data sync...
2025-08-31 09:15:18 [INFO] ✅ Purchases sync completed: +89 created, ~5 updated
2025-08-31 09:15:19 [INFO] ✅ Sync completed successfully. Processed 351 items in 15.2s
```

## 🔧 Configuration

### Environment Variables
```env
# External API Configuration
API_BASE_URL=http://10.12.15.4:8098
API_USERNAME=apiuser_local
API_PASSWORD=x6TZluUgNl3zlMyt

# Database Configuration
DATABASE_URL=postgresql://flowq_user:password@localhost:5432/flowq

# Sync Settings
SYNC_INTERVAL_MINUTES=5
SYNC_TIMEOUT_MS=120000
SYNC_BATCH_SIZE=100
```

### Module Configuration
```typescript
@Module({
  imports: [
    ScheduleModule.forRoot(), // Enable cron jobs
    PrismaModule,            // Database access
    DiscoveryModule          // Inventory integration
  ],
  controllers: [SyncController],
  providers: [SyncService],
  exports: [SyncService],
})
export class SyncModule {}
```

## 🧪 Testing

### Manual Sync Testing
```bash
# Trigger manual sync
curl -X POST http://localhost:3001/api/v1/sync/external \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Check status
curl http://localhost:3001/api/v1/sync/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# View logs
curl http://localhost:3001/api/v1/sync/logs \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Database Verification
```sql
-- Check sync operations
SELECT sync_type, status, records_created, records_updated, started_at 
FROM sync_logs 
ORDER BY started_at DESC 
LIMIT 10;

-- Check data counts
SELECT 
  (SELECT COUNT(*) FROM sales) as sales_count,
  (SELECT COUNT(*) FROM purchases) as purchases_count,
  (SELECT COUNT(*) FROM inventory) as inventory_count;
```

## 🔄 Maintenance

### Regular Tasks
1. **Monitor sync logs** for any recurring errors
2. **Check database growth** and plan for scaling
3. **Verify external API connectivity** regularly
4. **Review sync performance** and optimize if needed

### Troubleshooting
```bash
# Check sync service health
docker logs flowq-backend | grep -i sync

# Verify cron job execution
docker exec flowq-backend cat /proc/*/stat | grep nest

# Test external API connectivity
curl -u apiuser_local:x6TZluUgNl3zlMyt \
  http://10.12.15.4:8098/api/satis-alis-envanter/get-satislar?beginDate=07.01.2021
```

## 📞 Support

For sync system issues:
1. Check sync status: `GET /api/v1/sync/status`
2. Review sync logs: `GET /api/v1/sync/logs`
3. Verify external API connectivity
4. Check database connection and schema
5. Review backend logs for detailed error information