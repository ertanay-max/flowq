'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, Eye, EyeOff, Search, Filter, RefreshCw, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

interface InventoryItem {
  id: string;
  stock_code: string;
  stock_name: string;
  unit?: string;
  quantity: number;
  price: number;
  vat_rate: number;
  barcode?: string;
  category?: string;
  supplier?: string;
  created_at: string;
  updated_at: string;
  external_id?: string;
  synced_at?: string;
}

export default function InventoryRawPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('stock_code');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    stock_code: true,
    stock_name: true,
    unit: true,
    quantity: true,
    price: true,
    vat_rate: true,
    barcode: true,
    category: true,
    supplier: true,
    created_at: true,
    updated_at: true,
    external_id: true,
    synced_at: true,
  });

  const columns = [
    { key: 'id', label: 'ID', width: '100px' },
    { key: 'stock_code', label: 'Stok Kodu', width: '120px' },
    { key: 'stock_name', label: 'Stok Adı', width: '200px' },
    { key: 'unit', label: 'Birim', width: '80px' },
    { key: 'quantity', label: 'Miktar', width: '100px' },
    { key: 'price', label: 'Fiyat', width: '100px' },
    { key: 'vat_rate', label: 'KDV Oranı', width: '100px' },
    { key: 'barcode', label: 'Barkod', width: '120px' },
    { key: 'category', label: 'Kategori', width: '120px' },
    { key: 'supplier', label: 'Tedarikçi', width: '150px' },
    { key: 'created_at', label: 'Oluşturma', width: '140px' },
    { key: 'updated_at', label: 'Güncelleme', width: '140px' },
    { key: 'external_id', label: 'Dış ID', width: '100px' },
    { key: 'synced_at', label: 'Sync Zamanı', width: '140px' },
  ];

  useEffect(() => {
    fetchInventory();
  }, [page, limit, search, sortField, sortOrder]);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token') || user?.token;
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
        ...(sortField && { sortBy: sortField }),
        ...(sortOrder && { sortOrder }),
      });

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005'}/api/v1/inventory?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const inventoryData = data.data || [];
      const totalCount = data.meta?.total || inventoryData.length;

      // Map API response to interface
      const mappedInventory = inventoryData.map((item: any) => ({
        id: item.id,
        stock_code: item.stockCode || item.stock_code || 'N/A',
        stock_name: item.stockName || item.stock_name || 'N/A',
        unit: item.unit,
        quantity: item.quantity || 0,
        price: item.price || 0,
        vat_rate: item.vatRate || item.vat_rate || 0,
        barcode: item.barcode,
        category: item.category,
        supplier: item.supplier,
        created_at: item.createdAt || item.created_at || new Date().toISOString(),
        updated_at: item.updatedAt || item.updated_at || new Date().toISOString(),
        external_id: item.externalId || item.external_id,
        synced_at: item.syncedAt || item.synced_at,
      }));

      setInventory(mappedInventory);
      setTotal(totalCount);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      // Set empty state on error
      setInventory([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const toggleColumn = (columnKey: string) => {
    setVisibleColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey as keyof typeof prev]
    }));
  };

  const exportToCSV = () => {
    const visibleCols = columns.filter(col => visibleColumns[col.key as keyof typeof visibleColumns]);
    const headers = visibleCols.map(col => col.label).join(',');
    const rows = inventory.map(item => 
      visibleCols.map(col => {
        const value = item[col.key as keyof InventoryItem];
        return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
      }).join(',')
    );
    
    const csv = [headers, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `inventory_raw_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatValue = (value: any, key: string) => {
    if (value === null || value === undefined) return '-';
    
    if (key === 'price') {
      return `₺${Number(value).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`;
    }
    
    if (key === 'vat_rate') {
      return `%${Number(value)}`;
    }
    
    if (key === 'quantity') {
      return Number(value).toLocaleString('tr-TR');
    }
    
    if (key.includes('date') || key.includes('_at')) {
      return new Date(value).toLocaleString('tr-TR');
    }
    
    if (typeof value === 'boolean') {
      return value ? 'Evet' : 'Hayır';
    }
    
    return String(value);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.back()}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Geri Dön"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              Envanter Verileri - Ham Tablo
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Tüm envanter verilerini görüntüleyin ve yönetin ({total.toLocaleString()} kayıt)
            </p>
          </div>
        </div>
        <div className="flex space-x-3 mt-4 md:mt-0">
          <button
            onClick={exportToCSV}
            disabled={total === 0}
            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>CSV İndir</span>
          </button>
          <button
            onClick={fetchInventory}
            disabled={loading}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
        </div>
      </div>

      {/* No Data Warning */}
      {total === 0 && !loading && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 mb-6">
          <div className="flex items-center">
            <AlertTriangle className="h-8 w-8 text-yellow-600 dark:text-yellow-400 mr-4" />
            <div>
              <h3 className="text-lg font-semibold text-yellow-800 dark:text-yellow-200">
                Envanter Verisi Bulunamadı
              </h3>
              <p className="text-yellow-700 dark:text-yellow-300 mt-1">
                Envanter tablosunda henüz veri bulunmuyor. Envanter API'sinin yapılandırılması ve senkronize edilmesi gerekiyor.
              </p>
              <div className="mt-4 flex space-x-3">
                <a
                  href="/tr/settings"
                  className="inline-flex items-center px-4 py-2 border border-yellow-300 dark:border-yellow-700 rounded-md text-sm font-medium text-yellow-800 dark:text-yellow-200 bg-yellow-100 dark:bg-yellow-900/50 hover:bg-yellow-200 dark:hover:bg-yellow-900/70"
                >
                  API Ayarları
                </a>
                <button
                  onClick={() => {/* Trigger sync */}}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-yellow-600 hover:bg-yellow-700"
                >
                  Manuel Senkronizasyon
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters and Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              disabled={total === 0}
              className="w-full pl-10 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100 disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sayfa başına
            </label>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              disabled={total === 0}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100 disabled:opacity-50"
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={500}>500</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sıralama
            </label>
            <select
              value={`${sortField}:${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split(':');
                setSortField(field);
                setSortOrder(order as 'asc' | 'desc');
              }}
              disabled={total === 0}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100 disabled:opacity-50"
            >
              <option value="stock_code:asc">Stok Kodu (A → Z)</option>
              <option value="stock_code:desc">Stok Kodu (Z → A)</option>
              <option value="stock_name:asc">Stok Adı (A → Z)</option>
              <option value="stock_name:desc">Stok Adı (Z → A)</option>
              <option value="quantity:desc">Miktar (Büyük → Küçük)</option>
              <option value="quantity:asc">Miktar (Küçük → Büyük)</option>
              <option value="price:desc">Fiyat (Büyük → Küçük)</option>
              <option value="price:asc">Fiyat (Küçük → Büyük)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sütun Görünümü
            </label>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select className="w-full pl-10 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100 appearance-none">
                <option>Sütunları Yönet</option>
              </select>
            </div>
          </div>
        </div>

        {/* Column Visibility Controls */}
        <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Görünür Sütunlar:</h4>
          <div className="flex flex-wrap gap-2">
            {columns.map((column) => (
              <button
                key={column.key}
                onClick={() => toggleColumn(column.key)}
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  visibleColumns[column.key as keyof typeof visibleColumns]
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                }`}
              >
                {visibleColumns[column.key as keyof typeof visibleColumns] ? (
                  <Eye className="w-3 h-3 mr-1" />
                ) : (
                  <EyeOff className="w-3 h-3 mr-1" />
                )}
                {column.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                {columns
                  .filter(col => visibleColumns[col.key as keyof typeof visibleColumns])
                  .map((column) => (
                    <th
                      key={column.key}
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
                      style={{ minWidth: column.width }}
                      onClick={() => handleSort(column.key)}
                    >
                      <div className="flex items-center space-x-1">
                        <span>{column.label}</span>
                        {sortField === column.key && (
                          <span className="text-blue-500">
                            {sortOrder === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td
                    colSpan={columns.filter(col => visibleColumns[col.key as keyof typeof visibleColumns]).length}
                    className="px-6 py-12 text-center text-gray-500 dark:text-gray-400"
                  >
                    <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
                    Veriler yükleniyor...
                  </td>
                </tr>
              ) : total === 0 ? (
                <tr>
                  <td
                    colSpan={columns.filter(col => visibleColumns[col.key as keyof typeof visibleColumns]).length}
                    className="px-6 py-12 text-center text-gray-500 dark:text-gray-400"
                  >
                    <AlertTriangle className="h-8 w-8 mx-auto mb-4" />
                    Henüz envanter verisi bulunmuyor
                  </td>
                </tr>
              ) : (
                inventory.map((item, index) => (
                  <tr key={item.id} className={index % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-750'}>
                    {columns
                      .filter(col => visibleColumns[col.key as keyof typeof visibleColumns])
                      .map((column) => (
                        <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                          {formatValue(item[column.key as keyof InventoryItem], column.key)}
                        </td>
                      ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}