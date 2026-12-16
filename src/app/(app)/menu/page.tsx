import { Menu } from '@/components/Menu'
import { listProducts } from '@/lib/products'
import { requireRole } from '@/lib/payload'

export default async function MenuPage() {
  const user = await requireRole('employee', 'admin', 'kitchen')
  const products = (await listProducts(true)).filter((p) => !p.trackStock || p.stock > 0)
  return <Menu products={products} userName={user.name} />
}
