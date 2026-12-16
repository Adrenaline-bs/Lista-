import type { CollectionConfig, FieldAccess } from 'payload'
import { adminField, hasRole, isAdmin } from '../lib/roles'

// creating accounts is admin-only at collection level; the only unauthenticated create is the very first account
const createField: FieldAccess = (args) => !args.req.user || adminField(args)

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
  hooks: {
    // remove this person's phones from push alerts before the account goes away
    beforeDelete: [
      async ({ id, req }) => {
        await req.payload.delete({ collection: 'push-subscriptions', where: { user: { equals: id } }, overrideAccess: true, req })
      },
    ],
    beforeChange: [
      async ({ data, operation, req }) => {
        // the very first account (created from /admin) is always the manager
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', req })
          if (totalDocs === 0) {
            data.role = 'admin'
            data.active = true
          }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 80 },
    { name: 'phone', type: 'text', maxLength: 20 },
    { name: 'company', type: 'relationship', relationTo: 'companies' }, // required for employees in the signup form
    {
      name: 'role',
      type: 'select',
      defaultValue: 'employee',
      saveToJWT: true,
      access: { update: adminField, create: createField },
      options: [
        { label: 'Manager', value: 'admin' },
        { label: 'Buffet / Kitchen', value: 'kitchen' },
        { label: 'Employee', value: 'employee' },
      ],
    },
    { name: 'active', type: 'checkbox', defaultValue: true, saveToJWT: true, access: { update: adminField, create: createField } },
  ],
}
