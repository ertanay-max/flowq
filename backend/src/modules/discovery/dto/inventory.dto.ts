import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional } from 'class-validator';

export class InventoryDto {
  @ApiProperty({ description: 'Stock code', example: 'STK001' })
  @IsString()
  stockCode: string;

  @ApiProperty({ description: 'Stock name', example: 'Product Name' })
  @IsString()
  stockName: string;

  @ApiProperty({ description: 'Unit', example: 'Adet', required: false })
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiProperty({ description: 'Quantity', example: 100 })
  @IsNumber()
  quantity: number;

  @ApiProperty({ description: 'Price', example: 29.99 })
  @IsNumber()
  price: number;

  @ApiProperty({ description: 'VAT rate', example: 18 })
  @IsNumber()
  vatRate: number;

  @ApiProperty({ description: 'Barcode', required: false })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiProperty({ description: 'Category', required: false })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiProperty({ description: 'Supplier', required: false })
  @IsString()
  @IsOptional()
  supplier?: string;
}

export class InventoryStatsDto {
  @ApiProperty({ description: 'Total items count' })
  totalItems: number;

  @ApiProperty({ description: 'Total inventory value' })
  totalValue: number;

  @ApiProperty({ description: 'Number of categories' })
  categories: number;

  @ApiProperty({ description: 'Number of suppliers' })
  suppliers: number;

  @ApiProperty({ description: 'Last synchronization date' })
  lastSync: Date;
}