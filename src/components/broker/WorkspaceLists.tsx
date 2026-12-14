'use client'
import { useState, type FormEvent } from 'react'
import {
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Inbox as InboxIcon,
  Mail,
  Phone,
  Plus,
  Search,
  Check,
  Trash2,
  Users,
} from 'lucide-react'
import type { Agency, Company, Lead, Project } from '@/lib/server/types'
import { themes } from '@/components/ui/card-style-picker'
import {
  Feedback,
  WorkspaceLink as Link,
  Loading,
  PageTitle,
  Sheet,
  constructionOptions,
  label,
  message,
  request,
  reraOptions,
  useData,
  when,
} from './client'

function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (next: string) => void
}) {
  return (
    <label className="bk-search">
      <Search size={18} aria-hidden />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function Inbox({ visits = false }: { visits?: boolean }) {
  const path = visits ? '/api/site-visits' : '/api/enquiries'
  const { data, error, setData, refresh } = useData<Lead[]>(path),
    [filter, setFilter] = useState(''),
    [query, setQuery] = useState(''),
    [notice, setNotice] = useState(''),
    [selected, setSelected] = useState<Lead | null>(null)
  const [status, setStatus] = useState(''),
    [saving, setSaving] = useState(false),
    [saveError, setSaveError] = useState('')
  const statuses = visits
    ? ['requested', 'scheduled', 'completed', 'cancelled']
    : ['new', 'contacted', 'interested', 'site-visit-scheduled', 'closed']
  const term = query.trim().toLowerCase()
  const rows = (data || []).filter(
    (l) =>
      (!filter || l.status === filter) &&
      (!term ||
        [
          l.customerName,
          l.propertyTitle,
          l.customerPhone,
          l.customerEmail,
        ].some((value) => value?.toLowerCase().includes(term))),
  )
  const filtered = Boolean(filter || term)
  const count = rows.length
  return (
    <>
      <PageTitle title="Buyer inbox" />
      <div className="bk-inbox-tools">
        <div className="bk-switch">
          <Link
            aria-current={!visits ? 'page' : undefined}
            href="/dashboard/enquiries"
          >
            <Mail size={16} aria-hidden /> Enquiries
          </Link>
          <Link
            aria-current={visits ? 'page' : undefined}
            href="/dashboard/site-visits"
          >
            <CalendarDays size={16} aria-hidden /> Site visits
          </Link>
        </div>
        {Boolean(data?.length) && (
          <SearchBox
            label="Search buyer or property"
            value={query}
            onChange={setQuery}
          />
        )}
      </div>
      <div className="bk-section-heading">
        <span aria-live="polite">
          {data
            ? count +
              ' ' +
              (visits
                ? count === 1
                  ? 'visit request'
                  : 'visit requests'
                : count === 1
                  ? 'enquiry'
                  : 'enquiries')
            : ''}
        </span>
        <label className="bk-status-filter">
          <select
            className="bk-small-select"
            aria-label="Filter by status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden />
        </label>
      </div>
      <Feedback error={error} retry={refresh} notice={notice} />
      {!data ? (
        !error && <Loading />
      ) : rows.length ? (
        <div className="bk-inbox-records">
          <div className="bk-inbox-columns" aria-hidden>
            <span>Buyer</span>
            <span>Property</span>
            <span>Status</span>
            <span>{visits ? 'Visit requested for' : 'Received'}</span>
          </div>
          {rows.map((l) => (
            <button
              className="bk-record"
              aria-haspopup="dialog"
              key={l.id}
              onClick={() => {
                setNotice('')
                setSelected(l)
                setStatus(l.status)
                setSaveError('')
              }}
            >
              <span className="bk-record-icon">
                {visits ? <CalendarDays size={20} /> : <Mail size={20} />}
              </span>
              <span className="bk-inbox-details">
                <small className="bk-record-meta">
                  <span
                    className="bk-record-status"
                    data-fresh={l.status === 'new' || l.status === 'requested'}
                  >
                    {label(l.status)}
                  </span>
                  <span className="bk-record-separator"> · </span>
                  <span className="bk-record-date">
                    {l.preferredDate
                      ? [when(l.preferredDate + 'T12:00:00Z'), l.preferredTime]
                          .filter(Boolean)
                          .join(' · ')
                      : when(l.createdAt)}
                  </span>
                </small>
                <strong>{l.customerName}</strong>
                <small className="bk-record-property">{l.propertyTitle}</small>
              </span>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
      ) : (
        <div className="bk-empty">
          {visits ? <CalendarDays size={26} /> : <InboxIcon size={26} />}
          <h2>
            {filtered
              ? 'No matches'
              : visits
                ? 'No visit requests yet'
                : 'No enquiries yet'}
          </h2>
          <p>
            {filtered
              ? 'Try another search or clear your filters.'
              : visits
                ? 'Visit requests from your property pages will appear here.'
                : 'Messages from your property pages will appear here.'}
          </p>
          {filtered && (
            <button
              type="button"
              className="bk-secondary"
              onClick={() => {
                setFilter('')
                setQuery('')
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}
      {selected && (
        <Sheet
          title={selected.customerName}
          onClose={() => setSelected(null)}
          busy={saving}
        >
          <div className="bk-form">
            <div className="bk-review">
              <strong>{selected.propertyTitle}</strong>
              <p>Received {when(selected.createdAt)}</p>
              {selected.message && <p>{selected.message}</p>}
              {selected.preferredDate && (
                <p>
                  Requested visit ·{' '}
                  {when(selected.preferredDate + 'T12:00:00Z')}
                  {selected.preferredTime ? ' · ' + selected.preferredTime : ''}
                </p>
              )}
            </div>
            <div className="bk-contact-list">
              <a
                className="bk-contact"
                href={'tel:' + selected.customerPhone.replace(/[^+\d]/g, '')}
              >
                <Phone size={17} />
                {selected.customerPhone}
              </a>
              {selected.customerEmail && (
                <a
                  className="bk-contact"
                  href={'mailto:' + selected.customerEmail}
                >
                  <Mail size={17} />
                  {selected.customerEmail}
                </a>
              )}
            </div>
            <label>
              Status
              <select
                aria-label="Status"
                disabled={saving}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
            </label>
            <Feedback error={saveError} />
            <button
              className="bk-primary"
              disabled={saving || status === selected.status}
              aria-busy={saving}
              onClick={async () => {
                setSaving(true)
                setSaveError('')
                try {
                  const saved = await request<Lead>(
                    path + '/' + selected.id,
                    'PATCH',
                    { status },
                  )
                  setData(
                    (rows) =>
                      rows &&
                      rows.map((lead) =>
                        lead.id === saved.id
                          ? { ...lead, status: saved.status }
                          : lead,
                      ),
                  )
                  setSelected(null)
                  setNotice(selected.customerName + ' · ' + label(saved.status))
                } catch (e) {
                  setSaveError(message(e))
                } finally {
                  setSaving(false)
                }
              }}
            >
              <Check size={17} aria-hidden />
              {saving ? 'Saving…' : 'Save status'}
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}

type EntityDraft = Partial<Project & Company>
export function Directory({ projects = false }: { projects?: boolean }) {
  const path = projects ? '/api/projects' : '/api/developers',
    name = projects ? 'project' : 'developer'
  const { data, error, refresh } = useData<(Project | Company)[]>(path)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const term = query.trim().toLowerCase()
  const matches = data?.filter((item) =>
    [
      item.name,
      ...('city' in item ? [item.locality, item.city] : [item.website]),
    ].some((value) => value?.toLowerCase().includes(term)),
  )
  const [draft, setDraft] = useState<EntityDraft | null>(null),
    [saving, setSaving] = useState(false),
    [issue, setIssue] = useState('')
  return (
    <>
      <PageTitle
        title={projects ? 'Projects' : 'Developers'}
        back="/dashboard/more"
      />
      <div className="bk-directory-tools">
        {Boolean(data?.length) && (
          <SearchBox
            label={projects ? 'Search projects or areas' : 'Search developers'}
            value={query}
            onChange={setQuery}
          />
        )}
        <button
          className="bk-primary"
          aria-haspopup="dialog"
          onClick={() => {
            setNotice('')
            setDraft({ name: '' })
            setIssue('')
          }}
        >
          <Plus size={17} />
          Add {name}
        </button>
      </div>
      <Feedback error={error} retry={refresh} notice={notice} />
      {!data ? (
        !error && <Loading />
      ) : matches?.length ? (
        <div className="bk-directory">
          {matches.map((item) => (
            <button
              className="bk-record"
              aria-haspopup="dialog"
              key={item.id}
              onClick={() => {
                setNotice('')
                setDraft({ ...item })
                setIssue('')
              }}
            >
              <span className="bk-record-icon">
                {projects ? <Building2 size={21} /> : <Users size={21} />}
              </span>
              <span>
                <strong>{item.name}</strong>
                {'city' in item ? (
                  <small>
                    {[item.locality, item.city].filter(Boolean).join(', ')}
                  </small>
                ) : (
                  item.website && <small>{item.website}</small>
                )}
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      ) : term ? (
        <div className="bk-empty">
          <Search size={24} aria-hidden />
          <h2>No matches</h2>
          <button
            type="button"
            className="bk-secondary"
            onClick={() => setQuery('')}
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="bk-empty">
          {projects ? <Building2 size={26} /> : <Users size={26} />}
          <h2>No {projects ? 'projects' : 'developers'} yet</h2>
          <p>Save {name} details here to reuse them across listings.</p>
        </div>
      )}
      {draft && (
        <DirectoryForm
          draft={draft}
          projects={projects}
          saving={saving}
          error={issue}
          onClose={() => setDraft(null)}
          onSave={async (payload) => {
            if (saving) return
            setSaving(true)
            setIssue('')
            try {
              await request(
                path + (draft.id ? '/' + draft.id : ''),
                draft.id ? 'PATCH' : 'POST',
                payload,
              )
              setQuery('')
              setNotice(label(name) + ' saved.')
              refresh()
              setDraft(null)
            } catch (e) {
              setIssue(message(e))
            } finally {
              setSaving(false)
            }
          }}
          onDelete={async () => {
            if (!draft.id || saving) return
            setIssue('')
            setSaving(true)
            try {
              await request(path + '/' + draft.id, 'DELETE')
              setNotice(label(name) + ' removed.')
              setQuery('')
              refresh()
              setDraft(null)
            } catch (e) {
              setIssue(message(e))
            } finally {
              setSaving(false)
            }
          }}
        />
      )}
    </>
  )
}
function DirectoryForm({
  draft,
  projects,
  saving,
  error,
  onClose,
  onSave,
  onDelete,
}: {
  draft: EntityDraft
  projects: boolean
  saving: boolean
  error: string
  onClose: () => void
  onSave: (v: EntityDraft) => Promise<void>
  onDelete: () => Promise<void>
}) {
  const [fields, setFields] = useState<EntityDraft>(draft)
  const [removing, setRemoving] = useState(false)
  const {
    data: companies,
    error: companiesError,
    refresh,
  } = useData<Company[]>(projects ? '/api/developers' : null)
  const field = (key: keyof EntityDraft, text: string, t = 'text') => (
    <label key={key}>
      {text}
      <input
        type={t}
        required={key === 'name'}
        value={String(fields[key] ?? '')}
        maxLength={key === 'name' ? 160 : 1200}
        {...(t === 'number' ? { step: 'any' } : {})}
        onChange={(e) =>
          setFields({
            ...fields,
            [key]:
              t === 'number'
                ? e.target.value === ''
                  ? null
                  : Number(e.target.value)
                : e.target.value,
          })
        }
      />
    </label>
  )
  const select = (key: keyof Project, text: string, options: string[]) => (
    <label>
      {text}
      <select
        value={String(fields[key] || '')}
        onChange={(e) => setFields({ ...fields, [key]: e.target.value })}
      >
        <option value="">Choose</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {label(o)}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <Sheet
      busy={saving}
      title={
        (draft.id ? 'Edit ' : 'Add ') + (projects ? 'project' : 'developer')
      }
      onClose={onClose}
    >
      <form
        className="bk-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!removing) void onSave(fields)
        }}
      >
        <fieldset className="bk-fields" disabled={saving || removing}>
          {field('name', projects ? 'Project name' : 'Developer name')}
          <label>
            Description
            <textarea
              value={fields.description || ''}
              maxLength={4000}
              rows={3}
              onChange={(e) =>
                setFields({ ...fields, description: e.target.value })
              }
            />
          </label>
          {projects ? (
            <>
              <label>
                Developer
                <select
                  aria-label="Developer"
                  value={fields.developerId || ''}
                  onChange={(e) =>
                    setFields({
                      ...fields,
                      developerId: e.target.value || null,
                    })
                  }
                >
                  <option value="">None selected</option>
                  {companies?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <Feedback error={companiesError} retry={refresh} />
              {field('locality', 'Locality')}
              {field('city', 'City')}
              <details className="bk-accordion">
                <summary>
                  Address and construction <ChevronDown size={15} />
                </summary>
                <div className="bk-fields">
                  {field('address', 'Address')}
                  {field('state', 'State')}
                  <div className="bk-double">
                    {field('latitude', 'Latitude', 'number')}
                    {field('longitude', 'Longitude', 'number')}
                  </div>
                  {select(
                    'constructionStatus',
                    'Construction',
                    constructionOptions,
                  )}
                  {field('possessionDate', 'Expected possession', 'date')}
                </div>
              </details>
              <details className="bk-accordion">
                <summary>
                  Registration <ChevronDown size={15} />
                </summary>
                <div className="bk-fields">
                  {select('reraStatus', 'RERA status', reraOptions)}
                  {field('reraNumber', 'RERA number')}
                  {field(
                    'reraVerificationUrl',
                    'Official verification link',
                    'url',
                  )}
                </div>
              </details>
            </>
          ) : (
            field('website', 'Website', 'url')
          )}
        </fieldset>
        <Feedback error={error} />
        {!removing && (
          <button className="bk-primary" disabled={saving} aria-busy={saving}>
            <Check size={17} aria-hidden />
            {saving
              ? 'Saving…'
              : 'Save ' + (projects ? 'project' : 'developer')}
          </button>
        )}
        {draft.id &&
          (removing ? (
            <div
              className="bk-review"
              role="group"
              aria-label="Confirm removal"
            >
              <strong>Remove {draft.name}?</strong>
              <p>This cannot be undone.</p>
              <div className="bk-two-actions">
                <button
                  type="button"
                  className="bk-secondary"
                  autoFocus
                  disabled={saving}
                  onClick={() => setRemoving(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="bk-primary"
                  disabled={saving}
                  onClick={onDelete}
                >
                  {saving ? 'Removing…' : 'Remove'}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="bk-text-link"
              disabled={saving}
              onClick={() => setRemoving(true)}
            >
              <Trash2 size={15} aria-hidden />
              Remove {projects ? 'project' : 'developer'}
            </button>
          ))}
      </form>
    </Sheet>
  )
}

export function AgencySettings() {
  const { data, error, setData, refresh } = useData<Agency>('/api/settings')
  return (
    <>
      <PageTitle title="Agency profile" back="/dashboard/more" />
      <Feedback error={error} retry={refresh} />
      {data ? (
        <AgencyForm key={data.id} agency={data} onSaved={setData} />
      ) : (
        !error && <Loading />
      )}
    </>
  )
}
function AgencyForm({
  agency,
  onSaved,
}: {
  agency: Agency
  onSaved: (v: Agency) => void
}) {
  const [v, setV] = useState(agency),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('')
  const dirty = (Object.keys(agency) as (keyof Agency)[]).some(
    (key) => v[key] !== agency[key],
  )
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy || !dirty) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const next = await request<Agency>('/api/settings', 'PATCH', {
        name: v.name,
        email: v.email,
        phone: v.phone,
        whatsappNumber: v.whatsappNumber,
        agentReraNumber: v.agentReraNumber,
        defaultCardTheme: v.defaultCardTheme,
      })
      setV(next)
      onSaved(next)
      setNotice('Agency profile saved.')
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  const field = (
    key: 'name' | 'email' | 'phone' | 'whatsappNumber' | 'agentReraNumber',
    text: string,
    type = 'text',
  ) => (
    <label>
      {text}
      <input
        type={type}
        disabled={busy}
        maxLength={
          type === 'tel'
            ? 24
            : type === 'email'
              ? 254
              : key === 'name'
                ? 160
                : 64
        }
        required={key === 'name'}
        value={v[key] || ''}
        onChange={(e) => {
          setNotice('')
          setError('')
          setV({ ...v, [key]: e.target.value })
        }}
      />
    </label>
  )
  return (
    <form className="bk-form" onSubmit={submit} aria-busy={busy}>
      {field('name', 'Agency name')}
      {field('email', 'Contact email', 'email')}
      {field('phone', 'Agent phone', 'tel')}
      {field('whatsappNumber', 'WhatsApp number with country code', 'tel')}
      {field('agentReraNumber', 'Agent RERA number')}
      <label>
        Default card style
        <select
          aria-label="Default card style"
          value={v.defaultCardTheme}
          disabled={busy}
          onChange={(e) => {
            setNotice('')
            setError('')
            setV({
              ...v,
              defaultCardTheme: e.target.value as Agency['defaultCardTheme'],
            })
          }}
        >
          {themes.map((t) => (
            <option value={t.value} key={t.value}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <Feedback error={error} notice={notice} />
      <div className="bk-profile-actions">
        <button className="bk-primary" disabled={busy || !dirty}>
          <Check size={17} aria-hidden />
          {busy ? 'Saving…' : 'Save profile'}
        </button>
        {dirty && (
          <button
            type="button"
            className="bk-text-link"
            disabled={busy}
            onClick={() => {
              setV(agency)
              setError('')
            }}
          >
            Discard changes
          </button>
        )}
      </div>
    </form>
  )
}
