import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/payload'

export default async function Home() {
  const u = await currentUser()
  if (!u) redirect('/login')
  redirect(u.role === 'admin' ? '/manager' : u.role === 'kitchen' ? '/kitchen' : '/menu')
}
