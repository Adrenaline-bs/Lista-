'use client'

import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { SprayCan, Cookie, CupSoda, LayoutGrid, Minus, Plus, Sandwich, Send, ShoppingBag, X } from 'lucide-react'
import { cancelMyOrder, myOrders, placeOrder } from '@/app/(app)/actions'
import { num, time } from '@/lib/format'
import { askNotifications, ding, notify, subscribePush, unlockAudio } from '@/lib/sound'
import { SoundGate } from './SoundGate'
import type { OrderDTO, ProductDTO } from '@/lib/types'
import { StatusChip } from './StatusChip'

const CATS = [
  { key: 'all', icon: LayoutGrid },
  { key: 'drinks', icon: CupSoda },
  { key: 'food', icon: Sandwich },
  { key: 'snacks', icon: Cookie },
  { key: 'cleaning', icon: SprayCan },
] as const

const noop = () => {}

export function Menu({ products, userName }: { products: ProductDTO[]; userName: string }) {
  const t = useTranslations()
  const locale = useLocale()
  const [cat, setCat] = useState<(typeof CATS)[number]['key']>('all')
  const [cart, setCart] = useState<Record<number, number>>({})
  const [comment, setComment] = useState('')
  const [location, setLocation] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [orders, setOrders] = useState<OrderDTO[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [pending, start] = useTransition()
  const prev = useRef<Record<number, string>>({})

  const name = (p: ProductDTO) => (locale === 'ar' ? p.nameAr : p.nameEn)
  const price = (p: ProductDTO) => (p.category === 'drinks' || p.category === 'cleaning' ? 0 : p.price)
  const shown = cat === 'all' ? products : products.filter((p) => p.category === cat)
  const lines = useMemo(() => products.filter((p) => cart[p.id]).map((p) => ({ p, qty: cart[p.id] })), [products, cart])
  const total = lines.reduce((s, l) => s + price(l.p) * l.qty, 0)
  const count = lines.reduce((s, l) => s + l.qty, 0)

  useEffect(() => setLocation(localStorage.getItem('desk') || ''), [])

  const refresh = useCallback(async () => {
    const list = await myOrders()
    for (const o of list) {
      const before = prev.current[o.id]
      if (before && before !== o.status && o.status === 'ready') {
        ding()
        setTimeout(ding, 1200)
        navigator.vibrate?.([300, 150, 300])
        const text = o.fulfillment === 'pickup' ? t('orders.readyPickup') : t('orders.readyDeliver')
        void notify(t('app.name'), text, `ready-${o.id}`)
      }
      prev.current[o.id] = o.status
    }
    setOrders(list)
  }, [t])

  useEffect(() => {
    void refresh()
    const id = setInterval(refresh, 8000)
    return () => clearInterval(id)
  }, [refresh])

  const add = (p: ProductDTO, d: number) =>
    setCart((c) => {
      const max = p.trackStock ? Math.min(20, p.stock) : 20
      const q = Math.max(0, Math.min(max, (c[p.id] || 0) + d))
      const n = { ...c }
      if (q) n[p.id] = q
      else delete n[p.id]
      return n
    })

  const submit = () =>
    start(async () => {
      void unlockAudio()
      void askNotifications().then((perm) => perm === 'granted' && subscribePush('employee'))
      localStorage.setItem('desk', location)
      const r = await placeOrder({ items: lines.map((l) => ({ id: l.p.id, qty: l.qty })), comment, location })
      if (r.ok) {
        setCart({})
        setComment('')
        setCartOpen(false)
        setMsg({ ok: true, text: `${t('menu.sent')} — ${t('orders.no')} ${r.data}` })
        void refresh()
      } else setMsg({ ok: false, text: t(r.error) })
    })

  const active = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled')

  const cartPanel = (
    <div className="grid gap-3">
      <h2 className="flex items-center gap-2 font-bold"><ShoppingBag className="size-5" aria-hidden />{t('menu.cart')}</h2>
      <p className="text-sm text-muted">{t('menu.orderingAs')}: <b className="text-text">{userName}</b></p>
      {lines.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">{t('menu.emptyCart')}</p>
      ) : (
        <ul className="grid gap-2">
          {lines.map(({ p, qty }) => (
            <li key={p.id} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{name(p)}</span>
              <Qty qty={qty} onMinus={() => add(p, -1)} onPlus={() => add(p, 1)} />
              <span className="num w-16 text-end">{price(p) ? num(price(p) * qty) : t('menu.free')}</span>
            </li>
          ))}
        </ul>
      )}
      <div><label className="label" htmlFor="loc">{t('menu.location')}</label><input id="loc" className="input" maxLength={60} value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t('menu.locationPh')} /></div>
      <div><label className="label" htmlFor="cmt">{t('menu.comment')}</label><textarea id="cmt" className="input min-h-20 py-2" maxLength={300} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('menu.commentPh')} /></div>
      <div className="flex items-center justify-between font-bold"><span>{t('menu.total')}</span><span className="num">{num(total)} {t('common.currency')}</span></div>
      <button className="btn-primary" disabled={!lines.length || pending} onClick={submit}><Send className="size-4 rtl:-scale-x-100" aria-hidden />{t('menu.send')}</button>
    </div>
  )

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <SoundGate kind="employee" onReady={noop} />
      <section className="min-w-0">
        {msg && (
          <div role="status" className={`mb-3 flex items-center justify-between rounded-xl px-3 py-2 text-sm ${msg.ok ? 'bg-ok-soft text-ok' : 'bg-danger-soft text-danger'}`}>
            {msg.text}
            <button aria-label="close" className="grid size-9 place-items-center" onClick={() => setMsg(null)}><X className="size-4" /></button>
          </div>
        )}
        {active.length > 0 && (
          <div className="mb-4 grid gap-2">
            <h2 className="font-bold">{t('nav.myOrders')}</h2>
            {active.map((o) => (
              <div key={o.id} className={`card flex flex-wrap items-center gap-2 p-3 text-sm ${o.status === 'ready' ? 'border-ok ring-2 ring-ok/30' : ''}`}>
                <b className="num">#{o.orderNo}</b>
                <StatusChip status={o.status} />
                <span className="min-w-0 flex-1 truncate text-muted">{o.items.map((i) => `${i.qty}× ${i.name}`).join('، ')}</span>
                <bdi dir="ltr" className="num text-muted">{time(o.createdAt)}</bdi>
                {o.status === 'ready' && <p className="w-full font-semibold text-ok">{o.fulfillment === 'pickup' ? t('orders.readyPickup') : t('orders.readyDeliver')}</p>}
                {o.status === 'new' && (
                  <button className="btn-danger min-h-9 px-3 text-xs" onClick={() => start(async () => { await cancelMyOrder(o.id); void refresh() })}>{t('orders.cancel')}</button>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist">
          {CATS.map((c) => (
            <button key={c.key} role="tab" aria-selected={cat === c.key} onClick={() => setCat(c.key)} className={`btn shrink-0 ${cat === c.key ? 'bg-brand text-brand-fg' : 'border border-border bg-surface'}`}>
              <c.icon className="size-4" aria-hidden />{t(`cat.${c.key}`)}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="card p-8 text-center text-muted">{t('menu.empty')}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {shown.map((p) => {
              const Icon = p.category === 'drinks' ? CupSoda : p.category === 'food' ? Sandwich : p.category === 'cleaning' ? SprayCan : Cookie
              return (
                <li key={p.id} className="card flex flex-col overflow-hidden">
                  <div className="relative aspect-[4/3] bg-surface-2">
                    {p.image ? <Image src={p.image} alt={name(p)} fill sizes="(max-width:640px) 50vw, 240px" className="object-cover" /> : <Icon className="absolute inset-0 m-auto size-10 text-muted" aria-hidden />}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <h3 className="font-semibold leading-snug">{name(p)}</h3>
                    <div className="flex items-center justify-between text-sm">
                      <span className={`num font-bold ${price(p) ? '' : 'text-ok'}`}>{price(p) ? `${num(price(p))} ${t('common.currency')}` : t('menu.free')}</span>
                      {p.trackStock && p.stock <= 5 && <span className="num text-xs text-warn">{t('menu.left', { n: p.stock })}</span>}
                    </div>
                    <div className="mt-auto pt-2">
                      {cart[p.id] ? (
                        <Qty qty={cart[p.id]} onMinus={() => add(p, -1)} onPlus={() => add(p, 1)} full />
                      ) : (
                        <button className="btn-ghost w-full" onClick={() => add(p, 1)}><Plus className="size-4" aria-hidden />{t('menu.add')}</button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <aside className="card sticky top-20 hidden h-fit p-4 lg:block">{cartPanel}</aside>
      {count > 0 && !cartOpen && (
        <button className="btn-primary fixed inset-x-4 bottom-4 z-20 shadow-lg lg:hidden" onClick={() => setCartOpen(true)}>
          <ShoppingBag className="size-5" aria-hidden />{t('menu.cart')} · <span className="num">{count}</span> · <span className="num">{num(total)} {t('common.currency')}</span>
        </button>
      )}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/40 lg:hidden" onClick={() => setCartOpen(false)}>
          <div className="max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl bg-surface p-4" onClick={(e) => e.stopPropagation()}>
            <button aria-label="close" className="ms-auto mb-1 grid size-11 place-items-center" onClick={() => setCartOpen(false)}><X className="size-5" /></button>
            {cartPanel}
          </div>
        </div>
      )}
    </div>
  )
}

function Qty({ qty, onMinus, onPlus, full }: { qty: number; onMinus: () => void; onPlus: () => void; full?: boolean }) {
  return (
    <div className={`flex items-center gap-1 ${full ? 'justify-between' : ''}`}>
      <button aria-label="-" className="btn-ghost size-11 p-0" onClick={onMinus}><Minus className="size-4" /></button>
      <span className="num w-6 text-center font-bold">{qty}</span>
      <button aria-label="+" className="btn-ghost size-11 p-0" onClick={onPlus}><Plus className="size-4" /></button>
    </div>
  )
}
