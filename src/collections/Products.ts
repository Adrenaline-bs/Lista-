import type { CollectionConfig } from 'payload'
import { isStaff } from '../lib/roles'

export const CATEGORIES = ['drinks', 'food', 'snacks', 'cleaning'] as const
export const FREE_CATEGORIES = ['drinks', 'cleaning']
export type Category = (typeof CATEGORIES)[number]

export const Products: CollectionConfig = {
  slug: 'products',
  admin: { useAsTitle: 'nameAr', defaultColumns: ['nameAr', 'category', 'price', 'stock', 'availableToday'] },
  access: { read: () => true, create: isStaff, update: isStaff, delete: isStaff },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (FREE_CATEGORIES.includes(data.category)) data.price = 0
        const stock = data.stock ?? originalDoc?.stock
        if (data.trackStock !== false && typeof stock === 'number') {
          if (stock <= 0 && !originalDoc?.soldOutAt) data.soldOutAt = new Date().toISOString()
          if (stock > 0) data.soldOutAt = null
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'nameAr', type: 'text', required: true, maxLength: 60 },
    { name: 'nameEn', type: 'text', required: true, maxLength: 60 },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: [
        { label: 'Drinks (free)', value: 'drinks' },
        { label: 'Food / Sandwiches', value: 'food' },
        { label: 'Snacks / Market', value: 'snacks' },
        { label: 'Cleaning requests (free)', value: 'cleaning' },
      ],
    },
    { name: 'price', type: 'number', min: 0, max: 100000, defaultValue: 0, required: true },
    { name: 'trackStock', type: 'checkbox', defaultValue: true },
    { name: 'stock', type: 'number', min: 0, max: 100000, defaultValue: 0 },
    { name: 'availableToday', type: 'checkbox', defaultValue: true },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'soldOutAt', type: 'date', admin: { readOnly: true } },
  ],
}
