export type ProductDTO = {
  id: number
  nameAr: string
  nameEn: string
  category: 'drinks' | 'food' | 'snacks' | 'cleaning'
  price: number
  stock: number
  trackStock: boolean
  availableToday: boolean
  image: string | null
  soldOutAt?: string | null
}
export type OrderDTO = {
  id: number
  orderNo: number
  customerName: string
  customerPhone?: string | null
  companyName?: string | null
  location?: string | null
  comment?: string | null
  items: { name: string; qty: number; unitPrice: number; lineTotal: number; category?: string | null }[]
  total: number
  status: 'new' | 'preparing' | 'ready' | 'delivered' | 'cancelled'
  fulfillment?: 'deliver' | 'pickup' | null
  createdAt: string
  acceptedAt?: string | null
  readyAt?: string | null
  deliveredAt?: string | null
  paid?: boolean | null
}
