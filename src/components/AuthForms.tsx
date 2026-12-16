'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, LogIn, UserPlus } from 'lucide-react'
import { login, signup } from '@/app/(app)/actions'

function Err({ code }: { code?: string }) {
  const t = useTranslations()
  if (!code) return null
  return (
    <p role="alert" className="flex items-center gap-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
      <AlertCircle className="size-4 shrink-0" aria-hidden />
      {t(code)}
    </p>
  )
}

function Brand() {
  const t = useTranslations('app')
  return (
    <div className="mb-2 text-center">
      <p className="text-3xl font-bold text-brand">{t('name')}</p>
      <p className="text-muted">{t('tagline')}</p>
    </div>
  )
}

export function LoginForm() {
  const t = useTranslations('auth')
  const [state, action, pending] = useActionState(login, null)
  return (
    <form action={action} className="card mx-auto mt-8 grid max-w-sm gap-4 p-6">
      <Brand />
      <h1 className="text-xl font-bold">{t('login')}</h1>
      <div><label className="label" htmlFor="email">{t('email')}</label><input id="email" name="email" type="email" dir="ltr" autoComplete="email" required className="input" /></div>
      <div><label className="label" htmlFor="password">{t('password')}</label><input id="password" name="password" type="password" dir="ltr" autoComplete="current-password" required className="input" /></div>
      <Err code={state && !state.ok ? state.error : undefined} />
      <button className="btn-primary" disabled={pending}><LogIn className="size-4 rtl:rotate-180" aria-hidden />{t('login')}</button>
      <p className="text-center text-sm text-muted">{t('noAccount')} <Link href="/signup" className="font-semibold text-brand underline-offset-4 hover:underline">{t('signup')}</Link></p>
    </form>
  )
}

export function SignupForm({ companies }: { companies: { id: number; name: string }[] }) {
  const t = useTranslations('auth')
  const [state, action, pending] = useActionState(signup, null)
  return (
    <form action={action} className="card mx-auto mt-8 grid max-w-sm gap-4 p-6">
      <Brand />
      <h1 className="text-xl font-bold">{t('signup')}</h1>
      <div><label className="label" htmlFor="name">{t('name')}</label><input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" className="input" /></div>
      <div><label className="label" htmlFor="phone">{t('phone')}</label><input id="phone" name="phone" type="tel" dir="ltr" inputMode="tel" required pattern="[+0-9٠-٩\s\-]{8,20}" autoComplete="tel" placeholder="01xxxxxxxxx" className="input rtl:text-right" /></div>
      <div>
        <label className="label" htmlFor="company">{t('company')}</label>
        <select id="company" name="company" required defaultValue="" className="input">
          <option value="" disabled>{t('chooseCompany')}</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor="email">{t('email')}</label><input id="email" name="email" type="email" dir="ltr" required autoComplete="email" className="input rtl:text-right" /></div>
      <div>
        <label className="label" htmlFor="password">{t('password')}</label>
        <input id="password" name="password" type="password" dir="ltr" required minLength={8} autoComplete="new-password" className="input" />
        <p className="mt-1 text-xs text-muted">{t('passwordHint')}</p>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <Err code={state && !state.ok ? state.error : undefined} />
      <button className="btn-primary" disabled={pending}><UserPlus className="size-4" aria-hidden />{t('signup')}</button>
      <p className="text-center text-sm text-muted">{t('haveAccount')} <Link href="/login" className="font-semibold text-brand underline-offset-4 hover:underline">{t('login')}</Link></p>
    </form>
  )
}
