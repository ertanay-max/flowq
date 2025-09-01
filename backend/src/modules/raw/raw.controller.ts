import { Controller, Get, Param, Query, UseGuards, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/v1/raw')
@UseGuards(JwtAuthGuard)
export class RawController {
  private token: string;
  private tokenExpiry: Date;

  constructor(private readonly httpService: HttpService) {}

  // Basic auth for third-party API
  private getAuth() {
    const username = process.env.THIRD_PARTY_USERNAME || 'apiuser_local';
    const password = process.env.THIRD_PARTY_PASSWORD || 'x6TZluUgNl3zlMyt';
    return { username, password };
  }

  @Get(':type')
  async getRawData(
    @Param('type') type: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 25
  ) {
    const validTypes = ['inventory', 'sales', 'purchases'];
    if (!validTypes.includes(type)) {
      throw new HttpException('Invalid type. Use: inventory, sales, purchases', HttpStatus.BAD_REQUEST);
    }

    // Map to correct endpoints with date ranges
    const endpoints = {
      inventory: process.env.THIRD_PARTY_INVENTORY_ENDPOINT || '/api/satis-alis-envanter/get-envanter',
      sales: process.env.THIRD_PARTY_SALES_ENDPOINT || '/api/satis-alis-envanter/get-satislar?beginDate=01.01.2025',
      purchases: process.env.THIRD_PARTY_PURCHASES_ENDPOINT || '/api/satis-alis-envanter/get-alislar?beginDate=01.01.2025'
    };

    const endpoint = endpoints[type];
    const apiBaseUrl = process.env.THIRD_PARTY_API_URL || 'http://10.12.15.4:8098';

    try {
      console.log(`Fetching raw ${type} data from: ${apiBaseUrl}${endpoint}`);
      
      const auth = this.getAuth();
      const response = await firstValueFrom(
        this.httpService.get(`${apiBaseUrl}${endpoint}`, {
          auth,
          timeout: 30000,
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        })
      );

      let rawData = response.data;
      let dataArray: any[] = [];

      // Handle different response structures
      if (Array.isArray(rawData)) {
        dataArray = rawData;
      } else if (rawData && typeof rawData === 'object') {
        // Handle nested structures
        if (rawData.envanter && Array.isArray(rawData.envanter)) {
          dataArray = rawData.envanter;
        } else if (rawData.satislar && Array.isArray(rawData.satislar)) {
          dataArray = rawData.satislar;
        } else if (rawData.alislar && Array.isArray(rawData.alislar)) {
          dataArray = rawData.alislar;
        } else {
          // Single object response
          dataArray = [rawData];
        }
      }

      console.log(`Raw ${type} data: ${dataArray.length} records, ${dataArray.length > 0 ? Object.keys(dataArray[0]).length : 0} columns`);

      // Apply pagination
      const total = dataArray.length;
      const start = (page - 1) * limit;
      const paginatedData = dataArray.slice(start, start + limit);

      // Get column info from first record
      const columns = paginatedData.length > 0 ? Object.keys(paginatedData[0]).length : 0;

      return {
        success: true,
        data: paginatedData,
        total,
        page: Number(page),
        limit: Number(limit),
        columns,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      };

    } catch (error) {
      console.error(`External API error for ${type}:`, error.message);
      
      // Better error handling
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
        
        throw new HttpException(
          `External API returned ${error.response.status}: ${error.response.statusText}`, 
          HttpStatus.BAD_GATEWAY
        );
      } else if (error.request) {
        throw new HttpException('No response from external API', HttpStatus.SERVICE_UNAVAILABLE);
      } else {
        throw new HttpException(`Failed to fetch ${type} data: ${error.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
      }
    }
  }

  @Get(':type/schema')
  async getSchema(@Param('type') type: string) {
    const validTypes = ['inventory', 'sales', 'purchases'];
    if (!validTypes.includes(type)) {
      throw new HttpException('Invalid type', HttpStatus.BAD_REQUEST);
    }

    try {
      // Fetch one record to get schema
      const result = await this.getRawData(type, 1, 1);
      
      if (result.data && result.data.length > 0) {
        const sample = result.data[0];
        const schema = Object.keys(sample).map(key => ({
          name: key,
          type: typeof sample[key],
          sample: sample[key]
        }));

        return {
          type,
          columns: schema.length,
          schema,
          totalRecords: result.total
        };
      } else {
        return {
          type,
          columns: 0,
          schema: [],
          totalRecords: 0
        };
      }
    } catch (error) {
      throw new HttpException(`Failed to get schema for ${type}`, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}