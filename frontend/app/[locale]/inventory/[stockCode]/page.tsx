'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Package, Tag, QrCode, Building2, Calendar, TrendingUp, Edit, AlertTriangle } from 'lucide-react';
import { inventoryService, InventoryItem } from '../../../../src/services';

export default function InventoryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const stockCode = params?.stockCode as string;
  
  const [item, setItem] = useState<InventoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<InventoryItem>>({});

  useEffect(() => {
    if (stockCode) {
      loadItem();
    }
  }, [stockCode]);

  const loadItem = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await inventoryService.getByStockCode(decodeURIComponent(stockCode));
      setItem(data);
      setEditForm(data);
    } catch (err: any) {
      setError(err.response?.status === 404 ? 'Ürün bulunamadı' : 'Ürün detaylarını yüklerken hata oluştu');
      console.error('Failed to load item:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setEditing(true);
  };

  const handleSave = async () => {
    // In a real app, this would call an update API endpoint
    console.log('Saving changes:', editForm);
    setEditing(false);
  };

  const handleCancel = () => {
    setEditForm(item || {});
    setEditing(false);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    }).format(amount);
  };

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { status: 'Tükendi', color: 'red' };
    if (quantity < 10) return { status: 'Düşük Stok', color: 'yellow' };
    if (quantity < 50) return { status: 'Orta Stok', color: 'blue' };
    return { status: 'Yeterli Stok', color: 'green' };
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-64">
          <div className="flex items-center space-x-2">
            <Package className="h-5 w-5 animate-pulse" />
            <span>Ürün detayları yükleniyor...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center mb-6">
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Geri Dön</span>
          </button>
        </div>
        
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5" />
            <span>{error}</span>
          </div>
        </div>
      </div>
    );
  }

  const stockStatus = getStockStatus(item.quantity);
  const totalValue = item.price * item.quantity;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Envanter Listesi</span>
          </button>
          <div className="h-6 border-l border-gray-300 dark:border-gray-600"></div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            {item.stockCode}
          </h1>
        </div>
        
        <div className="flex space-x-2">
          {editing ? (
            <>
              <button
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                İptal
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Kaydet
              </button>
            </>
          ) : (
            <button
              onClick={handleEdit}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Edit className="h-4 w-4" />
              <span>Düzenle</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                Ürün Bilgileri
              </h2>
              <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                stockStatus.color === 'green' ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100' :
                stockStatus.color === 'blue' ? 'bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100' :
                stockStatus.color === 'yellow' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100' :
                'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100'
              }`}>
                {stockStatus.status}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Ürün Adı
                </label>
                {editing ? (
                  <input
                    type="text"
                    value={editForm.stockName || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, stockName: e.target.value }))}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                  />
                ) : (
                  <p className="text-lg text-gray-900 dark:text-gray-100">{item.stockName}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Stok Kodu
                </label>
                <p className="text-lg font-mono text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700 px-3 py-2 rounded">
                  {item.stockCode}
                </p>
              </div>
              
              {item.barcode && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    <QrCode className="inline h-4 w-4 mr-1" />
                    Barkod
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      value={editForm.barcode || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, barcode: e.target.value }))}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                    />
                  ) : (
                    <p className="text-lg font-mono text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700 px-3 py-2 rounded">
                      {item.barcode}
                    </p>
                  )}
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <Tag className="inline h-4 w-4 mr-1" />
                  Kategori
                </label>
                {editing ? (
                  <input
                    type="text"
                    value={editForm.category || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                  />
                ) : (
                  <p className="text-lg text-gray-900 dark:text-gray-100">
                    {item.category || 'Kategorisiz'}
                  </p>
                )}
              </div>
              
              {item.supplier && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    <Building2 className="inline h-4 w-4 mr-1" />
                    Tedarikçi
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      value={editForm.supplier || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, supplier: e.target.value }))}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                    />
                  ) : (
                    <p className="text-lg text-gray-900 dark:text-gray-100">{item.supplier}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Stock and Pricing */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Stok ve Fiyatlandırma
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <Package className="inline h-4 w-4 mr-1" />
                  Miktar
                </label>
                {editing ? (
                  <input
                    type="number"
                    value={editForm.quantity || 0}
                    onChange={(e) => setEditForm(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                  />
                ) : (
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {item.quantity.toLocaleString()} {item.unit}
                  </p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Birim Fiyat
                </label>
                {editing ? (
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.price || 0}
                    onChange={(e) => setEditForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                  />
                ) : (
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {formatCurrency(item.price)}
                  </p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  KDV Oranı
                </label>
                {editing ? (
                  <input
                    type="number"
                    value={editForm.vatRate || 0}
                    onChange={(e) => setEditForm(prev => ({ ...prev, vatRate: Number(e.target.value) }))}
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                  />
                ) : (
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    %{item.vatRate}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Toplam Stok Değeri (KDV Hariç):
                </span>
                <span className="text-xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(totalValue)}
                </span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  KDV Dahil Toplam:
                </span>
                <span className="text-xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(totalValue * (1 + item.vatRate / 100))}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Özet İstatistikler
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Stok Durumu</span>
                <span className={`font-medium ${
                  stockStatus.color === 'green' ? 'text-green-600 dark:text-green-400' :
                  stockStatus.color === 'blue' ? 'text-blue-600 dark:text-blue-400' :
                  stockStatus.color === 'yellow' ? 'text-yellow-600 dark:text-yellow-400' :
                  'text-red-600 dark:text-red-400'
                }`}>
                  {stockStatus.status}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Birim</span>
                <span className="font-medium text-gray-900 dark:text-gray-100">{item.unit}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Toplam Değer</span>
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {formatCurrency(totalValue)}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              İşlemler
            </h3>
            
            <div className="space-y-3">
              <button className="w-full flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                <TrendingUp className="h-4 w-4" />
                <span>Stok Hareketleri</span>
              </button>
              
              <button className="w-full flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                <Calendar className="h-4 w-4" />
                <span>Geçmiş Görüntüle</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}