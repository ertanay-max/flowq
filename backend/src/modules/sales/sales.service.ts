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
    const { page = 1, limit = 50, search, startDate, endDate, status, sortBy = 'saleDate', sortOrder = 'desc' } = filterDto;

    const skip = (page - 1) * limit;
    const take = Math.min(limit, 100); // Max 100 items per page

    // Build where clause
    const where: Prisma.SaleWhereInput = {};

    if (search) {
      where.OR = [
        { customerName: { contains: search, mode: 'insensitive' } },
        { saleNumber: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (startDate || endDate) {
      where.saleDate = {};
      if (startDate) where.saleDate.gte = startDate;
      if (endDate) where.saleDate.lte = endDate;
    }

    if (status) {
      where.status = status;
    }

    // Build orderBy clause
    const orderBy: Prisma.SaleOrderByWithRelationInput = {};
    if (sortBy) {
      if (sortBy in { saleDate: true, createdAt: true, totalAmount: true, customerName: true, saleNumber: true }) {
        orderBy[sortBy] = sortOrder;
      } else {
        orderBy.saleDate = 'desc';
      }
    }

    try {
      // Database-first approach: Always get data from database
      const [sales, total] = await Promise.all([
        this.prisma.sale.findMany({
          where,
          skip,
          take,
          orderBy,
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
        }),
        this.prisma.sale.count({ where }),
      ]);

      this.logger.log(`Retrieved ${sales.length} sales from database (total: ${total})`);

      return {
        data: sales,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      this.logger.error('Error fetching sales from database:', error.message);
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