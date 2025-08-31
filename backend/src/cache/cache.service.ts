import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { LoggerService } from '../logger/logger.service';

@Injectable()
export class CacheService {
  private readonly defaultTtl = 300; // 5 minutes

  constructor(
    private readonly redis: RedisService,
    private readonly logger: LoggerService,
  ) {}

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.redis.get(this.formatKey(key));
      
      if (!value) {
        return null;
      }

      const parsed = JSON.parse(value) as T;
      this.logger.debug(`Cache hit for key: ${key}`, 'CacheService');
      return parsed;
    } catch (error) {
      this.logger.error(`Cache get error for key ${key}:`, error.message, 'CacheService');
      return null;
    }
  }

  async set<T>(key: string, value: T, ttl: number = this.defaultTtl): Promise<void> {
    try {
      await this.redis.set(this.formatKey(key), JSON.stringify(value), ttl);
      this.logger.debug(`Cache set for key: ${key}, TTL: ${ttl}s`, 'CacheService');
    } catch (error) {
      this.logger.error(`Cache set error for key ${key}:`, error.message, 'CacheService');
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.redis.del(this.formatKey(key));
      this.logger.debug(`Cache deleted for key: ${key}`, 'CacheService');
    } catch (error) {
      this.logger.error(`Cache delete error for key ${key}:`, error.message, 'CacheService');
    }
  }

  async getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttl: number = this.defaultTtl,
  ): Promise<T> {
    // Try to get from cache first
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Cache miss - fetch data
    this.logger.debug(`Cache miss for key: ${key}, fetching data`, 'CacheService');
    const data = await fetchFn();
    
    // Store in cache
    await this.set(key, data, ttl);
    
    return data;
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const client = this.redis.getClient();
      if (!client) {
        this.logger.warn('Redis client not available for pattern invalidation', 'CacheService');
        return;
      }

      const keys = await client.keys(this.formatKey(pattern));
      
      if (keys.length > 0) {
        // Use Promise.all to delete keys individually
        await Promise.all(keys.map(key => client.del(key)));
        this.logger.debug(`Cache invalidated for pattern: ${pattern}, keys: ${keys.length}`, 'CacheService');
      }
    } catch (error) {
      this.logger.error(`Cache invalidation error for pattern ${pattern}:`, error.message, 'CacheService');
    }
  }

  // Inventory-specific cache methods
  async cacheInventoryList(filters: any, data: any[], ttl: number = 600): Promise<void> {
    const key = `inventory:list:${this.hashFilters(filters)}`;
    await this.set(key, data, ttl);
  }

  async getCachedInventoryList(filters: any): Promise<any[] | null> {
    const key = `inventory:list:${this.hashFilters(filters)}`;
    return this.get(key);
  }

  async cacheInventoryItem(stockCode: string, data: any, ttl: number = 900): Promise<void> {
    const key = `inventory:item:${stockCode}`;
    await this.set(key, data, ttl);
  }

  async getCachedInventoryItem(stockCode: string): Promise<any | null> {
    const key = `inventory:item:${stockCode}`;
    return this.get(key);
  }

  async invalidateInventoryCache(): Promise<void> {
    await this.invalidatePattern('inventory:*');
  }

  // Dashboard cache methods
  async cacheDashboardStats(data: any, ttl: number = 300): Promise<void> {
    await this.set('dashboard:stats', data, ttl);
  }

  async getCachedDashboardStats(): Promise<any | null> {
    return this.get('dashboard:stats');
  }

  private formatKey(key: string): string {
    return `flowq:${key}`;
  }

  private hashFilters(filters: any): string {
    // Simple hash for filter object
    return Buffer.from(JSON.stringify(filters)).toString('base64').substring(0, 16);
  }
}