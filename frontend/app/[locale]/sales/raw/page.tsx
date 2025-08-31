'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, Eye, EyeOff, Search, Filter, RefreshCw, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

interface Sale {
  id: string;
  sale_number: string;
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  sale_date: string;
  total_amount: number;
  vat_amount: number;
  discount_amount: number;
  status: string;
  payment_method?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  external_id?: string;
  synced_at?: string;
}

export default function SalesRawPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('sale_date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    sale_number: true,
    customer_name: true,
    customer_email: true,
    customer_phone: true,
    sale_date: true,
    total_amount: true,
    vat_amount: true,
    discount_amount: true,
    status: true,
    payment_method: true,
    notes: true,
    created_at: true,
    updated_at: true,
    external_id: true,
    synced_at: true,
  });

  const columns = [
    { key: 'id', label: 'ID', width: '100px' },
    { key: 'sale_number', label: 'Satış No', width: '120px' },
    { key: 'customer_name', label: 'Müşteri', width: '150px' },
    { key: 'customer_email', label: 'E-posta', width: '200px' },
    { key: 'customer_phone', label: 'Telefon', width: '130px' },
    { key: 'sale_date', label: 'Satış Tarihi', width: '120px' },
    { key: 'total_amount', label: 'Toplam', width: '100px' },
    { key: 'vat_amount', label: 'KDV', width: '100px' },
    { key: 'discount_amount', label: 'İndirim', width: '100px' },
    { key: 'status', label: 'Durum', width: '100px' },
    { key: 'payment_method', label: 'Ödeme', width: '100px' },
    { key: 'notes', label: 'Notlar', width: '200px' },
    { key: 'created_at', label: 'Oluşturma', width: '140px' },
    { key: 'updated_at', label: 'Güncelleme', width: '140px' },
    { key: 'external_id', label: 'Dış ID', width: '100px' },
    { key: 'synced_at', label: 'Sync Zamanı', width: '140px' },
  ];

  useEffect(() => {
    fetchSales();
  }, [page, limit, search, sortField, sortOrder]);

  const fetchSales = async () => {
    try {
      setLoading(true);
      
      // Get token from localStorage or auth context
      const token = localStorage.getItem('access_token') || user?.token;
      if (!token) {
        console.error('No auth token available');
        return;
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        sortBy: sortField === 'sale_date' ? 'saleDate' : sortField,
        sortOrder: sortOrder,
      });

      if (search) {
        params.append('search', search);
      }

      const response = await fetch(`/api/v1/sales?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        const salesData = result.data || [];
        
        // Map API response to our interface
        const mappedSales = salesData.map((sale: any) => ({
          id: sale.id,
          sale_number: sale.saleNumber,
          customer_name: sale.customerName,
          customer_email: sale.customerEmail,
          customer_phone: sale.customerPhone,
          sale_date: sale.saleDate,
          total_amount: sale.totalAmount,
          vat_amount: sale.vatAmount,
          discount_amount: sale.discountAmount,
          status: sale.status,
          payment_method: sale.paymentMethod,
          notes: sale.notes,
          created_at: sale.createdAt,
          updated_at: sale.updatedAt,
          external_id: sale.externalId,
          synced_at: sale.syncedAt,
        }));

        setSales(mappedSales);
        setTotal(result.meta?.total || salesData.length);
      } else {
        console.error('Failed to fetch sales data:', response.statusText);
        setSales([]);
        setTotal(0);
      }
    } catch (error) {
      console.error('Error fetching sales:', error);
      setSales([]);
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
      setSortOrder('desc');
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
    const rows = sales.map(sale => 
      visibleCols.map(col => {
        const value = sale[col.key as keyof Sale];
        return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
      }).join(',')
    );
    
    const csv = [headers, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `sales_raw_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatValue = (value: any, key: string) => {
    if (value === null || value === undefined) return '-';
    
    if (key.includes('amount')) {
      return `₺${Number(value).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`;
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
              Satış Verileri - Ham Tablo
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Tüm satış verilerini görüntüleyin ve yönetin ({total.toLocaleString()} kayıt)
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
            onClick={fetchSales}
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
                Satış Verisi Bulunamadı
              </h3>
              <p className="text-yellow-700 dark:text-yellow-300 mt-1">
                Satış tablosunda henüz veri bulunmuyor. Satış API'sinin yapılandırılması ve senkronize edilmesi gerekiyor.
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
              <option value="sale_date:desc">Tarih (Yeni → Eski)</option>
              <option value="sale_date:asc">Tarih (Eski → Yeni)</option>
              <option value="total_amount:desc">Tutar (Büyük → Küçük)</option>
              <option value="total_amount:asc">Tutar (Küçük → Büyük)</option>
              <option value="customer_name:asc">Müşteri (A → Z)</option>
              <option value="customer_name:desc">Müşteri (Z → A)</option>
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
                    Henüz satış verisi bulunmuyor
                  </td>
                </tr>
              ) : (
                sales.map((sale, index) => (
                  <tr key={sale.id} className={index % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-750'}>
                    {columns
                      .filter(col => visibleColumns[col.key as keyof typeof visibleColumns])
                      .map((column) => (
                        <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                          {formatValue(sale[column.key as keyof Sale], column.key)}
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