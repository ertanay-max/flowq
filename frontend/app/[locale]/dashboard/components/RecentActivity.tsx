'use client'

import React, { useState, useEffect } from 'react'
import { Clock, Plus, AlertTriangle, ShoppingBag, RefreshCw } from 'lucide-react'
import { dashboardService } from '../../../../src/services'
import { ActivityItem } from '../../../../src/services/dashboard'

interface RecentActivityProps {
  locale: string
}

const translations = {
  tr: {
    title: 'Son Aktiviteler'
  },
  en: {
    title: 'Recent Activity'
  }
}

export default function RecentActivity({ locale }: RecentActivityProps) {
  const t = translations[locale as keyof typeof translations] || translations.en
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadActivities()
  }, [])

  const loadActivities = async () => {
    try {
      const data = await dashboardService.getRecentActivity()
      setActivities(data)
    } catch (error) {
      console.error('Failed to load activities:', error)
    } finally {
      setLoading(false)
    }
  }

  const getActivityTypeFromMessage = (message: string): string => {
    if (message.includes('senkronize') || message.includes('sync')) return 'sync'
    if (message.includes('eklendi') || message.includes('added')) return 'add'
    if (message.includes('güncellendi') || message.includes('updated')) return 'update'
    if (message.includes('uyarı') || message.includes('alert')) return 'alert'
    if (message.includes('satıldı') || message.includes('sold')) return 'sale'
    return 'update'
  }

  const formatTimeAgo = (timestamp: string): string => {
    const now = new Date()
    const past = new Date(timestamp)
    const diffInMinutes = Math.floor((now.getTime() - past.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) {
      return locale === 'tr' ? 'Şimdi' : 'Now'
    } else if (diffInMinutes < 60) {
      return locale === 'tr' ? `${diffInMinutes} dakika önce` : `${diffInMinutes} minutes ago`
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60)
      return locale === 'tr' ? `${hours} saat önce` : `${hours} hours ago`
    } else {
      const days = Math.floor(diffInMinutes / 1440)
      return locale === 'tr' ? `${days} gün önce` : `${days} days ago`
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'update':
        return RefreshCw
      case 'add':
        return Plus
      case 'alert':
        return AlertTriangle
      case 'sale':
        return ShoppingBag
      default:
        return Clock
    }
  }

  const getActivityStyle = (type: string) => {
    switch (type) {
      case 'update':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
      case 'add':
        return 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
      case 'alert':
        return 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
      case 'sale':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400'
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
    }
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
              {locale === 'tr' ? 'Son aktiviteler ve değişiklikler' : 'Latest activities and changes'}
            </p>
          </div>
          <Clock className="h-5 w-5 text-gray-400" />
        </div>
      </div>
      <div className="p-6">
        {loading ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="animate-pulse flex items-center space-x-4 p-3">
                <div className="h-10 w-10 bg-gray-300 dark:bg-gray-600 rounded-xl"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-1/2"></div>
                </div>
                <div className="h-6 bg-gray-300 dark:bg-gray-600 rounded w-16"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity, index) => {
              const activityType = getActivityTypeFromMessage(activity.message)
              const Icon = getActivityIcon(activityType)
              return (
                <div 
                  key={activity.id} 
                  className="group flex items-center space-x-4 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-200"
                  style={{
                    animationDelay: `${index * 50}ms`
                  }}
                >
                  <div className="flex-shrink-0">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${getActivityStyle(activityType)} group-hover:scale-110 transition-transform duration-200`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {activity.message}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                      {activity.user ? (locale === 'tr' ? `${activity.user} tarafından` : `by ${activity.user}`) : ''}
                    </p>
                  </div>
                  <div className="flex-shrink-0">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                      {formatTimeAgo(activity.timestamp)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        
        {/* View All Button */}
        <div className="mt-6 text-center">
          <button className="inline-flex items-center text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors">
            {locale === 'tr' ? 'Tümünü Gör' : 'View All'}
            <svg className="ml-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}