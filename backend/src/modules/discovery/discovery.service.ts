import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosResponse } from 'axios';
import { createClient, RedisClientType } from 'redis';
import { PrismaService } from '../../prisma/prisma.service';
import { 
  TurkishInventoryItem, 
  InventoryItem, 
  InventoryStats 
} from './interfaces/inventory.interface';

@Injectable()
export class DiscoveryService implements OnModuleInit {
  private readonly logger = new Logger(DiscoveryService.name);
  private redisClient: RedisClientType;
  
  private readonly apiBaseUrl: string;
  private readonly apiUsername: string;
  private readonly apiPassword: string;
  private readonly redisUrl: string;
  
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService
  ) {
    this.apiBaseUrl = this.configService.get<string>('API_BASE_URL', 'http://10.12.15.4:8098');
    this.apiUsername = this.configService.get<string>('API_USERNAME', 'apiuser_local');
    this.apiPassword = this.configService.get<string>('API_PASSWORD', 'x6TZluUgNl3zlMyt');
    this.redisUrl = this.configService.get<string>('REDIS_URL', 'redis://localhost:6379');
  }

  async onModuleInit() {
    this.redisClient = createClient({ url: this.redisUrl });
    await this.redisClient.connect();
    this.logger.log('Redis client connected successfully');
  }

  async testConnection(): Promise<{ success: boolean; message: string; responseTime?: number }> {
    try {
      const startTime = Date.now();
      const response: AxiosResponse = await axios.get(`${this.apiBaseUrl}/health`, {
        auth: {
          username: this.apiUsername,
          password: this.apiPassword,
        },
        timeout: 180000,
      });
      
      const responseTime = Date.now() - startTime;
      
      return {
        success: true,
        message: 'Connection successful',
        responseTime,
      };
    } catch (error) {
      this.logger.error('API connection failed', error);
      return {
        success: false,
        message: error.message || 'Connection failed',
      };
    }
  }

  private transformTurkishToEnglish(turkishItem: TurkishInventoryItem): InventoryItem {
    return {
      stockCode: turkishItem.STOK_KODU,
      stockName: turkishItem.STOK_ADI,
      unit: turkishItem.BIRIM || null,
      quantity: turkishItem.MIKTAR || 0,
      price: turkishItem.FIYAT || 0,
      vatRate: turkishItem.KDV_ORANI || 0,
      barcode: turkishItem.BARKOD || null,
      category: turkishItem.KATEGORI || null,
      supplier: turkishItem.TEDARIKCI || null,
    };
  }

  private generateMockTurkishData(): TurkishInventoryItem[] {
    const mockData: TurkishInventoryItem[] = [];
    
    for (let i = 1; i <= 2847; i++) {
      mockData.push({
        STOK_KODU: `STK${String(i).padStart(4, '0')}`,
        STOK_ADI: `Ürün ${i} - Test Ürünü`,
        BIRIM: i % 3 === 0 ? 'Adet' : i % 3 === 1 ? 'Kg' : 'Lt',
        MIKTAR: Math.floor(Math.random() * 1000) + 1,
        FIYAT: Math.round((Math.random() * 500 + 10) * 100) / 100,
        KDV_ORANI: i % 4 === 0 ? 18 : i % 4 === 1 ? 8 : i % 4 === 2 ? 1 : 0,
        BARKOD: `123456789${String(i).padStart(4, '0')}`,
        KATEGORI: `Kategori ${Math.floor(Math.random() * 20) + 1}`,
        TEDARIKCI: `Tedarikçi ${Math.floor(Math.random() * 50) + 1}`,
      });
    }
    
    return mockData;
  }

  async fetchInventoryFromAPI(useMockData: boolean = false): Promise<InventoryItem[]> {
    let attempts = 0;
    const maxRetries = 3;
    
    if (useMockData) {
      this.logger.log('Using mock data for inventory');
      const mockTurkishData = this.generateMockTurkishData();
      const transformedData = mockTurkishData.map(item => this.transformTurkishToEnglish(item));
      this.logger.log(`Generated ${transformedData.length} mock items with Turkish to camelCase transformation`);
      return transformedData;
    }
    
    while (attempts < maxRetries) {
      try {
        this.logger.log(`Fetching inventory data (attempt ${attempts + 1}/${maxRetries})`);
        
        const response: AxiosResponse<TurkishInventoryItem[]> = await axios.get(
          `${this.apiBaseUrl}/inventory`,
          {
            auth: {
              username: this.apiUsername,
              password: this.apiPassword,
            },
            timeout: 180000,
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
          }
        );

        const turkishData = response.data;
        this.logger.log(`Retrieved ${turkishData.length} items from Turkish Business System`);

        const transformedData = turkishData.map(item => this.transformTurkishToEnglish(item));
        return transformedData;

      } catch (error) {
        attempts++;
        this.logger.error(`API fetch attempt ${attempts} failed:`, error.message);
        
        if (attempts >= maxRetries) {
          throw new Error(`Failed to fetch inventory after ${maxRetries} attempts: ${error.message}`);
        }
        
        const delay = Math.pow(2, attempts) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  async getAllInventory(useMockData: boolean = false): Promise<InventoryItem[]> {
    try {
      // Database-first approach: Get data from PostgreSQL
      const inventoryData = await this.prisma.inventory.findMany({
        select: {
          stockCode: true,
          stockName: true,
          unit: true,
          quantity: true,
          price: true,
          vatRate: true,
          barcode: true,
          category: true,
          supplier: true,
        },
      });

      this.logger.log(`Retrieved ${inventoryData.length} items from database`);

      // Transform Prisma data to match InventoryItem interface
      const transformedData: InventoryItem[] = inventoryData.map(item => ({
        stockCode: item.stockCode,
        stockName: item.stockName,
        unit: item.unit,
        quantity: item.quantity,
        price: item.price,
        vatRate: item.vatRate,
        barcode: item.barcode,
        category: item.category,
        supplier: item.supplier,
      }));
      
      // Cache the data in Redis
      await this.redisClient.setEx('inventory:all', 300, JSON.stringify(transformedData));
      
      for (const item of transformedData) {
        await this.redisClient.setEx(
          `inventory:${item.stockCode}`,
          300,
          JSON.stringify(item)
        );
      }
      
      return transformedData;
    } catch (error) {
      this.logger.error('Failed to get inventory from database:', error);
      
      // Fallback to mock data if database is empty
      if (useMockData) {
        this.logger.log('Using mock data as fallback');
        const mockTurkishData = this.generateMockTurkishData();
        return mockTurkishData.map(item => this.transformTurkishToEnglish(item));
      }
      
      throw error;
    }
  }

  async getInventoryByStockCode(stockCode: string): Promise<InventoryItem | null> {
    try {
      // Check cache first
      const cachedItem = await this.redisClient.get(`inventory:${stockCode}`);
      if (cachedItem && typeof cachedItem === 'string') {
        this.logger.log(`Returning cached item for stock code: ${stockCode}`);
        return JSON.parse(cachedItem);
      }

      // Database-first approach: Query directly from database
      const item = await this.prisma.inventory.findUnique({
        where: { stockCode },
        select: {
          stockCode: true,
          stockName: true,
          unit: true,
          quantity: true,
          price: true,
          vatRate: true,
          barcode: true,
          category: true,
          supplier: true,
        },
      });
      
      if (item) {
        const transformedItem: InventoryItem = {
          stockCode: item.stockCode,
          stockName: item.stockName,
          unit: item.unit,
          quantity: item.quantity,
          price: item.price,
          vatRate: item.vatRate,
          barcode: item.barcode,
          category: item.category,
          supplier: item.supplier,
        };
        
        await this.redisClient.setEx(`inventory:${stockCode}`, 300, JSON.stringify(transformedItem));
        return transformedItem;
      }
      
      return null;
    } catch (error) {
      this.logger.error(`Failed to get inventory item ${stockCode}:`, error);
      throw error;
    }
  }

  async syncInventoryData(): Promise<{ success: boolean; count: number; message: string }> {
    try {
      this.logger.log('Starting inventory synchronization...');
      
      const inventoryData = await this.fetchInventoryFromAPI();
      
      await this.redisClient.del('inventory:all');
      await this.redisClient.setEx('inventory:all', 300, JSON.stringify(inventoryData));
      
      const deletePromises = inventoryData.map(item => 
        this.redisClient.del(`inventory:${item.stockCode}`)
      );
      await Promise.all(deletePromises);
      
      const cachePromises = inventoryData.map(item =>
        this.redisClient.setEx(`inventory:${item.stockCode}`, 300, JSON.stringify(item))
      );
      await Promise.all(cachePromises);
      
      this.logger.log(`Synchronized ${inventoryData.length} inventory items`);
      
      return {
        success: true,
        count: inventoryData.length,
        message: `Successfully synchronized ${inventoryData.length} inventory items`,
      };
    } catch (error) {
      this.logger.error('Inventory synchronization failed:', error);
      return {
        success: false,
        count: 0,
        message: `Synchronization failed: ${error.message}`,
      };
    }
  }

  async getInventoryStats(useMockData: boolean = false): Promise<InventoryStats> {
    try {
      // Use database aggregation for better performance
      const [totalItems, totalValue, categories, suppliers] = await Promise.all([
        this.prisma.inventory.count(),
        this.prisma.inventory.aggregate({
          _sum: {
            quantity: true,
          },
        }),
        this.prisma.inventory.groupBy({
          by: ['category'],
          where: {
            category: { not: null },
          },
        }),
        this.prisma.inventory.groupBy({
          by: ['supplier'],
          where: {
            supplier: { not: null },
          },
        }),
      ]);
      
      // Calculate total value by fetching price data
      const inventoryWithValue = await this.prisma.inventory.findMany({
        select: {
          price: true,
          quantity: true,
        },
      });
      
      const calculatedTotalValue = inventoryWithValue.reduce(
        (sum, item) => sum + (item.price * item.quantity), 
        0
      );
      
      return {
        totalItems,
        totalValue: calculatedTotalValue,
        categories: categories.length,
        suppliers: suppliers.length,
        lastSync: new Date(),
      };
    } catch (error) {
      this.logger.error('Failed to get inventory stats from database:', error);
      
      // Fallback to original method if database query fails
      const inventory = await this.getAllInventory(useMockData);
      
      const totalValue = inventory.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const categories = new Set(inventory.filter(item => item.category).map(item => item.category)).size;
      const suppliers = new Set(inventory.filter(item => item.supplier).map(item => item.supplier)).size;
      
      return {
        totalItems: inventory.length,
        totalValue,
        categories,
        suppliers,
        lastSync: new Date(),
      };
    }
  }
}