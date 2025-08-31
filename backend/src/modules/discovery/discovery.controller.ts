import { 
  Controller, 
  Get, 
  Post, 
  Param, 
  Logger,
  HttpException,
  HttpStatus,
  UseGuards 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { DiscoveryService } from './discovery.service';
import { InventoryDto, InventoryStatsDto } from './dto/inventory.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/dto/register.dto';

@ApiTags('Discovery')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/discovery')
export class DiscoveryController {
  private readonly logger = new Logger(DiscoveryController.name);

  constructor(private readonly discoveryService: DiscoveryService) {}

  @Get('test-connection')
  @ApiOperation({ summary: 'Test connection to Turkish Business System API' })
  @ApiResponse({ status: 200, description: 'Connection test result' })
  async testConnection() {
    try {
      const result = await this.discoveryService.testConnection();
      return result;
    } catch (error) {
      this.logger.error('Connection test failed:', error);
      throw new HttpException(
        'Connection test failed',
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }
  }

  @Get('inventory')
  @ApiOperation({ summary: 'Get all inventory items' })
  @ApiResponse({ 
    status: 200, 
    description: 'List of inventory items',
    type: [InventoryDto]
  })
  async getAllInventory(): Promise<InventoryDto[]> {
    try {
      const inventory = await this.discoveryService.getAllInventory(true);
      this.logger.log(`Retrieved ${inventory.length} inventory items`);
      return inventory;
    } catch (error) {
      this.logger.error('Failed to get inventory:', error);
      throw new HttpException(
        'Failed to retrieve inventory data',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('inventory/mock')
  @ApiOperation({ summary: 'Get all inventory items using mock data' })
  @ApiResponse({ 
    status: 200, 
    description: 'List of mock inventory items (2847 items)',
    type: [InventoryDto]
  })
  async getMockInventory(): Promise<InventoryDto[]> {
    try {
      const inventory = await this.discoveryService.getAllInventory(true);
      this.logger.log(`Retrieved ${inventory.length} mock inventory items`);
      return inventory;
    } catch (error) {
      this.logger.error('Failed to get mock inventory:', error);
      throw new HttpException(
        'Failed to retrieve mock inventory data',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('inventory/:stockCode')
  @ApiOperation({ summary: 'Get inventory item by stock code' })
  @ApiParam({ name: 'stockCode', description: 'Stock code of the item' })
  @ApiResponse({ 
    status: 200, 
    description: 'Inventory item details',
    type: InventoryDto
  })
  @ApiResponse({ status: 404, description: 'Item not found' })
  async getInventoryByStockCode(@Param('stockCode') stockCode: string): Promise<InventoryDto> {
    try {
      const item = await this.discoveryService.getInventoryByStockCode(stockCode);
      
      if (!item) {
        throw new HttpException(
          `Inventory item with stock code '${stockCode}' not found`,
          HttpStatus.NOT_FOUND
        );
      }
      
      return item;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      this.logger.error(`Failed to get inventory item ${stockCode}:`, error);
      throw new HttpException(
        'Failed to retrieve inventory item',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @Post('sync')
  @ApiOperation({ summary: 'Synchronize inventory data from Turkish Business System' })
  @ApiResponse({ status: 200, description: 'Synchronization result' })
  async syncInventory() {
    try {
      const result = await this.discoveryService.syncInventoryData();
      
      if (!result.success) {
        throw new HttpException(
          result.message,
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }
      
      this.logger.log(`Successfully synchronized ${result.count} items`);
      return result;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      this.logger.error('Inventory synchronization failed:', error);
      throw new HttpException(
        'Failed to synchronize inventory data',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get inventory statistics' })
  @ApiResponse({ 
    status: 200, 
    description: 'Inventory statistics',
    type: InventoryStatsDto
  })
  async getInventoryStats(): Promise<InventoryStatsDto> {
    try {
      const stats = await this.discoveryService.getInventoryStats(true);
      return stats;
    } catch (error) {
      this.logger.error('Failed to get inventory stats:', error);
      throw new HttpException(
        'Failed to retrieve inventory statistics',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}