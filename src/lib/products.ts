import 'server-only'
import { payload } from './payload'
import type { ProductDTO } from './types'

export async function listProducts(onlyAvailable: boolean): Promise<ProductDTO[]> {
  const p = await payload()
  const { docs } = await p.find({
    collection: 'products',
    where: onlyAvailable ? { availableToday: { equals: true } } : {},
    sort: 'category',
    limit: 500,
    depth: 1,
  })
  return docs.map((d) => {
    const img = d.image && typeof d.image === 'object' ? (d.image.sizes?.card?.url ?? d.image.url ?? null) : null
    return {
      id: d.id, nameAr: d.nameAr, nameEn: d.nameEn, category: d.category, price: d.price, stock: d.stock ?? 0,
      trackStock: d.trackStock ?? true, availableToday: d.availableToday ?? true, image: img, soldOutAt: d.soldOutAt,
    }
  })
}
