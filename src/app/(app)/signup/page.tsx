import { redirect } from 'next/navigation'
import { SignupForm } from '@/components/AuthForms'
import { currentUser, payload } from '@/lib/payload'

export default async function SignupPage() {
  if (await currentUser()) redirect('/')
  const p = await payload()
  const { docs } = await p.find({ collection: 'companies', sort: 'name', limit: 50, depth: 0 })
  return <SignupForm companies={docs.map((c) => ({ id: c.id, name: c.name }))} />
}
