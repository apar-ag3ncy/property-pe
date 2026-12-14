import { siteOrigin } from '@/lib/site'
import { Explore } from '@/components/public/explore'
import { browseCatalog } from '@/lib/server/data'
import { isDemo, isPublicPreview } from '@/lib/server/validation'
import { summary } from '@/lib/presentation'
export default async function Home() {
  const list = await browseCatalog()
  return (
    <Explore
      siteUrl={siteOrigin()}
      properties={list.map(({ property }) => summary(property))}
      demo={isDemo()}
      preview={isPublicPreview()}
    />
  )
}
