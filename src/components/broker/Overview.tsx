'use client'
import { useState } from 'react'
import { useScrollReveal } from '@/components/ui/use-scroll-reveal'
import {
  Plus,
  Building2,
  Users,
  Settings2,
  LogOut,
  ArrowUpRight,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import {
  Feedback,
  WorkspaceLink as Link,
  Loading,
  PageTitle,
  MenuLink,
  message,
  request,
  useData,
} from './client'
import { BuyerActivity, Metrics, listingPath, type Scope } from './Portfolio'
import type { overview } from '@/lib/server/data'
import '@/components/ui/card-style-picker.css'
import './overview.css'
import { ListingRow, type ListingSelection } from './Listings'
import { ListingActions } from './ListingActions'
import { PropertyTraffic } from './PropertyTraffic'
import { RentalTracker } from './RentalTracker'

type OverviewData = Awaited<ReturnType<typeof overview>>
const scopes = [
  ['all', 'All'],
  ['sale', 'For sale'],
  ['rent', 'For rent'],
] as const

export function Overview() {
  const { data, error, refresh, setData } =
    useData<OverviewData>('/api/overview')
  const [selected, setSelected] = useState<ListingSelection | null>(null)
  const [scope, setScope] = useState<Scope>('all')
  const [trafficRevision, setTrafficRevision] = useState(0)
  const stats = scope === 'all' ? data : data?.byType[scope]
  const recent = data?.recent
    .filter((p) => scope === 'all' || p.listingType === scope)
    .slice(0, 4)
  const recentRef = useScrollReveal<HTMLDivElement>(
    '.bk-thumb',
    recent?.map((p) => p.id).join(':') ?? '',
  )
  return (
    <>
      <div className="bk-overview-header">
        <PageTitle title="Overview" />
        <Link href="/dashboard/properties/new" className="bk-primary bk-create">
          <Plus size={18} aria-hidden /> Add property
        </Link>
      </div>
      <div className="bk-overview-tools">
        <div className="bk-scope" role="group" aria-label="Listing type">
          {scopes.map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={key === scope}
              onClick={() => setScope(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {stats && (
          <div className="bk-inventory-links">
            {scope === 'all' && stats.reserved > 0 && (
              <Link href={listingPath(scope, 'reserved')}>
                {stats.reserved} reserved <ArrowUpRight size={15} aria-hidden />
              </Link>
            )}
            <Link href={listingPath(scope, 'published')}>
              {stats.published} published <ArrowUpRight size={15} aria-hidden />
            </Link>
          </div>
        )}
      </div>
      <Feedback error={error} retry={refresh} />
      {!stats && !error && <Loading />}
      {stats && recent && (
        <>
          <Metrics scope={scope} stats={stats} />
          {scope !== 'sale' && data && data.rentals.length > 0 && (
            <RentalTracker rentals={data.rentals} onChanged={refresh} />
          )}
        </>
      )}
      {/* Fetch the report alongside inventory, keeping its place below the
          metrics without showing an out-of-order panel while they load. */}
      {(stats || !error) && (
        <PropertyTraffic key={trafficRevision} scope={scope} ready={!!stats} />
      )}
      {stats && recent && (
        <>
          <BuyerActivity stats={stats} />
          <section className="bk-recent-listings">
            <div className="bk-section-heading">
              <h2>Recently updated</h2>
              <Link href={listingPath(scope)} className="bk-link">
                See all <ArrowUpRight size={15} aria-hidden />
              </Link>
            </div>
            {recent.length ? (
              <div className="bk-recent-grid" ref={recentRef}>
                {recent.map((p) => (
                  <ListingRow key={p.id} p={p} onMenu={setSelected} compact />
                ))}
              </div>
            ) : (
              <p className="bk-muted">
                {data?.total
                  ? 'No listings of this type yet.'
                  : 'Your listings will appear here when you save a property.'}
              </p>
            )}
          </section>
        </>
      )}
      {selected && (
        <ListingActions
          {...selected}
          onClose={() => setSelected(null)}
          onChanged={(next) => {
            if (
              !next?.id ||
              next.publicationStatus !== selected.property.publicationStatus
            ) {
              setTrafficRevision((n) => n + 1)
              return refresh()
            }
            if (
              next.availabilityStatus !==
                selected.property.availabilityStatus ||
              next.leaseEndDate !== selected.property.leaseEndDate
            )
              return refresh()
            setData(
              (current) =>
                current && {
                  ...current,
                  recent: [
                    next,
                    ...current.recent.filter((row) => row.id !== next.id),
                  ],
                },
            )
          }}
        />
      )}
    </>
  )
}

export function More() {
  const router = useRouter(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <>
      <PageTitle title="Workspace settings" />
      <div className="bk-menu-group">
        <MenuLink
          href="/dashboard/projects"
          icon={<Building2 />}
          detail="Buildings, addresses and registration"
        >
          Projects
        </MenuLink>
        <MenuLink
          href="/dashboard/developers"
          icon={<Users />}
          detail="Developer details and websites"
        >
          Developers
        </MenuLink>
        <MenuLink
          href="/dashboard/settings"
          icon={<Settings2 />}
          detail="Contact details and default card style"
        >
          Agency profile
        </MenuLink>
      </div>
      <Feedback error={error} />
      <button
        className="bk-secondary bk-signout"
        disabled={busy}
        aria-busy={busy}
        onClick={async () => {
          setBusy(true)
          setError('')
          try {
            await request('/api/auth/logout', 'POST')
            router.replace('/login')
            router.refresh()
          } catch (err) {
            setError(message(err))
            setBusy(false)
          }
        }}
      >
        <LogOut size={16} aria-hidden />
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
    </>
  )
}
