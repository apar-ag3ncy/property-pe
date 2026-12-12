import { redirect } from 'next/navigation'
import { isPublicPreview } from '@/lib/server/validation'
import { privateSignIn } from '@/lib/server/auth'
import Auth from '@/components/broker/Auth'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Reset password' }
export default function ForgotPassword() {
  if (isPublicPreview() || privateSignIn()) redirect('/login')
  return <Auth reset />
}
