import 'server-only'
import config from '@payload-config'
import { getPayload } from 'payload'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Role } from './roles'

export const payload = () => getPayload({ config })

export type AppUser = { id: number; name: string; email: string; phone: string; role: Role; active: boolean; company: unknown }

export async function currentUser(): Promise<AppUser | null> {
  const p = await payload()
  const { user } = await p.auth({ headers: await headers() })
  if (!user || (user as unknown as AppUser).active === false) return null
  return user as unknown as AppUser
}

export async function requireRole(...roles: Role[]): Promise<AppUser> {
  const u = await currentUser()
  if (!u) redirect('/login')
  if (!roles.includes(u.role)) redirect('/')
  return u
}
