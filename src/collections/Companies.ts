import type { CollectionConfig } from 'payload'
import { isAdmin } from '../lib/roles'

export const Companies: CollectionConfig = {
  slug: 'companies',
  admin: { useAsTitle: 'name' },
  access: { read: () => true, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [{ name: 'name', type: 'text', required: true, unique: true, maxLength: 80 }],
}
