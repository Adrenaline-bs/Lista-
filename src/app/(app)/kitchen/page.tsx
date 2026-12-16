import { KitchenBoard } from '@/components/KitchenBoard'
import { requireRole } from '@/lib/payload'

export default async function KitchenPage() {
  await requireRole('kitchen', 'admin')
  return <KitchenBoard />
}
