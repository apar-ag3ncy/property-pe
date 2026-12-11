import { redirect } from 'next/navigation'
import { isPublicPreview } from '@/lib/server/validation'
import Auth from '@/components/broker/Auth'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Reset password' }
export default function ForgotPassword() {
  if (isPublicPreview()) redirect('/login')
  return <Auth reset />
}
