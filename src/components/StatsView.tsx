import { getTranslations } from 'next-intl/server'
import { Banknote, Clock, CookingPot, CupSoda, ShoppingBag, Timer, Wallet } from 'lucide-react'
import { num, time } from '@/lib/format'
import type { summarize } from '@/lib/stats'
import { Stat } from './Stat'

type S = ReturnType<typeof summarize>
const mins = (v: number | null, m: string) => (v === null ? '—' : `${num(Math.round(v * 10) / 10)} ${m}`)

export async function StatsView({ today, month, soldOut }: { today: S; month: S; soldOut: { name: string; at: string }[] }) {
  const t = await getTranslations()
  const m = t('stats.min')
  const cur = t('common.currency')
  return (
    <div className="grid gap-6">
      {([['today', today], ['month', month]] as const).map(([k, s]) => (
        <section key={k}>
          <h2 className="mb-2 font-bold">{t(`stats.${k}`)}</h2>
          <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-4">
            <Stat icon={Banknote} label={t('stats.revenue')} value={`${num(s.revenue)} ${cur}`} />
            <Stat icon={ShoppingBag} label={t('stats.orders')} value={num(s.count)} sub={s.cancelled ? `${num(s.cancelled)} ${t('status.cancelled')}` : undefined} />
            <Stat icon={Wallet} label={t('stats.unpaidTotal')} value={`${num(s.unpaid)} ${cur}`} />
            <Stat icon={CupSoda} label={t('stats.freeDrinks')} value={num(s.freeDrinks)} />
            <Stat icon={Clock} label={t('stats.avgWait')} value={mins(s.avgWait, m)} />
            <Stat icon={CookingPot} label={t('stats.avgPrep')} value={mins(s.avgPrep, m)} />
            <Stat icon={Timer} label={t('stats.avgTotal')} value={mins(s.avgTotal, m)} />
          </div>
        </section>
      ))}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-3 font-bold">{t('stats.topProducts')} · {t('stats.month')}</h2>
          <ul className="grid gap-2 text-sm">
            {month.top.map((p) => {
              const w = (p.qty / (month.top[0]?.qty || 1)) * 100
              return (
                <li key={p.name}>
                  <div className="flex justify-between gap-2"><span className="truncate">{p.name}</span><span className="num text-muted">{num(p.qty)} · {num(p.revenue)} {cur}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-brand" style={{ width: `${w}%` }} /></div>
                </li>
              )
            })}
            {!month.top.length && <li className="text-muted">—</li>}
          </ul>
        </section>
        <section className="card p-4">
          <h2 className="mb-3 font-bold">{t('stats.soldOut')}</h2>
          <ul className="grid gap-1 text-sm">
            {soldOut.map((p) => <li key={p.name} className="flex justify-between border-b border-border py-1.5"><span>{p.name}</span><span className="num text-danger">{t('products.soldOutAt')} <bdi dir="ltr">{time(p.at)}</bdi></span></li>)}
            {!soldOut.length && <li className="text-muted">—</li>}
          </ul>
        </section>
      </div>
    </div>
  )
}
