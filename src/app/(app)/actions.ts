'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { currentUser, payload, requireRole } from '@/lib/payload'
import { rateLimit } from '@/lib/rate-limit'
import { pushNewOrder, pushOrderReady, startReminders, vapidPublicKey } from '@/lib/push'
import { cairoStart } from '@/lib/stats'
import type { OrderStatus } from '@/collections/Orders'
import type { OrderDTO } from '@/lib/types'

type Result = { ok: true; data?: unknown } | { ok: false; error: string }

const ip = async () => (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
const year = 60 * 60 * 24 * 365

/* ---------- preferences ---------- */
export async function setPref(name: 'locale' | 'theme', value: string) {
  const allowed = name === 'locale' ? ['ar', 'en'] : ['light', 'dark']
  if (!allowed.includes(value)) return
  ;(await cookies()).set(name, value, { maxAge: year, path: '/', sameSite: 'lax' })
  revalidatePath('/', 'layout')
}

/* ---------- auth ---------- */
const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(120), password: z.string().min(1).max(200) })

async function setTokenCookie(token: string, exp?: number) {
  ;(await cookies()).set('payload-token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: exp ? new Date(exp * 1000) : undefined,
  })
}

export async function login(_: unknown, fd: FormData): Promise<Result> {
  if (!rateLimit(`login:${await ip()}`, 10, 10 * 60_000)) return { ok: false, error: 'auth.tooMany' }
  const parsed = loginSchema.safeParse(Object.fromEntries(fd))
  if (!parsed.success) return { ok: false, error: 'auth.invalid' }
  const p = await payload()
  try {
    const res = await p.login({ collection: 'users', data: parsed.data })
    if ((res.user as { active?: boolean }).active === false) return { ok: false, error: 'auth.disabled' }
    await setTokenCookie(res.token!, res.exp)
  } catch (e) {
    const msg = String((e as Error)?.message || '')
    return { ok: false, error: /lock/i.test(msg) ? 'auth.tooMany' : 'auth.invalid' }
  }
  redirect('/')
}

const signupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))))
    .pipe(z.string().regex(/^\+?\d{8,15}$/)),
  company: z.coerce.number().int().positive(),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(8).max(200),
  website: z.string().max(0).optional(), // honeypot: real people leave it empty
})

export async function signup(_: unknown, fd: FormData): Promise<Result> {
  if (!rateLimit(`signup:${await ip()}`, 5, 60 * 60_000)) return { ok: false, error: 'auth.tooMany' }
  const parsed = signupSchema.safeParse(Object.fromEntries(fd))
  if (!parsed.success) {
    const f = parsed.error.issues[0]?.path[0]
    return { ok: false, error: f === 'phone' ? 'common.invalidPhone' : f === 'email' ? 'common.invalidEmail' : f === 'password' ? 'auth.passwordHint' : 'common.required' }
  }
  const { website: _hp, ...data } = parsed.data
  const p = await payload()
  const company = await p.findByID({ collection: 'companies', id: data.company, depth: 0 }).catch(() => null)
  if (!company) return { ok: false, error: 'common.required' }
  const exists = await p.count({ collection: 'users', where: { email: { equals: data.email } } })
  if (exists.totalDocs) return { ok: false, error: 'auth.exists' }
  await p.create({ collection: 'users', data: { ...data, role: 'employee', active: true }, overrideAccess: true })
  const res = await p.login({ collection: 'users', data: { email: data.email, password: data.password } })
  await setTokenCookie(res.token!, res.exp)
  redirect('/menu')
}

export async function logout() {
  ;(await cookies()).delete('payload-token')
  redirect('/login')
}

/* ---------- push notifications ---------- */
export async function pushKey() {
  return (await currentUser()) ? vapidPublicKey() : null
}

const pushSchema = z.object({
  kind: z.enum(['kitchen', 'employee']),
  endpoint: z.string().url().max(1000).startsWith('https://'),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(4).max(100) }),
})

export async function savePush(input: unknown): Promise<Result> {
  const user = await currentUser()
  if (!user) return { ok: false, error: 'auth.invalid' }
  if (!rateLimit(`push:${user.id}`, 20, 10 * 60_000)) return { ok: false, error: 'common.slowDown' }
  const parsed = pushSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'common.error' }
  const { kind, endpoint, keys } = parsed.data
  if (kind === 'kitchen' && user.role !== 'kitchen') return { ok: true } // only the buffet account gets every order
  const p = await payload()
  const data = { user: user.id, kind, endpoint, p256dh: keys.p256dh, auth: keys.auth }
  const { docs } = await p.find({ collection: 'push-subscriptions', where: { endpoint: { equals: endpoint } }, limit: 1, depth: 0, overrideAccess: true })
  if (docs[0]) await p.update({ collection: 'push-subscriptions', id: docs[0].id, data, overrideAccess: true })
  else await p.create({ collection: 'push-subscriptions', data, overrideAccess: true })
  return { ok: true }
}

export async function removePush(endpoint: string) {
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return
  const p = await payload()
  await p.delete({ collection: 'push-subscriptions', where: { endpoint: { equals: endpoint } }, overrideAccess: true }).catch(() => {})
}

/* ---------- ordering ---------- */
const orderSchema = z.object({
  items: z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(20) })).min(1).max(30),
  comment: z.string().trim().max(300).optional().default(''),
  location: z.string().trim().max(60).optional().default(''),
})

const startOfDay = () => cairoStart('day')

export async function placeOrder(input: unknown): Promise<Result> {
  const user = await currentUser()
  if (!user) return { ok: false, error: 'auth.invalid' }
  if (!rateLimit(`order:${user.id}`, 6, 5 * 60_000)) return { ok: false, error: 'common.slowDown' }
  const parsed = orderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'common.error' }
  const p = await payload()
  const ids = [...new Set(parsed.data.items.map((i) => i.id))]
  const { docs: products } = await p.find({ collection: 'products', where: { id: { in: ids } }, limit: 50, depth: 0 })
  const items = []
  for (const it of parsed.data.items) {
    const pr = products.find((x) => x.id === it.id)
    if (!pr || !pr.availableToday) return { ok: false, error: 'menu.outOfStock' }
    if (pr.trackStock && (pr.stock ?? 0) < it.qty) return { ok: false, error: 'menu.outOfStock' }
    const unit = pr.category === 'drinks' || pr.category === 'cleaning' ? 0 : pr.price
    items.push({ product: pr.id, name: pr.nameAr, category: pr.category, qty: it.qty, unitPrice: unit, lineTotal: unit * it.qty })
  }
  for (const it of items) {
    const pr = products.find((x) => x.id === it.product)!
    if (pr.trackStock) await p.update({ collection: 'products', id: pr.id, data: { stock: (pr.stock ?? 0) - it.qty }, overrideAccess: true })
  }
  const today = await p.count({ collection: 'orders', where: { createdAt: { greater_than_equal: startOfDay().toISOString() } } })
  const company = user.company as { name?: string } | null
  const order = await p.create({
    collection: 'orders',
    overrideAccess: true,
    data: {
      orderNo: today.totalDocs + 1,
      customer: user.id,
      customerName: user.name,
      customerPhone: user.phone,
      companyName: company?.name ?? '',
      location: parsed.data.location,
      comment: parsed.data.comment,
      items,
      total: items.reduce((s, i) => s + i.lineTotal, 0),
      status: 'new',
    },
  })
  void pushNewOrder(order).catch(() => {})
  revalidatePath('/menu')
  return { ok: true, data: order.orderNo }
}


export async function myOrders() {
  const user = await currentUser()
  if (!user) return []
  const p = await payload()
  const { docs } = await p.find({ collection: 'orders', where: { customer: { equals: user.id } }, sort: '-createdAt', limit: 15, depth: 0 })
  return docs as unknown as OrderDTO[]
}

export async function cancelMyOrder(id: number): Promise<Result> {
  const user = await currentUser()
  if (!user) return { ok: false, error: 'auth.invalid' }
  const p = await payload()
  const o = await p.findByID({ collection: 'orders', id, depth: 0 }).catch(() => null)
  if (!o || o.customer !== user.id || o.status !== 'new') return { ok: false, error: 'common.error' }
  await cancelAndRestock(o.id)
  return { ok: true }
}

async function cancelAndRestock(id: number) {
  const p = await payload()
  const o = await p.findByID({ collection: 'orders', id, depth: 0 })
  for (const it of o.items) {
    if (!it.product) continue
    const pr = await p.findByID({ collection: 'products', id: it.product as number, depth: 0 }).catch(() => null)
    if (pr?.trackStock) await p.update({ collection: 'products', id: pr.id, data: { stock: (pr.stock ?? 0) + it.qty }, overrideAccess: true })
  }
  await p.update({ collection: 'orders', id, data: { status: 'cancelled', cancelledAt: new Date().toISOString() }, overrideAccess: true })
}

/* ---------- kitchen ---------- */
export async function kitchenOrders() {
  await requireRole('kitchen', 'admin')
  startReminders() // picks up waiting orders again after a server restart
  const p = await payload()
  const { docs } = await p.find({
    collection: 'orders',
    where: { or: [{ status: { in: ['new', 'preparing', 'ready'] } }, { and: [{ status: { equals: 'delivered' } }, { deliveredAt: { greater_than: new Date(Date.now() - 30 * 60_000).toISOString() } }] }] },
    sort: 'createdAt',
    limit: 100,
    depth: 0,
  })
  return docs as unknown as OrderDTO[]
}

const transition = z.object({
  id: z.number().int().positive(),
  to: z.enum(['preparing', 'ready', 'delivered', 'cancelled']),
  fulfillment: z.enum(['deliver', 'pickup']).optional(),
})
const allowedFrom: Record<string, OrderStatus[]> = { preparing: ['new'], ready: ['preparing'], delivered: ['ready'], cancelled: ['new', 'preparing'] }

export async function moveOrder(input: unknown): Promise<Result> {
  await requireRole('kitchen', 'admin')
  const parsed = transition.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'common.error' }
  const { id, to, fulfillment } = parsed.data
  const p = await payload()
  const o = await p.findByID({ collection: 'orders', id, depth: 0 }).catch(() => null)
  if (!o || !allowedFrom[to].includes(o.status as OrderStatus)) return { ok: false, error: 'common.error' }
  if (to === 'cancelled') {
    await cancelAndRestock(id)
    return { ok: true }
  }
  const now = new Date().toISOString()
  const data: Record<string, unknown> = { status: to }
  if (to === 'preparing') data.acceptedAt = now
  if (to === 'ready') {
    if (!fulfillment) return { ok: false, error: 'common.error' }
    data.readyAt = now
    data.fulfillment = fulfillment
  }
  if (to === 'delivered') data.deliveredAt = now
  await p.update({ collection: 'orders', id, data, overrideAccess: true })
  if (to === 'ready' && typeof o.customer === 'number') void pushOrderReady(o.customer, o.orderNo, fulfillment === 'pickup').catch(() => {})
  return { ok: true }
}

/* ---------- products ---------- */
const productSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  nameAr: z.string().trim().min(1).max(60),
  nameEn: z.string().trim().min(1).max(60),
  category: z.enum(['drinks', 'food', 'snacks', 'cleaning']),
  price: z.coerce.number().min(0).max(100000),
  stock: z.coerce.number().int().min(0).max(100000),
  trackStock: z.preprocess((v) => v === 'on' || v === 'true', z.boolean()),
  availableToday: z.preprocess((v) => v === 'on' || v === 'true', z.boolean()),
})
const MAX_IMG = 3 * 1024 * 1024
const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export async function saveProduct(_: unknown, fd: FormData): Promise<Result> {
  await requireRole('kitchen', 'admin')
  const raw = Object.fromEntries(fd)
  const parsed = productSchema.safeParse({ ...raw, id: raw.id || undefined, trackStock: raw.trackStock ?? 'false', availableToday: raw.availableToday ?? 'false' })
  if (!parsed.success) return { ok: false, error: 'common.required' }
  const p = await payload()
  const { id, ...data } = parsed.data
  let image: number | undefined
  const file = fd.get('image')
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMG || !IMG_TYPES.includes(file.type)) return { ok: false, error: 'products.imageHint' }
    const media = await p.create({
      collection: 'media',
      overrideAccess: true,
      data: { alt: data.nameEn },
      file: { data: Buffer.from(await file.arrayBuffer()), mimetype: file.type, name: file.name.replace(/[^\w.-]/g, '_'), size: file.size },
    })
    image = media.id
  }
  const payloadData = { ...data, ...(image ? { image } : {}) }
  if (id) await p.update({ collection: 'products', id, data: payloadData, overrideAccess: true })
  else await p.create({ collection: 'products', data: payloadData, overrideAccess: true })
  revalidatePath('/kitchen/products')
  revalidatePath('/menu')
  return { ok: true }
}

export async function deleteProduct(id: number): Promise<Result> {
  await requireRole('kitchen', 'admin')
  const p = await payload()
  await p.delete({ collection: 'products', id, overrideAccess: true })
  revalidatePath('/kitchen/products')
  return { ok: true }
}

/* ---------- bills ---------- */
export async function markPaid(customerId: number): Promise<Result> {
  await requireRole('kitchen', 'admin')
  const p = await payload()
  await p.update({
    collection: 'orders',
    where: { and: [{ customer: { equals: customerId } }, { paid: { equals: false } }, { status: { equals: 'delivered' } }, { total: { greater_than: 0 } }] },
    data: { paid: true, paidAt: new Date().toISOString() },
    overrideAccess: true,
  })
  revalidatePath('/kitchen/bills')
  return { ok: true }
}

/* ---------- users (manager) ---------- */
export async function setUserActive(id: number, active: boolean): Promise<Result> {
  const me = await requireRole('admin')
  if (me.id === id) return { ok: false, error: 'common.error' }
  const p = await payload()
  await p.update({ collection: 'users', id, data: { active }, overrideAccess: true })
  revalidatePath('/manager/users')
  return { ok: true }
}

export async function deleteUser(id: number): Promise<Result> {
  const me = await requireRole('admin')
  if (me.id === id) return { ok: false, error: 'common.error' }
  const p = await payload()
  // keep order history for accounting: orders keep the name snapshot, so disable instead if there are orders
  const has = await p.count({ collection: 'orders', where: { customer: { equals: id } } })
  if (has.totalDocs) await p.update({ collection: 'users', id, data: { active: false }, overrideAccess: true })
  else await p.delete({ collection: 'users', id, overrideAccess: true })
  revalidatePath('/manager/users')
  return { ok: true }
}
