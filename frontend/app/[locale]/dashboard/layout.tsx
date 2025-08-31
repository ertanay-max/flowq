import React from 'react'
import { BarChart3, Package, FileText, Settings, Home, TrendingUp, Users, ShoppingCart, Truck, Database } from 'lucide-react'
import ProtectedRoute from '../../../src/components/ProtectedRoute'
import DashboardHeader from '../../../src/components/DashboardHeader'

interface DashboardLayoutProps {
  children: React.ReactNode
  params: {
    locale: string
  }
}

export default function DashboardLayout({ children, params: { locale } }: DashboardLayoutProps) {
  const navigation = [
    { 
      name: locale === 'tr' ? 'Kontrol Paneli' : 'Dashboard', 
      href: `/${locale}/dashboard`, 
      icon: Home, 
      current: true 
    },
    { 
      name: locale === 'tr' ? 'Envanter' : 'Inventory', 
      href: `/${locale}/inventory`, 
      icon: Package, 
      current: false 
    },
    { 
      name: locale === 'tr' ? 'Raporlar' : 'Reports', 
      href: `/${locale}/reports`, 
      icon: FileText, 
      current: false 
    },
    { 
      name: locale === 'tr' ? 'Analitik' : 'Analytics', 
      href: '#', 
      icon: BarChart3, 
      current: false 
    },
    { 
      name: locale === 'tr' ? 'Satışlar' : 'Sales', 
      href: `/${locale}/sales`, 
      icon: ShoppingCart, 
      current: false 
    },
    { 
      name: locale === 'tr' ? 'Alışlar' : 'Purchases', 
      href: `/${locale}/purchases`, 
      icon: Truck, 
      current: false 
    },
    { 
      name: locale === 'tr' ? 'Tablolar' : 'Tables', 
      href: `/${locale}/tablolar`, 
      icon: Database, 
      current: false 
    },
  ]

  return (
    <ProtectedRoute locale={locale}>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="flex">
          {/* Sidebar */}
          <aside className="hidden lg:flex w-64 min-h-screen bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex-col shadow-sm">
            {/* Logo Section */}
            <div className="flex items-center justify-center h-16 px-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-lg font-bold text-white">F</span>
                </div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">FlowQ</h1>
              </div>
            </div>
            
            {/* Navigation */}
            <nav className="flex-1 px-4 py-6 space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
                      item.current
                        ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50'
                    }`}
                  >
                    <Icon 
                      className={`mr-3 h-5 w-5 transition-colors ${
                        item.current ? 'text-white' : 'text-gray-400 group-hover:text-gray-500 dark:group-hover:text-gray-300'
                      }`} 
                    />
                    {item.name}
                  </a>
                )
              })}
            </nav>

            {/* Bottom section */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <a
                href={`/${locale}/settings`}
                className="group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-all duration-200"
              >
                <Settings className="mr-3 h-5 w-5 text-gray-400 group-hover:text-gray-500 dark:group-hover:text-gray-300" />
                {locale === 'tr' ? 'Ayarlar' : 'Settings'}
              </a>
              
              {/* Stats */}
              <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {locale === 'tr' ? 'Toplam Ürün' : 'Total Products'}
                    </p>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">2,847</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-blue-500" />
                </div>
              </div>
            </div>
          </aside>
          
          {/* Main content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <DashboardHeader locale={locale} />
            <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 dark:bg-gray-900">
              <div className="px-4 sm:px-6 lg:px-8 py-8">
                {children}
              </div>
            </main>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}