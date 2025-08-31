'use client'

import React, { useState, useEffect } from 'react'
import { Package, DollarSign, AlertTriangle, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { dashboardService } from '../../../../src/services'

interface StatsOverviewProps {
  locale: string
}

interface DashboardStats {
  totalItems: number
  totalValue: number
  lowStock: number
  categoriesCount: number
}

const translations = {
  tr: {
    totalInventory: 'Toplam Envanter',
    totalValue: 'Toplam Değer',
    lowStockAlerts: 'Düşük Stok Uyarıları',
    categories: 'Kategoriler'
  },
  en: {
    totalInventory: 'Total Inventory',
    totalValue: 'Total Value',
    lowStockAlerts: 'Low Stock Alerts',
    categories: 'Categories'
  }
}

export default function StatsOverview({ locale }: StatsOverviewProps) {
  const t = translations[locale as keyof typeof translations] || translations.en
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalItems: 0,
    totalValue: 0,
    lowStock: 0,
    categoriesCount: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardStats()
  }, [])

  const loadDashboardStats = async () => {
    try {
      const stats = await dashboardService.getStats()
      setDashboardStats({
        totalItems: stats.totalItems,
        totalValue: stats.totalValue,
        lowStock: 23, // TODO: Implement low stock calculation in backend
        categoriesCount: stats.categories
      })
    } catch (error) {
      console.error('Failed to load dashboard stats:', error)
      // Fallback to prevent UI breaking
      setDashboardStats({
        totalItems: 0,
        totalValue: 0,
        lowStock: 0,
        categoriesCount: 0
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, index) => (
          <div key={index} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
            <div className="animate-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gray-300 dark:bg-gray-600 rounded-xl"></div>
                <div className="w-16 h-4 bg-gray-300 dark:bg-gray-600 rounded"></div>
              </div>
              <div className="space-y-2">
                <div className="w-24 h-4 bg-gray-300 dark:bg-gray-600 rounded"></div>
                <div className="w-16 h-8 bg-gray-300 dark:bg-gray-600 rounded"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    }).format(amount)
  }

  const stats = [
    {
      name: t.totalInventory,
      value: dashboardStats.totalItems.toLocaleString(),
      icon: Package,
      change: dashboardStats.totalItems > 0 ? 'Aktif' : 'Boş',
      changeType: dashboardStats.totalItems > 0 ? 'positive' : 'neutral' as const,
      gradient: 'from-blue-500 to-blue-600',
      bgGradient: 'from-blue-50 to-blue-100',
      darkBgGradient: 'from-blue-900/20 to-blue-800/20',
      iconColor: 'text-blue-600 dark:text-blue-400'
    },
    {
      name: t.totalValue,
      value: formatCurrency(dashboardStats.totalValue),
      icon: DollarSign,
      change: dashboardStats.totalValue > 0 ? 'Değerli' : 'Boş',
      changeType: dashboardStats.totalValue > 0 ? 'positive' : 'neutral' as const,
      gradient: 'from-green-500 to-emerald-600',
      bgGradient: 'from-green-50 to-emerald-100',
      darkBgGradient: 'from-green-900/20 to-emerald-800/20',
      iconColor: 'text-green-600 dark:text-green-400'
    },
    {
      name: t.lowStockAlerts,
      value: dashboardStats.lowStock.toString(),
      icon: AlertTriangle,
      change: dashboardStats.lowStock > 0 ? 'Dikkat' : 'Güvenli',
      changeType: dashboardStats.lowStock > 0 ? 'negative' : 'positive' as const,
      gradient: 'from-orange-500 to-amber-600',
      bgGradient: 'from-orange-50 to-amber-100',
      darkBgGradient: 'from-orange-900/20 to-amber-800/20',
      iconColor: 'text-orange-600 dark:text-orange-400'
    },
    {
      name: t.categories,
      value: dashboardStats.categoriesCount.toString(),
      icon: TrendingUp,
      change: dashboardStats.categoriesCount > 0 ? 'Çeşitli' : 'Yok',
      changeType: dashboardStats.categoriesCount > 0 ? 'positive' : 'neutral' as const,
      gradient: 'from-purple-500 to-violet-600',
      bgGradient: 'from-purple-50 to-violet-100',
      darkBgGradient: 'from-purple-900/20 to-violet-800/20',
      iconColor: 'text-purple-600 dark:text-purple-400'
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat, index) => {
        const Icon = stat.icon
        const isPositive = stat.changeType === 'positive'
        const isNeutral = stat.changeType === 'neutral'
        
        return (
          <div 
            key={stat.name} 
            className="group relative bg-white dark:bg-gray-800 overflow-hidden shadow-sm dark:shadow-gray-900/10 rounded-2xl border border-gray-200 dark:border-gray-700 hover:shadow-lg dark:hover:shadow-gray-900/20 transition-all duration-300 hover:-translate-y-1"
            style={{
              animationDelay: `${index * 100}ms`
            }}
          >
            {/* Gradient background */}
            <div className={`absolute inset-0 bg-gradient-to-br ${stat.bgGradient} dark:bg-gradient-to-br dark:${stat.darkBgGradient} opacity-50`}></div>
            
            {/* Content */}
            <div className="relative p-6">
              {/* Header with icon */}
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.gradient} shadow-lg shadow-${stat.gradient.split('-')[1]}-500/25`}>
                  <Icon className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <div className={`flex items-center text-sm font-medium ${
                  isPositive ? 'text-green-600 dark:text-green-400' : 
                  isNeutral ? 'text-gray-600 dark:text-gray-400' :
                  'text-red-600 dark:text-red-400'
                }`}>
                  {isPositive ? (
                    <ArrowUpRight className="h-4 w-4 mr-1" />
                  ) : !isNeutral ? (
                    <ArrowDownRight className="h-4 w-4 mr-1" />
                  ) : null}
                  {stat.change}
                </div>
              </div>

              {/* Main content */}
              <div className="space-y-1">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stat.name}
                </h3>
                <p className="text-2xl font-bold text-gray-900 dark:text-white group-hover:scale-105 transition-transform duration-200">
                  {stat.value}
                </p>
              </div>

              {/* Bottom text */}
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                {locale === 'tr' ? 'Geçen aydan' : 'From last month'}
              </p>
            </div>

            {/* Hover effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/5 to-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"></div>
          </div>
        )
      })}
    </div>
  )
}