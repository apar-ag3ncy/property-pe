import { Explore } from '@/components/public/explore'
import { getPublishedProperties } from '@/lib/server/data'
import { isPublicPreview } from '@/lib/server/validation'
import { summary } from '@/lib/presentation'
export const metadata = { title: 'Saved properties' }
export const dynamic = 'force-dynamic'
export default async function Saved() {
  return (
    <Explore
      properties={(await getPublishedProperties()).map(summary)}
      savedOnly
      preview={isPublicPreview()}
    />
  )
}
