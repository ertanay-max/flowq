'use client'

import { useEffect } from 'react'
import { useAuth } from '../../src/contexts/AuthContext'
import { useRouter } from 'next/navigation'

interface HomePageProps {
  params: {
    locale: string
  }
}

export default function HomePage({ params: { locale } }: HomePageProps) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    console.log('HomePage: checking auth, isLoading:', isLoading, 'user:', !!user)
    if (!isLoading) {
      if (user) {
        console.log('HomePage: User authenticated, redirecting to dashboard')
        router.push(`/${locale}/dashboard`)
      } else {
        console.log('HomePage: No user, redirecting to login')
        router.push(`/${locale}/auth/login`)
      }
    }
  }, [user, isLoading, router, locale])

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return null
}