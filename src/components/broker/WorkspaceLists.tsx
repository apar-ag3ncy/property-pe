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
  Users,
} from 'lucide-react'
import type { Agency, Company, Lead, Project } from '@/lib/server/types'
import {
  Feedback,
  WorkspaceLink as Link,
  Loading,
  PageTitle,
  Sheet,
  label,
  message,
  request,
  themes,
  useData,
  when,
} from './client'
import { constructionOptions, reraOptions } from './PropertyEditor'

export function Inbox({ visits = false }: { visits?: boolean }) {
  const path = visits ? '/api/site-visits' : '/api/enquiries'
  const { data, error, setData } = useData<Lead[]>(path),
    [filter, setFilter] = useState(''),
    [selected, setSelected] = useState<Lead | null>(null)
  const [status, setStatus] = useState(''),
    [saving, setSaving] = useState(false),
    [saveError, setSaveError] = useState('')
  const statuses = visits
    ? ['requested', 'scheduled', 'completed', 'cancelled']
    : ['new', 'contacted', 'interested', 'site-visit-scheduled', 'closed']
  const rows = (data || []).filter((l) => !filter || l.status === filter)
  return (
    <>
      <PageTitle title="Buyer inbox" />
      <div className="bk-switch">
        <Link
          aria-current={!visits ? 'page' : undefined}
          href="/dashboard/enquiries"
        >
          Enquiries
        </Link>
        <Link
          aria-current={visits ? 'page' : undefined}
          href="/dashboard/site-visits"
        >
          Site visits
        </Link>
      </div>
      <div className="bk-section-heading">
        <span>
          {data
            ? rows.length + ' ' + (visits ? 'visit requests' : 'enquiries')
            : ''}
        </span>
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
      </div>
      <Feedback error={error} />
      {!data && !error ? (
        <Loading />
      ) : rows.length ? (
        <div className="bk-inbox-records">
          <div className="bk-inbox-columns" aria-hidden>
            <span>Buyer</span>
            <span>Property</span>
            <span>Status</span>
            <span>Received</span>
          </div>
          {rows.map((l) => (
            <button
              className="bk-record"
              key={l.id}
              onClick={() => {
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
                  <span className="bk-record-status">{label(l.status)}</span>
                  <span className="bk-record-separator"> · </span>
                  <span className="bk-record-date">{when(l.createdAt)}</span>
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
          <InboxIcon size={26} />
          <h2>
            {filter
              ? 'No matches'
              : visits
                ? 'No visit requests yet'
                : 'No enquiries yet'}
          </h2>
          <p>
            {filter
              ? 'Choose a different status.'
              : 'Responses from your property pages will appear here.'}
          </p>
        </div>
      )}
      {selected && (
        <Sheet title={selected.customerName} onClose={() => setSelected(null)}>
          <div className="bk-form">
            <div className="bk-review">
              <strong>{selected.propertyTitle}</strong>
              <p>{when(selected.createdAt)}</p>
              {selected.message && <p>{selected.message}</p>}
              {selected.preferredDate && (
                <p>
                  Requested visit ·{' '}
                  {when(selected.preferredDate + 'T12:00:00Z')}
                  {selected.preferredTime ? ' · ' + selected.preferredTime : ''}
                </p>
              )}
            </div>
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
            <label>
              Status
              <select
                aria-label="Status"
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
              disabled={saving}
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
                } catch (e) {
                  setSaveError(message(e))
                } finally {
                  setSaving(false)
                }
              }}
            >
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
  const [draft, setDraft] = useState<EntityDraft | null>(null),
    [saving, setSaving] = useState(false),
    [issue, setIssue] = useState('')
  return (
    <>
      <PageTitle
        title={projects ? 'Projects' : 'Developers'}
        back="/dashboard/more"
      />
      <button
        className="bk-primary"
        onClick={() => {
          setDraft({ name: '' })
          setIssue('')
        }}
      >
        <Plus size={17} />
        Add {name}
      </button>
      <Feedback error={error} />
      {!data && !error ? (
        <Loading />
      ) : data?.length ? (
        <div className="bk-directory">
          {data.map((item) => (
            <button
              className="bk-record"
              key={item.id}
              onClick={() => {
                setDraft({ ...item })
                setIssue('')
              }}
            >
              <span className="bk-record-icon">
                {projects ? <Building2 size={21} /> : <Users size={21} />}
              </span>
              <span>
                <strong>{item.name}</strong>
                {'city' in item && item.city && <small>{item.city}</small>}
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      ) : (
        <div className="bk-empty">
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
              refresh()
              setDraft(null)
            } catch (e) {
              setIssue(message(e))
            } finally {
              setSaving(false)
            }
          }}
          onDelete={async () => {
            if (!draft.id || !window.confirm('Remove this ' + name + '?'))
              return
            setSaving(true)
            try {
              await request(path + '/' + draft.id, 'DELETE')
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
  const { data: companies } = useData<Company[]>(
    projects ? '/api/developers' : null,
  )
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
      title={
        (draft.id ? 'Edit ' : 'Add ') + (projects ? 'project' : 'developer')
      }
      onClose={onClose}
    >
      <form
        className="bk-form"
        onSubmit={(e) => {
          e.preventDefault()
          void onSave(fields)
        }}
      >
        <fieldset className="bk-fields" disabled={saving}>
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
        <button className="bk-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save ' + (projects ? 'project' : 'developer')}
        </button>
        {draft.id && (
          <button
            type="button"
            className="bk-text-link"
            disabled={saving}
            onClick={onDelete}
          >
            Remove {projects ? 'project' : 'developer'}
          </button>
        )}
      </form>
    </Sheet>
  )
}

export function AgencySettings() {
  const { data, error, setData } = useData<Agency>('/api/settings')
  return (
    <>
      <PageTitle title="Agency profile" back="/dashboard/more" />
      <Feedback error={error} />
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
  async function submit(e: FormEvent) {
    e.preventDefault()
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
        required={key === 'name'}
        value={v[key] || ''}
        onChange={(e) => {
          setNotice('')
          setV({ ...v, [key]: e.target.value })
        }}
      />
    </label>
  )
  return (
    <form className="bk-form" onSubmit={submit}>
      {field('name', 'Agency name')}
      {field('phone', 'Agent phone', 'tel')}
      {field('whatsappNumber', 'WhatsApp number with country code', 'tel')}
      {field('email', 'Contact email', 'email')}
      {field('agentReraNumber', 'Agent RERA number')}
      <label>
        Default card style
        <select
          aria-label="Default card style"
          value={v.defaultCardTheme}
          onChange={(e) =>
            setV({
              ...v,
              defaultCardTheme: e.target.value as Agency['defaultCardTheme'],
            })
          }
        >
          {themes.map((t) => (
            <option value={t.value} key={t.value}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <Feedback error={error} notice={notice} />
      <button className="bk-primary" disabled={busy}>
        {busy ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  )
}
