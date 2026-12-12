import { siteOrigin } from '@/lib/site'
import { Explore } from '@/components/public/explore'
import { getPublishedProperties } from '@/lib/server/data'
import { isDemo, isPublicPreview } from '@/lib/server/validation'
import { summary } from '@/lib/presentation'
export const dynamic = 'force-dynamic'
export default async function Home() {
  const list = await getPublishedProperties()
  return (
    <Explore
      siteUrl={siteOrigin()}
      properties={list.map(summary)}
      demo={isDemo()}
      preview={isPublicPreview()}
    />
  )
}
