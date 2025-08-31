import React from 'react'
import StatsOverview from './components/StatsOverview'
import InventoryChart from './components/InventoryChart'
import RecentActivity from './components/RecentActivity'
import TopProducts from './components/TopProducts'
import CategoryBreakdown from './components/CategoryBreakdown'

interface DashboardPageProps {
  params: {
    locale: string
  }
}

export default function DashboardPage({ params: { locale } }: DashboardPageProps) {
  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            {locale === 'tr' ? 'Kontrol Paneli' : 'Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {locale === 'tr' 
              ? 'İşletmenizin genel durumunu görüntüleyin' 
              : 'Get an overview of your business performance'
            }
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors">
            {locale === 'tr' ? 'Dışa Aktar' : 'Export'}
          </button>
          <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-xl text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all duration-200 transform hover:scale-105">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {locale === 'tr' ? 'Yenile' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <StatsOverview locale={locale} />
      
      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <InventoryChart locale={locale} />
        <CategoryBreakdown locale={locale} />
      </div>
      
      {/* Activity and Products Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity locale={locale} />
        <TopProducts locale={locale} />
      </div>
    </div>
  )
}