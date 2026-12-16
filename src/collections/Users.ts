import type { CollectionConfig } from 'payload'
import { adminField, hasRole, isAdmin } from '../lib/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 30,
    maxLoginAttempts: 7,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
  },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email', 'phone', 'company', 'role', 'active'] },
  access: {
    admin: ({ req }) => hasRole(req.user as never, 'admin'),
    read: ({ req }) => (hasRole(req.user as never, 'admin') ? true : req.user ? { id: { equals: req.user.id } } : false),
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 80 },
    { name: 'phone', type: 'text', maxLength: 20 },
    { name: 'company', type: 'relationship', relationTo: 'companies' }, // required for employees in the signup form
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'employee',
      saveToJWT: true,
      access: { update: adminField, create: adminField },
      options: [
        { label: 'Manager', value: 'admin' },
        { label: 'Buffet / Kitchen', value: 'kitchen' },
        { label: 'Employee', value: 'employee' },
      ],
    },
    { name: 'active', type: 'checkbox', defaultValue: true, saveToJWT: true, access: { update: adminField } },
  ],
}
