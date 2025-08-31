'use client'

import React, { useState, useEffect } from 'react'
import { Eye, EyeOff, LogIn, AlertCircle, Mail, Lock } from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '../../../../src/contexts/AuthContext'
import { useRouter } from 'next/navigation'

interface LoginPageProps {
  params: {
    locale: string
  }
}

const translations = {
  tr: {
    title: 'FlowQ\'ya Giriş',
    subtitle: 'Envanter yönetim sisteminize giriş yapın',
    email: 'E-posta',
    password: 'Şifre',
    loginButton: 'Giriş Yap',
    forgotPassword: 'Şifremi Unuttum',
    noAccount: 'Hesabınız yok mu?',
    signUp: 'Kayıt Ol',
    emailPlaceholder: 'ornek@email.com',
    passwordPlaceholder: 'Şifrenizi girin',
    loggingIn: 'Giriş yapılıyor...'
  },
  en: {
    title: 'Sign in to FlowQ',
    subtitle: 'Access your inventory management system',
    email: 'Email',
    password: 'Password',
    loginButton: 'Sign In',
    forgotPassword: 'Forgot Password',
    noAccount: 'Don\'t have an account?',
    signUp: 'Sign Up',
    emailPlaceholder: 'example@email.com',
    passwordPlaceholder: 'Enter your password',
    loggingIn: 'Signing in...'
  }
}

export default function LoginPage({ params: { locale } }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const { login, user, isLoading: authLoading } = useAuth()
  const router = useRouter()

  const t = translations[locale as keyof typeof translations] || translations.en

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && user) {
      router.push(`/${locale}/dashboard`)
    }
  }, [user, authLoading, router, locale])

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Don't render if user is logged in (will be redirected)
  if (user) {
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log('Login successful, token received:', !!data.access_token)
        
        // Wait for login to complete before redirecting
        await login(data.access_token, data.user)
        console.log('Login context updated, redirecting to dashboard...')
        router.push(`/${locale}/dashboard`)
      } else {
        const errorData = await response.json()
        setError(errorData.message || 'Login failed')
      }
    } catch (error) {
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-blue-700 to-purple-700 relative overflow-hidden">
        <div className="absolute inset-0 bg-black bg-opacity-20"></div>
        <div className="relative z-10 flex flex-col justify-center items-center p-12 text-white">
          <div className="mb-8">
            <div className="w-16 h-16 bg-white bg-opacity-20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-4">
              <span className="text-3xl font-bold text-white">F</span>
            </div>
            <h1 className="text-4xl font-bold mb-2">FlowQ</h1>
            <p className="text-xl text-blue-100">
              {locale === 'tr' 
                ? 'Modern Perakende Analitik Platformu' 
                : 'Modern Retail Analytics Platform'
              }
            </p>
          </div>
          <div className="max-w-md text-center">
            <p className="text-lg text-blue-50 leading-relaxed">
              {locale === 'tr' 
                ? 'Envanterinizi gerçek zamanlı olarak takip edin, analizler yapın ve işletmenizi büyütün.' 
                : 'Track your inventory in real-time, analyze trends, and grow your business with data-driven insights.'
              }
            </p>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent opacity-30"></div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12 bg-gray-50 dark:bg-gray-900">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center mx-auto mb-4">
              <span className="text-xl font-bold text-white">F</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">FlowQ</h1>
          </div>

          {/* Form Header */}
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
              {t.title}
            </h2>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              {t.subtitle}
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-white dark:bg-gray-800 shadow-xl dark:shadow-gray-900/20 rounded-2xl p-8 backdrop-blur-sm border border-gray-200 dark:border-gray-700">
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-4">
                {/* Email Input */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t.email}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      className="appearance-none block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 rounded-xl placeholder-gray-400 dark:placeholder-gray-500 text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                      placeholder={t.emailPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t.password}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      className="appearance-none block w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-xl placeholder-gray-400 dark:placeholder-gray-500 text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                      placeholder={t.passwordPlaceholder}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-gray-600 transition-colors"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5 text-gray-400" />
                      ) : (
                        <Eye className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="flex items-center space-x-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                  <span className="text-sm text-red-600 dark:text-red-400">{error}</span>
                </div>
              )}

              {/* Forgot Password Link */}
              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <Link
                    href={`/${locale}/auth/forgot-password`}
                    className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
                  >
                    {t.forgotPassword}
                  </Link>
                </div>
              </div>

              {/* Submit Button */}
              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-xl text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                    <LogIn className="h-5 w-5 text-blue-300 group-hover:text-blue-200" aria-hidden="true" />
                  </span>
                  {isLoading ? (
                    <div className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      {t.loggingIn}
                    </div>
                  ) : (
                    t.loginButton
                  )}
                </button>
              </div>

              {/* Sign Up Link */}
              <div className="text-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {t.noAccount}{' '}
                  <Link
                    href={`/${locale}/auth/register`}
                    className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
                  >
                    {t.signUp}
                  </Link>
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}