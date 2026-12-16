import 'server-only'
import { payload } from './payload'

export async function soldOutProducts() {
  const p = await payload()
  const { docs } = await p.find({ collection: 'products', where: { soldOutAt: { exists: true } }, sort: '-soldOutAt', limit: 50, depth: 0 })
  return docs.filter((d) => d.soldOutAt && d.trackStock && (d.stock ?? 0) <= 0).map((d) => ({ name: d.nameAr, at: d.soldOutAt as string }))
}
