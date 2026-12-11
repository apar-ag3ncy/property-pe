import { Explore } from '@/components/public/explore'
import { getPublishedProperties } from '@/lib/server/data'
import { summary } from '@/lib/presentation'
export const dynamic = 'force-dynamic'
export default async function Home() {
  const list = await getPublishedProperties()
  return (
    <Explore
      properties={list.map(summary)}
      demo={process.env.PROPERTY_PE_DEMO === '1' && !process.env.VERCEL}
    />
  )
}
