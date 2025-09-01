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
    const { page = 1, limit = 50, search, startDate, endDate, sortBy = 'tarih', sortOrder = 'desc' } = filterDto;

    const skip = (page - 1) * limit;
    const take = Math.min(limit, 100); // Max 100 items per page

    try {
      // Use rawApiData-based view instead of wrong normalized fields
      const whereClause = [];
      const params = [];
      
      if (search) {
        whereClause.push(`(tedarikci_adi ILIKE $${params.length + 1} OR stok_adi ILIKE $${params.length + 2} OR stok_kodu ILIKE $${params.length + 3})`);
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
      const validSortColumns = ['tarih', 'fatura_no', 'alis_tutar', 'tedarikci_adi', 'stok_adi'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'tarih';
      const sortDirection = sortOrder === 'asc' ? 'ASC' : 'DESC';

      // Get data from purchases_real view which uses rawApiData
      const purchasesQuery = `
        SELECT 
          id, fatura_no, fatura_seri, e_fatura_no, tedarikci_adi, tedarikci_kodu,
          stok_kodu, stok_adi, alis_tutar, usd_toplam, orijinal_toplam, miktar,
          kategori_1, kategori_2, kategori_3, marka, tarih, donem, vade,
          alis_doviz, stok_doviz, sync_timestamp
        FROM purchases_real 
        ${whereSQL}
        ORDER BY ${sortColumn} ${sortDirection}
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `;
      
      const countQuery = `
        SELECT COUNT(*) as total FROM purchases_real ${whereSQL}
      `;

      params.push(take, skip);

      const [purchasesResult, countResult] = await Promise.all([
        this.prisma.$queryRawUnsafe(purchasesQuery, ...params),
        this.prisma.$queryRawUnsafe(countQuery, ...params.slice(0, -2)), // Remove LIMIT/OFFSET params for count
      ]);

      const purchasesData = purchasesResult as any[];
      const countData = countResult as any[];
      const total = parseInt(countData[0]?.total || '0');

      // Convert BigInt to strings for JSON serialization
      const serializedData = purchasesData.map(row => ({
        ...row,
        fatura_no: row.fatura_no ? row.fatura_no.toString() : null,
        sira: row.sira ? row.sira.toString() : null,
        id: row.id ? row.id.toString() : null,
      }));

      this.logger.log(`Retrieved ${purchasesData.length} purchases from purchases_real view (total: ${total})`);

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
      this.logger.error('Error fetching purchases from purchases_real view:', error.message);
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