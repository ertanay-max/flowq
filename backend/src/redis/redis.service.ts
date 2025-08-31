import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: RedisClientType;
  private readonly logger = new Logger(RedisService.name);

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    this.logger.warn('Redis disabled for development');
    // Redis disabled to prevent connection issues
    return;
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.disconnect();
      this.logger.log('Redis connection closed');
    }
  }

  async get(key: string): Promise<string | null> {
    try {
      if (!this.client?.isOpen) {
        this.logger.warn('Redis client not connected');
        return null;
      }
      const result = await this.client.get(key);
      return result as string | null;
    } catch (error) {
      this.logger.error(`Error getting key ${key}:`, error);
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<boolean> {
    try {
      if (!this.client?.isOpen) {
        this.logger.warn('Redis client not connected');
        return false;
      }
      
      if (ttlSeconds) {
        await this.client.setEx(key, ttlSeconds, value);
      } else {
        await this.client.set(key, value);
      }
      return true;
    } catch (error) {
      this.logger.error(`Error setting key ${key}:`, error);
      return false;
    }
  }

  async del(key: string): Promise<boolean> {
    try {
      if (!this.client?.isOpen) {
        this.logger.warn('Redis client not connected');
        return false;
      }
      await this.client.del(key);
      return true;
    } catch (error) {
      this.logger.error(`Error deleting key ${key}:`, error);
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      if (!this.client?.isOpen) {
        this.logger.warn('Redis client not connected');
        return false;
      }
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      this.logger.error(`Error checking existence of key ${key}:`, error);
      return false;
    }
  }

  async ping(): Promise<boolean> {
    try {
      if (!this.client?.isOpen) {
        return false;
      }
      await this.client.ping();
      return true;
    } catch (error) {
      this.logger.error('Redis ping failed:', error);
      return false;
    }
  }

  getClient(): RedisClientType | null {
    return this.client?.isOpen ? this.client : null;
  }
}