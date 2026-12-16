'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/** Registers the service worker and offers "install the app" on phones. */
export function PwaSetup() {
  const t = useTranslations('install')
  const [evt, setEvt] = useState<InstallEvent | null>(null)
  const [ios, setIos] = useState(false)
  const [show, setShow] = useState(false)

  useEffect(() => {
    if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {})
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone
    if (standalone || localStorage.getItem('install-hidden') === '1') return
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvt(e as InstallEvent)
      setShow(true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
      setIos(true)
      setShow(true)
    }
    const onInstalled = () => setShow(false)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!show) return null
  const hide = () => {
    localStorage.setItem('install-hidden', '1')
    setShow(false)
  }
  return (
    <div className="mx-auto mt-3 flex max-w-6xl items-center gap-3 px-4 sm:px-6">
      <div className="card flex w-full items-center gap-3 p-3">
        <img src="/icons/icon-192.png" alt="" className="size-10 shrink-0 rounded-xl" />
        <p className="min-w-0 flex-1 text-sm">
          <b className="block">{t('title')}</b>
          {ios ? (
            <span className="text-muted">
              {t('iosBefore')} <Share className="inline size-4 align-text-bottom" aria-label="Share" /> {t('iosAfter')}
            </span>
          ) : (
            <span className="text-muted">{t('body')}</span>
          )}
        </p>
        {evt && (
          <button
            className="btn-primary shrink-0"
            onClick={async () => {
              await evt.prompt()
              await evt.userChoice
              setEvt(null)
              setShow(false)
            }}
          >
            <Download className="size-4" aria-hidden />
            {t('button')}
          </button>
        )}
        <button className="btn-ghost size-11 shrink-0 p-0" aria-label={t('close')} onClick={hide}>
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}
