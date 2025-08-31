'use client'

import React, { useState, useEffect } from 'react'
import { RefreshCw, Check, AlertCircle, Clock } from 'lucide-react'
import { syncService } from '../../../../src/services'
import { SyncStatus } from '../../../../src/services/sync'

interface SyncButtonProps {
  locale: string
}

const translations = {
  tr: {
    sync: 'Senkronize Et',
    syncing: 'Senkronize Ediliyor...',
    syncSuccess: 'Senkronizasyon Tamamlandı',
    syncError: 'Senkronizasyon Hatası',
    lastSync: 'Son Senkronizasyon',
    never: 'Hiçbir zaman',
    progress: 'İlerleme',
    items: 'öğe'
  },
  en: {
    sync: 'Sync Now',
    syncing: 'Syncing...',
    syncSuccess: 'Sync Completed',
    syncError: 'Sync Error',
    lastSync: 'Last Sync',
    never: 'Never',
    progress: 'Progress',
    items: 'items'
  }
}

export default function SyncButton({ locale }: SyncButtonProps) {
  const t = translations[locale as keyof typeof translations] || translations.en
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadSyncStatus()
  }, [])

  const loadSyncStatus = async () => {
    try {
      const status = await syncService.getStatus()
      setSyncStatus(status)
    } catch (error) {
      console.error('Failed to load sync status:', error)
    }
  }

  const handleSync = async () => {
    if (syncStatus?.isRunning) return

    setIsLoading(true)
    setError(null)

    try {
      // Use external sync to get fresh data from the API
      await syncService.triggerExternalSync()

      // Poll for status updates
      syncService.pollSyncStatus(
        (status) => {
          setSyncStatus(status)
        },
        (finalStatus) => {
          setSyncStatus(finalStatus)
          setIsLoading(false)
          if (finalStatus.error) {
            setError(finalStatus.error)
          }
        },
        (error) => {
          setError(error.message)
          setIsLoading(false)
        }
      )
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Sync failed')
      setIsLoading(false)
    }
  }

  const formatLastSync = (lastSync: string | null): string => {
    if (!lastSync) return t.never
    
    const date = new Date(lastSync)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) {
      return locale === 'tr' ? 'Az önce' : 'Just now'
    } else if (diffInMinutes < 60) {
      return locale === 'tr' ? `${diffInMinutes} dakika önce` : `${diffInMinutes} minutes ago`
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60)
      return locale === 'tr' ? `${hours} saat önce` : `${hours} hours ago`
    } else {
      return date.toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')
    }
  }

  const getStatusIcon = () => {
    if (syncStatus?.isRunning || isLoading) {
      return <RefreshCw className="h-4 w-4 animate-spin" />
    } else if (error || syncStatus?.error) {
      return <AlertCircle className="h-4 w-4 text-red-500" />
    } else if (syncStatus?.lastSync) {
      return <Check className="h-4 w-4 text-green-500" />
    } else {
      return <Clock className="h-4 w-4 text-gray-400" />
    }
  }

  const getButtonStyle = () => {
    if (syncStatus?.isRunning || isLoading) {
      return 'bg-blue-600 text-white cursor-not-allowed'
    } else if (error || syncStatus?.error) {
      return 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
    } else {
      return 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
    }
  }

  return (
    <div className="relative">
      <button
        onClick={handleSync}
        disabled={syncStatus?.isRunning || isLoading}
        className={`inline-flex items-center px-4 py-2 border rounded-lg font-medium text-sm transition-all duration-200 ${getButtonStyle()}`}
      >
        {getStatusIcon()}
        <span className="ml-2">
          {syncStatus?.isRunning || isLoading ? t.syncing : t.sync}
        </span>
        {(syncStatus?.isRunning || isLoading) && (syncStatus?.progress ?? 0) > 0 && (
          <span className="ml-2 text-xs">
            {syncStatus?.progress ?? 0}%
          </span>
        )}
      </button>

      {/* Progress bar */}
      {(syncStatus?.isRunning || isLoading) && (syncStatus?.progress ?? 0) > 0 && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg z-50">
          <div className="flex items-center justify-between mb-2 text-xs text-gray-600 dark:text-gray-400">
            <span>{t.progress}: {syncStatus?.progress ?? 0}%</span>
            <span>{syncStatus?.itemsProcessed ?? 0}/{syncStatus?.totalItems ?? 0} {t.items}</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${syncStatus?.progress ?? 0}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Last sync info */}
      {!syncStatus?.isRunning && !isLoading && syncStatus?.lastSync && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-lg z-50 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="text-xs text-gray-600 dark:text-gray-400">
            {t.lastSync}: {formatLastSync(syncStatus?.lastSync ?? null)}
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 shadow-lg z-50">
          <div className="text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
          <button
            onClick={() => setError(null)}
            className="mt-2 text-xs text-red-500 hover:text-red-700 underline"
          >
            {locale === 'tr' ? 'Kapat' : 'Dismiss'}
          </button>
        </div>
      )}
    </div>
  )
}