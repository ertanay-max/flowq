'use client'

import React, { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'

interface CategoryBreakdownProps {
  locale: string
}

interface CategoryData {
  name: string
  value: number
  nametr: string
  displayName: string
  total: number
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4']

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0]
    return (
      <div className="bg-gray-800 text-white p-3 rounded-lg shadow-lg border-none">
        <p className="font-medium">{data.payload.displayName}</p>
        <p className="text-gray-300">
          <span className="text-blue-400">{data.value.toLocaleString()}</span> tedarikçi
        </p>
        <p className="text-gray-300">
          <span className="text-blue-400">{((data.value / payload[0].payload.total) * 100).toFixed(1)}%</span> oranında
        </p>
      </div>
    )
  }
  return null
}

const translations = {
  tr: {
    title: 'Kategori Dağılımı'
  },
  en: {
    title: 'Category Breakdown'
  }
}

export default function CategoryBreakdown({ locale }: CategoryBreakdownProps) {
  const t = translations[locale as keyof typeof translations] || translations.en
  const [categoryData, setCategoryData] = useState<CategoryData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadCategoryData()
  }, [])

  const loadCategoryData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Try to fetch from backend API first
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005'}/api/v1/purchases`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch data')
      }
      
      const purchases = await response.json()
      
      // Group purchases by supplier to create categories
      const supplierGroups = purchases.reduce((acc: any, purchase: any) => {
        const supplier = purchase.supplierName || 'Diğer'
        const amount = parseFloat(purchase.totalAmount) || 0
        
        if (!acc[supplier]) {
          acc[supplier] = { count: 0, total: 0 }
        }
        acc[supplier].count += 1
        acc[supplier].total += amount
        return acc
      }, {})
      
      // Convert to chart data and take top 6
      const chartData = Object.entries(supplierGroups)
        .map(([supplier, data]: [string, any]) => ({
          name: supplier.length > 20 ? supplier.substring(0, 17) + '...' : supplier,
          nametr: supplier.length > 20 ? supplier.substring(0, 17) + '...' : supplier,
          value: data.count,
          displayName: supplier.length > 20 ? supplier.substring(0, 17) + '...' : supplier,
          total: 0 // Will be calculated below
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6)
      
      const total = chartData.reduce((sum, item) => sum + item.value, 0)
      const finalData = chartData.map(item => ({ ...item, total }))
      
      setCategoryData(finalData)
    } catch (err) {
      console.error('Error loading category data:', err)
      setError(err instanceof Error ? err.message : 'Failed to load data')
      
      // Fallback to empty state
      setCategoryData([])
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900/10 rounded-2xl border border-gray-200 dark:border-gray-700 hover:shadow-md dark:hover:shadow-gray-900/20 transition-all duration-300">
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {t.title}
          </h3>
        </div>
        <div className="p-6 flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      </div>
    )
  }

  if (error || categoryData.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900/10 rounded-2xl border border-gray-200 dark:border-gray-700 hover:shadow-md dark:hover:shadow-gray-900/20 transition-all duration-300">
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {t.title}
          </h3>
        </div>
        <div className="p-6 flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-gray-500 dark:text-gray-400">
              {locale === 'tr' ? 'Kategori verisi bulunamadı' : 'No category data found'}
            </p>
            {error && (
              <p className="text-red-500 text-sm mt-2">{error}</p>
            )}
          </div>
        </div>
      </div>
    )
  }

  const data = categoryData

  return (
    <div className="bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900/10 rounded-2xl border border-gray-200 dark:border-gray-700 hover:shadow-md dark:hover:shadow-gray-900/20 transition-all duration-300">
      <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {t.title}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {locale === 'tr' ? 'Ürün kategorilerinin dağılımı' : 'Distribution of product categories'}
          </p>
        </div>
      </div>
      <div className="p-6">
        <div className="flex flex-col lg:flex-row items-center justify-between">
          {/* Pie Chart */}
          <div className="flex-1">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {data.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={COLORS[index % COLORS.length]}
                      className="hover:opacity-80 cursor-pointer transition-opacity"
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="flex-1 lg:ml-6 mt-6 lg:mt-0">
            <div className="space-y-3">
              {data.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-4 h-4 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    ></div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {item.displayName}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {item.value.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {((item.value / (item.total || 1)) * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}