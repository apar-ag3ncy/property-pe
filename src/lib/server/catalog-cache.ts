import 'server-only'
import { revalidateTag } from 'next/cache'
import { supabaseConfig } from './config'
import { isDemo, isPublicPreview } from './validation'
import type { Table } from './store'

// Local workspaces and bundled previews never use the cloud catalogue.
export const catalogTag = 'pp-published-catalog'
export function catalogScope() {
  if (process.env.NODE_ENV !== 'production' || isDemo() || isPublicPreview())
    return null
  const { url, authKey, edgeToken, serviceKey } = supabaseConfig()
  if (!url || !(edgeToken ? authKey : serviceKey)) return null
  return new URL(url).origin
}

// Invalidate at the write boundary, even if preparing the API response
// subsequently fails. Events, leads and visits never flush the catalogue.
const catalogTables = new Set<Table>([
  'properties',
  'property_media',
  'agencies',
  'projects',
  'developers',
])
export function invalidateCatalog(table: Table) {
  if (catalogTables.has(table) && catalogScope())
    revalidateTag(catalogTag, { expire: 0 })
}
