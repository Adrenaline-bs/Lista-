import type { CollectionConfig } from 'payload'
import { isAdmin } from '../lib/roles'

// One row per phone/browser that allowed notifications. Written only by server actions.
export const PushSubscriptions: CollectionConfig = {
  slug: 'push-subscriptions',
  admin: { useAsTitle: 'endpoint', hidden: true },
  access: { read: isAdmin, create: () => false, update: () => false, delete: isAdmin },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'kind', type: 'select', options: ['kitchen', 'employee'], required: true, index: true },
    { name: 'endpoint', type: 'text', required: true, unique: true, maxLength: 1000 },
    { name: 'p256dh', type: 'text', required: true, maxLength: 200 },
    { name: 'auth', type: 'text', required: true, maxLength: 100 },
  ],
}
