import { Inter } from 'next/font/google'
import { notFound } from 'next/navigation'
import { locales } from '../../src/i18n'
import ClientLocaleProvider from './ClientLocaleProvider'
import '../globals.css'

const inter = Inter({ subsets: ['latin'] })

interface LocaleLayoutProps {
  children: React.ReactNode
  params: {
    locale: string
  }
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export default function LocaleLayout({
  children,
  params: { locale }
}: LocaleLayoutProps) {
  if (!locales.includes(locale as any)) {
    notFound()
  }

  return (
    <ClientLocaleProvider locale={locale}>
      {children}
    </ClientLocaleProvider>
  )
}