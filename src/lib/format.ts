// Western digits everywhere (1 2 3), even in Arabic.
export const num = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n)
export const time = (d: string | Date | null | undefined) =>
  d ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Africa/Cairo' }).format(new Date(d)) : '—'
export const date = (d: string | Date) =>
  new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Africa/Cairo' }).format(new Date(d))
export const minutesBetween = (a?: string | null, b?: string | null) =>
  a && b ? Math.max(0, (new Date(b).getTime() - new Date(a).getTime()) / 60000) : null
