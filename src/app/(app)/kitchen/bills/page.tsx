import { getTranslations } from 'next-intl/server'
import { Building2, Phone, Receipt } from 'lucide-react'
import { MarkPaidButton } from '@/components/MarkPaidButton'
import { date, num, time } from '@/lib/format'
import { payload, requireRole } from '@/lib/payload'
import type { OrderDTO } from '@/lib/types'

export default async function BillsPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  await requireRole('kitchen', 'admin')
  const t = await getTranslations()
  const showPaid = (await searchParams).paid === '1'
  const p = await payload()
  const { docs } = await p.find({
    collection: 'orders',
    where: { and: [{ status: { equals: 'delivered' } }, { total: { greater_than: 0 } }, { paid: { equals: showPaid } }] },
    sort: '-createdAt',
    limit: 2000,
    depth: 0,
    pagination: false,
  })
  const orders = docs as unknown as (OrderDTO & { customer: number })[]
  const people = new Map<number, { id: number; name: string; phone?: string | null; company?: string | null; total: number; orders: typeof orders }>()
  for (const o of orders) {
    const e = people.get(o.customer) ?? { id: o.customer, name: o.customerName, phone: o.customerPhone, company: o.companyName, total: 0, orders: [] }
    e.total += o.total
    e.orders.push(o)
    people.set(o.customer, e)
  }
  const list = [...people.values()].sort((a, b) => b.total - a.total)
  const sum = list.reduce((s, x) => s + x.total, 0)
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Receipt className="size-6 text-brand" aria-hidden />{t('bills.title')}</h1>
        <div className="flex gap-2">
          <a href="/kitchen/bills" className={`btn ${!showPaid ? 'bg-brand text-brand-fg' : 'border border-border bg-surface'}`}>{t('bills.unpaid')}</a>
          <a href="/kitchen/bills?paid=1" className={`btn ${showPaid ? 'bg-brand text-brand-fg' : 'border border-border bg-surface'}`}>{t('bills.paid')}</a>
        </div>
      </div>
      <p className="card flex justify-between p-4 font-bold"><span>{showPaid ? t('bills.paid') : t('stats.unpaidTotal')}</span><span className="num">{num(sum)} {t('common.currency')}</span></p>
      {list.length === 0 && <p className="card p-8 text-center text-muted">{t('bills.none')}</p>}
      <ul className="grid gap-3">
        {list.map((x) => (
          <li key={x.id} className="card p-4">
            <details>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1">
                <span className="min-w-0 flex-1">
                  <b>{x.name}</b>
                  <span className="flex flex-wrap gap-x-3 text-xs text-muted">
                    {x.company && <span className="flex items-center gap-1"><Building2 className="size-3.5" aria-hidden />{x.company}</span>}
                    {x.phone && <span className="flex items-center gap-1"><Phone className="size-3.5" aria-hidden /><bdi dir="ltr" className="num">{x.phone}</bdi></span>}
                    <span className="num">{x.orders.length} {t('bills.orders')}</span>
                  </span>
                </span>
                <b className="num text-lg">{num(x.total)} {t('common.currency')}</b>
                {!showPaid && <MarkPaidButton id={x.id} />}
              </summary>
              <table className="mt-3 w-full text-sm">
                <tbody>
                  {x.orders.map((o) => (
                    <tr key={o.id} className="border-t border-border">
                      <td className="num py-2 pe-2 text-muted">{date(o.createdAt)} {time(o.createdAt)}</td>
                      <td className="py-2">{o.items.filter((i) => i.lineTotal > 0).map((i) => `${i.qty}× ${i.name}`).join('، ')}</td>
                      <td className="num py-2 text-end font-semibold">{num(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </li>
        ))}
      </ul>
    </div>
  )
}
