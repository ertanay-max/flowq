import { Controller, Get, Query, UseGuards, Logger, Param } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/v1/raw-data')
@UseGuards(JwtAuthGuard)
export class RawDataController {
  private readonly logger = new Logger(RawDataController.name);

  constructor(private prisma: PrismaService) {}

  @Get('sales')
  async getSalesRaw(@Query() query: any) {
    try {
      const { page = 1, limit = 50 } = query;
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const take = parseInt(limit);

      // Get sales with raw_api_data directly
      const sales = await this.prisma.sale.findMany({
        where: {
          rawApiData: { not: null }
        },
        select: {
          id: true,
          rawApiData: true,
          syncTimestamp: true,
          createdAt: true,
          updatedAt: true
        },
        skip,
        take,
        orderBy: { syncTimestamp: 'desc' }
      });

      const total = await this.prisma.sale.count({
        where: { rawApiData: { not: null } }
      });

      // Extract all fields from raw_api_data
      const data = sales.map(s => ({
        _internal_id: s.id,
        _sync_timestamp: s.syncTimestamp,
        _created_at: s.createdAt,
        _updated_at: s.updatedAt,
        ...(s.rawApiData as any), // Spread ALL raw API fields
      }));

      // Get field count from first record
      const fieldCount = data.length > 0 ? Object.keys(data[0]).length : 0;
      const rawFields = data.length > 0 ? Object.keys(data[0]).filter(k => !k.startsWith('_')) : [];

      this.logger.log(`Sales raw data: ${data.length} records, ${fieldCount} total fields (${rawFields.length} from API)`);

      return {
        success: true,
        data,
        meta: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
          fieldCount,
          rawFieldCount: rawFields.length,
          fields: data.length > 0 ? Object.keys(data[0]) : []
        }
      };
    } catch (error) {
      this.logger.error('Error fetching raw sales data:', error.message);
      throw error;
    }
  }

  @Get('purchases')
  async getPurchasesRaw(@Query() query: any) {
    try {
      const { page = 1, limit = 50 } = query;
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const take = parseInt(limit);

      // Get purchases with raw_api_data directly
      const purchases = await this.prisma.purchase.findMany({
        where: {
          rawApiData: { not: null }
        },
        select: {
          id: true,
          rawApiData: true,
          syncTimestamp: true,
          createdAt: true,
          updatedAt: true
        },
        skip,
        take,
        orderBy: { syncTimestamp: 'desc' }
      });

      const total = await this.prisma.purchase.count({
        where: { rawApiData: { not: null } }
      });

      // Extract all fields from raw_api_data
      const data = purchases.map(p => ({
        _internal_id: p.id,
        _sync_timestamp: p.syncTimestamp,
        _created_at: p.createdAt,
        _updated_at: p.updatedAt,
        ...(p.rawApiData as any), // Spread ALL raw API fields
      }));

      // Get field count from first record
      const fieldCount = data.length > 0 ? Object.keys(data[0]).length : 0;
      const rawFields = data.length > 0 ? Object.keys(data[0]).filter(k => !k.startsWith('_')) : [];

      this.logger.log(`Purchases raw data: ${data.length} records, ${fieldCount} total fields (${rawFields.length} from API)`);

      return {
        success: true,
        data,
        meta: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
          fieldCount,
          rawFieldCount: rawFields.length,
          fields: data.length > 0 ? Object.keys(data[0]) : []
        }
      };
    } catch (error) {
      this.logger.error('Error fetching raw purchases data:', error.message);
      throw error;
    }
  }

  @Get('inventory')
  async getInventoryRaw(@Query() query: any) {
    try {
      const { page = 1, limit = 50 } = query;
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const take = parseInt(limit);

      // Check if any inventory has raw_api_data
      const hasRaw = await this.prisma.inventory.findFirst({
        where: { rawApiData: { not: null } }
      });

      if (!hasRaw) {
        this.logger.warn('No inventory records with raw_api_data found');
        
        // Return normalized inventory fields as fallback
        const inventory = await this.prisma.inventory.findMany({
          skip,
          take,
          orderBy: { updatedAt: 'desc' }
        });

        const total = await this.prisma.inventory.count();

        return {
          success: true,
          data: inventory,
          meta: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(total / parseInt(limit)),
            fieldCount: inventory.length > 0 ? Object.keys(inventory[0]).length : 0,
            rawFieldCount: 0,
            fields: inventory.length > 0 ? Object.keys(inventory[0]) : []
          },
          warning: 'No raw_api_data found - showing normalized fields only',
          note: 'Run inventory sync to populate raw_api_data'
        };
      }

      // Get inventory with raw_api_data
      const inventory = await this.prisma.inventory.findMany({
        where: {
          rawApiData: { not: null }
        },
        select: {
          id: true,
          stockCode: true,
          stockName: true,
          rawApiData: true,
          syncTimestamp: true,
          createdAt: true,
          updatedAt: true
        },
        skip,
        take,
        orderBy: { syncTimestamp: 'desc' }
      });

      const total = await this.prisma.inventory.count({
        where: { rawApiData: { not: null } }
      });

      // Extract all fields from raw_api_data
      const data = inventory.map(i => ({
        _internal_id: i.id,
        _stock_code: i.stockCode,
        _stock_name: i.stockName,
        _sync_timestamp: i.syncTimestamp,
        _created_at: i.createdAt,
        _updated_at: i.updatedAt,
        ...(i.rawApiData as any), // Spread ALL raw API fields
      }));

      // Get field count from first record
      const fieldCount = data.length > 0 ? Object.keys(data[0]).length : 0;
      const rawFields = data.length > 0 ? Object.keys(data[0]).filter(k => !k.startsWith('_')) : [];

      this.logger.log(`Inventory raw data: ${data.length} records, ${fieldCount} total fields (${rawFields.length} from API)`);

      return {
        success: true,
        data,
        meta: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
          fieldCount,
          rawFieldCount: rawFields.length,
          fields: data.length > 0 ? Object.keys(data[0]) : []
        }
      };
    } catch (error) {
      this.logger.error('Error fetching raw inventory data:', error.message);
      throw error;
    }
  }

  @Get(':type/schema')
  async getSchema(@Param('type') type: string) {
    try {
      const validTypes = ['sales', 'purchases', 'inventory'];
      if (!validTypes.includes(type)) {
        throw new Error('Invalid type. Use: sales, purchases, inventory');
      }

      // Get schema info for the specified type
      let result;
      switch (type) {
        case 'sales':
          result = await this.getSalesRaw({ page: 1, limit: 1 });
          break;
        case 'purchases':
          result = await this.getPurchasesRaw({ page: 1, limit: 1 });
          break;
        case 'inventory':
          result = await this.getInventoryRaw({ page: 1, limit: 1 });
          break;
      }

      if (result.data && result.data.length > 0) {
        const sample = result.data[0];
        const schema = Object.keys(sample).map(key => ({
          name: key,
          type: typeof sample[key],
          isInternal: key.startsWith('_'),
          sample: typeof sample[key] === 'string' && sample[key].length > 50 
            ? sample[key].substring(0, 50) + '...' 
            : sample[key]
        }));

        return {
          type,
          totalRecords: result.meta.total,
          fieldCount: result.meta.fieldCount,
          rawFieldCount: result.meta.rawFieldCount,
          schema,
          warning: result.warning,
          note: result.note
        };
      } else {
        return {
          type,
          totalRecords: result.meta.total,
          fieldCount: 0,
          rawFieldCount: 0,
          schema: [],
          warning: result.warning,
          note: result.note
        };
      }
    } catch (error) {
      this.logger.error(`Error getting schema for ${type}:`, error.message);
      throw error;
    }
  }
}