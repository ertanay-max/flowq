'use client'

import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { dashboardService } from '../../../../src/services'

interface InventoryChartProps {
  locale: string
}

interface ChartData {
  date: string
  inventory: number
  value: number
}

const translations = {
  tr: {
    title: 'Envanter Trendi',
    inventory: 'Envanter',
    value: 'Değer'
  },
  en: {
    title: 'Inventory Trend',
    inventory: 'Inventory',
    value: 'Value'
  }
}

export default function InventoryChart({ locale }: InventoryChartProps) {
  const t = translations[locale as keyof typeof translations] || translations.en
  const [chartData, setChartData] = useState<ChartData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadChartData()
  }, [])

  const loadChartData = async () => {
    try {
      const data = await dashboardService.getInventoryChart('30d')
      const formattedData = data.map(item => ({
        date: new Date(item.date).toLocaleDateString('en-US', { month: 'short' }),
        inventory: item.items,
        value: item.value
      }))
      setChartData(formattedData)
    } catch (error) {
      console.error('Failed to load chart data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900/10 rounded-2xl border border-gray-200 dark:border-gray-700 hover:shadow-md dark:hover:shadow-gray-900/20 transition-all duration-300">
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-300 dark:bg-gray-600 rounded w-48 mb-2"></div>
            <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-64"></div>
          </div>
        </div>
        <div className="p-6">
          <div className="animate-pulse h-80 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900/10 rounded-2xl border border-gray-200 dark:border-gray-700 hover:shadow-md dark:hover:shadow-gray-900/20 transition-all duration-300">
      <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {t.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {locale === 'tr' ? 'Aylık envanter ve değer değişimi' : 'Monthly inventory and value changes'}
            </p>
          </div>
          <div className="flex space-x-2">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">{t.inventory}</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">{t.value}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="p-6">
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="currentColor" 
              className="text-gray-300 dark:text-gray-600" 
              opacity={0.3}
            />
            <XAxis 
              dataKey="month" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: 'currentColor' }}
              className="text-gray-500 dark:text-gray-400"
            />
            <YAxis 
              yAxisId="left" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: 'currentColor' }}
              className="text-gray-500 dark:text-gray-400"
            />
            <YAxis 
              yAxisId="right" 
              orientation="right" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: 'currentColor' }}
              className="text-gray-500 dark:text-gray-400"
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: 'rgb(31 41 55)',
                border: 'none',
                borderRadius: '12px',
                color: 'white',
                fontSize: '12px',
                boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
              }}
              formatter={(value, name) => [
                name === 'inventory' ? Number(value).toLocaleString() : `₺${Number(value).toLocaleString()}`,
                name === 'inventory' ? t.inventory : t.value
              ]}
              labelStyle={{ color: '#9CA3AF' }}
            />
            <Line 
              yAxisId="left"
              type="monotone" 
              dataKey="inventory" 
              stroke="url(#blueGradient)" 
              strokeWidth={3}
              name={t.inventory}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: '#3B82F6', strokeWidth: 2 }}
            />
            <Line 
              yAxisId="right"
              type="monotone" 
              dataKey="value" 
              stroke="url(#emeraldGradient)" 
              strokeWidth={3}
              name={t.value}
              dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: '#10B981', strokeWidth: 2 }}
            />
            <defs>
              <linearGradient id="blueGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
              <linearGradient id="emeraldGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#047857" />
              </linearGradient>
            </defs>
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}