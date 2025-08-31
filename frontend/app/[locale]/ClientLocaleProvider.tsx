'use client'

import { NextIntlClientProvider } from 'next-intl'
import { AuthProvider } from '../../src/contexts/AuthContext'
import { ThemeProvider } from '../../src/contexts/ThemeContext'
import ErrorBoundary from '../../src/components/ErrorBoundary'
import { useEffect, useState } from 'react'

interface ClientLocaleProviderProps {
  children: React.ReactNode
  locale: string
}

export default function ClientLocaleProvider({
  children,
  locale
}: ClientLocaleProviderProps) {
  const [messages, setMessages] = useState<any>(null)

  useEffect(() => {
    // Load messages
    import(`../../messages/${locale}.json`)
      .then(m => setMessages(m.default))
      .catch(() => {
        // Fallback to English if locale messages not found
        import(`../../messages/en.json`)
          .then(m => setMessages(m.default))
          .catch(() => setMessages({}))
      })
  }, [locale])

  if (!messages) {
    return (
      <div className="min-h-screen flex items-center justify-center" suppressHydrationWarning>
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <ErrorBoundary>
        <ThemeProvider>
          <AuthProvider>
            <div suppressHydrationWarning>
              {children}
            </div>
          </AuthProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </NextIntlClientProvider>
  )
}