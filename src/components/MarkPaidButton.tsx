'use client'
import { useTranslations } from 'next-intl'
import { useTransition } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { markPaid } from '@/app/(app)/actions'

export function MarkPaidButton({ id }: { id: number }) {
  const t = useTranslations('bills')
  const [pending, start] = useTransition()
  return (
    <button className="btn-ok" disabled={pending} onClick={(e) => { e.preventDefault(); if (confirm(t('markPaid') + '?')) start(() => void markPaid(id)) }}>
      <CheckCircle2 className="size-4" aria-hidden />{t('markPaid')}
    </button>
  )
}
