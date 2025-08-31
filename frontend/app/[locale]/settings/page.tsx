'use client';

import React, { useState, useEffect } from 'react';
import { User, Lock, Globe, Bell, Database, Shield, Save, Eye, EyeOff, AlertTriangle, Check, Server, RefreshCw, Plus, Trash2, TestTube } from 'lucide-react';
import { authService, inventoryService } from '../../../src/services';

interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
}

interface ApiConfig {
  id: string;
  name: string;
  url: string;
  username: string;
  password: string;
  enabled: boolean;
  lastSync?: string;
  nextSync?: string;
  recordCount: number;
  errorCount: number;
}

interface SyncStatus {
  table: string;
  count: number;
  lastSync?: string;
  status: 'success' | 'error' | 'pending' | 'never';
  errorMessage?: string;
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'preferences' | 'system' | 'apis' | 'sync'>('profile');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });
  
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [preferences, setPreferences] = useState({
    language: 'tr',
    theme: 'light',
    notifications: {
      email: true,
      push: false,
      stockAlerts: true,
      reports: true,
    },
    dashboard: {
      autoRefresh: true,
      refreshInterval: 300, // 5 minutes
      defaultView: 'overview',
    }
  });

  const [systemSettings, setSystemSettings] = useState({
    syncInterval: 3600, // 1 hour in seconds
    backupEnabled: true,
    maintenanceMode: false,
    apiTimeout: 30000,
    maxRetries: 3,
  });

  const [apis, setApis] = useState<ApiConfig[]>([
    {
      id: '1',
      name: 'Purchases API',
      url: 'http://10.12.15.4:8098/api/satis-alis-envanter/get-alislar',
      username: 'apiuser_local',
      password: 'x6TZluUgNl3zlMyt',
      enabled: true,
      lastSync: '2025-08-31 12:00:00',
      recordCount: 36999,
      errorCount: 0
    }
  ]);

  const [syncStatus, setSyncStatus] = useState<SyncStatus[]>([
    { table: 'purchases', count: 36999, lastSync: '2025-08-31 12:00:00', status: 'success' },
    { table: 'sales', count: 0, status: 'never', errorMessage: 'API endpoint not configured' },
    { table: 'inventory', count: 0, status: 'never', errorMessage: 'API endpoint not configured' }
  ]);

  const [newApi, setNewApi] = useState({
    name: '',
    url: '',
    username: '',
    password: '',
    enabled: true
  });

  const [showNewApiForm, setShowNewApiForm] = useState(false);

  useEffect(() => {
    loadUserProfile();
    loadUserPreferences();
  }, []);

  const loadUserProfile = () => {
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      setProfileForm({
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        email: currentUser.email,
      });
    }
  };

  const loadUserPreferences = () => {
    // In a real app, load from API or localStorage
    const savedPrefs = localStorage.getItem('userPreferences');
    if (savedPrefs) {
      setPreferences({ ...preferences, ...JSON.parse(savedPrefs) });
    }

    const savedSystemSettings = localStorage.getItem('systemSettings');
    if (savedSystemSettings) {
      setSystemSettings({ ...systemSettings, ...JSON.parse(savedSystemSettings) });
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleProfileSave = async () => {
    try {
      setLoading(true);
      // In a real app, call API to update profile
      await new Promise(resolve => setTimeout(resolve, 1000)); // Mock API call
      
      if (user) {
        const updatedUser = { ...user, ...profileForm };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
      
      showMessage('success', 'Profil bilgileri başarıyla güncellendi');
    } catch (error) {
      showMessage('error', 'Profil güncellenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showMessage('error', 'Yeni şifreler eşleşmiyor');
      return;
    }
    
    if (passwordForm.newPassword.length < 8) {
      showMessage('error', 'Yeni şifre en az 8 karakter olmalıdır');
      return;
    }

    try {
      setLoading(true);
      // In a real app, call API to change password
      await new Promise(resolve => setTimeout(resolve, 1000)); // Mock API call
      
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      
      showMessage('success', 'Şifre başarıyla değiştirildi');
    } catch (error) {
      showMessage('error', 'Şifre değiştirilirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handlePreferencesSave = async () => {
    try {
      setLoading(true);
      localStorage.setItem('userPreferences', JSON.stringify(preferences));
      showMessage('success', 'Tercihler başarıyla kaydedildi');
    } catch (error) {
      showMessage('error', 'Tercihler kaydedilirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleSystemSettingsSave = async () => {
    if (!user || user.role !== 'ADMIN') {
      showMessage('error', 'Bu işlem için admin yetkisi gereklidir');
      return;
    }

    try {
      setLoading(true);
      localStorage.setItem('systemSettings', JSON.stringify(systemSettings));
      showMessage('success', 'Sistem ayarları başarıyla kaydedildi');
    } catch (error) {
      showMessage('error', 'Sistem ayarları kaydedilirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async () => {
    try {
      setLoading(true);
      const result = await inventoryService.testConnection();
      showMessage(result.success ? 'success' : 'error', 
        result.success ? `Bağlantı başarılı (${result.responseTime}ms)` : result.message);
    } catch (error) {
      showMessage('error', 'Bağlantı testi başarısız');
    } finally {
      setLoading(false);
    }
  };

  const handleAddApi = () => {
    if (!newApi.name || !newApi.url || !newApi.username || !newApi.password) {
      showMessage('error', 'Tüm alanları doldurun');
      return;
    }

    const id = Date.now().toString();
    const apiConfig: ApiConfig = {
      id,
      ...newApi,
      lastSync: undefined,
      nextSync: undefined,
      recordCount: 0,
      errorCount: 0
    };

    setApis(prev => [...prev, apiConfig]);
    setNewApi({ name: '', url: '', username: '', password: '', enabled: true });
    setShowNewApiForm(false);
    showMessage('success', 'API konfigürasyonu eklendi');
  };

  const handleDeleteApi = (id: string) => {
    setApis(prev => prev.filter(api => api.id !== id));
    showMessage('success', 'API konfigürasyonu silindi');
  };

  const handleToggleApi = (id: string) => {
    setApis(prev => prev.map(api => 
      api.id === id ? { ...api, enabled: !api.enabled } : api
    ));
  };

  const testApiConnection = async (api: ApiConfig) => {
    try {
      setLoading(true);
      // Mock API test - in real app, call the actual API
      await new Promise(resolve => setTimeout(resolve, 1500));
      showMessage('success', `${api.name} bağlantısı başarılı`);
    } catch (error) {
      showMessage('error', `${api.name} bağlantı testi başarısız`);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSync = async (table: string) => {
    try {
      setLoading(true);
      // Mock sync - in real app, trigger actual sync
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setSyncStatus(prev => prev.map(status => 
        status.table === table 
          ? { ...status, status: 'success', lastSync: new Date().toISOString(), errorMessage: undefined }
          : status
      ));
      
      showMessage('success', `${table} tablosu başarıyla senkronize edildi`);
    } catch (error) {
      showMessage('error', `${table} senkronizasyonu başarısız`);
    } finally {
      setLoading(false);
    }
  };

  const refreshSyncStatus = async () => {
    try {
      setLoading(true);
      // Mock data fetch - in real app, fetch from backend
      const response = await fetch('/api/sync-status');
      if (response.ok) {
        const data = await response.json();
        setSyncStatus(data);
      }
      showMessage('success', 'Senkronizasyon durumu güncellendi');
    } catch (error) {
      showMessage('error', 'Durum güncellenemedi');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profil', icon: User },
    { id: 'security', label: 'Güvenlik', icon: Shield },
    { id: 'preferences', label: 'Tercihler', icon: Globe },
    { id: 'system', label: 'Sistem', icon: Database, adminOnly: true },
    { id: 'apis', label: 'API Yönetimi', icon: Server, adminOnly: true },
    { id: 'sync', label: 'Senkronizasyon', icon: RefreshCw, adminOnly: true },
  ];

  const visibleTabs = tabs.filter(tab => !tab.adminOnly || (user && user.role === 'ADMIN'));

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            Ayarlar
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Hesap ayarlarınızı ve tercihlerinizi yönetin
          </p>
        </div>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-lg border ${
          message.type === 'success' 
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          <div className="flex items-center space-x-2">
            {message.type === 'success' ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            <span>{message.text}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <div className="lg:w-64">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <nav className="space-y-2">
              {visibleTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-100'
                      : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            {activeTab === 'profile' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
                  Profil Bilgileri
                </h2>
                
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Ad
                      </label>
                      <input
                        type="text"
                        value={profileForm.firstName}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, firstName: e.target.value }))}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Soyad
                      </label>
                      <input
                        type="text"
                        value={profileForm.lastName}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, lastName: e.target.value }))}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      E-posta
                    </label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Rol
                      </label>
                      <div className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 px-3 py-2 rounded">
                        {user?.role === 'ADMIN' ? 'Yönetici' : user?.role === 'MANAGER' ? 'Müdür' : 'Kullanıcı'}
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Durum
                      </label>
                      <div className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 px-3 py-2 rounded">
                        {user?.isActive ? 'Aktif' : 'Pasif'}
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={handleProfileSave}
                    disabled={loading}
                    className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>{loading ? 'Kaydediliyor...' : 'Kaydet'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
                  Güvenlik Ayarları
                </h2>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Mevcut Şifre
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        value={passwordForm.currentPassword}
                        onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                      >
                        {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Yeni Şifre
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={passwordForm.newPassword}
                        onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Yeni Şifre Tekrar
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={passwordForm.confirmPassword}
                        onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  
                  <button
                    onClick={handlePasswordChange}
                    disabled={loading}
                    className="flex items-center space-x-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
                  >
                    <Lock className="h-4 w-4" />
                    <span>{loading ? 'Değiştiriliyor...' : 'Şifreyi Değiştir'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'preferences' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
                  Tercihler
                </h2>
                
                <div className="space-y-8">
                  {/* Language & Theme */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Görünüm
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Dil
                        </label>
                        <select
                          value={preferences.language}
                          onChange={(e) => setPreferences(prev => ({ ...prev, language: e.target.value }))}
                          className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                        >
                          <option value="tr">Türkçe</option>
                          <option value="en">English</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Tema
                        </label>
                        <select
                          value={preferences.theme}
                          onChange={(e) => setPreferences(prev => ({ ...prev, theme: e.target.value }))}
                          className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                        >
                          <option value="light">Açık</option>
                          <option value="dark">Koyu</option>
                          <option value="auto">Sistem</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Notifications */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Bildirimler
                    </h3>
                    <div className="space-y-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={preferences.notifications.email}
                          onChange={(e) => setPreferences(prev => ({
                            ...prev,
                            notifications: { ...prev.notifications, email: e.target.checked }
                          }))}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                          E-posta bildirimleri
                        </span>
                      </label>
                      
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={preferences.notifications.stockAlerts}
                          onChange={(e) => setPreferences(prev => ({
                            ...prev,
                            notifications: { ...prev.notifications, stockAlerts: e.target.checked }
                          }))}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                          Stok uyarıları
                        </span>
                      </label>
                      
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={preferences.notifications.reports}
                          onChange={(e) => setPreferences(prev => ({
                            ...prev,
                            notifications: { ...prev.notifications, reports: e.target.checked }
                          }))}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                          Rapor bildirimleri
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Dashboard */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Dashboard
                    </h3>
                    <div className="space-y-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={preferences.dashboard.autoRefresh}
                          onChange={(e) => setPreferences(prev => ({
                            ...prev,
                            dashboard: { ...prev.dashboard, autoRefresh: e.target.checked }
                          }))}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                          Otomatik yenileme
                        </span>
                      </label>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Yenileme aralığı (saniye)
                        </label>
                        <input
                          type="number"
                          value={preferences.dashboard.refreshInterval}
                          onChange={(e) => setPreferences(prev => ({
                            ...prev,
                            dashboard: { ...prev.dashboard, refreshInterval: Number(e.target.value) }
                          }))}
                          min="60"
                          max="3600"
                          className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={handlePreferencesSave}
                    disabled={loading}
                    className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>{loading ? 'Kaydediliyor...' : 'Tercihleri Kaydet'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'system' && user?.role === 'ADMIN' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
                  Sistem Ayarları
                </h2>
                
                <div className="space-y-8">
                  {/* API Settings */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      API Ayarları
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          API Timeout (ms)
                        </label>
                        <input
                          type="number"
                          value={systemSettings.apiTimeout}
                          onChange={(e) => setSystemSettings(prev => ({ ...prev, apiTimeout: Number(e.target.value) }))}
                          className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Maksimum Yeniden Deneme
                        </label>
                        <input
                          type="number"
                          value={systemSettings.maxRetries}
                          onChange={(e) => setSystemSettings(prev => ({ ...prev, maxRetries: Number(e.target.value) }))}
                          className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sync Settings */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Senkronizasyon
                    </h3>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Senkronizasyon Aralığı (saniye)
                      </label>
                      <input
                        type="number"
                        value={systemSettings.syncInterval}
                        onChange={(e) => setSystemSettings(prev => ({ ...prev, syncInterval: Number(e.target.value) }))}
                        min="300"
                        max="86400"
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                      />
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Minimum 5 dakika (300 saniye)
                      </p>
                    </div>
                  </div>

                  {/* System Status */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Sistem Durumu
                    </h3>
                    <div className="space-y-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={systemSettings.backupEnabled}
                          onChange={(e) => setSystemSettings(prev => ({ ...prev, backupEnabled: e.target.checked }))}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                          Otomatik yedekleme aktif
                        </span>
                      </label>
                      
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={systemSettings.maintenanceMode}
                          onChange={(e) => setSystemSettings(prev => ({ ...prev, maintenanceMode: e.target.checked }))}
                          className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                        />
                        <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                          Bakım modu
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Connection Test */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Bağlantı Testi
                    </h3>
                    <button
                      onClick={testConnection}
                      disabled={loading}
                      className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
                    >
                      <Database className="h-4 w-4" />
                      <span>{loading ? 'Test ediliyor...' : 'API Bağlantısını Test Et'}</span>
                    </button>
                  </div>
                  
                  <button
                    onClick={handleSystemSettingsSave}
                    disabled={loading}
                    className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>{loading ? 'Kaydediliyor...' : 'Sistem Ayarlarını Kaydet'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'apis' && user?.role === 'ADMIN' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
                  API Yönetimi
                </h2>
                
                <div className="space-y-6">
                  {/* Current APIs */}
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                        Mevcut API'ler
                      </h3>
                      <button
                        onClick={() => setShowNewApiForm(!showNewApiForm)}
                        className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Yeni API</span>
                      </button>
                    </div>

                    {/* API List */}
                    <div className="space-y-4">
                      {apis.map((api) => (
                        <div key={api.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <div className={`w-3 h-3 rounded-full ${api.enabled ? 'bg-green-500' : 'bg-red-500'}`}></div>
                              <h4 className="font-medium text-gray-900 dark:text-gray-100">{api.name}</h4>
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleToggleApi(api.id)}
                                className={`px-2 py-1 rounded text-xs ${
                                  api.enabled 
                                    ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                                }`}
                              >
                                {api.enabled ? 'Devre Dışı' : 'Etkinleştir'}
                              </button>
                              <button
                                onClick={() => testApiConnection(api)}
                                disabled={loading}
                                className="flex items-center space-x-1 bg-blue-100 text-blue-700 hover:bg-blue-200 px-2 py-1 rounded text-xs"
                              >
                                <TestTube className="h-3 w-3" />
                                <span>Test</span>
                              </button>
                              <button
                                onClick={() => handleDeleteApi(api.id)}
                                className="flex items-center space-x-1 bg-red-100 text-red-700 hover:bg-red-200 px-2 py-1 rounded text-xs"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Sil</span>
                              </button>
                            </div>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                            <p><span className="font-medium">URL:</span> {api.url}</p>
                            <p><span className="font-medium">Kullanıcı:</span> {api.username}</p>
                            <div className="grid grid-cols-3 gap-4 mt-2 pt-2 border-t border-gray-100 dark:border-gray-600">
                              <div>
                                <p className="text-xs text-gray-500">Son Sync</p>
                                <p className="font-medium">{api.lastSync || 'Hiç'}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Kayıt Sayısı</p>
                                <p className="font-medium">{api.recordCount.toLocaleString()}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Hata Sayısı</p>
                                <p className={`font-medium ${api.errorCount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                  {api.errorCount}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* New API Form */}
                    {showNewApiForm && (
                      <div className="mt-6 border border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800 rounded-lg p-4">
                        <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                          Yeni API Ekle
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              API Adı
                            </label>
                            <input
                              type="text"
                              value={newApi.name}
                              onChange={(e) => setNewApi(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="Örn: Sales API"
                              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              API URL
                            </label>
                            <input
                              type="url"
                              value={newApi.url}
                              onChange={(e) => setNewApi(prev => ({ ...prev, url: e.target.value }))}
                              placeholder="https://api.example.com/endpoint"
                              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Kullanıcı Adı
                            </label>
                            <input
                              type="text"
                              value={newApi.username}
                              onChange={(e) => setNewApi(prev => ({ ...prev, username: e.target.value }))}
                              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Şifre
                            </label>
                            <input
                              type="password"
                              value={newApi.password}
                              onChange={(e) => setNewApi(prev => ({ ...prev, password: e.target.value }))}
                              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
                            />
                          </div>
                        </div>
                        <div className="flex space-x-3">
                          <button
                            onClick={handleAddApi}
                            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
                          >
                            <Plus className="h-4 w-4" />
                            <span>API Ekle</span>
                          </button>
                          <button
                            onClick={() => setShowNewApiForm(false)}
                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                          >
                            İptal
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'sync' && user?.role === 'ADMIN' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
                  Senkronizasyon Durumu
                </h2>
                
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                      Tablo Durumları
                    </h3>
                    <button
                      onClick={refreshSyncStatus}
                      disabled={loading}
                      className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm disabled:opacity-50"
                    >
                      <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                      <span>Durumu Yenile</span>
                    </button>
                  </div>

                  <div className="grid gap-4">
                    {syncStatus.map((status) => (
                      <div key={status.table} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className={`w-3 h-3 rounded-full ${
                              status.status === 'success' ? 'bg-green-500' :
                              status.status === 'error' ? 'bg-red-500' :
                              status.status === 'pending' ? 'bg-yellow-500' : 'bg-gray-400'
                            }`}></div>
                            <h4 className="font-medium text-gray-900 dark:text-gray-100 capitalize">
                              {status.table}
                            </h4>
                          </div>
                          <button
                            onClick={() => handleManualSync(status.table)}
                            disabled={loading}
                            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-sm disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                            <span>Manuel Sync</span>
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500 dark:text-gray-400">Kayıt Sayısı</p>
                            <p className="font-medium text-gray-900 dark:text-gray-100">
                              {status.count.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500 dark:text-gray-400">Son Sync</p>
                            <p className="font-medium text-gray-900 dark:text-gray-100">
                              {status.lastSync ? new Date(status.lastSync).toLocaleDateString('tr-TR') : 'Hiç'}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500 dark:text-gray-400">Durum</p>
                            <p className={`font-medium capitalize ${
                              status.status === 'success' ? 'text-green-600' :
                              status.status === 'error' ? 'text-red-600' :
                              status.status === 'pending' ? 'text-yellow-600' : 'text-gray-600'
                            }`}>
                              {status.status === 'success' ? 'Başarılı' :
                               status.status === 'error' ? 'Hata' :
                               status.status === 'pending' ? 'Beklemede' : 'Hiç'}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500 dark:text-gray-400">Detay</p>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                              {status.errorMessage || 'Normal'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Raw Data Links */}
                  <div className="mt-8">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      Ham Veri Tabloları
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <a
                        href={`/${locale}/purchases/raw`}
                        className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      >
                        <div className="text-center">
                          <Database className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                          <p className="font-medium text-gray-900 dark:text-gray-100">Alış Verileri</p>
                          <p className="text-sm text-gray-500">36,999 kayıt</p>
                        </div>
                      </a>
                      <a
                        href={`/${locale}/sales/raw`}
                        className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      >
                        <div className="text-center">
                          <Database className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                          <p className="font-medium text-gray-900 dark:text-gray-100">Satış Verileri</p>
                          <p className="text-sm text-red-500">0 kayıt</p>
                        </div>
                      </a>
                      <a
                        href={`/${locale}/inventory/raw`}
                        className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      >
                        <div className="text-center">
                          <Database className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                          <p className="font-medium text-gray-900 dark:text-gray-100">Envanter Verileri</p>
                          <p className="text-sm text-red-500">0 kayıt</p>
                        </div>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}