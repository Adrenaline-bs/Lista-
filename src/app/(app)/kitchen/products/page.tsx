import { ProductsManager } from '@/components/ProductsManager'
import { listProducts } from '@/lib/products'
import { requireRole } from '@/lib/payload'

export default async function ProductsPage() {
  await requireRole('kitchen', 'admin')
  return <ProductsManager products={await listProducts(false)} />
}
