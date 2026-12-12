'use client'
import { useState } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  Plus,
  Mail,
  CalendarDays,
  Building2,
  Users,
  Settings2,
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
import type { Property } from '@/lib/server/types'
import { ListingRow, type ListingSelection } from './Listings'
import { ListingActions } from './ListingActions'

type OverviewData = {
  total: number
  published: number
  available: number
  sold: number
  enquiries: number
  visits: number
  recent: Property[]
  events: { type: string; count: number }[]
}
export function Overview() {
  const { data, error, refresh, setData } =
    useData<OverviewData>('/api/overview')
  const [selected, setSelected] = useState<ListingSelection | null>(null)
  return (
    <>
      <PageTitle title="Overview" />
      <Link href="/dashboard/properties/new" className="bk-primary bk-create">
        <Plus size={21} />
        Add a property
        <ArrowUpRight size={17} />
      </Link>
      <Feedback error={error} />
      {!data && !error ? (
        <Loading />
      ) : (
        data && (
          <>
            <section className="bk-metrics" aria-label="Property totals">
              {[
                [data.total, 'Properties'],
                [data.published, 'Published'],
                [data.available, 'Available'],
                [data.sold, 'Sold'],
              ].map(([n, t]) => (
                <div key={t}>
                  <strong>{n}</strong>
                  <span>{t}</span>
                </div>
              ))}
            </section>
            <section className="bk-buyer-activity">
              <div className="bk-section-heading">
                <h2>Buyer activity</h2>
              </div>
              <Link className="bk-activity" href="/dashboard/enquiries">
                <Mail size={20} />
                <span>Enquiries</span>
                <strong>{data.enquiries}</strong>
                <ChevronRight size={16} />
              </Link>
              <Link className="bk-activity" href="/dashboard/site-visits">
                <CalendarDays size={20} />
                <span>Visit requests</span>
                <strong>{data.visits}</strong>
                <ChevronRight size={16} />
              </Link>
              {data.events?.length > 0 && (
                <details className="bk-accordion">
                  <summary>Property interactions</summary>
                  <dl className="bk-summary-list">
                    {data.events.map((ev) => (
                      <div key={ev.type}>
                        <dt>
                          {{
                            view: 'Page views',
                            share: 'Share clicks',
                            whatsapp: 'WhatsApp clicks',
                            call: 'Call clicks',
                            enquiry: 'Enquiry submissions',
                            visit: 'Visit requests',
                          }[ev.type] || ev.type}
                        </dt>
                        <dd>{ev.count}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
            </section>
            <section className="bk-recent-listings">
              <div className="bk-section-heading">
                <h2>Recently updated</h2>
                <Link href="/dashboard/properties" className="bk-link">
                  See all <ChevronRight size={14} />
                </Link>
              </div>
              {data.recent.length ? (
                data.recent
                  .slice(0, 4)
                  .map((p) => (
                    <ListingRow key={p.id} p={p} onMenu={setSelected} />
                  ))
              ) : (
                <p className="bk-muted">
                  Your listings will appear here when you save a property.
                </p>
              )}
            </section>
          </>
        )
      )}
      {selected && (
        <ListingActions
          {...selected}
          onClose={() => setSelected(null)}
          onChanged={(next) => {
            // Publication changes affect the totals. A card style edit only
            // changes the updated listing and its position in the recent list.
            if (
              !next?.id ||
              next.publicationStatus !== selected.property.publicationStatus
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
        <MenuLink href="/dashboard/projects" icon={<Building2 />}>
          Projects
        </MenuLink>
        <MenuLink href="/dashboard/developers" icon={<Users />}>
          Developers
        </MenuLink>
        <MenuLink href="/dashboard/settings" icon={<Settings2 />}>
          Agency profile
        </MenuLink>
      </div>
      <Feedback error={error} />
      <button
        className="bk-secondary bk-signout"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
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
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
    </>
  )
}
