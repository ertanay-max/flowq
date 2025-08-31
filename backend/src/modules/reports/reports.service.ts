import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SalesService } from '../sales/sales.service';
import { PurchasesService } from '../purchases/purchases.service';
import { ReportType, ExportFormat, DateRangePreset, CreateReportDto, SendEmailReportDto, ExportReportDto } from './dto/report.dto';
import * as ExcelJS from 'exceljs';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ReportsService {
  private transporter: nodemailer.Transporter;

  constructor(
    private prisma: PrismaService,
    private salesService: SalesService,
    private purchasesService: PurchasesService,
    private configService: ConfigService,
  ) {
    this.initializeEmailTransporter();
  }

  private initializeEmailTransporter() {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST'),
      port: this.configService.get('SMTP_PORT'),
      secure: this.configService.get('SMTP_SECURE') === 'true',
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASSWORD'),
      },
    });
  }

  private getDateRangeFromPreset(preset: DateRangePreset): { startDate: Date; endDate: Date } {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (preset) {
      case DateRangePreset.TODAY:
        return {
          startDate: today,
          endDate: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1)
        };
      
      case DateRangePreset.YESTERDAY:
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        return {
          startDate: yesterday,
          endDate: new Date(yesterday.getTime() + 24 * 60 * 60 * 1000 - 1)
        };
      
      case DateRangePreset.LAST_7_DAYS:
        return {
          startDate: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000),
          endDate: now
        };
      
      case DateRangePreset.LAST_30_DAYS:
        return {
          startDate: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000),
          endDate: now
        };
      
      case DateRangePreset.THIS_MONTH:
        return {
          startDate: new Date(now.getFullYear(), now.getMonth(), 1),
          endDate: now
        };
      
      case DateRangePreset.LAST_MONTH:
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        return {
          startDate: lastMonthStart,
          endDate: new Date(lastMonthEnd.getTime() + 24 * 60 * 60 * 1000 - 1)
        };
      
      default:
        return {
          startDate: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000),
          endDate: now
        };
    }
  }

  async generateReport(exportDto: ExportReportDto) {
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (exportDto.dateRangePreset && exportDto.dateRangePreset !== DateRangePreset.CUSTOM) {
      const dateRange = this.getDateRangeFromPreset(exportDto.dateRangePreset);
      startDate = dateRange.startDate;
      endDate = dateRange.endDate;
    } else if (exportDto.startDate || exportDto.endDate) {
      startDate = exportDto.startDate;
      endDate = exportDto.endDate;
    }

    let data: any;

    switch (exportDto.type) {
      case ReportType.SALES:
        data = await this.salesService.findAll({
          startDate,
          endDate,
          page: 1,
          limit: 10000, // Get all data for export
        });
        break;

      case ReportType.PURCHASES:
        data = await this.purchasesService.findAll({
          startDate,
          endDate,
          page: 1,
          limit: 10000, // Get all data for export
        });
        break;

      case ReportType.INVENTORY:
        data = await this.prisma.inventory.findMany({
          orderBy: { stockName: 'asc' },
        });
        break;

      case ReportType.COMBINED:
        const [salesData, purchasesData, inventoryData] = await Promise.all([
          this.salesService.findAll({ startDate, endDate, page: 1, limit: 1000 }),
          this.purchasesService.findAll({ startDate, endDate, page: 1, limit: 1000 }),
          this.prisma.inventory.findMany({ take: 1000 }),
        ]);
        data = { salesData, purchasesData, inventoryData };
        break;

      default:
        throw new BadRequestException('Invalid report type');
    }

    return data;
  }

  async exportToExcel(exportDto: ExportReportDto): Promise<Buffer> {
    const data = await this.generateReport(exportDto);
    const workbook = new ExcelJS.Workbook();

    switch (exportDto.type) {
      case ReportType.SALES:
        await this.createSalesSheet(workbook, data.data);
        break;

      case ReportType.PURCHASES:
        await this.createPurchasesSheet(workbook, data.data);
        break;

      case ReportType.INVENTORY:
        await this.createInventorySheet(workbook, data);
        break;

      case ReportType.COMBINED:
        await this.createSalesSheet(workbook, data.salesData.data, 'Sales');
        await this.createPurchasesSheet(workbook, data.purchasesData.data, 'Purchases');
        await this.createInventorySheet(workbook, data.inventoryData, 'Inventory');
        break;
    }

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  private async createSalesSheet(workbook: ExcelJS.Workbook, sales: any[], sheetName = 'Satışlar') {
    const worksheet = workbook.addWorksheet(sheetName);
    
    // Headers
    worksheet.columns = [
      { header: 'Satış No', key: 'saleNumber', width: 15 },
      { header: 'Tarih', key: 'saleDate', width: 12 },
      { header: 'Müşteri', key: 'customerName', width: 20 },
      { header: 'Email', key: 'customerEmail', width: 25 },
      { header: 'Toplam Tutar', key: 'totalAmount', width: 15 },
      { header: 'KDV', key: 'vatAmount', width: 12 },
      { header: 'İndirim', key: 'discountAmount', width: 12 },
      { header: 'Durum', key: 'status', width: 12 },
      { header: 'Ödeme Yöntemi', key: 'paymentMethod', width: 15 },
    ];

    // Data rows
    sales.forEach(sale => {
      worksheet.addRow({
        saleNumber: sale.saleNumber,
        saleDate: new Date(sale.saleDate).toLocaleDateString('tr-TR'),
        customerName: sale.customerName,
        customerEmail: sale.customerEmail,
        totalAmount: sale.totalAmount,
        vatAmount: sale.vatAmount,
        discountAmount: sale.discountAmount,
        status: this.translateStatus(sale.status),
        paymentMethod: sale.paymentMethod,
      });
    });

    // Style headers
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };
  }

  private async createPurchasesSheet(workbook: ExcelJS.Workbook, purchases: any[], sheetName = 'Alışlar') {
    const worksheet = workbook.addWorksheet(sheetName);
    
    // Headers
    worksheet.columns = [
      { header: 'Alış No', key: 'purchaseNumber', width: 15 },
      { header: 'Tarih', key: 'purchaseDate', width: 12 },
      { header: 'Tedarikçi', key: 'supplierName', width: 20 },
      { header: 'Email', key: 'supplierEmail', width: 25 },
      { header: 'Toplam Tutar', key: 'totalAmount', width: 15 },
      { header: 'KDV', key: 'vatAmount', width: 12 },
      { header: 'İndirim', key: 'discountAmount', width: 12 },
      { header: 'Durum', key: 'status', width: 12 },
      { header: 'Ödeme Yöntemi', key: 'paymentMethod', width: 15 },
    ];

    // Data rows
    purchases.forEach(purchase => {
      worksheet.addRow({
        purchaseNumber: purchase.purchaseNumber,
        purchaseDate: new Date(purchase.purchaseDate).toLocaleDateString('tr-TR'),
        supplierName: purchase.supplierName,
        supplierEmail: purchase.supplierEmail,
        totalAmount: purchase.totalAmount,
        vatAmount: purchase.vatAmount,
        discountAmount: purchase.discountAmount,
        status: this.translateStatus(purchase.status),
        paymentMethod: purchase.paymentMethod,
      });
    });

    // Style headers
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };
  }

  private async createInventorySheet(workbook: ExcelJS.Workbook, inventory: any[], sheetName = 'Envanter') {
    const worksheet = workbook.addWorksheet(sheetName);
    
    // Headers
    worksheet.columns = [
      { header: 'Stok Kodu', key: 'stockCode', width: 15 },
      { header: 'Stok Adı', key: 'stockName', width: 30 },
      { header: 'Miktar', key: 'quantity', width: 12 },
      { header: 'Birim', key: 'unit', width: 10 },
      { header: 'Fiyat', key: 'price', width: 12 },
      { header: 'KDV Oranı', key: 'vatRate', width: 12 },
      { header: 'Kategori', key: 'category', width: 20 },
      { header: 'Tedarikçi', key: 'supplier', width: 20 },
      { header: 'Barkod', key: 'barcode', width: 15 },
    ];

    // Data rows
    inventory.forEach(item => {
      worksheet.addRow({
        stockCode: item.stockCode,
        stockName: item.stockName,
        quantity: item.quantity,
        unit: item.unit,
        price: item.price,
        vatRate: `%${item.vatRate}`,
        category: item.category,
        supplier: item.supplier,
        barcode: item.barcode,
      });
    });

    // Style headers
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };
  }

  private translateStatus(status: string): string {
    const statusMap = {
      'PENDING': 'Bekliyor',
      'COMPLETED': 'Tamamlandı',
      'CANCELLED': 'İptal Edildi',
      'REFUNDED': 'İade Edildi',
      'ORDERED': 'Sipariş Verildi',
      'RECEIVED': 'Teslim Alındı',
      'RETURNED': 'İade Edildi',
    };
    return statusMap[status] || status;
  }

  async exportToCSV(exportDto: ExportReportDto): Promise<string> {
    const data = await this.generateReport(exportDto);
    let csv = '';

    switch (exportDto.type) {
      case ReportType.SALES:
        csv = this.convertSalesToCSV(data.data);
        break;
      case ReportType.PURCHASES:
        csv = this.convertPurchasesToCSV(data.data);
        break;
      case ReportType.INVENTORY:
        csv = this.convertInventoryToCSV(data);
        break;
    }

    return csv;
  }

  private convertSalesToCSV(sales: any[]): string {
    const headers = ['Satış No', 'Tarih', 'Müşteri', 'Email', 'Toplam Tutar', 'KDV', 'İndirim', 'Durum'];
    const rows = sales.map(sale => [
      sale.saleNumber,
      new Date(sale.saleDate).toLocaleDateString('tr-TR'),
      sale.customerName,
      sale.customerEmail || '',
      sale.totalAmount,
      sale.vatAmount,
      sale.discountAmount,
      this.translateStatus(sale.status),
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  private convertPurchasesToCSV(purchases: any[]): string {
    const headers = ['Alış No', 'Tarih', 'Tedarikçi', 'Email', 'Toplam Tutar', 'KDV', 'İndirim', 'Durum'];
    const rows = purchases.map(purchase => [
      purchase.purchaseNumber,
      new Date(purchase.purchaseDate).toLocaleDateString('tr-TR'),
      purchase.supplierName,
      purchase.supplierEmail || '',
      purchase.totalAmount,
      purchase.vatAmount,
      purchase.discountAmount,
      this.translateStatus(purchase.status),
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  private convertInventoryToCSV(inventory: any[]): string {
    const headers = ['Stok Kodu', 'Stok Adı', 'Miktar', 'Birim', 'Fiyat', 'KDV Oranı', 'Kategori'];
    const rows = inventory.map(item => [
      item.stockCode,
      item.stockName,
      item.quantity,
      item.unit || '',
      item.price,
      `%${item.vatRate}`,
      item.category || '',
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  async sendEmailReport(sendEmailDto: SendEmailReportDto) {
    try {
      let attachment: any;
      let filename: string;

      if (sendEmailDto.format === ExportFormat.EXCEL) {
        const buffer = await this.exportToExcel(sendEmailDto);
        filename = `${sendEmailDto.type}-report-${new Date().toISOString().split('T')[0]}.xlsx`;
        attachment = {
          filename,
          content: buffer,
          contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        };
      } else if (sendEmailDto.format === ExportFormat.CSV) {
        const csv = await this.exportToCSV(sendEmailDto);
        filename = `${sendEmailDto.type}-report-${new Date().toISOString().split('T')[0]}.csv`;
        attachment = {
          filename,
          content: csv,
          contentType: 'text/csv',
        };
      }

      const subject = sendEmailDto.subject || `FlowQ ${sendEmailDto.type.toUpperCase()} Raporu`;
      const message = sendEmailDto.message || `FlowQ ${sendEmailDto.type} raporu ektedir.`;

      await this.transporter.sendMail({
        from: this.configService.get('SMTP_FROM'),
        to: sendEmailDto.recipients.join(','),
        subject,
        html: `
          <h2>FlowQ Rapor</h2>
          <p>${message}</p>
          <p>Rapor tarihi: ${new Date().toLocaleDateString('tr-TR')}</p>
          <p>Bu rapor FlowQ sistemi tarafından otomatik olarak oluşturulmuştur.</p>
        `,
        attachments: attachment ? [attachment] : [],
      });

      return { message: 'Email sent successfully' };
    } catch (error) {
      throw new BadRequestException(`Failed to send email: ${error.message}`);
    }
  }
}