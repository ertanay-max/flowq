import { Controller, Get, Post, Body, Query, UseGuards, Res, StreamableFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { SendEmailReportDto, ExportReportDto } from './dto/report.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post('send-email')
  @ApiOperation({ summary: 'Send report via email' })
  @ApiResponse({ status: 200, description: 'Email sent successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async sendEmailReport(@Body() sendEmailDto: SendEmailReportDto) {
    return this.reportsService.sendEmailReport(sendEmailDto);
  }

  @Get('export/excel')
  @ApiOperation({ summary: 'Export report as Excel file' })
  @ApiResponse({ status: 200, description: 'Excel file generated successfully' })
  async exportExcel(@Query() exportDto: ExportReportDto, @Res() res: Response) {
    const buffer = await this.reportsService.exportToExcel(exportDto);
    const filename = `${exportDto.type}-report-${new Date().toISOString().split('T')[0]}.xlsx`;
    
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    
    res.send(buffer);
  }

  @Get('export/csv')
  @ApiOperation({ summary: 'Export report as CSV file' })
  @ApiResponse({ status: 200, description: 'CSV file generated successfully' })
  async exportCSV(@Query() exportDto: ExportReportDto, @Res() res: Response) {
    const csv = await this.reportsService.exportToCSV(exportDto);
    const filename = `${exportDto.type}-report-${new Date().toISOString().split('T')[0]}.csv`;
    
    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    
    res.send(csv);
  }

  @Get('data')
  @ApiOperation({ summary: 'Get report data' })
  @ApiResponse({ status: 200, description: 'Report data retrieved successfully' })
  async getReportData(@Query() exportDto: ExportReportDto) {
    return this.reportsService.generateReport(exportDto);
  }
}