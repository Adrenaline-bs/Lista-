import type { CollectionConfig } from 'payload'
import { isStaff } from '../lib/roles'

export const Media: CollectionConfig = {
  slug: 'media',
  access: { read: () => true, create: isStaff, update: isStaff, delete: isStaff },
  upload: {
    staticDir: process.env.MEDIA_DIR || 'media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    imageSizes: [{ name: 'card', width: 480, height: 360, position: 'centre' }],
    resizeOptions: { width: 1200, withoutEnlargement: true },
  },
  fields: [{ name: 'alt', type: 'text', maxLength: 120 }],
}
