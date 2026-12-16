import { StatsView } from '@/components/StatsView'
import { requireRole } from '@/lib/payload'
import { soldOutProducts } from '@/lib/soldout'
import { cairoStart, ordersSince, summarize } from '@/lib/stats'

export default async function KitchenStats() {
  await requireRole('kitchen', 'admin')
  const month = await ordersSince(cairoStart('month'))
  const dayStart = cairoStart('day').getTime()
  return <StatsView today={summarize(month.filter((o) => new Date(o.createdAt).getTime() >= dayStart))} month={summarize(month)} soldOut={await soldOutProducts()} />
}
