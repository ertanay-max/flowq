import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSaleDto, UpdateSaleDto, SalesFilterDto, SaleStatus } from './dto/sale.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SalesService {
  private readonly logger = new Logger(SalesService.name);

  constructor(private prisma: PrismaService) {}

  async create(createSaleDto: CreateSaleDto) {
    const { saleItems, ...saleData } = createSaleDto;

    // Calculate totals
    let totalAmount = 0;
    let vatAmount = 0;

    const itemsWithTotals = saleItems.map(item => {
      const itemTotal = item.quantity * item.unitPrice;
      const itemVat = itemTotal * (item.vatRate || 0) / 100;
      totalAmount += itemTotal;
      vatAmount += itemVat;

      return {
        ...item,
        totalAmount: itemTotal,
      };
    });

    // Apply discount
    const discountAmount = saleData.discountAmount || 0;
    totalAmount = Math.max(0, totalAmount - discountAmount);

    try {
      const sale = await this.prisma.sale.create({
        data: {
          ...saleData,
          totalAmount,
          vatAmount,
          discountAmount,
          saleItems: {
            create: itemsWithTotals,
          },
        },
        include: {
          saleItems: {
            include: {
              inventory: {
                select: {
                  stockCode: true,
                  stockName: true,
                  unit: true,
                },
              },
            },
          },
        },
      });

      return sale;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new BadRequestException('Sale number already exists');
        }
      }
      throw error;
    }
  }

  async findAll(filterDto: SalesFilterDto) {
    const { page = 1, limit = 50, search, startDate, endDate, sortBy = 'tarih', sortOrder = 'desc' } = filterDto;

    const skip = (page - 1) * limit;
    const take = Math.min(limit, 100); // Max 100 items per page

    try {
      // Use rawApiData-based view instead of wrong normalized fields
      const whereClause = [];
      const params = [];
      
      if (search) {
        whereClause.push(`(musteri_adi ILIKE $${params.length + 1} OR stok_adi ILIKE $${params.length + 2} OR stok_kodu ILIKE $${params.length + 3})`);
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }

      if (startDate) {
        whereClause.push(`tarih >= $${params.length + 1}`);
        params.push(startDate);
      }

      if (endDate) {
        whereClause.push(`tarih <= $${params.length + 1}`);
        params.push(endDate);
      }

      const whereSQL = whereClause.length > 0 ? `WHERE ${whereClause.join(' AND ')}` : '';
      
      // Valid sort columns
      const validSortColumns = ['tarih', 'fatura_no', 'satis_tutar', 'musteri_adi', 'stok_adi'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'tarih';
      const sortDirection = sortOrder === 'asc' ? 'ASC' : 'DESC';

      // Get data from sales_real view which uses rawApiData
      const salesQuery = `
        SELECT 
          id, fatura_no, musteri_adi, musteri_kodu, stok_kodu, stok_adi,
          satis_tutar, usd_satis, usd_alis, miktar, kategori_1, kategori_2, 
          kategori_3, marka, temsilci, tarih, doviz, vade,
          sync_timestamp
        FROM sales_real 
        ${whereSQL}
        ORDER BY ${sortColumn} ${sortDirection}
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `;
      
      const countQuery = `
        SELECT COUNT(*) as total FROM sales_real ${whereSQL}
      `;

      params.push(take, skip);

      const [salesResult, countResult] = await Promise.all([
        this.prisma.$queryRawUnsafe(salesQuery, ...params),
        this.prisma.$queryRawUnsafe(countQuery, ...params.slice(0, -2)), // Remove LIMIT/OFFSET params for count
      ]);

      const salesData = salesResult as any[];
      const countData = countResult as any[];
      const total = parseInt(countData[0]?.total || '0');

      // Convert BigInt to strings for JSON serialization
      const serializedData = salesData.map(row => ({
        ...row,
        fatura_no: row.fatura_no ? row.fatura_no.toString() : null,
        id: row.id ? row.id.toString() : null,
      }));

      this.logger.log(`Retrieved ${salesData.length} sales from sales_real view (total: ${total})`);

      return {
        data: serializedData,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      this.logger.error('Error fetching sales from sales_real view:', error.message);
      throw error;
    }
  }

  async findOne(id: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        saleItems: {
          include: {
            inventory: {
              select: {
                stockCode: true,
                stockName: true,
                unit: true,
                category: true,
              },
            },
          },
        },
      },
    });

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    return sale;
  }

  async findBySaleNumber(saleNumber: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { saleNumber },
      include: {
        saleItems: {
          include: {
            inventory: {
              select: {
                stockCode: true,
                stockName: true,
                unit: true,
                category: true,
              },
            },
          },
        },
      },
    });

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    return sale;
  }

  async update(id: string, updateSaleDto: UpdateSaleDto) {
    const existingSale = await this.findOne(id);

    const updatedSale = await this.prisma.sale.update({
      where: { id },
      data: updateSaleDto,
      include: {
        saleItems: {
          include: {
            inventory: {
              select: {
                stockCode: true,
                stockName: true,
                unit: true,
              },
            },
          },
        },
      },
    });

    return updatedSale;
  }

  async remove(id: string) {
    const existingSale = await this.findOne(id);

    await this.prisma.sale.delete({
      where: { id },
    });

    return { message: 'Sale deleted successfully' };
  }

  async getStats(startDate?: Date, endDate?: Date) {
    const where: Prisma.SaleWhereInput = {};

    if (startDate || endDate) {
      where.saleDate = {};
      if (startDate) where.saleDate.gte = startDate;
      if (endDate) where.saleDate.lte = endDate;
    }

    const [totalSales, totalAmount, salesByStatus] = await Promise.all([
      this.prisma.sale.count({ where }),
      this.prisma.sale.aggregate({
        where,
        _sum: { totalAmount: true },
      }),
      this.prisma.sale.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      totalSales,
      totalAmount: totalAmount._sum.totalAmount || 0,
      salesByStatus: salesByStatus.map(item => ({
        status: item.status,
        count: item._count._all,
        totalAmount: item._sum.totalAmount || 0,
      })),
    };
  }

  async getTopProducts(limit = 10, startDate?: Date, endDate?: Date) {
    const where: Prisma.SaleWhereInput = {};

    if (startDate || endDate) {
      where.saleDate = {};
      if (startDate) where.saleDate.gte = startDate;
      if (endDate) where.saleDate.lte = endDate;
    }

    const topProducts = await this.prisma.saleItem.groupBy({
      by: ['inventoryId'],
      where: {
        sale: where,
      },
      _sum: {
        quantity: true,
        totalAmount: true,
      },
      _count: {
        _all: true,
      },
      orderBy: {
        _sum: {
          totalAmount: 'desc',
        },
      },
      take: limit,
    });

    const productsWithDetails = await Promise.all(
      topProducts.map(async (item) => {
        const inventory = await this.prisma.inventory.findUnique({
          where: { id: item.inventoryId },
          select: {
            stockCode: true,
            stockName: true,
            unit: true,
            category: true,
          },
        });

        return {
          ...inventory,
          totalQuantity: item._sum.quantity || 0,
          totalAmount: item._sum.totalAmount || 0,
          salesCount: item._count._all,
        };
      })
    );

    return productsWithDetails;
  }

}