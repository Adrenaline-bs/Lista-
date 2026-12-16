import 'server-only'
import { payload } from './payload'
import { minutesBetween } from './format'
import type { OrderDTO } from './types'

export function cairoStart(kind: 'day' | 'month', back = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number)
  const [y, m, d] = parts
  // Egypt is UTC+2 or UTC+3; compute the offset for that local midnight
  const guess = new Date(Date.UTC(y, m - 1, kind === 'day' ? d - back : 1))
  const local = new Date(guess.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }))
  const offset = local.getTime() - new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' })).getTime()
  return new Date(guess.getTime() - offset)
}

export async function ordersSince(from: Date): Promise<OrderDTO[]> {
  const p = await payload()
  const { docs } = await p.find({ collection: 'orders', where: { createdAt: { greater_than_equal: from.toISOString() } }, sort: '-createdAt', limit: 10000, depth: 0, pagination: false })
  return docs as unknown as OrderDTO[]
}

const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

export function summarize(orders: OrderDTO[]) {
  const done = orders.filter((o) => o.status !== 'cancelled')
  const revenue = done.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.total, 0)
  const products = new Map<string, { name: string; qty: number; revenue: number; category?: string | null }>()
  let freeDrinks = 0
  for (const o of done)
    for (const i of o.items) {
      const e = products.get(i.name) ?? { name: i.name, qty: 0, revenue: 0, category: i.category }
      e.qty += i.qty
      e.revenue += i.lineTotal
      products.set(i.name, e)
      if (i.category === 'drinks') freeDrinks += i.qty
    }
  const companies = new Map<string, { name: string; orders: number; revenue: number }>()
  for (const o of done) {
    const k = o.companyName || '—'
    const e = companies.get(k) ?? { name: k, orders: 0, revenue: 0 }
    e.orders++
    e.revenue += o.total
    companies.set(k, e)
  }
  return {
    count: done.length,
    cancelled: orders.length - done.length,
    revenue,
    unpaid: done.filter((o) => o.status === 'delivered' && !o.paid).reduce((s, o) => s + o.total, 0),
    freeDrinks,
    avgWait: avg(done.map((o) => minutesBetween(o.createdAt, o.acceptedAt))),
    avgPrep: avg(done.map((o) => minutesBetween(o.acceptedAt, o.readyAt))),
    avgTotal: avg(done.map((o) => minutesBetween(o.createdAt, o.deliveredAt ?? o.readyAt))),
    top: [...products.values()].sort((a, b) => b.qty - a.qty).slice(0, 10),
    companies: [...companies.values()].sort((a, b) => b.revenue - a.revenue),
  }
}
