'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

interface RawDataResponse {
  data: any[];
  total: number;
  page: number;
  limit: number;
  columns: number;
}

export default function RawDataPage() {
  const { token, user } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('inventory');
  const [data, setData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 25; // Smaller page size for better performance

  const fetchRawData = async (type: string, pageNum: number = 1) => {
    setLoading(true);
    setError('');
    
    try {
      // Check if user is authenticated
      if (!token || !user) {
        router.push('/login');
        return;
      }

      const response = await fetch(`http://localhost:3005/api/v1/raw/${type}?page=${pageNum}&limit=${pageSize}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.status === 401) {
        // Token expired or invalid, redirect to login
        router.push('/login');
        return;
      }
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result: RawDataResponse = await response.json();
      
      // Set data and discover columns
      if (result.data && result.data.length > 0) {
        setData(result.data);
        setColumns(Object.keys(result.data[0]));
        setTotal(result.total);
      } else {
        setData([]);
        setColumns([]);
        setTotal(0);
      }
    } catch (err: any) {
      console.error('Raw data fetch error:', err);
      setError(`Error: ${err.message}`);
      setData([]);
      setColumns([]);
    } finally {
      setLoading(false);
    }
  };

  // Check authentication on mount
  useEffect(() => {
    if (!token || !user) {
      router.push('/login');
      return;
    }
  }, [token, user, router]);

  useEffect(() => {
    if (token && user) {
      fetchRawData(activeTab, page);
    }
  }, [activeTab, page, token, user]);

  const renderValue = (value: any) => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'object') return JSON.stringify(value);
    if (typeof value === 'number') {
      return value.toLocaleString('tr-TR', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 4 
      });
    }
    if (typeof value === 'string') {
      // Handle dates
      if (value.includes('T') && value.includes(':')) {
        try {
          return new Date(value).toLocaleDateString('tr-TR');
        } catch {
          return value;
        }
      }
      // Truncate long strings
      return value.length > 50 ? value.substring(0, 47) + '...' : value;
    }
    return String(value);
  };

  const getSchemaInfo = () => {
    const info = {
      inventory: { expectedCols: 48, description: "Stok, kategoriler, lokasyonlar, satış metrikleri" },
      sales: { expectedCols: 30, description: "Satış detayları, müşteri bilgileri" },
      purchases: { expectedCols: 30, description: "Alış detayları, tedarikçi bilgileri" }
    };
    return info[activeTab as keyof typeof info] || { expectedCols: 0, description: "" };
  };

  const schemaInfo = getSchemaInfo();

  return (
    <div className="p-4 max-w-full overflow-hidden">
      <h1 className="text-2xl font-bold mb-4">
        🔍 RAW API Data - Orijinal Şema
      </h1>
      
      <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 p-4">
        <div className="text-sm">
          <p className="font-semibold text-yellow-800 mb-2">
            ⚠️ HAM VERİ GÖRÜNTÜLEYICI
          </p>
          <p className="text-yellow-700">
            Bu sayfa harici API'den gelen HAM veriyi orijinal alan adları ile gösterir.
            Veritabanı dönüşümünde {columns.length > 16 ? columns.length - 16 : 0}+ alan kaybediliyor.
          </p>
          <p className="text-xs mt-2 text-yellow-600">
            {schemaInfo.description}
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <button
          onClick={() => { setActiveTab('inventory'); setPage(1); }}
          className={`px-4 py-2 rounded font-medium transition-colors ${
            activeTab === 'inventory' 
              ? 'bg-blue-500 text-white shadow-md' 
              : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          📦 Inventory 
          <span className="text-xs ml-1">
            ({columns.length}/{schemaInfo.expectedCols} sütun)
          </span>
        </button>
        <button
          onClick={() => { setActiveTab('sales'); setPage(1); }}
          className={`px-4 py-2 rounded font-medium transition-colors ${
            activeTab === 'sales' 
              ? 'bg-green-500 text-white shadow-md' 
              : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          💰 Sales
        </button>
        <button
          onClick={() => { setActiveTab('purchases'); setPage(1); }}
          className={`px-4 py-2 rounded font-medium transition-colors ${
            activeTab === 'purchases' 
              ? 'bg-orange-500 text-white shadow-md' 
              : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          🛒 Purchases
        </button>
      </div>

      {/* Data Info */}
      {!loading && (
        <div className="mb-4 text-sm text-gray-600 bg-gray-50 p-3 rounded">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div><strong>Sütun:</strong> {columns.length}</div>
            <div><strong>Kayıt:</strong> {data.length}</div>
            <div><strong>Toplam:</strong> {total.toLocaleString('tr-TR')}</div>
            <div><strong>Sayfa:</strong> {page}/{Math.ceil(total/pageSize)}</div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-3 text-gray-600">Harici API'den ham veri yükleniyor...</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4">
          <p className="text-red-700 font-medium">Veri Yükleme Hatası</p>
          <p className="text-red-600 text-sm mt-1">{error}</p>
          <button 
            onClick={() => fetchRawData(activeTab, page)}
            className="mt-3 px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
          >
            Tekrar Dene
          </button>
        </div>
      )}
      
      {/* Data Table */}
      {!loading && !error && data.length > 0 && (
        <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="border-r px-3 py-2 text-xs font-medium text-gray-700 bg-gray-200 sticky left-0 z-10">
                    #
                  </th>
                  {columns.map(col => (
                    <th key={col} className="border-r px-3 py-2 text-xs font-medium text-left text-gray-700 min-w-[120px]">
                      <div className="truncate" title={col}>
                        {col}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row: any, idx: number) => (
                  <tr key={idx} className="hover:bg-gray-50 border-b">
                    <td className="border-r px-3 py-2 text-xs font-medium bg-gray-50 sticky left-0 z-10">
                      {(page-1)*pageSize + idx + 1}
                    </td>
                    {columns.map(col => (
                      <td key={`${idx}-${col}`} className="border-r px-3 py-2 text-xs">
                        <div className="max-w-[200px] truncate" title={String(row[col] || '')}>
                          {renderValue(row[col])}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && data.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <p className="text-lg">Veri bulunamadı</p>
          <p className="text-sm mt-2">Bu tablo için harici API'de veri mevcut değil</p>
        </div>
      )}

      {/* Pagination */}
      {!loading && data.length > 0 && (
        <div className="mt-6 flex justify-between items-center bg-gray-50 p-4 rounded-lg">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 bg-gray-200 rounded disabled:opacity-50 hover:bg-gray-300 transition-colors"
          >
            ← Önceki
          </button>
          
          <span className="text-sm text-gray-600">
            Sayfa {page} / {Math.ceil(total/pageSize)} 
            ({((page-1)*pageSize + 1).toLocaleString('tr-TR')} - {Math.min(page*pageSize, total).toLocaleString('tr-TR')})
          </span>
          
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page >= Math.ceil(total/pageSize)}
            className="px-4 py-2 bg-gray-200 rounded disabled:opacity-50 hover:bg-gray-300 transition-colors"
          >
            Sonraki →
          </button>
        </div>
      )}
    </div>
  );
}