'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CardStylePicker } from '@/components/ui/card-style-picker'
import { CardPlaceholder } from '@/components/ui/card-placeholder'
import { ActionArrow } from '@/components/ui/action-arrow'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  ImagePlus,
  LocateFixed,
  MoveDown,
  MoveUp,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react'
import type {
  Company,
  Media,
  MediaKind,
  Project,
  Property,
} from '@/lib/server/types'
import {
  constructionOptions,
  reraOptions,
  Feedback,
  Loading,
  PageTitle,
  label,
  message,
  money,
  request,
  useWorkspaceRead,
  WorkspaceLink as Link,
  useData,
} from './client'
import {
  cardRateLabel,
  defaultLoanTerms,
  emiEstimate,
  loanTermsFor,
  loanTermsLabel,
  locationLabel,
  shareImagePath,
} from '@/lib/presentation'
import { ListingActions, listingPrice } from './ListingActions'
import { AvailabilityFields } from './Availability'
import { preparePhoto } from './prepare-photo'
import './property-editor.css'

const steps = [
  'Property details',
  'Specifications',
  'Pricing',
  'Location',
  'Photos & amenities',
  'Review & publish',
]
const amenityOptions = [
  'Swimming pool',
  'Gymnasium',
  'Garden',
  'Children’s play area',
  'Clubhouse',
  'Security',
  'CCTV',
  'Lift',
  'Power backup',
  'Parking',
  'Jogging track',
  'Indoor games',
]
type Draft = Partial<Property>
type FieldType = 'text' | 'number' | 'url' | 'date' | 'textarea'
type Key = keyof Property
const defaults: Draft = {
  title: '',
  propertyType: 'apartment',
  listingType: 'sale',
  availabilityStatus: 'available',
  priceDisplayType: 'amount',
  annualInterestPercent: defaultLoanTerms.annualInterestPercent,
  amenities: [],
}
function numeric(v: string) {
  return v === '' ? null : Number(v)
}

function PropertyLocation({
  onLocate,
}: {
  onLocate: (latitude: number, longitude: number) => void
}) {
  const [finding, setFinding] = useState(false)
  const [error, setError] = useState('')
  const button = useRef<HTMLButtonElement>(null)
  function locate() {
    if (!navigator.geolocation) {
      setError('Location is unavailable. Enter the coordinates manually.')
      return
    }
    setFinding(true)
    setError('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFinding(false)
        if (button.current && !button.current.closest('fieldset:disabled')) {
          onLocate(
            Number(coords.latitude.toFixed(6)),
            Number(coords.longitude.toFixed(6)),
          )
        }
      },
      () => {
        setFinding(false)
        setError('Allow location access or enter the coordinates manually.')
      },
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }
  return (
    <>
      <p className="bk-hint">
        Coordinates set a public map pin. Use your location only when you’re at
        the property.
      </p>
      <button
        type="button"
        ref={button}
        className="bk-secondary"
        disabled={finding}
        onClick={locate}
      >
        <LocateFixed size={17} />
        {finding ? 'Finding your location…' : 'Use current location'}
      </button>
      {error && (
        <p role="status" className="bk-hint">
          {error}
        </p>
      )}
    </>
  )
}

// A style save changes the server timestamp but has no further effect on
// this preview. Keep its URL stable until the agent leaves the review step.
function ReviewCard({
  property,
  theme,
}: {
  property: Property
  theme: Property['cardTheme']
}) {
  const [cardVersion] = useState(property.cardVersion)
  const src = shareImagePath({
    slug: property.slug,
    cardVersion,
    cardTheme: theme,
  })
  return <ReviewArtwork key={src} src={src} title={property.title} />
}

function ReviewArtwork({ src, title }: { src: string; title: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const ready = state === 'ready'
  return (
    <div className="bk-card-artwork" aria-busy={state === 'loading'}>
      {state === 'failed' ? (
        <div role="status">
          <p>Couldn’t load this card.</p>
          <button
            type="button"
            className="bk-secondary"
            onClick={() => setState('loading')}
          >
            Retry image
          </button>
        </div>
      ) : (
        <>
          <CardPlaceholder ready={ready} />
          <Image
            unoptimized
            loading="eager"
            width={1200}
            height={630}
            className="bk-card-image card-reveal"
            data-ready={ready}
            alt={'Marketing card for ' + title}
            src={src}
            onLoad={() => setState('ready')}
            onError={() => setState('failed')}
          />
        </>
      )}
    </div>
  )
}

export default function PropertyEditor({
  id,
  initialStep = 0,
}: {
  id?: string
  initialStep?: number
}) {
  const router = useRouter()
  const read = useWorkspaceRead()
  const [saved, setSaved] = useState<Property | null>(null),
    [draft, setDraft] = useState<Draft>({ ...defaults }),
    [changes, setChanges] = useState<Draft>({})
  const [step, setStep] = useState(Math.min(5, Math.max(0, initialStep))),
    [loading, setLoading] = useState(!!id),
    [busy, setBusy] = useState(false),
    [mediaBusy, setMediaBusy] = useState(false)
  const [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [share, setShare] = useState(false),
    [custom, setCustom] = useState('')
  const { data: projects } = useData<Project[]>('/api/projects'),
    { data: developers } = useData<Company[]>('/api/developers')
  const actionLock = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!id) return
    let live = true
    read<Property>('/api/properties/' + id)
      .then((p) => {
        if (live) {
          setSaved(p)
          setDraft(p)
          setChanges({})
        }
      })
      .catch((err) => {
        if (live) setError(message(err))
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [id, read, retry])
  function set<K extends Key>(key: K, value: Property[K] | undefined) {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setChanges((prev) => ({ ...prev, [key]: value }))
    setNotice('')
  }
  const textField = (
    key: Key,
    name: string,
    t: FieldType = 'text',
    extras: {
      required?: boolean
      min?: number
      max?: number
      step?: number | string
      maxLength?: number
      placeholder?: string
    } = {},
  ) => {
    const val = draft[key]
    const value = typeof val === 'number' || typeof val === 'string' ? val : ''
    return (
      <label key={key}>
        {name}
        {t === 'textarea' ? (
          <textarea
            value={value}
            rows={3}
            maxLength={extras.maxLength ?? 6000}
            onChange={(e) => set(key, e.target.value)}
          />
        ) : (
          <input
            type={t}
            value={value}
            inputMode={t === 'number' ? 'decimal' : undefined}
            {...(t === 'number' ? { min: 0, step: 'any' } : {})}
            {...extras}
            onChange={(e) =>
              set(
                key,
                t === 'number' ? numeric(e.target.value) : e.target.value,
              )
            }
          />
        )}
        {key === 'shortDescription' && (
          <span className="bk-caption-count" aria-hidden>
            {String(value).length} / {extras.maxLength}
          </span>
        )}
      </label>
    )
  }
  const closed =
    draft.availabilityStatus === 'rented' || draft.availabilityStatus === 'sold'
  const selectField = (
    key: Key,
    name: string,
    options: string[],
    empty = 'Choose',
  ) => (
    <label key={key}>
      {name}
      <select
        aria-label={name}
        disabled={key === 'listingType' && closed}
        value={String(draft[key] ?? '')}
        onChange={(e) => set(key, e.target.value)}
      >
        {empty && <option value="">{empty}</option>}
        {options.map((o) => (
          <option key={o} value={o}>
            {label(o)}
          </option>
        ))}
      </select>
    </label>
  )
  function collectionField(
    key: 'projectId' | 'developerId',
    name: string,
    items: (Project | Company)[] | null,
  ) {
    return (
      <label>
        {name}
        <select
          aria-label={name}
          value={String(draft[key] ?? '')}
          onChange={(e) => set(key, e.target.value || null)}
        >
          <option value="">None selected</option>
          {items?.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
    )
  }
  const selectedAmenities = draft.amenities || []
  function toggle(a: string) {
    set(
      'amenities',
      selectedAmenities.includes(a)
        ? selectedAmenities.filter((v) => v !== a)
        : [...selectedAmenities, a],
    )
  }
  async function save(extra: Draft = {}) {
    const patch = { ...changes, ...extra }
    if (draft.availabilityStatus !== 'rented') delete patch.leaseEndDate
    if (saved && !Object.keys(patch).length) return saved
    const p = saved
      ? await request<Property>('/api/properties/' + saved.id, 'PATCH', patch)
      : await request<Property>('/api/properties', 'POST', {
          ...defaults,
          ...patch,
        })
    setSaved(p)
    setDraft(p)
    setChanges({})
    return p
  }
  async function perform(
    action: 'save' | 'next' | 'publish' | 'theme',
    extra: Draft = {},
    target = step + 1,
  ) {
    if (actionLock.current || mediaBusy) return
    actionLock.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (!(draft.title || '').trim()) {
        setStep(0)
        throw new Error('Enter a property title to save your listing.')
      }
      let p = await save(extra)
      if (action === 'publish') {
        if (p.publicationStatus !== 'published')
          p = await request<Property>(
            '/api/properties/' + p.id + '/publish',
            'POST',
          )
        setSaved(p)
        setDraft(p)
        setShare(true)
      } else if (action === 'next') {
        const next = Math.min(steps.length - 1, target)
        if (!id) {
          router.replace(
            '/dashboard/properties/' + p.id + '/edit?step=' + (next + 1),
          )
          return
        }
        goStep(next)
      } else if (action === 'save') {
        if (!id) {
          router.replace('/dashboard/properties/' + p.id + '/edit')
          return
        }
        setNotice(
          p.publicationStatus === 'published'
            ? 'Changes saved to the published listing.'
            : 'Draft saved.',
        )
      }
    } catch (err) {
      if (action === 'theme' && saved)
        setDraft((old) => ({ ...old, cardTheme: saved.cardTheme }))
      setError(message(err))
    } finally {
      actionLock.current = false
      setBusy(false)
    }
  }
  function jumpTo(target: number) {
    if (target === step || !form.current?.reportValidity()) return
    void perform('next', {}, target)
  }
  function goStep(n: number) {
    setStep(n)
    setNotice('')
    setError('')
    if (id) {
      const url = new URL(window.location.href)
      url.searchParams.set('step', String(n + 1))
      window.history.replaceState(null, '', url)
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' })
  }
  async function mediaRefresh() {
    if (!saved) return
    const p = await request<Property>('/api/properties/' + saved.id)
    setSaved(p)
    setDraft((prev) => ({
      ...p,
      ...prev,
      media: p.media,
      coverUrl: p.coverUrl,
      images: p.images,
      mediaOrder: p.mediaOrder,
      coverMediaId: p.coverMediaId,
      cardVersion: p.cardVersion,
    }))
  }
  function addAmenity() {
    const name = custom.trim()
    if (!name || selectedAmenities.length >= 40) return
    if (!selectedAmenities.some((a) => a.toLowerCase() === name.toLowerCase()))
      set('amenities', [...selectedAmenities, name])
    setCustom('')
  }
  const pricing = {
    listingType: draft.listingType || 'sale',
    priceDisplayType: draft.priceDisplayType || 'amount',
    price: draft.price ?? null,
    annualInterestPercent: draft.annualInterestPercent,
  }
  // These are the same three requirements enforced by editProperty on publish.
  const missing = saved
    ? [
        ...(!saved.title ? [{ step: 0, label: 'Add a property title' }] : []),
        ...(!locationLabel(saved)
          ? [{ step: 3, label: 'Add a city or locality' }]
          : []),
        ...(!saved.coverUrl ? [{ step: 4, label: 'Add a cover photo' }] : []),
      ]
    : []
  function submit(e: FormEvent) {
    e.preventDefault()
    if (step === 5 && missing.length) return
    void perform(step === 5 ? 'publish' : 'next')
  }
  if (loading) return <Loading />
  if (id && !saved && error)
    return (
      <>
        <PageTitle title="Edit listing" back="/dashboard/properties" />
        <Feedback
          error={error}
          retry={() => {
            setLoading(true)
            setError('')
            setRetry((value) => value + 1)
          }}
        />
      </>
    )
  return (
    <>
      <div className="bk-editor-top">
        <Link href="/dashboard/properties" className="bk-back">
          <ArrowLeft size={16} /> Listings
        </Link>
        <button
          disabled={busy || mediaBusy}
          onClick={() => form.current?.reportValidity() && perform('save')}
          className="bk-link"
        >
          {saved?.publicationStatus === 'published'
            ? 'Save changes'
            : 'Save draft'}
        </button>
      </div>
      <div className="bk-step-heading">
        <span>{saved?.referenceNumber || 'New property'}</span>
        <label className="bk-jump">
          Step {step + 1} of {steps.length}
          <ChevronDown size={15} aria-hidden />
          <select
            aria-label="Go to listing step"
            value={step}
            disabled={busy || mediaBusy}
            onChange={(event) => jumpTo(Number(event.target.value))}
          >
            {steps.map((name, index) => (
              <option value={index} key={name}>
                {index + 1}. {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="bk-progress" aria-hidden="true">
        {steps.map((s, i) => (
          <i key={s} data-filled={i <= step} />
        ))}
      </div>
      <PageTitle title={steps[step]} />
      <aside className="bk-editor-steps" aria-label="Listing progress">
        <h2>Listing progress</h2>
        <ol>
          {steps.map((name, index) => (
            <li key={name} aria-current={index === step ? 'step' : undefined}>
              <button
                type="button"
                disabled={busy || mediaBusy}
                onClick={() => jumpTo(index)}
              >
                <span aria-hidden>{index + 1}</span>
                {name}
              </button>
            </li>
          ))}
        </ol>
      </aside>
      <form className="bk-form bk-listing-form" ref={form} onSubmit={submit}>
        <fieldset key={step} className="bk-fields" disabled={busy || mediaBusy}>
          {step === 0 && (
            <>
              {textField('title', 'Property title', 'text', {
                required: true,
                maxLength: 160,
                placeholder: 'e.g. Palm Court',
              })}
              <div className="bk-double">
                {selectField('listingType', 'Listing', ['sale', 'rent'], '')}
                {selectField(
                  'propertyType',
                  'Property type',
                  [
                    'apartment',
                    'villa',
                    'independent-house',
                    'office',
                    'shop',
                    'land',
                    'other',
                  ],
                  '',
                )}
              </div>
              <AvailabilityFields
                listingType={draft.listingType || 'sale'}
                status={draft.availabilityStatus || 'available'}
                endDate={draft.leaseEndDate ?? null}
                onStatus={(status) => set('availabilityStatus', status)}
                onDate={(date) => set('leaseEndDate', date)}
              />
              {closed && (
                <p className="bk-hint">
                  To switch between sale and rent, first select Available or
                  Reserved.
                </p>
              )}
              {saved &&
                (saved.publicationStatus === 'published' ||
                  saved.leaseEndDate) &&
                draft.availabilityStatus !== saved.availabilityStatus && (
                  <p className="bk-hint">
                    {saved.publicationStatus === 'published' &&
                      'Saving updates the public listing to “' +
                        label(draft.availabilityStatus) +
                        '”. '}
                    {saved.leaseEndDate &&
                      'Saving clears the previous lease end date.'}
                  </p>
                )}
              {textField('configuration', 'Configuration', 'text', {
                placeholder: 'e.g. 2 BHK',
                maxLength: 50,
              })}
              {textField('shortDescription', 'Short description', 'textarea', {
                maxLength: 320,
              })}
              <details className="bk-accordion">
                <summary>
                  Project and developer <ChevronDown size={15} />
                </summary>
                <div className="bk-fields">
                  {collectionField('projectId', 'Saved project', projects)}
                  {!draft.projectId && textField('projectName', 'Project name')}
                  {collectionField(
                    'developerId',
                    'Saved developer',
                    developers,
                  )}
                  {!draft.developerId &&
                    textField('developerName', 'Developer name')}
                  {textField(
                    'developerDescription',
                    'About the developer',
                    'textarea',
                    { maxLength: 4000 },
                  )}
                </div>
              </details>
              {textField('description', 'Full description', 'textarea')}
            </>
          )}
          {step === 1 && (
            <>
              {textField('carpetArea', 'Carpet area (sq ft)', 'number')}
              <div className="bk-double">
                {textField('bedrooms', 'Bedrooms', 'number', { step: 1 })}
                {textField('bathrooms', 'Bathrooms', 'number', { step: 1 })}
              </div>
              <div className="bk-double">
                {textField('floorNumber', 'Floor number', 'number', {
                  min: -20,
                  step: 1,
                })}
                {textField('totalFloors', 'Total floors', 'number', {
                  step: 1,
                })}
              </div>
              {selectField(
                'constructionStatus',
                'Construction',
                constructionOptions,
                'Use project details',
              )}
              {textField('possessionDate', 'Expected possession', 'date')}
              <details className="bk-accordion">
                <summary>
                  Additional specifications <ChevronDown size={15} />
                </summary>
                <div className="bk-fields">
                  <div className="bk-double">
                    {textField(
                      'builtUpArea',
                      'Built-up area (sq ft)',
                      'number',
                    )}
                    {textField(
                      'superBuiltUpArea',
                      'Super built-up (sq ft)',
                      'number',
                    )}
                  </div>
                  <div className="bk-double">
                    {textField('balconies', 'Balconies', 'number', { step: 1 })}
                    {textField('propertyAge', 'Age (years)', 'number')}
                  </div>
                  {textField('parking', 'Parking')}
                  {textField('facing', 'Facing direction')}
                  {selectField('furnishingStatus', 'Furnishing', [
                    'unfurnished',
                    'semi-furnished',
                    'furnished',
                  ])}
                </div>
              </details>
            </>
          )}
          {step === 2 && (
            <>
              {selectField(
                'priceDisplayType',
                'Display price',
                ['amount', 'starting-from', 'fixed', 'on-request'],
                '',
              )}
              {textField(
                'price',
                draft.listingType === 'rent'
                  ? 'Monthly rent (₹)'
                  : 'Property price (₹)',
                'number',
              )}
              {draft.price != null && (
                <p className="bk-hint">
                  {money(draft.price)}
                  {draft.carpetArea
                    ? ' · ' +
                      money(Math.round(draft.price / draft.carpetArea)) +
                      ' per sq ft'
                    : ''}
                </p>
              )}
              {pricing.listingType === 'sale' &&
                pricing.priceDisplayType !== 'on-request' && (
                  <div className="bk-field">
                    <label htmlFor="interest-rate">
                      Annual interest rate (%)
                    </label>
                    <input
                      id="interest-rate"
                      type="number"
                      inputMode="decimal"
                      min={0.01}
                      max={100}
                      step={0.01}
                      required
                      defaultValue={loanTermsFor(pricing).annualInterestPercent}
                      aria-describedby="interest-help"
                      onChange={({ currentTarget }) => {
                        if (currentTarget.validity.valid)
                          set(
                            'annualInterestPercent',
                            currentTarget.valueAsNumber,
                          )
                      }}
                    />
                    <span id="interest-help" className="bk-hint font-normal">
                      Applies to this listing and its share cards.
                    </span>
                  </div>
                )}
              <div className="bk-rate-sample">
                <span>On your share card</span>
                <strong>{cardRateLabel(pricing)}</strong>
                {emiEstimate(pricing) && (
                  <small>{loanTermsLabel(loanTermsFor(pricing))}</small>
                )}
              </div>
              <label className="bk-check">
                <input
                  type="checkbox"
                  checked={!!draft.negotiable}
                  onChange={(e) => set('negotiable', e.target.checked)}
                />
                Price is negotiable
              </label>
              <details className="bk-accordion">
                <summary>
                  Other charges <ChevronDown size={15} />
                </summary>
                <div className="bk-fields">
                  {textField(
                    'maintenanceCharges',
                    'Maintenance charges (₹)',
                    'number',
                  )}
                  {textField('parkingCharges', 'Parking charges (₹)', 'number')}
                  {textField(
                    'additionalCharges',
                    'Additional charges (₹)',
                    'number',
                  )}
                </div>
              </details>
            </>
          )}
          {step === 3 && (
            <>
              {textField('locality', 'Locality')}
              {textField('city', 'City')}
              {textField('address', 'Street address', 'textarea', {
                maxLength: 600,
              })}
              <div className="bk-double">
                {textField('state', 'State')}
                {textField('postalCode', 'Postal code', 'text', {
                  maxLength: 16,
                })}
              </div>
              <details className="bk-accordion">
                <summary>
                  Map and landmarks <ChevronDown size={15} />
                </summary>
                <div className="bk-fields">
                  {textField('mapsUrl', 'Google Maps link', 'url')}
                  {textField('landmarks', 'Nearby landmarks', 'textarea', {
                    maxLength: 1200,
                  })}
                  <PropertyLocation
                    onLocate={(latitude, longitude) => {
                      set('latitude', latitude)
                      set('longitude', longitude)
                    }}
                  />
                  <div className="bk-double">
                    {textField('latitude', 'Latitude', 'number', {
                      min: -90,
                      max: 90,
                    })}
                    {textField('longitude', 'Longitude', 'number', {
                      min: -180,
                      max: 180,
                    })}
                  </div>
                </div>
              </details>
              {selectField(
                'reraStatus',
                'RERA registration',
                reraOptions,
                'Use project details',
              )}
              {(draft.reraStatus === 'registered' || draft.reraNumber) && (
                <>
                  {textField('reraNumber', 'RERA number')}
                  {textField(
                    'reraVerificationUrl',
                    'Official registration link',
                    'url',
                  )}
                </>
              )}
            </>
          )}
          {step === 4 && (
            <>
              {saved && (
                <MediaPanel
                  property={saved}
                  onChanged={mediaRefresh}
                  onBusy={setMediaBusy}
                />
              )}
              <div className="bk-form-section">
                <h2>
                  Amenities{' '}
                  <small className="bk-amenity-count">
                    {selectedAmenities.length} / 40
                  </small>
                </h2>
                <div className="bk-chips">
                  {Array.from(
                    new Set([...amenityOptions, ...selectedAmenities]),
                  ).map((a) => (
                    <button
                      type="button"
                      key={a}
                      aria-pressed={selectedAmenities.includes(a)}
                      disabled={
                        !selectedAmenities.includes(a) &&
                        selectedAmenities.length >= 40
                      }
                      onClick={() => toggle(a)}
                    >
                      {selectedAmenities.includes(a) && <Check size={12} />} {a}
                    </button>
                  ))}
                </div>
                <label className="bk-field">
                  Custom amenity
                  <span className="bk-inline">
                    <input
                      value={custom}
                      maxLength={80}
                      onChange={(e) => setCustom(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                          e.preventDefault()
                          addAmenity()
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="bk-round"
                      aria-label="Add amenity"
                      disabled={
                        !custom.trim() || selectedAmenities.length >= 40
                      }
                      onClick={addAmenity}
                    >
                      <Plus size={17} />
                    </button>
                  </span>
                </label>
              </div>
              {textField('videoUrl', 'Video link', 'url')}
            </>
          )}
          {step === 5 && saved && (
            <>
              {missing.length > 0 && (
                <section className="bk-publish-check">
                  <strong>Before you publish</strong>
                  {missing.map((item) => (
                    <button
                      type="button"
                      key={item.step}
                      onClick={() => goStep(item.step)}
                    >
                      {item.label} <ArrowRight size={16} aria-hidden />
                    </button>
                  ))}
                </section>
              )}
              <CardStylePicker
                value={draft.cardTheme || saved.cardTheme}
                saving={busy && saved.cardTheme !== draft.cardTheme}
                onChange={(cardTheme) => {
                  if (cardTheme === draft.cardTheme) return
                  setDraft((old) => ({ ...old, cardTheme }))
                  void perform('theme', { cardTheme })
                }}
              />
              <ReviewCard
                property={saved}
                theme={draft.cardTheme || saved.cardTheme}
              />
              <details className="bk-accordion" open>
                <summary>
                  Property preview <ChevronDown size={15} />
                </summary>
                <div className="bk-review">
                  <strong>{saved.title}</strong>
                  <p>{locationLabel(saved) || 'No location added'}</p>
                  <b>{listingPrice(saved)}</b>
                  <p>
                    {[
                      saved.configuration,
                      saved.carpetArea ? saved.carpetArea + ' sq ft' : '',
                      label(saved.constructionStatus),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {saved.shortDescription && <p>{saved.shortDescription}</p>}
                  {saved.publicationStatus === 'published' && (
                    <Link href={'/p/' + saved.slug} className="bk-text-link">
                      Open property page <ExternalLink size={14} />
                    </Link>
                  )}
                </div>
              </details>
              <button
                type="button"
                className="bk-text-link"
                onClick={() => goStep(0)}
              >
                Edit property details
              </button>
            </>
          )}
        </fieldset>
        <Feedback error={error} notice={notice} />
        <div className="bk-editor-nav">
          {step > 0 && (
            <button
              type="button"
              className="bk-secondary"
              disabled={busy || mediaBusy}
              onClick={() => goStep(step - 1)}
            >
              <ArrowLeft size={16} /> Back
            </button>
          )}
          <button
            className="bk-primary"
            disabled={busy || mediaBusy || (step === 5 && missing.length > 0)}
            type="submit"
          >
            {busy
              ? 'Saving…'
              : step === 5
                ? saved?.publicationStatus === 'published'
                  ? 'Save & share'
                  : 'Publish property'
                : 'Continue'}
            {step === 5 ? <Share2 size={16} /> : <ActionArrow />}
          </button>
        </div>
      </form>
      {share && saved && (
        <ListingActions
          property={saved}
          start="share"
          onClose={() => setShare(false)}
          onChanged={(p) => {
            if (p) {
              setSaved(p)
              setDraft(p)
            }
          }}
        />
      )}
    </>
  )
}

function upload(
  propertyId: string,
  file: File,
  kind: MediaKind,
  onProgress: (n: number) => void,
) {
  return new Promise<Media>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const form = new FormData()
    form.set('file', file)
    form.set('propertyId', propertyId)
    form.set('kind', kind)
    xhr.open('POST', '/api/uploads')
    xhr.responseType = 'json'
    xhr.timeout = 90000
    xhr.ontimeout = () =>
      reject(
        new Error('Upload timed out. Check the file list before retrying.'),
      )
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((100 * e.loaded) / e.total))
    }
    xhr.onerror = () => reject(new Error('Upload interrupted. Try again.'))
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve(xhr.response.data)
        : reject(
            new Error(
              xhr.response?.error || 'Upload failed. Please try again.',
            ),
          )
    xhr.send(form)
  })
}
function MediaPanel({
  property,
  onChanged,
  onBusy,
}: {
  property: Property
  onChanged: () => Promise<void>
  onBusy: (v: boolean) => void
}) {
  const [progress, setProgress] = useState(''),
    [error, setError] = useState(''),
    [working, setWorking] = useState(false),
    [dragging, setDragging] = useState(false),
    [percent, setPercent] = useState(0)
  const lock = useRef(false)
  async function work(operation: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setWorking(true)
    onBusy(true)
    setError('')
    try {
      await operation()
    } catch (err) {
      setError(message(err))
    } finally {
      try {
        await onChanged()
      } catch (err) {
        setError(message(err))
      }
      setWorking(false)
      lock.current = false
      setProgress('')
      setPercent(0)
      onBusy(false)
    }
  }
  function add(files: File[], kind: MediaKind) {
    if (!files.length) return
    void work(async () => {
      for (const [index, f] of files.entries()) {
        const position =
          files.length > 1 ? index + 1 + ' of ' + files.length + ' · ' : ''
        setProgress(position + 'Preparing ' + f.name)
        const file = kind === 'image' ? await preparePhoto(f) : f
        if (file.size > 4 * 1024 * 1024)
          throw new Error(f.name + ' exceeds the 4 MB upload limit.')
        setProgress(position + 'Uploading ' + f.name)
        await upload(property.id, file, kind, (n) => {
          setPercent(Math.round((index * 100 + n) / files.length))
          if (n === 100) setProgress(position + 'Saving ' + f.name)
        })
      }
    })
  }
  function reorder(id: string, dir: number) {
    const order = property.media.map((m) => m.id),
      i = order.indexOf(id),
      j = i + dir
    if (i < 0 || j < 0 || j >= order.length) return
    ;[order[i], order[j]] = [order[j], order[i]]
    void work(async () => {
      await request('/api/properties/' + property.id, 'PATCH', {
        mediaOrder: order,
      })
    })
  }
  const media = property.media
  const protectedPhoto =
    property.publicationStatus === 'published' && property.images.length === 1
  return (
    <div className="bk-media">
      <label
        className="bk-drop"
        data-dragging={dragging}
        onDragOver={(e) => {
          e.preventDefault()
          if (!working) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          if (!working) add(Array.from(e.dataTransfer.files), 'image')
        }}
      >
        <ImagePlus size={23} />
        <strong>{dragging ? 'Drop photos here' : 'Add property photos'}</strong>
        <span>JPEG, PNG or WebP · Large photos resize automatically</span>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          disabled={working}
          aria-label="Upload property photos"
          onChange={(e) => {
            add(Array.from(e.target.files || []), 'image')
            e.target.value = ''
          }}
        />
      </label>
      {progress && (
        <div role="status" className="bk-transfer">
          <span>{progress}</span>
          <b>{percent}%</b>
          <progress value={percent} max={100} aria-label="Upload progress" />
        </div>
      )}
      <Feedback error={error} />
      {protectedPhoto && (
        <p className="bk-hint">
          Add a second photo before removing your published cover.
        </p>
      )}
      {media.map((m, i) => (
        <div className="bk-media-row" data-cover={m.isCover} key={m.id}>
          {m.kind === 'image' ||
          (m.kind === 'floor-plan' &&
            !m.name.toLowerCase().endsWith('.pdf')) ? (
            <Image
              unoptimized={!m.url.startsWith('/homes/')}
              width={56}
              height={56}
              alt={m.alt || 'Uploaded image'}
              src={m.url}
            />
          ) : (
            <FileText size={24} />
          )}
          <div>
            <b>{m.name || label(m.kind)}</b>
            {m.kind === 'image' &&
              (m.isCover ? (
                <span className="bk-hint">Cover photo</span>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    work(async () => {
                      await request('/api/properties/' + property.id, 'PATCH', {
                        coverMediaId: m.id,
                      })
                    })
                  }
                >
                  Set as cover
                </button>
              ))}
          </div>
          <div className="bk-media-tools">
            <button
              type="button"
              aria-label={'Move up ' + m.name}
              disabled={i === 0}
              onClick={() => reorder(m.id, -1)}
            >
              <MoveUp size={14} />
            </button>
            <button
              type="button"
              aria-label={'Move down ' + m.name}
              disabled={i === media.length - 1}
              onClick={() => reorder(m.id, 1)}
            >
              <MoveDown size={14} />
            </button>
            <button
              type="button"
              disabled={m.kind === 'image' && protectedPhoto}
              aria-label={'Delete ' + m.name}
              onClick={() => {
                if (window.confirm('Remove this file from the property?'))
                  void work(async () => {
                    await request('/api/media/' + m.id, 'DELETE')
                  })
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
      <div className="bk-two-actions">
        {(
          [
            [
              'floor-plan',
              'Floor plan',
              'image/jpeg,image/png,image/webp,application/pdf',
            ],
            ['brochure', 'Brochure', 'application/pdf'],
          ] as const
        ).map(([kind, name, accept]) => (
          <label key={kind} className="bk-upload-small">
            <Plus size={15} />
            {name}
            <input
              aria-label={'Upload ' + name.toLowerCase()}
              type="file"
              accept={accept}
              disabled={working}
              onChange={(e) => {
                add(Array.from(e.target.files || []), kind)
                e.target.value = ''
              }}
            />
          </label>
        ))}
      </div>
      <p className="bk-hint">
        Uploaded files appear on the property page when you publish.
      </p>
    </div>
  )
}
