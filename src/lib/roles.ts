import type { Access, FieldAccess } from 'payload'

export type Role = 'admin' | 'kitchen' | 'employee'

type U = { role?: Role; active?: boolean | null } | null | undefined
export const hasRole = (u: U, ...roles: Role[]) => !!u && u.active !== false && !!u.role && roles.includes(u.role)

export const isAdmin: Access = ({ req }) => hasRole(req.user as U, 'admin')
export const isStaff: Access = ({ req }) => hasRole(req.user as U, 'admin', 'kitchen')
export const isLoggedIn: Access = ({ req }) => hasRole(req.user as U, 'admin', 'kitchen', 'employee')
export const adminField: FieldAccess = ({ req }) => hasRole(req.user as U, 'admin')
