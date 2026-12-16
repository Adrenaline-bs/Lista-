'use client'
import { useTranslations } from 'next-intl'
import { CheckCircle2, Clock, CookingPot, PackageCheck, XCircle } from 'lucide-react'
import type { OrderDTO } from '@/lib/types'

const style = {
  new: ['bg-warn-soft text-warn', Clock],
  preparing: ['bg-info-soft text-info', CookingPot],
  ready: ['bg-ok-soft text-ok', CheckCircle2],
  delivered: ['bg-surface-2 text-muted', PackageCheck],
  cancelled: ['bg-danger-soft text-danger', XCircle],
} as const

export function StatusChip({ status }: { status: OrderDTO['status'] }) {
  const t = useTranslations('status')
  const [cls, Icon] = style[status]
  return <span className={`chip ${cls}`}><Icon className="size-3.5" aria-hidden />{t(status)}</span>
}
