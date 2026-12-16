import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { IBM_Plex_Sans_Arabic } from 'next/font/google'
import { Header } from '@/components/Header'
import { PwaSetup } from '@/components/PwaSetup'
import { currentUser } from '@/lib/payload'
import './globals.css'

const font = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], display: 'swap' })

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('app')
  return {
    title: t('name'),
    description: t('tagline'),
    applicationName: t('name'),
    appleWebApp: { capable: true, title: t('name'), statusBarStyle: 'default' },
    icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  }
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#c2410c' }

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  const theme = (await cookies()).get('theme')?.value === 'dark' ? 'dark' : 'light'
  const user = await currentUser()
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`${theme} ${font.className}`}>
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider>
          <Header user={user ? { name: user.name, role: user.role } : null} theme={theme} />
          <PwaSetup />
          <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-4 lg:pb-12 sm:px-6">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
