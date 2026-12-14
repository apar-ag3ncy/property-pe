import { z } from 'zod'
import Listings from '@/components/broker/Listings'

const initialFilters = z.object({
  listingType: z.enum(['sale', 'rent']).optional(),
  publicationStatus: z.literal('published').optional(),
  availabilityStatus: z
    .enum(['available', 'reserved', 'sold', 'rented'])
    .optional(),
})

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = initialFilters.safeParse(await searchParams).data ?? {}
  return <Listings key={JSON.stringify(filters)} initialFilters={filters} />
}
