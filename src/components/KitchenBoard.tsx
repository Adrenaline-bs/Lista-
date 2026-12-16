'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { Bell, BellRing, Bike, Building2, CheckCircle2, CookingPot, MapPin, MessageSquare, Phone, PackageCheck, Hand, X } from 'lucide-react'
import { kitchenOrders, moveOrder } from '@/app/(app)/actions'
import { num, time } from '@/lib/format'
import { ding, notify, speak, startAlarm, stopAlarm } from '@/lib/sound'
import { SoundGate } from './SoundGate'
import type { OrderDTO } from '@/lib/types'

export function KitchenBoard() {
  const t = useTranslations()
  const locale = useLocale()
  const [orders, setOrders] = useState<OrderDTO[]>([])
  const [sound, setSound] = useState(false)
  const [askFor, setAskFor] = useState<number | null>(null)
  const [, start] = useTransition()
  const seen = useRef<Set<number> | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(async () => {
    const list = await kitchenOrders()
    if (seen.current && sound) {
      for (const o of list)
        if (o.status === 'new' && !seen.current.has(o.id)) {
          speak(t('kitchen.voiceNew', { name: o.customerName }), locale)
          void notify(t('kitchen.notifyTitle', { no: o.orderNo }), `${o.customerName} · ${o.items.map((i) => `${i.qty}× ${i.name}`).join('، ')}`, `order-${o.id}`)
        }
    }
    seen.current = new Set(list.map((o) => o.id))
    setOrders(list)
    setNow(Date.now())
  }, [sound, t, locale])

  useEffect(() => {
    void load()
    const id = setInterval(load, 5000)
    return () => clearInterval(id)
  }, [load])

  const hasNew = orders.some((o) => o.status === 'new')
  // rings non-stop until every new order is moved to "preparing"
  useEffect(() => {
    if (!sound || !hasNew) return stopAlarm()
    startAlarm()
    navigator.vibrate?.([400, 200, 400])
    const id = setInterval(() => {
      startAlarm() // restarts it if the phone paused it
      navigator.vibrate?.([400, 200, 400])
    }, 4000)
    return () => {
      clearInterval(id)
      stopAlarm()
    }
  }, [sound, hasNew])

  // keep the screen awake on the kitchen phone/tablet (taken again when coming back to the app)
  useEffect(() => {
    if (!sound) return
    let lock: { release: () => Promise<void> } | undefined
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    const take = () => {
      if (document.visibilityState === 'visible') nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    }
    take()
    document.addEventListener('visibilitychange', take)
    return () => {
      document.removeEventListener('visibilitychange', take)
      void lock?.release()
    }
  }, [sound])

  const act = (id: number, to: 'preparing' | 'ready' | 'delivered' | 'cancelled', fulfillment?: 'deliver' | 'pickup') =>
    start(async () => {
      setOrders((os) => os.map((o) => (o.id === id ? { ...o, status: to === 'cancelled' ? 'cancelled' : to } : o)))
      await moveOrder({ id, to, fulfillment })
      setAskFor(null)
      void load()
    })

  const cols = [
    { key: 'new', title: t('kitchen.newOrders'), icon: Bell, tone: 'text-warn' },
    { key: 'preparing', title: t('kitchen.preparing'), icon: CookingPot, tone: 'text-info' },
    { key: 'ready', title: t('kitchen.ready'), icon: CheckCircle2, tone: 'text-ok' },
  ] as const

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <SoundGate kind="kitchen" onReady={setSound} />
        {sound && (
          <>
            <span className="chip bg-ok-soft text-ok"><BellRing className="size-3.5" aria-hidden />{t('sound.on')}</span>
            <button className="btn-ghost" onClick={() => ding()}><Bell className="size-4" aria-hidden />{t('sound.test')}</button>
          </>
        )}
        {hasNew && <span className="chip bg-warn-soft text-warn"><Bell className="size-3.5 animate-bounce" aria-hidden /><span className="num">{orders.filter((o) => o.status === 'new').length}</span> {t('kitchen.newOrders')}</span>}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {cols.map((c) => {
          const list = orders.filter((o) => o.status === c.key)
          return (
            <section key={c.key} className="min-w-0">
              <h2 className={`mb-2 flex items-center gap-2 font-bold ${c.tone}`}><c.icon className="size-5" aria-hidden />{c.title} <span className="num text-muted">({list.length})</span></h2>
              <div className="grid gap-3">
                {list.length === 0 && <p className="card p-4 text-center text-sm text-muted">{t('kitchen.none')}</p>}
                {list.map((o) => (
                  <article key={o.id} className={`card grid gap-2 p-3 ${o.status === 'new' ? 'border-warn ring-2 ring-warn/30' : ''}`}>
                    <header className="flex items-center gap-2">
                      <b className="num text-lg">#{o.orderNo}</b>
                      <span className="min-w-0 flex-1 truncate font-semibold">{o.customerName}</span>
                      <span className="num text-xs text-muted"><bdi dir="ltr">{time(o.createdAt)}</bdi> · {t('kitchen.since', { m: Math.floor((now - new Date(o.createdAt).getTime()) / 60000) })}</span>
                    </header>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                      {o.companyName && <span className="flex items-center gap-1"><Building2 className="size-3.5" aria-hidden />{o.companyName}</span>}
                      {o.location && <span className="flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{o.location}</span>}
                      {o.customerPhone && <a href={`tel:${o.customerPhone}`} className="flex items-center gap-1 underline-offset-2 hover:underline"><Phone className="size-3.5" aria-hidden /><bdi dir="ltr" className="num">{o.customerPhone}</bdi></a>}
                    </div>
                    <ul className="rounded-xl bg-surface-2 p-2 text-sm">
                      {o.items.map((i, k) => (
                        <li key={k} className="flex justify-between gap-2 py-0.5"><span><b className="num">{i.qty}×</b> {i.name}</span>{i.lineTotal > 0 && <span className="num text-muted">{num(i.lineTotal)}</span>}</li>
                      ))}
                      {o.total > 0 && <li className="mt-1 flex justify-between border-t border-border pt-1 font-bold"><span>{t('menu.total')}</span><span className="num">{num(o.total)} {t('common.currency')}</span></li>}
                    </ul>
                    {o.comment && <p className="flex gap-1 rounded-xl bg-warn-soft p-2 text-sm text-warn"><MessageSquare className="mt-0.5 size-4 shrink-0" aria-hidden />{o.comment}</p>}
                    {o.status === 'ready' && o.fulfillment && <p className="flex items-center gap-1 text-xs font-semibold text-ok">{o.fulfillment === 'deliver' ? <Bike className="size-4" /> : <Hand className="size-4" />}{t(`fulfillment.${o.fulfillment}`)}</p>}
                    <footer className="flex flex-wrap gap-2">
                      {o.status === 'new' && <button className="btn-primary flex-1" onClick={() => act(o.id, 'preparing')}><CookingPot className="size-4" aria-hidden />{t('kitchen.start')}</button>}
                      {o.status === 'preparing' && askFor !== o.id && <button className="btn-ok flex-1" onClick={() => setAskFor(o.id)}><CheckCircle2 className="size-4" aria-hidden />{t('kitchen.markReady')}</button>}
                      {o.status === 'preparing' && askFor === o.id && (
                        <div className="grid w-full gap-2">
                          <p className="text-sm font-semibold">{t('kitchen.howDeliver')}</p>
                          <div className="flex gap-2">
                            <button className="btn-ok flex-1" onClick={() => act(o.id, 'ready', 'deliver')}><Bike className="size-4" aria-hidden />{t('kitchen.deliver')}</button>
                            <button className="btn-ghost flex-1" onClick={() => act(o.id, 'ready', 'pickup')}><Hand className="size-4" aria-hidden />{t('kitchen.pickup')}</button>
                          </div>
                        </div>
                      )}
                      {o.status === 'ready' && <button className="btn-ghost flex-1" onClick={() => act(o.id, 'delivered')}><PackageCheck className="size-4" aria-hidden />{t('kitchen.delivered')}</button>}
                      {(o.status === 'new' || o.status === 'preparing') && (
                        <button className="btn-danger" aria-label={t('kitchen.cancel')} onClick={() => confirm(t('kitchen.cancel') + '?') && act(o.id, 'cancelled')}><X className="size-4" aria-hidden /></button>
                      )}
                    </footer>
                  </article>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
