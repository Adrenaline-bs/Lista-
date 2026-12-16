import type { CollectionConfig } from 'payload'
import { isStaff } from '../lib/roles'

export const ORDER_STATUSES = ['new', 'preparing', 'ready', 'delivered', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: { useAsTitle: 'orderNo', defaultColumns: ['orderNo', 'customerName', 'status', 'total', 'createdAt'] },
  access: {
    read: ({ req }) => {
      const u = req.user as { role?: string } | null
      if (!u) return false
      if (u.role === 'admin' || u.role === 'kitchen') return true
      return { customer: { equals: req.user!.id } }
    },
    create: () => false, // only through the app's server actions
    update: isStaff,
    delete: ({ req }) => (req.user as { role?: string } | null)?.role === 'admin',
  },
  fields: [
    { name: 'orderNo', type: 'number', required: true, index: true },
    { name: 'customer', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'customerName', type: 'text', required: true },
    { name: 'customerPhone', type: 'text' },
    { name: 'companyName', type: 'text' },
    { name: 'location', type: 'text', maxLength: 60 },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 30,
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products' },
        { name: 'name', type: 'text', required: true },
        { name: 'category', type: 'text' },
        { name: 'qty', type: 'number', required: true, min: 1, max: 20 },
        { name: 'unitPrice', type: 'number', required: true, min: 0 },
        { name: 'lineTotal', type: 'number', required: true, min: 0 },
      ],
    },
    { name: 'comment', type: 'textarea', maxLength: 300 },
    { name: 'total', type: 'number', required: true, min: 0 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      index: true,
      options: ORDER_STATUSES.map((s) => ({ label: s, value: s })),
    },
    {
      name: 'fulfillment',
      type: 'select',
      options: [
        { label: 'Delivered to desk', value: 'deliver' },
        { label: 'Pick up', value: 'pickup' },
      ],
    },
    { name: 'acceptedAt', type: 'date' },
    { name: 'readyAt', type: 'date' },
    { name: 'deliveredAt', type: 'date' },
    { name: 'cancelledAt', type: 'date' },
    { name: 'paid', type: 'checkbox', defaultValue: false, index: true },
    { name: 'paidAt', type: 'date' },
  ],
}
