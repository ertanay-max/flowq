import { Injectable, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class HealthService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private httpService: HttpService,
    private config: ConfigService,
  ) {}

  async getHealth() {
    const checks = await Promise.allSettled([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    const isHealthy = checks.every(check => check.status === 'fulfilled');

    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
    };
  }

  async getLiveness() {
    return {
      status: 'alive',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      pid: process.pid,
      memory: process.memoryUsage(),
    };
  }

  async getReadiness() {
    try {
      const [dbCheck, redisCheck] = await Promise.allSettled([
        this.checkDatabase(),
        this.checkRedis(),
      ]);

      const isReady = dbCheck.status === 'fulfilled' && redisCheck.status === 'fulfilled';

      if (!isReady) {
        return {
          status: 'not ready',
          timestamp: new Date().toISOString(),
          checks: {
            database: dbCheck.status === 'fulfilled' ? 'ok' : 'failed',
            redis: redisCheck.status === 'fulfilled' ? 'ok' : 'failed',
          },
        };
      }

      return {
        status: 'ready',
        timestamp: new Date().toISOString(),
        checks: {
          database: 'ok',
          redis: 'ok',
        },
      };
    } catch (error) {
      return {
        status: 'not ready',
        timestamp: new Date().toISOString(),
        error: error.message,
      };
    }
  }

  async getDetailedHealth() {
    const startTime = Date.now();

    const [dbCheck, redisCheck, externalApiCheck] = await Promise.allSettled([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkExternalApi(),
    ]);

    const responseTime = Date.now() - startTime;

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      responseTime: `${responseTime}ms`,
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      checks: {
        database: {
          status: dbCheck.status === 'fulfilled' ? 'healthy' : 'unhealthy',
          responseTime: dbCheck.status === 'fulfilled' ? `${(dbCheck.value as any)?.responseTime}ms` : 'N/A',
          details: dbCheck.status === 'rejected' ? dbCheck.reason?.message : 'Connected',
        },
        redis: {
          status: redisCheck.status === 'fulfilled' ? 'healthy' : 'unhealthy',
          responseTime: redisCheck.status === 'fulfilled' ? `${(redisCheck.value as any)?.responseTime}ms` : 'N/A',
          details: redisCheck.status === 'rejected' ? redisCheck.reason?.message : 'Connected',
        },
        externalApi: {
          status: externalApiCheck.status === 'fulfilled' ? 'healthy' : 'unhealthy',
          responseTime: externalApiCheck.status === 'fulfilled' ? `${(externalApiCheck.value as any)?.responseTime}ms` : 'N/A',
          details: externalApiCheck.status === 'rejected' ? externalApiCheck.reason?.message : 'Available',
        },
      },
      system: {
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
        pid: process.pid,
        platform: process.platform,
        nodeVersion: process.version,
      },
    };
  }

  private async checkDatabase() {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { responseTime: Date.now() - start };
    } catch (error) {
      throw new Error(`Database connection failed: ${error.message}`);
    }
  }

  private async checkRedis() {
    const start = Date.now();
    try {
      const client = this.redis.getClient();
      await client.ping();
      return { responseTime: Date.now() - start };
    } catch (error) {
      throw new Error(`Redis connection failed: ${error.message}`);
    }
  }

  private async checkExternalApi() {
    const start = Date.now();
    try {
      const apiUrl = this.config.get<string>('API_BASE_URL');
      if (!apiUrl) {
        throw new Error('External API URL not configured');
      }

      const response = await this.httpService.axiosRef.get(`${apiUrl}/health`, {
        timeout: 5000,
        headers: {
          'User-Agent': 'FlowQ-HealthCheck/1.0',
        },
      });

      if (response.status !== 200) {
        throw new Error(`External API returned status: ${response.status}`);
      }

      return { responseTime: Date.now() - start };
    } catch (error) {
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        throw new Error('External API unreachable');
      }
      throw new Error(`External API check failed: ${error.message}`);
    }
  }
}