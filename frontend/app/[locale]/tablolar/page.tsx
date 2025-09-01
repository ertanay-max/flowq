'use client';

import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Package, 
  ShoppingCart, 
  FileText, 
  Search, 
  Download, 
  RefreshCw, 
  ChevronLeft, 
  ChevronRight,
  AlertCircle 
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface TableData {
  [key: string]: any;
}

interface TableMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function TablolerPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'inventory' | 'sales' | 'purchases'>('inventory');
  const [data, setData] = useState<TableData[]>([]);
  const [meta, setMeta] = useState<TableMeta>({ total: 0, page: 1, limit: 50, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const tabs = [
    {
      key: 'inventory' as const,
      name: 'Stok',
      icon: Package,
      endpoint: '/api/v1/raw-data/inventory', // Use raw data endpoint
      color: 'text-blue-600'
    },
    {
      key: 'sales' as const,
      name: 'Satışlar',
      icon: ShoppingCart,
      endpoint: '/api/v1/raw-data/sales', // Use raw data endpoint
      color: 'text-green-600'
    },
    {
      key: 'purchases' as const,
      name: 'Alışlar',
      icon: FileText,
      endpoint: '/api/v1/raw-data/purchases', // Use raw data endpoint
      color: 'text-orange-600'
    }
  ];

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('access_token') || user?.token;
      
      if (!token) {
        throw new Error('No auth token available');
      }

      const activeTabConfig = tabs.find(tab => tab.key === activeTab);
      if (!activeTabConfig) return;

      const searchParams = new URLSearchParams({
        page: currentPage.toString(),
        limit: meta.limit.toString(),
      });

      if (searchTerm.trim()) {
        searchParams.append('search', searchTerm.trim());
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005'}${activeTabConfig.endpoint}?${searchParams}`, 
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch ${activeTab} data: ${response.status}`);
      }

      const result = await response.json();
      setData(result.data || []);
      setMeta(result.meta || { total: 0, page: currentPage, limit: meta.limit, totalPages: 1 });
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(error instanceof Error ? error.message : 'An error occurred');
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab, currentPage, searchTerm]);

  const handleTabChange = (tabKey: 'inventory' | 'sales' | 'purchases') => {
    setActiveTab(tabKey);
    setCurrentPage(1);
    setSearchTerm('');
    setError(null);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchData();
  };

  const exportToCsv = () => {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          // Escape quotes and wrap in quotes if contains comma
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value || '';
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${activeTab}_data_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // Enhanced Column mappings for raw API data + internal fields  
  const getColumnMappings = () => {
    // Internal system fields that need translation
    const internalFields = {
      _internal_id: 'Sistem ID',
      _sync_timestamp: 'Son Senkronizasyon', 
      _created_at: 'Oluşturulma Tarihi',
      _updated_at: 'Güncellenme Tarihi',
      _stock_code: 'Stok Kodu (Sistem)',
      _stock_name: 'Stok Adı (Sistem)',
    };

    // Raw API fields are already in Turkish, so no translation needed
    // Just return internal field mappings, let raw fields show as-is
    return internalFields;
  };

  const formatCellValue = (value: any, key: string) => {
    if (value === null || value === undefined) return '-';
    
    // Format dates (createdAt, updatedAt, syncedAt, saleDate, purchaseDate)
    if (key.includes('Date') || key.includes('At')) {
      try {
        return new Date(value).toLocaleDateString('tr-TR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch {
        return value?.toString() || '-';
      }
    }
    
    // Format monetary amounts (price, totalAmount, vatAmount, discountAmount)
    if (key.includes('Amount') || key === 'price') {
      return typeof value === 'number' ? `₺${value.toFixed(2)}` : value?.toString() || '-';
    }
    
    // Format VAT rate as percentage
    if (key === 'vatRate') {
      return typeof value === 'number' ? `%${(value * 100).toFixed(1)}` : value?.toString() || '-';
    }

    // Format quantity with proper decimals
    if (key === 'quantity') {
      return typeof value === 'number' ? value.toFixed(2) : value?.toString() || '-';
    }
    
    // Format status with Turkish translation
    if (key === 'status') {
      const statusMap: { [key: string]: string } = {
        'COMPLETED': 'Tamamlandı',
        'RECEIVED': 'Alındı',
        'PENDING': 'Bekliyor',
        'CANCELLED': 'İptal'
      };
      return statusMap[value] || value?.toString() || '-';
    }
    
    // Handle arrays/objects
    if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value)) {
        return `${value.length} öğe`;
      }
      return JSON.stringify(value);
    }
    
    return value?.toString() || '-';
  };

  const renderTable = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-gray-500" />
          <span className="ml-2 text-gray-500">Veriler yükleniyor...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Hata
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchData}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Tekrar Dene
            </button>
          </div>
        </div>
      );
    }

    if (data.length === 0) {
      return (
        <div className="text-center py-12">
          <Database className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Veri bulunamadı</p>
        </div>
      );
    }

    const headers = Object.keys(data[0]);
    const columnMappings = getColumnMappings();
    
    // Debug log to verify all columns are present
    console.log(`[${activeTab.toUpperCase()}] API Response Columns:`, headers);
    console.log(`[${activeTab.toUpperCase()}] Column Count:`, headers.length);
    console.log(`[${activeTab.toUpperCase()}] Column Mappings:`, columnMappings);
    
    // Ensure all columns are visible
    const visibleHeaders = headers.filter(header => header !== null && header !== undefined);
    
    return (
      <div className="overflow-x-auto border rounded-lg">
        <div className="min-w-max"> {/* Ensure table container is wide enough for all columns */}
          <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0 z-10">
              <tr>
              {visibleHeaders.map((header, index) => (
                <th
                  key={index}
                  className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider min-w-[100px] whitespace-nowrap border-r border-gray-200 dark:border-gray-600"
                  title={`${columnMappings[header] || header} (${header})`}
                >
                  {columnMappings[header] || header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {data.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                {visibleHeaders.map((header, cellIndex) => (
                  <td
                    key={cellIndex}
                    className="px-3 py-3 text-sm text-gray-900 dark:text-gray-300 min-w-[100px] border-r border-gray-200 dark:border-gray-600"
                    title={`${header}: ${formatCellValue(row[header], header)}`}
                  >
                    <div className="truncate max-w-[150px] whitespace-nowrap">
                      {formatCellValue(row[header], header)}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Enhanced navigation component with better Turkish labeling
  const TableNavigation = ({ 
    currentPage, 
    totalPages, 
    onPrevious, 
    onNext,
    totalRecords,
    pageSize 
  }: {
    currentPage: number;
    totalPages: number;
    onPrevious: () => void;
    onNext: () => void;
    totalRecords: number;
    pageSize: number;
  }) => {
    const startRecord = (currentPage - 1) * pageSize + 1;
    const endRecord = Math.min(currentPage * pageSize, totalRecords);
    
    return (
      <div className="flex items-center justify-between py-4 px-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onPrevious}
            disabled={currentPage === 1}
            className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Önceki
          </button>
          <button
            onClick={onNext}
            disabled={currentPage === totalPages}
            className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Sonraki
            <ChevronRight className="h-4 w-4 ml-1" />
          </button>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">{startRecord}-{endRecord}</span>
            {' / '}
            <span className="font-medium">{totalRecords}</span>
            {' kayıt'}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-500">
            Sayfa <span className="font-medium">{currentPage}</span>/<span className="font-medium">{totalPages}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderPagination = () => {
    if (meta.totalPages <= 1) return null;

    const pageNumbers = [];
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(meta.totalPages, startPage + 4);

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    return (
      <>
        {/* Enhanced Simple Navigation */}
        <TableNavigation
          currentPage={currentPage}
          totalPages={meta.totalPages}
          onPrevious={() => setCurrentPage(prev => Math.max(1, prev - 1))}
          onNext={() => setCurrentPage(prev => Math.min(meta.totalPages, prev + 1))}
          totalRecords={meta.total}
          pageSize={meta.limit}
        />
        
        {/* Detailed Pagination for larger screens */}
        <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 sm:px-6">
          <div className="flex flex-1 justify-between sm:hidden">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Önceki
            </button>
            <button
              onClick={() => setCurrentPage(Math.min(meta.totalPages, currentPage + 1))}
              disabled={currentPage === meta.totalPages}
              className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Sonraki
            </button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                <span className="font-medium">{((currentPage - 1) * meta.limit) + 1}</span>
                {' - '}
                <span className="font-medium">
                  {Math.min(currentPage * meta.limit, meta.total)}
                </span>
                {' / '}
                <span className="font-medium">{meta.total}</span>
                {' kayıt gösteriliyor'}
              </p>
            </div>
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                {pageNumbers.map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                      page === currentPage
                        ? 'z-10 bg-blue-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
                        : 'text-gray-900 dark:text-gray-300 ring-1 ring-inset ring-gray-300 dark:ring-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(Math.min(meta.totalPages, currentPage + 1))}
                  disabled={currentPage === meta.totalPages}
                  className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </nav>
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center">
            <Database className="h-8 w-8 mr-3 text-blue-600 dark:text-blue-400" />
            Tablolar
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Tüm veri tablolarını görüntüle ve yönet
          </p>
        </div>
        <div className="flex space-x-3 mt-4 md:mt-0">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>
          {data.length > 0 && (
            <button
              onClick={exportToCsv}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
            >
              <Download className="h-4 w-4" />
              <span>CSV İndir</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              
              return (
                <button
                  key={tab.key}
                  onClick={() => handleTabChange(tab.key)}
                  className={`flex items-center py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                    isActive
                      ? `border-blue-500 ${tab.color}`
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  <Icon className="h-5 w-5 mr-2" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md leading-5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Tabloda ara..."
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Ara
          </button>
        </form>
      </div>

      {/* Table Content */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
        {renderTable()}
        {renderPagination()}
      </div>

      {/* Summary with column count */}
      {!loading && !error && data.length > 0 && (
        <div className="mt-6 bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            <strong>{meta.total}</strong> toplam kayıt, 
            <strong> {data.length}</strong> kayıt görüntüleniyor
            (Sayfa <strong>{currentPage}</strong> / <strong>{meta.totalPages}</strong>)
            {data.length > 0 && (
              <span className="ml-4">
                • <strong>{Object.keys(data[0]).length}</strong> sütun görüntüleniyor
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}