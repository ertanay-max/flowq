import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePurchaseDto, UpdatePurchaseDto, PurchasesFilterDto, PurchaseStatus } from './dto/purchase.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class PurchasesService {
  private readonly logger = new Logger(PurchasesService.name);

  constructor(private prisma: PrismaService) {}

  async create(createPurchaseDto: CreatePurchaseDto) {
    const { purchaseItems, ...purchaseData } = createPurchaseDto;

    // Calculate totals
    let totalAmount = 0;
    let vatAmount = 0;

    const itemsWithTotals = purchaseItems.map(item => {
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
    const discountAmount = purchaseData.discountAmount || 0;
    totalAmount = Math.max(0, totalAmount - discountAmount);

    try {
      const purchase = await this.prisma.purchase.create({
        data: {
          ...purchaseData,
          totalAmount,
          vatAmount,
          discountAmount,
          purchaseItems: {
            create: itemsWithTotals,
          },
        },
        include: {
          purchaseItems: {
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

      return purchase;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new BadRequestException('Purchase number already exists');
        }
      }
      throw error;
    }
  }

  async findAll(filterDto: PurchasesFilterDto) {
    const { page = 1, limit = 50, search, startDate, endDate, status, sortBy = 'purchaseDate', sortOrder = 'desc' } = filterDto;

    const skip = (page - 1) * limit;
    const take = Math.min(limit, 100); // Max 100 items per page

    // Build where clause
    const where: Prisma.PurchaseWhereInput = {};

    if (search) {
      where.OR = [
        { supplierName: { contains: search, mode: 'insensitive' } },
        { purchaseNumber: { contains: search, mode: 'insensitive' } },
        { supplierEmail: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (startDate || endDate) {
      where.purchaseDate = {};
      if (startDate) where.purchaseDate.gte = startDate;
      if (endDate) where.purchaseDate.lte = endDate;
    }

    if (status) {
      where.status = status;
    }

    // Build orderBy clause
    const orderBy: Prisma.PurchaseOrderByWithRelationInput = {};
    if (sortBy) {
      if (sortBy in { purchaseDate: true, createdAt: true, totalAmount: true, supplierName: true, purchaseNumber: true }) {
        orderBy[sortBy] = sortOrder;
      } else {
        orderBy.purchaseDate = 'desc';
      }
    }

    try {
      // Database-first approach: Always get data from database
      const [purchases, total] = await Promise.all([
        this.prisma.purchase.findMany({
          where,
          skip,
          take,
          orderBy,
          include: {
            purchaseItems: {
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
        this.prisma.purchase.count({ where }),
      ]);

      this.logger.log(`Retrieved ${purchases.length} purchases from database (total: ${total})`);

      return {
        data: purchases,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      this.logger.error('Error fetching purchases from database:', error.message);
      throw error;
    }
  }

  async findOne(id: string) {
    const purchase = await this.prisma.purchase.findUnique({
      where: { id },
      include: {
        purchaseItems: {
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

    if (!purchase) {
      throw new NotFoundException('Purchase not found');
    }

    return purchase;
  }

  async findByPurchaseNumber(purchaseNumber: string) {
    const purchase = await this.prisma.purchase.findUnique({
      where: { purchaseNumber },
      include: {
        purchaseItems: {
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

    if (!purchase) {
      throw new NotFoundException('Purchase not found');
    }

    return purchase;
  }

  async update(id: string, updatePurchaseDto: UpdatePurchaseDto) {
    const existingPurchase = await this.findOne(id);

    const updatedPurchase = await this.prisma.purchase.update({
      where: { id },
      data: updatePurchaseDto,
      include: {
        purchaseItems: {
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

    return updatedPurchase;
  }

  async remove(id: string) {
    const existingPurchase = await this.findOne(id);

    await this.prisma.purchase.delete({
      where: { id },
    });

    return { message: 'Purchase deleted successfully' };
  }

  async getStats(startDate?: Date, endDate?: Date) {
    const where: Prisma.PurchaseWhereInput = {};

    if (startDate || endDate) {
      where.purchaseDate = {};
      if (startDate) where.purchaseDate.gte = startDate;
      if (endDate) where.purchaseDate.lte = endDate;
    }

    const [totalPurchases, totalAmount, purchasesByStatus] = await Promise.all([
      this.prisma.purchase.count({ where }),
      this.prisma.purchase.aggregate({
        where,
        _sum: { totalAmount: true },
      }),
      this.prisma.purchase.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      totalPurchases,
      totalAmount: totalAmount._sum.totalAmount || 0,
      purchasesByStatus: purchasesByStatus.map(item => ({
        status: item.status,
        count: item._count._all,
        totalAmount: item._sum.totalAmount || 0,
      })),
    };
  }

  async getTopSuppliers(limit = 10, startDate?: Date, endDate?: Date) {
    const where: Prisma.PurchaseWhereInput = {};

    if (startDate || endDate) {
      where.purchaseDate = {};
      if (startDate) where.purchaseDate.gte = startDate;
      if (endDate) where.purchaseDate.lte = endDate;
    }

    const topSuppliers = await this.prisma.purchase.groupBy({
      by: ['supplierName'],
      where,
      _sum: {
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

    return topSuppliers.map(item => ({
      supplierName: item.supplierName,
      totalAmount: item._sum.totalAmount || 0,
      purchaseCount: item._count._all,
    }));
  }

  async getTopPurchasedProducts(limit = 10, startDate?: Date, endDate?: Date) {
    const where: Prisma.PurchaseWhereInput = {};

    if (startDate || endDate) {
      where.purchaseDate = {};
      if (startDate) where.purchaseDate.gte = startDate;
      if (endDate) where.purchaseDate.lte = endDate;
    }

    const topProducts = await this.prisma.purchaseItem.groupBy({
      by: ['inventoryId'],
      where: {
        purchase: where,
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
          purchaseCount: item._count._all,
        };
      })
    );

    return productsWithDetails;
  }

}