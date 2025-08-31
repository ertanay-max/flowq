'use client'

import { useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useRouter } from 'next/navigation'

interface ProtectedRouteProps {
  children: React.ReactNode
  locale: string
}

export default function ProtectedRoute({ children, locale }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    console.log('ProtectedRoute: Auth state check - isLoading:', isLoading, 'user:', !!user, 'userEmail:', user?.email)
    
    // Double-check localStorage as fallback for race conditions
    // Use access_token to match backend response format
    const hasStoredAuth = typeof window !== 'undefined' && localStorage.getItem('access_token') && localStorage.getItem('user')
    console.log('ProtectedRoute: localStorage check - hasAuth:', !!hasStoredAuth)
    
    if (!isLoading && !user && !hasStoredAuth) {
      console.log('ProtectedRoute: No authenticated user found (context or localStorage), redirecting to login')
      router.push(`/${locale}/auth/login`)
    } else if (!isLoading && (user || hasStoredAuth)) {
      console.log('ProtectedRoute: User authenticated (context or localStorage), allowing access to protected content')
    }
  }, [user, isLoading, router, locale])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" suppressHydrationWarning>
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Check both context and localStorage for auth
  // Use access_token to match backend response format
  const hasStoredAuth = typeof window !== 'undefined' && localStorage.getItem('access_token') && localStorage.getItem('user')
  
  if (!user && !hasStoredAuth) {
    return null
  }

  return <div suppressHydrationWarning>{children}</div>
}