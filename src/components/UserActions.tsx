'use client'
import { useTranslations } from 'next-intl'
import { useTransition } from 'react'
import { Trash2, UserCheck, UserX } from 'lucide-react'
import { deleteUser, setUserActive } from '@/app/(app)/actions'

export function UserActions({ id, active }: { id: number; active: boolean }) {
  const t = useTranslations('users')
  const [pending, start] = useTransition()
  return (
    <div className="flex gap-2">
      <button className="btn-ghost" disabled={pending} onClick={() => start(() => void setUserActive(id, !active))}>
        {active ? <UserX className="size-4" aria-hidden /> : <UserCheck className="size-4" aria-hidden />}{active ? t('disable') : t('enable')}
      </button>
      <button className="btn-danger size-11 p-0" aria-label={t('delete')} disabled={pending} onClick={() => confirm(t('confirmDelete')) && start(() => void deleteUser(id))}>
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  )
}
