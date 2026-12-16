import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/AuthForms'
import { currentUser } from '@/lib/payload'

export default async function LoginPage() {
  if (await currentUser()) redirect('/')
  return <LoginForm />
}
