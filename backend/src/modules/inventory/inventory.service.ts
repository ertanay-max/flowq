import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryDto } from '../discovery/dto/inventory.dto';

interface FindAllOptions {
  page: number;
  limit: number;
  search?: string;
}

interface PaginatedResult {
  data: any[]; // Allow all columns from database
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(options: FindAllOptions): Promise<PaginatedResult> {
    const { page, limit, search } = options;
    const skip = (page - 1) * limit;

    // Build search conditions
    const where: any = {};
    if (search) {
      where.OR = [
        { stockCode: { contains: search, mode: 'insensitive' } },
        { stockName: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { supplier: { contains: search, mode: 'insensitive' } },
      ];
    }

    try {
      // Get total count for pagination
      const total = await this.prisma.inventory.count({ where });

      // Get paginated data - return ALL columns
      const items = await this.prisma.inventory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { stockName: 'asc' },
        // No select - return all columns from database
      });

      // Return all data without transformation - preserve all database columns
      const data = items;

      const totalPages = Math.ceil(total / limit);

      return {
        data,
        meta: {
          total,
          page,
          limit,
          totalPages,
        }
      };
    } catch (error) {
      this.logger.error('Failed to fetch inventory:', error);
      throw error;
    }
  }
}