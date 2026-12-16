'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { askNotifications, isAudioUnlocked, subscribePush, unlockAudio } from '@/lib/sound'

/**
 * Covers the page until the user taps "turn on sound". Browsers block sound until a tap,
 * so this makes sure nobody misses an alert. It comes back if the phone locks the sound again.
 */
export function SoundGate({ kind, onReady }: { kind: 'kitchen' | 'employee'; onReady: (ready: boolean) => void }) {
  const t = useTranslations('sound')
  const [open, setOpen] = useState(true)

  // refresh this phone's push registration on every visit (the browser may have renewed it)
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'granted') void subscribePush(kind)
  }, [kind])

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible' && !isAudioUnlocked()) {
        setOpen(true)
        onReady(false)
      }
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [onReady])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="sound-title">
      <div className="card grid w-full max-w-sm gap-4 p-6 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-soft text-brand"><BellRing className="size-8 animate-bounce" aria-hidden /></span>
        <h2 id="sound-title" className="text-lg font-bold">{t(`${kind}Title`)}</h2>
        <p className="text-sm text-muted">{t(`${kind}Body`)}</p>
        <button
          className="btn-primary w-full text-base"
          onClick={async () => {
            // both start inside the tap (phones require it)
            const perm = askNotifications()
            await unlockAudio()
            setOpen(false)
            onReady(true)
            if ((await perm) === 'granted') void subscribePush(kind)
          }}
        >
          <BellRing className="size-5" aria-hidden />
          {t('turnOn')}
        </button>
      </div>
    </div>
  )
}
