export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'MANAGER' | 'USER';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface InventoryItem {
  stockCode: string;
  stockName: string;
  unit: string | null;
  quantity: number;
  price: number;
  vatRate: number;
  barcode: string | null;
  category: string | null;
  supplier: string | null;
}

export interface InventoryStats {
  totalItems: number;
  totalValue: number;
  categories: number;
  suppliers: number;
  lastSync: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface HealthResponse {
  status: string;
  timestamp: string;
  uptime: number;
  version: string;
}