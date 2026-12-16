import type { LucideIcon } from 'lucide-react'

export function Stat({ icon: Icon, label, value, sub }: { icon: LucideIcon; label: string; value: string; sub?: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon className="size-5" aria-hidden /></span>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted">{label}</p>
        <p className="num text-xl font-bold">{value}</p>
        {sub && <p className="num truncate text-xs text-muted">{sub}</p>}
      </div>
    </div>
  )
}
