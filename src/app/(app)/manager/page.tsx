import { getTranslations } from 'next-intl/server'
import { StatsView } from '@/components/StatsView'
import { StatusChip } from '@/components/StatusChip'
import { date, minutesBetween, num, time } from '@/lib/format'
import { requireRole } from '@/lib/payload'
import { soldOutProducts } from '@/lib/soldout'
import { cairoStart, ordersSince, summarize } from '@/lib/stats'

export default async function ManagerPage() {
  await requireRole('admin')
  const t = await getTranslations()
  const monthStart = cairoStart('month')
  const twoWeeks = cairoStart('day', 13)
  const from = monthStart < twoWeeks ? monthStart : twoWeeks
  const all = await ordersSince(from)
  const month = all.filter((o) => new Date(o.createdAt) >= monthStart)
  const today = all.filter((o) => new Date(o.createdAt) >= cairoStart('day'))
  const days = Array.from({ length: 14 }, (_, i) => {
    const s = cairoStart('day', 13 - i)
    const e = cairoStart('day', 12 - i)
    const os = all.filter((o) => { const d = new Date(o.createdAt); return d >= s && (i === 13 || d < e) && o.status === 'delivered' })
    return { label: date(s).slice(0, 5), revenue: os.reduce((x, o) => x + o.total, 0), count: os.length }
  })
  const maxRev = Math.max(1, ...days.map((d) => d.revenue))
  const s = summarize(month)
  const mins = (a?: string | null, b?: string | null) => { const v = minutesBetween(a, b); return v === null ? '—' : num(Math.round(v)) }
  return (
    <div className="grid gap-6">
      <h1 className="text-xl font-bold">{t('nav.manager')}</h1>
      <StatsView today={summarize(today)} month={s} soldOut={await soldOutProducts()} />
      <section className="card p-4">
        <h2 className="mb-3 font-bold">{t('stats.revenue')} · {t('stats.daily')}</h2>
        <div className="flex h-40 items-end gap-1" dir="ltr">
          {days.map((d) => (
            <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${num(d.revenue)} ${t('common.currency')} · ${d.count}`}>
              <div className="w-full rounded-t bg-brand" style={{ height: `${(d.revenue / maxRev) * 100}%`, minHeight: d.revenue ? 4 : 1 }} />
              <span className="num hidden text-[10px] text-muted sm:block">{d.label}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="card overflow-hidden">
        <h2 className="p-4 pb-2 font-bold">{t('stats.byCompany')} · {t('stats.month')}</h2>
        <table className="w-full text-sm">
          <tbody>
            {s.companies.map((c) => (
              <tr key={c.name} className="border-t border-border"><td className="p-3">{c.name}</td><td className="num p-3 text-muted">{num(c.orders)} {t('bills.orders')}</td><td className="num p-3 text-end font-semibold">{num(c.revenue)} {t('common.currency')}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card min-w-0">
        <h2 className="p-4 pb-2 font-bold">{t('stats.tracking')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-xs text-muted">
              <tr className="text-start">
                <th className="p-3 text-start">#</th><th className="p-3 text-start">{t('bills.person')}</th><th className="p-3 text-start">{t('stats.created')}</th>
                <th className="p-3 text-start">{t('stats.avgWait')}</th><th className="p-3 text-start">{t('stats.avgPrep')}</th><th className="p-3 text-start">{t('stats.deliveredAt')}</th>
                <th className="p-3 text-start">{t('bills.amount')}</th><th className="p-3 text-start" />
              </tr>
            </thead>
            <tbody>
              {all.slice(0, 50).map((o) => (
                <tr key={o.id} className="border-t border-border">
                  <td className="num p-3">{o.orderNo}</td>
                  <td className="p-3"><b>{o.customerName}</b><p className="text-xs text-muted">{o.companyName}</p></td>
                  <td className="num p-3">{date(o.createdAt)} {time(o.createdAt)}</td>
                  <td className="num p-3">{mins(o.createdAt, o.acceptedAt)} {t('stats.min')}</td>
                  <td className="num p-3">{mins(o.acceptedAt, o.readyAt)} {t('stats.min')}</td>
                  <td className="num p-3">{time(o.deliveredAt)}</td>
                  <td className="num p-3">{o.total ? num(o.total) : t('menu.free')}</td>
                  <td className="p-3"><StatusChip status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
