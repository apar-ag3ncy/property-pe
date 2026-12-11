import { redirect } from 'next/navigation'
import { isPublicPreview } from '@/lib/server/validation'
import { Visits } from '@/components/public/visits'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Visit requests' }
export default function Page() {
  if (isPublicPreview()) redirect('/')
  return <Visits />
}
