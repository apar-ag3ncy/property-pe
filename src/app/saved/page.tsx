import { siteOrigin } from '@/lib/site'
import { Explore } from '@/components/public/explore'
import { browseCatalog } from '@/lib/server/data'
import { isPublicPreview } from '@/lib/server/validation'
import { summary } from '@/lib/presentation'
export const metadata = { title: 'Saved properties' }
export default async function Saved() {
  return (
    <Explore
      siteUrl={siteOrigin()}
      properties={(await browseCatalog()).map(({ property }) => summary(property))}
      savedOnly
      preview={isPublicPreview()}
    />
  )
}
