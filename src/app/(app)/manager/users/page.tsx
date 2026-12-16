import { getTranslations } from 'next-intl/server'
import { UserActions } from '@/components/UserActions'
import { date } from '@/lib/format'
import { payload, requireRole } from '@/lib/payload'

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireRole('admin')
  const t = await getTranslations()
  const q = ((await searchParams).q ?? '').trim().slice(0, 60)
  const p = await payload()
  const { docs } = await p.find({
    collection: 'users',
    where: q ? { or: [{ name: { like: q } }, { phone: { like: q } }, { email: { like: q } }] } : {},
    sort: '-createdAt',
    limit: 300,
    depth: 1,
  })
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">{t('users.title')} <span className="num text-muted">({docs.length})</span></h1>
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder={t('users.search')} className="input" maxLength={60} /><button className="btn-primary">⌕</button></form>
      <ul className="grid gap-2">
        {docs.map((u) => (
          <li key={u.id} className={`card flex flex-wrap items-center gap-3 p-3 ${u.active === false ? 'opacity-60' : ''}`}>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold">{u.name} <span className="chip bg-surface-2 text-muted">{t(`users.${u.role}`)}</span> {u.active === false && <span className="chip bg-danger-soft text-danger">{t('users.disabled')}</span>}</p>
              <p className="flex flex-wrap gap-x-3 text-xs text-muted">
                <a href={`tel:${u.phone}`}><bdi dir="ltr" className="num">{u.phone}</bdi></a>
                <bdi dir="ltr">{u.email}</bdi>
                <span>{typeof u.company === 'object' && u.company ? u.company.name : ''}</span>
                <span className="num">{date(u.createdAt)}</span>
              </p>
            </div>
            {u.id !== me.id && <UserActions id={u.id} active={u.active !== false} />}
          </li>
        ))}
      </ul>
    </div>
  )
}
