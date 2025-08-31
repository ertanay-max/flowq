import { IsString, IsOptional, IsNumber, IsDate, IsEnum, IsArray, ValidateNested } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export enum PurchaseStatus {
  ORDERED = 'ORDERED',
  RECEIVED = 'RECEIVED',
  CANCELLED = 'CANCELLED',
  RETURNED = 'RETURNED',
}

export class CreatePurchaseItemDto {
  @ApiProperty({ description: 'Inventory ID' })
  @IsString()
  inventoryId: string;

  @ApiProperty({ description: 'Quantity' })
  @IsNumber()
  quantity: number;

  @ApiProperty({ description: 'Unit Price' })
  @IsNumber()
  unitPrice: number;

  @ApiProperty({ description: 'VAT Rate', required: false })
  @IsOptional()
  @IsNumber()
  vatRate?: number;
}

export class CreatePurchaseDto {
  @ApiProperty({ description: 'Purchase Number' })
  @IsString()
  purchaseNumber: string;

  @ApiProperty({ description: 'Supplier Name' })
  @IsString()
  supplierName: string;

  @ApiProperty({ description: 'Supplier Email', required: false })
  @IsOptional()
  @IsString()
  supplierEmail?: string;

  @ApiProperty({ description: 'Supplier Phone', required: false })
  @IsOptional()
  @IsString()
  supplierPhone?: string;

  @ApiProperty({ description: 'Purchase Date' })
  @Type(() => Date)
  @IsDate()
  purchaseDate: Date;

  @ApiProperty({ description: 'Discount Amount', required: false })
  @IsOptional()
  @IsNumber()
  discountAmount?: number;

  @ApiProperty({ enum: PurchaseStatus, required: false })
  @IsOptional()
  @IsEnum(PurchaseStatus)
  status?: PurchaseStatus;

  @ApiProperty({ description: 'Payment Method', required: false })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiProperty({ description: 'Notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ type: [CreatePurchaseItemDto], description: 'Purchase Items' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseItemDto)
  purchaseItems: CreatePurchaseItemDto[];
}

export class UpdatePurchaseDto {
  @ApiProperty({ description: 'Supplier Name', required: false })
  @IsOptional()
  @IsString()
  supplierName?: string;

  @ApiProperty({ description: 'Supplier Email', required: false })
  @IsOptional()
  @IsString()
  supplierEmail?: string;

  @ApiProperty({ description: 'Supplier Phone', required: false })
  @IsOptional()
  @IsString()
  supplierPhone?: string;

  @ApiProperty({ description: 'Discount Amount', required: false })
  @IsOptional()
  @IsNumber()
  discountAmount?: number;

  @ApiProperty({ enum: PurchaseStatus, required: false })
  @IsOptional()
  @IsEnum(PurchaseStatus)
  status?: PurchaseStatus;

  @ApiProperty({ description: 'Payment Method', required: false })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiProperty({ description: 'Notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class PurchasesFilterDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiProperty({ enum: PurchaseStatus, required: false })
  @IsOptional()
  @IsEnum(PurchaseStatus)
  status?: PurchaseStatus;

  @ApiProperty({ required: false, default: 1 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  page?: number = 1;

  @ApiProperty({ required: false, default: 50 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  limit?: number = 50;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiProperty({ required: false, enum: ['asc', 'desc'] })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}