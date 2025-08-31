import { Module } from '@nestjs/common';
import { SyncController } from './sync.controller';
import { SyncService } from './sync.service';
import { DiscoveryModule } from '../discovery/discovery.module';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [DiscoveryModule, PrismaModule],
  controllers: [SyncController],
  providers: [SyncService],
  exports: [SyncService],
})
export class SyncModule {}