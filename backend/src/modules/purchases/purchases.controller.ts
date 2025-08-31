import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto, UpdatePurchaseDto, PurchasesFilterDto } from './dto/purchase.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('purchases')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new purchase' })
  @ApiResponse({ status: 201, description: 'Purchase created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  create(@Body() createPurchaseDto: CreatePurchaseDto) {
    return this.purchasesService.create(createPurchaseDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all purchases with filtering and pagination' })
  @ApiResponse({ status: 200, description: 'Purchases retrieved successfully' })
  @ApiQuery({ name: 'search', required: false, description: 'Search by supplier name, purchase number, or email' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter from date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter to date (ISO format)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 50, max: 100)' })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort field' })
  @ApiQuery({ name: 'sortOrder', required: false, description: 'Sort order (asc/desc)' })
  findAll(@Query() filterDto: PurchasesFilterDto) {
    return this.purchasesService.findAll(filterDto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get purchases statistics' })
  @ApiResponse({ status: 200, description: 'Purchase statistics retrieved successfully' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter from date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter to date (ISO format)' })
  getStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.purchasesService.getStats(start, end);
  }

  @Get('top-suppliers')
  @ApiOperation({ summary: 'Get top suppliers by purchase amount' })
  @ApiResponse({ status: 200, description: 'Top suppliers retrieved successfully' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of suppliers (default: 10)' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter from date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter to date (ISO format)' })
  getTopSuppliers(
    @Query('limit') limit?: number,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.purchasesService.getTopSuppliers(limit, start, end);
  }

  @Get('top-products')
  @ApiOperation({ summary: 'Get top purchased products' })
  @ApiResponse({ status: 200, description: 'Top purchased products retrieved successfully' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of products (default: 10)' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter from date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter to date (ISO format)' })
  getTopPurchasedProducts(
    @Query('limit') limit?: number,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.purchasesService.getTopPurchasedProducts(limit, start, end);
  }


  @Get(':id')
  @ApiOperation({ summary: 'Get purchase by ID' })
  @ApiResponse({ status: 200, description: 'Purchase retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  findOne(@Param('id') id: string) {
    return this.purchasesService.findOne(id);
  }

  @Get('by-number/:purchaseNumber')
  @ApiOperation({ summary: 'Get purchase by purchase number' })
  @ApiResponse({ status: 200, description: 'Purchase retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  findByPurchaseNumber(@Param('purchaseNumber') purchaseNumber: string) {
    return this.purchasesService.findByPurchaseNumber(purchaseNumber);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update purchase' })
  @ApiResponse({ status: 200, description: 'Purchase updated successfully' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  update(@Param('id') id: string, @Body() updatePurchaseDto: UpdatePurchaseDto) {
    return this.purchasesService.update(id, updatePurchaseDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete purchase' })
  @ApiResponse({ status: 200, description: 'Purchase deleted successfully' })
  @ApiResponse({ status: 404, description: 'Purchase not found' })
  remove(@Param('id') id: string) {
    return this.purchasesService.remove(id);
  }
}