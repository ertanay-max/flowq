import { IsString, IsOptional, IsDate, IsEnum, IsArray, IsEmail } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export enum ReportType {
  SALES = 'sales',
  PURCHASES = 'purchases',
  INVENTORY = 'inventory',
  COMBINED = 'combined',
}

export enum ExportFormat {
  EXCEL = 'excel',
  CSV = 'csv',
  PDF = 'pdf',
}

export enum DateRangePreset {
  TODAY = 'today',
  YESTERDAY = 'yesterday',
  LAST_7_DAYS = 'last-7-days',
  LAST_30_DAYS = 'last-30-days',
  THIS_MONTH = 'this-month',
  LAST_MONTH = 'last-month',
  THIS_QUARTER = 'this-quarter',
  LAST_QUARTER = 'last-quarter',
  THIS_YEAR = 'this-year',
  LAST_YEAR = 'last-year',
  CUSTOM = 'custom',
}

export class CreateReportDto {
  @ApiProperty({ enum: ReportType, description: 'Type of report' })
  @IsEnum(ReportType)
  type: ReportType;

  @ApiProperty({ description: 'Report name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Report description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: DateRangePreset, required: false })
  @IsOptional()
  @IsEnum(DateRangePreset)
  dateRangePreset?: DateRangePreset;

  @ApiProperty({ description: 'Start date for custom range', required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiProperty({ description: 'End date for custom range', required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiProperty({ description: 'Additional filters as JSON', required: false })
  @IsOptional()
  filters?: any;
}

export class SendEmailReportDto {
  @ApiProperty({ enum: ReportType, description: 'Type of report' })
  @IsEnum(ReportType)
  type: ReportType;

  @ApiProperty({ type: [String], description: 'Email recipients' })
  @IsArray()
  @IsEmail({}, { each: true })
  recipients: string[];

  @ApiProperty({ enum: ExportFormat, description: 'Export format' })
  @IsEnum(ExportFormat)
  format: ExportFormat;

  @ApiProperty({ enum: DateRangePreset, required: false })
  @IsOptional()
  @IsEnum(DateRangePreset)
  dateRangePreset?: DateRangePreset;

  @ApiProperty({ description: 'Start date for custom range', required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiProperty({ description: 'End date for custom range', required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiProperty({ description: 'Email subject', required: false })
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiProperty({ description: 'Email message', required: false })
  @IsOptional()
  @IsString()
  message?: string;

  @ApiProperty({ description: 'Additional filters as JSON', required: false })
  @IsOptional()
  filters?: any;
}

export class ExportReportDto {
  @ApiProperty({ enum: ReportType, description: 'Type of report' })
  @IsEnum(ReportType)
  type: ReportType;

  @ApiProperty({ enum: ExportFormat, description: 'Export format' })
  @IsEnum(ExportFormat)
  format: ExportFormat;

  @ApiProperty({ enum: DateRangePreset, required: false })
  @IsOptional()
  @IsEnum(DateRangePreset)
  dateRangePreset?: DateRangePreset;

  @ApiProperty({ description: 'Start date for custom range', required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiProperty({ description: 'End date for custom range', required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiProperty({ description: 'Additional filters as JSON', required: false })
  @IsOptional()
  filters?: any;
}