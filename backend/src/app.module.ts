import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { AuthModule } from './modules/auth/auth.module';
import { SyncModule } from './modules/sync/sync.module';
import { SalesModule } from './modules/sales/sales.module';
import { PurchasesModule } from './modules/purchases/purchases.module';
import { ReportsModule } from './modules/reports/reports.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { ExternalModule } from './modules/external/external.module';
import { RawModule } from './modules/raw/raw.module';
import { HealthModule } from './health/health.module';
import { LoggerModule } from './logger/logger.module';
// import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{
      ttl: (parseInt(process.env.RATE_LIMIT_WINDOW) || 60) * 1000,
      limit: parseInt(process.env.RATE_LIMIT_MAX) || 100,
    }]),
    // RedisModule,
    LoggerModule,
    HealthModule,
    AuthModule,
    DiscoveryModule,
    InventoryModule,
    SyncModule,
    SalesModule,
    PurchasesModule,
    ReportsModule,
    ExternalModule,
    RawModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}