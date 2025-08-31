export interface TurkishInventoryItem {
  STOK_KODU: string;
  STOK_ADI: string;
  BIRIM?: string;
  MIKTAR: number;
  FIYAT: number;
  KDV_ORANI: number;
  BARKOD?: string;
  KATEGORI?: string;
  TEDARIKCI?: string;
}

export interface InventoryItem {
  stockCode: string;
  stockName: string;
  unit?: string;
  quantity: number;
  price: number;
  vatRate: number;
  barcode?: string;
  category?: string;
  supplier?: string;
}

export interface InventoryStats {
  totalItems: number;
  totalValue: number;
  categories: number;
  suppliers: number;
  lastSync: Date;
}