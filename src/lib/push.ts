import 'server-only'
import webpush from 'web-push'
import type { Where } from 'payload'
import { payload } from './payload'

type Msg = { title: string; body: string; tag: string; url: string }

const pub = process.env.VAPID_PUBLIC_KEY
const priv = process.env.VAPID_PRIVATE_KEY
const site = process.env.NEXT_PUBLIC_SITE_URL || ''
// never let a bad key or link take the app down: push simply turns off
export const pushEnabled = (() => {
  if (!pub || !priv) return false
  try {
    webpush.setVapidDetails(site.startsWith('https://') ? site : 'mailto:admin@lista.local', pub, priv)
    return true
  } catch (e) {
    console.error('[push] disabled:', (e as Error).message)
    return false
  }
})()
export const vapidPublicKey = () => (pushEnabled ? pub! : null)


async function sendTo(where: Where, msg: Msg) {
  if (!pushEnabled) return
  const p = await payload()
  const { docs } = await p.find({ collection: 'push-subscriptions', where, limit: 200, depth: 0, overrideAccess: true })
  const body = JSON.stringify(msg)
  await Promise.all(
    docs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 600, urgency: 'high', topic: msg.tag.slice(0, 32) })
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await p.delete({ collection: 'push-subscriptions', id: s.id, overrideAccess: true }).catch(() => {})
      }
    }),
  )
}

/** Every buffet phone (active kitchen accounts only). */
async function kitchenWhere(): Promise<Where> {
  const p = await payload()
  const { docs } = await p.find({ collection: 'users', where: { role: { equals: 'kitchen' }, active: { not_equals: false } }, limit: 50, depth: 0, overrideAccess: true })
  return { and: [{ kind: { equals: 'kitchen' } }, { user: { in: docs.map((d) => d.id) } }] }
}

type OrderLite = { id: number; orderNo: number; customerName: string; items?: { qty: number; name: string }[] | null }
const itemsText = (o: OrderLite) => (o.items || []).map((i) => `${i.qty}× ${i.name}`).join('، ')

export async function pushNewOrder(o: OrderLite) {
  await sendTo(await kitchenWhere(), { title: `طلب جديد #${o.orderNo} 🔔`, body: `${o.customerName} · ${itemsText(o)}`, tag: `order-${o.id}`, url: '/kitchen' })
  startReminders()
}

export async function pushOrderReady(userId: number, orderNo: number, pickup: boolean) {
  await sendTo(
    { and: [{ kind: { equals: 'employee' } }, { user: { equals: userId } }] },
    { title: `طلبك #${orderNo} جاهز ✅`, body: pickup ? 'طلبك جاهز، تعالى استلمه' : 'طلبك جاهز وفي الطريق ليك', tag: `ready-${orderNo}`, url: '/menu' },
  )
}

/* Reminder: while an order is still "new", ring the buffet phones again every minute (up to 30 minutes). */
const g = globalThis as unknown as { __listaReminder?: ReturnType<typeof setInterval> }
const EVERY = 60_000
const MAX_AGE = 30 * 60_000

async function remind() {
  const p = await payload()
  const now = Date.now()
  const { docs } = await p.find({
    collection: 'orders',
    where: { and: [{ status: { equals: 'new' } }, { createdAt: { greater_than: new Date(now - MAX_AGE).toISOString() } }] },
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })
  if (!docs.length) {
    clearInterval(g.__listaReminder)
    g.__listaReminder = undefined
    return
  }
  const where = await kitchenWhere()
  for (const o of docs) {
    const age = now - new Date(o.createdAt).getTime()
    if (age < 45_000) continue
    const mins = Math.max(1, Math.round(age / 60_000))
    await sendTo(where, { title: `⏰ طلب #${o.orderNo} مستني من ${mins} دقيقة`, body: `${o.customerName} · ${itemsText(o as OrderLite)}`, tag: `order-${o.id}`, url: '/kitchen' })
  }
}

export function startReminders() {
  if (!pushEnabled || g.__listaReminder) return
  g.__listaReminder = setInterval(() => void remind().catch(() => {}), EVERY)
}
