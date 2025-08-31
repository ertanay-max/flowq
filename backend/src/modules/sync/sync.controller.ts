import {
  Controller,
  Post,
  Get,
  UseGuards,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SyncService, SyncStatus, SyncResult } from './sync.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('sync')
@ApiBearerAuth()
@Controller('api/v1/sync')
@UseGuards(JwtAuthGuard)
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('trigger')
  async triggerSync(): Promise<SyncResult> {
    try {
      return await this.syncService.triggerSync();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sync failed';
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          message,
          error: 'Sync Conflict',
        },
        HttpStatus.CONFLICT,
      );
    }
  }

  @Get('status')
  getStatus(): SyncStatus {
    return this.syncService.getStatus();
  }

  @Get('last-sync')
  async getLastSync(): Promise<{ lastSync: string | null }> {
    const lastSync = await this.syncService.getLastSyncTime();
    return { lastSync };
  }

  @Post('external')
  @ApiOperation({ summary: 'Trigger sync from external API' })
  @ApiResponse({ status: 200, description: 'External sync completed' })
  async triggerExternalSync() {
    return this.syncService.syncAllExternalData();
  }

  @Get('logs')
  @ApiOperation({ summary: 'Get sync logs' })
  @ApiResponse({ status: 200, description: 'Sync logs retrieved' })
  async getSyncLogs() {
    return this.syncService.getSyncLogs();
  }
}