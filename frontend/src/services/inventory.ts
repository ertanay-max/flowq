import { apiService } from './api';
import { InventoryItem, InventoryStats } from '../types/api';

export class InventoryService {
  async getAll(params?: { limit?: number; offset?: number }): Promise<InventoryItem[]> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.offset) queryParams.append('offset', params.offset.toString());
    
    const url = `/api/v1/discovery/inventory${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return apiService.get<InventoryItem[]>(url);
  }

  async getByStockCode(stockCode: string): Promise<InventoryItem> {
    return apiService.get<InventoryItem>(`/api/v1/discovery/inventory/${stockCode}`);
  }

  async getStats(): Promise<InventoryStats> {
    return apiService.get<InventoryStats>('/api/v1/discovery/stats');
  }

  async sync(): Promise<{ success: boolean; count: number; message: string }> {
    return apiService.post('/api/v1/discovery/sync');
  }

  async testConnection(): Promise<{ success: boolean; message: string; responseTime?: number }> {
    return apiService.get('/api/v1/discovery/test-connection');
  }
}

export const inventoryService = new InventoryService();