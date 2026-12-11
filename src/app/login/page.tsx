import { redirect } from 'next/navigation'
import { isPublicPreview } from '@/lib/server/validation'
import Auth from '@/components/broker/Auth'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Broker sign in' }
export default function Login() {
  if (isPublicPreview()) redirect('/')
  return <Auth />
}
