'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useTransition } from 'react'
import { BarChart3, ChefHat, Coffee, Languages, LogOut, Moon, Package, Receipt, Settings, Sun, Users, UtensilsCrossed } from 'lucide-react'
import { logout, setPref } from '@/app/(app)/actions'
import type { Role } from '@/lib/roles'
import { unsubscribePush } from '@/lib/sound'

const links: Record<Role, { href: string; key: string; icon: typeof Coffee }[]> = {
  employee: [{ href: '/menu', key: 'menu', icon: UtensilsCrossed }],
  kitchen: [
    { href: '/kitchen', key: 'kitchen', icon: ChefHat },
    { href: '/kitchen/products', key: 'products', icon: Package },
    { href: '/kitchen/bills', key: 'bills', icon: Receipt },
    { href: '/kitchen/stats', key: 'stats', icon: BarChart3 },
  ],
  admin: [
    { href: '/manager', key: 'manager', icon: BarChart3 },
    { href: '/manager/users', key: 'users', icon: Users },
    { href: '/kitchen', key: 'kitchen', icon: ChefHat },
    { href: '/kitchen/products', key: 'products', icon: Package },
    { href: '/kitchen/bills', key: 'bills', icon: Receipt },
    { href: '/menu', key: 'menu', icon: UtensilsCrossed },
  ],
}

export function Header({ user, theme }: { user: { name: string; role: Role } | null; theme: 'light' | 'dark' }) {
  const t = useTranslations()
  const path = usePathname()
  const [, start] = useTransition()
  const nav = user ? links[user.role] : []
  const isActive = (h: string) => path === h || (h !== '/kitchen' && h !== '/manager' && path.startsWith(h + '/'))
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <span className="grid size-9 place-items-center rounded-xl bg-brand text-brand-fg"><Coffee className="size-5" aria-hidden /></span>
            <span className="hidden sm:inline">{t('app.name')}</span>
          </Link>
          <nav className="ms-4 hidden gap-1 lg:flex">
            {nav.map((l) => (
              <Link key={l.href} href={l.href} className={`btn px-3 ${isActive(l.href) ? 'bg-brand-soft text-brand' : 'hover:bg-surface-2'}`}>
                <l.icon className="size-4" aria-hidden />
                {t(`nav.${l.key}`)}
              </Link>
            ))}
            {user?.role === 'admin' && (
              <a href="/admin" className="btn px-3 hover:bg-surface-2"><Settings className="size-4" aria-hidden />{t('nav.admin')}</a>
            )}
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <button className="btn-ghost size-11 p-0" aria-label={t('common.lang')} title={t('common.lang')} onClick={() => start(() => setPref('locale', t('common.lang') === 'English' ? 'en' : 'ar'))}>
              <Languages className="size-5" aria-hidden />
            </button>
            <button className="btn-ghost size-11 p-0" aria-label={t('common.theme')} onClick={() => start(() => setPref('theme', theme === 'dark' ? 'light' : 'dark'))}>
              {theme === 'dark' ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
            </button>
            {user && (
              <button className="btn-ghost size-11 p-0" aria-label={t('nav.logout')} title={t('nav.logout')} onClick={() => start(async () => {
                await unsubscribePush()
                await logout()
              })}>
                <LogOut className="size-5 rtl:rotate-180" aria-hidden />
              </button>
            )}
          </div>
        </div>
      </header>
      {nav.length > 1 && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface lg:hidden">
          {nav.map((l) => (
            <Link key={l.href} href={l.href} className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${isActive(l.href) ? 'text-brand' : 'text-muted'}`}>
              <l.icon className="size-5" aria-hidden />
              <span className="truncate">{t(`nav.${l.key}`)}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  )
}
