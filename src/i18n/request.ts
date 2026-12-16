import { cookies } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'

export const locales = ['ar', 'en'] as const
export type Locale = (typeof locales)[number]

export default getRequestConfig(async () => {
  const c = (await cookies()).get('locale')?.value
  const locale: Locale = c === 'en' ? 'en' : 'ar'
  return { locale, messages: (await import(`../messages/${locale}.json`)).default, timeZone: 'Africa/Cairo' }
})
