import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service';
import { DiscoveryService } from '../discovery/discovery.service';
import axios from 'axios';

export interface SyncStatus {
  isRunning: boolean;
  lastSync: string | null;
  progress: number;
  itemsProcessed: number;
  totalItems: number;
  error: string | null;
}

export interface SyncResult {
  success: boolean;
  itemsProcessed: number;
  duration: number;
  timestamp: string;
  error?: string;
}

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);
  private syncStatus: SyncStatus = {
    isRunning: false,
    lastSync: null,
    progress: 0,
    itemsProcessed: 0,
    totalItems: 0,
    error: null,
  };

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly prisma: PrismaService,
  ) {}

  async triggerSync(): Promise<SyncResult> {
    if (this.syncStatus.isRunning) {
      throw new Error('Sync is already running');
    }

    this.logger.log('Starting inventory sync...');
    const startTime = Date.now();
    
    this.syncStatus = {
      isRunning: true,
      lastSync: null,
      progress: 0,
      itemsProcessed: 0,
      totalItems: 0,
      error: null,
    };

    try {
      // Simulate sync process with discovery service
      const inventory = await this.discoveryService.getAllInventory();
      this.syncStatus.totalItems = inventory.length;

      // Process items in batches to simulate sync progress
      const batchSize = Math.max(1, Math.floor(inventory.length / 10));
      
      for (let i = 0; i < inventory.length; i += batchSize) {
        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 100));
        
        this.syncStatus.itemsProcessed = Math.min(i + batchSize, inventory.length);
        this.syncStatus.progress = Math.round((this.syncStatus.itemsProcessed / this.syncStatus.totalItems) * 100);
        
        this.logger.log(`Sync progress: ${this.syncStatus.progress}% (${this.syncStatus.itemsProcessed}/${this.syncStatus.totalItems})`);
      }

      const duration = Date.now() - startTime;
      const timestamp = new Date().toISOString();

      this.syncStatus = {
        isRunning: false,
        lastSync: timestamp,
        progress: 100,
        itemsProcessed: inventory.length,
        totalItems: inventory.length,
        error: null,
      };

      this.logger.log(`Sync completed successfully. Processed ${inventory.length} items in ${duration}ms`);

      return {
        success: true,
        itemsProcessed: inventory.length,
        duration,
        timestamp,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      this.syncStatus = {
        isRunning: false,
        lastSync: this.syncStatus.lastSync,
        progress: 0,
        itemsProcessed: 0,
        totalItems: 0,
        error: errorMessage,
      };

      this.logger.error(`Sync failed: ${errorMessage}`);

      return {
        success: false,
        itemsProcessed: this.syncStatus.itemsProcessed,
        duration,
        timestamp: new Date().toISOString(),
        error: errorMessage,
      };
    }
  }

  getStatus(): SyncStatus {
    return { ...this.syncStatus };
  }

  async getLastSyncTime(): Promise<string | null> {
    return this.syncStatus.lastSync;
  }

  // Cron job that runs every 5 minutes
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
    if (this.syncStatus.isRunning) {
      this.logger.warn('⏳ Sync already running, skipping scheduled sync');
      return {
        success: false,
        itemsProcessed: 0,
        duration: 0,
        timestamp: new Date().toISOString(),
        error: 'Sync already running',
      };
    }

    const startTime = Date.now();
    const timestamp = new Date().toISOString();

    this.syncStatus = {
      isRunning: true,
      lastSync: null,
      progress: 0,
      itemsProcessed: 0,
      totalItems: 0,
      error: null,
    };

    let totalProcessed = 0;
    const results = {
      sales: { created: 0, updated: 0, failed: 0 },
      purchases: { created: 0, updated: 0, failed: 0 },
      inventory: { created: 0, updated: 0, failed: 0 },
    };

    try {
      // Sync sales data
      this.logger.log('📊 Starting sales data sync...');
      const salesResult = await this.syncSalesFromExternalAPI();
      results.sales = salesResult;
      totalProcessed += salesResult.created + salesResult.updated;

      // Sync purchases data
      this.logger.log('📦 Starting purchases data sync...');
      const purchasesResult = await this.syncPurchasesFromExternalAPI();
      results.purchases = purchasesResult;
      totalProcessed += purchasesResult.created + purchasesResult.updated;

      // Sync inventory data
      this.logger.log('📦 Starting inventory data sync...');
      const inventoryResult = await this.syncInventoryFromExternalAPI();
      results.inventory = inventoryResult;
      totalProcessed += inventoryResult.created + inventoryResult.updated;

      const duration = Date.now() - startTime;

      this.syncStatus = {
        isRunning: false,
        lastSync: timestamp,
        progress: 100,
        itemsProcessed: totalProcessed,
        totalItems: totalProcessed,
        error: null,
      };

      this.logger.log(`✅ Sync completed successfully. Processed ${totalProcessed} items in ${duration}ms`);
      this.logger.log(`📈 Sales: +${results.sales.created} created, ~${results.sales.updated} updated`);
      this.logger.log(`🛒 Purchases: +${results.purchases.created} created, ~${results.purchases.updated} updated`);
      this.logger.log(`📦 Inventory: +${results.inventory.created} created, ~${results.inventory.updated} updated`);

      return {
        success: true,
        itemsProcessed: totalProcessed,
        duration,
        timestamp,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      this.syncStatus = {
        isRunning: false,
        lastSync: this.syncStatus.lastSync,
        progress: 0,
        itemsProcessed: 0,
        totalItems: 0,
        error: errorMessage,
      };

      this.logger.error(`❌ Sync failed: ${errorMessage}`);

      return {
        success: false,
        itemsProcessed: totalProcessed,
        duration,
        timestamp,
        error: errorMessage,
      };
    }
  }

  private async syncSalesFromExternalAPI(): Promise<{ created: number; updated: number; failed: number }> {
    const url = 'http://10.12.15.4:8098/api/satis-alis-envanter/get-satislar?beginDate=01.01.2025';
    
    try {
      const response = await axios.get(url, {
        auth: {
          username: 'apiuser_local',
          password: 'x6TZluUgNl3zlMyt'
        },
        timeout: 300000, // 5 minute timeout
      });

      const salesData = response.data?.satislar || [];
      let created = 0, updated = 0, failed = 0;

      for (const item of salesData) {
        try {
          const externalId = `${item.seri}-${item.fatNo}`;
          const saleNumber = `${item.seri}${item.fatNo}`;
          
          const existingSale = await this.prisma.sale.findUnique({
            where: { externalId }
          });

          if (existingSale) {
            // Update existing sale
            await this.prisma.sale.update({
              where: { id: existingSale.id },
              data: {
                customerName: item.carI_UNVANI || 'N/A',
                saleDate: new Date(item.tarih || new Date()),
                totalAmount: item.satiS_TUTAR || 0,
                status: 'COMPLETED',
                paymentMethod: item.doviz || 'USD',
                syncedAt: new Date(),
                updatedAt: new Date(),
                // CRITICAL: Store complete raw data to preserve ALL fields
                rawApiData: item,
                syncTimestamp: new Date(),
              }
            });
            updated++;
          } else {
            // Create new sale
            await this.prisma.sale.create({
              data: {
                saleNumber,
                externalId,
                customerName: item.carI_UNVANI || 'N/A',
                saleDate: new Date(item.tarih || new Date()),
                totalAmount: item.satiS_TUTAR || 0,
                vatAmount: 0,
                discountAmount: 0,
                status: 'COMPLETED',
                paymentMethod: item.doviz || 'USD',
                syncedAt: new Date(),
                // CRITICAL: Store complete raw data to preserve ALL fields
                rawApiData: item,
                syncTimestamp: new Date(),
              }
            });
            created++;
          }
        } catch (itemError) {
          this.logger.error(`Failed to process sales item:`, itemError.message);
          failed++;
        }
      }

      // Log the sync result
      await this.prisma.syncLog.create({
        data: {
          syncType: 'sales',
          recordsCreated: created,
          recordsUpdated: updated,
          recordsFailed: failed,
          status: failed > 0 ? 'completed_with_errors' : 'completed',
          startedAt: new Date(),
          completedAt: new Date(),
          lastSyncDate: new Date('2021-01-07'), // Using the beginDate from API
        }
      });

      return { created, updated, failed };
    } catch (error) {
      this.logger.error('❌ Sales sync failed:', error.message);
      
      // Log the failed sync
      await this.prisma.syncLog.create({
        data: {
          syncType: 'sales',
          recordsCreated: 0,
          recordsUpdated: 0,
          recordsFailed: 1,
          status: 'failed',
          error: error.message,
          startedAt: new Date(),
          completedAt: new Date(),
        }
      });

      return { created: 0, updated: 0, failed: 1 };
    }
  }

  private async syncPurchasesFromExternalAPI(): Promise<{ created: number; updated: number; failed: number }> {
    const url = 'http://10.12.15.4:8098/api/satis-alis-envanter/get-alislar?beginDate=01.01.2025';
    
    try {
      const response = await axios.get(url, {
        auth: {
          username: 'apiuser_local',
          password: 'x6TZluUgNl3zlMyt'
        },
        timeout: 300000, // 5 minute timeout
      });

      const purchasesData = response.data?.alislar || [];
      let created = 0, updated = 0, failed = 0;

      for (const item of purchasesData) {
        try {
          const externalId = `${item.seri}-${item.sira}`;
          const purchaseNumber = `${item.seri}${item.sira}`;
          
          const existingPurchase = await this.prisma.purchase.findUnique({
            where: { externalId }
          });

          if (existingPurchase) {
            // Update existing purchase
            await this.prisma.purchase.update({
              where: { id: existingPurchase.id },
              data: {
                supplierName: item.carI_ADI || 'N/A',
                purchaseDate: new Date(item.tarih || new Date()),
                totalAmount: item.usD_TOPLAM || 0,
                status: 'RECEIVED',
                paymentMethod: item.aL_DOVIZ || 'USD',
                syncedAt: new Date(),
                updatedAt: new Date(),
                // CRITICAL: Store complete raw data to preserve ALL fields
                rawApiData: item,
                syncTimestamp: new Date(),
              }
            });
            updated++;
          } else {
            // Create new purchase
            await this.prisma.purchase.create({
              data: {
                purchaseNumber,
                externalId,
                supplierName: item.carI_ADI || 'N/A',
                purchaseDate: new Date(item.tarih || new Date()),
                totalAmount: item.usD_TOPLAM || 0,
                vatAmount: 0,
                discountAmount: 0,
                status: 'RECEIVED',
                paymentMethod: item.aL_DOVIZ || 'USD',
                syncedAt: new Date(),
                // CRITICAL: Store complete raw data to preserve ALL fields
                rawApiData: item,
                syncTimestamp: new Date(),
              }
            });
            created++;
          }
        } catch (itemError) {
          this.logger.error(`Failed to process purchase item:`, itemError.message);
          failed++;
        }
      }

      // Log the sync result
      await this.prisma.syncLog.create({
        data: {
          syncType: 'purchases',
          recordsCreated: created,
          recordsUpdated: updated,
          recordsFailed: failed,
          status: failed > 0 ? 'completed_with_errors' : 'completed',
          startedAt: new Date(),
          completedAt: new Date(),
          lastSyncDate: new Date('2021-01-07'), // Using the beginDate from API
        }
      });

      return { created, updated, failed };
    } catch (error) {
      this.logger.error('❌ Purchases sync failed:', error.message);
      
      // Log the failed sync
      await this.prisma.syncLog.create({
        data: {
          syncType: 'purchases',
          recordsCreated: 0,
          recordsUpdated: 0,
          recordsFailed: 1,
          status: 'failed',
          error: error.message,
          startedAt: new Date(),
          completedAt: new Date(),
        }
      });

      return { created: 0, updated: 0, failed: 1 };
    }
  }

  private async syncInventoryFromExternalAPI(): Promise<{ created: number; updated: number; failed: number }> {
    const url = 'http://10.12.15.4:8098/api/satis-alis-envanter/get-envanter';
    
    try {
      const response = await axios.get(url, {
        auth: {
          username: 'apiuser_local',
          password: 'x6TZluUgNl3zlMyt'
        },
        timeout: 300000, // 5 minute timeout
      });

      const inventoryData = response.data?.envanter || [];
      let created = 0, updated = 0, failed = 0;

      for (const item of inventoryData) {
        try {
          const stockCode = item.stoK_KODU;
          
          const existingInventory = await this.prisma.inventory.findUnique({
            where: { stockCode }
          });

          const inventoryItem = {
            stockCode,
            stockName: item.stoK_ADI || 'N/A',
            category: item.kaT1 || 'Kategorisiz',
            quantity: parseInt(item.eldekI_MIKTAR) || 0,
            price: parseFloat(item.soN_ALIS_FIYAT) || 0,
            syncedAt: new Date(),
            // CRITICAL: Store complete raw data to preserve ALL 48 fields
            rawApiData: item,
            syncTimestamp: new Date(),
          };

          if (existingInventory) {
            // Update existing inventory
            await this.prisma.inventory.update({
              where: { id: existingInventory.id },
              data: {
                ...inventoryItem,
                updatedAt: new Date(),
              }
            });
            updated++;
          } else {
            // Create new inventory item
            await this.prisma.inventory.create({
              data: inventoryItem
            });
            created++;
          }
        } catch (itemError) {
          this.logger.error(`Failed to process inventory item:`, itemError.message);
          failed++;
        }
      }

      // Log the sync result
      await this.prisma.syncLog.create({
        data: {
          syncType: 'inventory',
          recordsCreated: created,
          recordsUpdated: updated,
          recordsFailed: failed,
          status: failed > 0 ? 'completed_with_errors' : 'completed',
          startedAt: new Date(),
          completedAt: new Date(),
        }
      });

      return { created, updated, failed };
    } catch (error) {
      this.logger.error('❌ Inventory sync failed:', error.message);
      
      // Log the failed sync
      await this.prisma.syncLog.create({
        data: {
          syncType: 'inventory',
          recordsCreated: 0,
          recordsUpdated: 0,
          recordsFailed: 1,
          status: 'failed',
          error: error.message,
          startedAt: new Date(),
          completedAt: new Date(),
        }
      });

      return { created: 0, updated: 0, failed: 1 };
    }
  }

  async getSyncLogs(limit = 10): Promise<any[]> {
    return this.prisma.syncLog.findMany({
      orderBy: { startedAt: 'desc' },
      take: limit,
    });
  }
}