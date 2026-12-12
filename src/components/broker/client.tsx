'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import {
  ArrowLeft,
  ChevronRight,
  CircleCheck,
  CircleAlert,
  RotateCw,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export async function request<T>(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok)
    throw new Error(
      json.error || 'Unable to complete this request. Please try again.',
    )
  return json.data as T
}

// Start the authenticated request when the user navigates, in parallel with
// Next's route transition. The workspace owns the requests, never a global
// cache. Each screen takes its pending response once.
function createWorkspaceReads() {
  const pending = new Map<string, Promise<unknown>>()
  function start(path: string) {
    const response = request(path)
    pending.set(path, response)
    return response
  }
  function forget(path: string, response: Promise<unknown>) {
    if (pending.get(path) === response) pending.delete(path)
  }
  function preload(path: string) {
    if (pending.has(path)) return
    const response = start(path)
    // A fast response can arrive before the route mounts. Release it if
    // the navigation was interrupted and the destination never reads it.
    response.then(
      () => window.setTimeout(() => forget(path, response), 5000),
      () => forget(path, response),
    )
  }
  function read<T>(path: string) {
    const response = pending.get(path) ?? start(path)
    return response.finally(() => forget(path, response)) as Promise<T>
  }
  return { preload, read }
}

const WorkspaceReads = createContext<ReturnType<
  typeof createWorkspaceReads
> | null>(null)
export function WorkspaceRequests({ children }: { children: ReactNode }) {
  const [reads] = useState(createWorkspaceReads)
  return (
    <WorkspaceReads.Provider value={reads}>{children}</WorkspaceReads.Provider>
  )
}

export function useWorkspaceRead() {
  return useContext(WorkspaceReads)?.read ?? request
}

export function WorkspaceLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, 'href' | 'onNavigate'> & {
  href: string
}) {
  const reads = useContext(WorkspaceReads)
  const current = usePathname()
  function beginNavigation() {
    const path = href.split('?')[0]
    if (!reads || current === path) return
    if (path === '/dashboard') reads.preload('/api/overview')
    if (
      /^\/dashboard\/(properties|enquiries|site-visits|projects|developers|settings)$/.test(
        path,
      )
    ) {
      reads.preload(path.replace('/dashboard/', '/api/'))
    }
    const editor = path.match(/^\/dashboard\/properties\/([\w-]+)\/edit$/)
    if (editor) reads.preload('/api/properties/' + editor[1])
    if (editor || path === '/dashboard/properties/new') {
      reads.preload('/api/projects')
      reads.preload('/api/developers')
    }
  }
  return <Link href={href} onNavigate={beginNavigation} {...props} />
}

export function useData<T>(path: string | null) {
  const read = useWorkspaceRead()
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => {
    setError('')
    setRevision((v) => v + 1)
  }, [])
  useEffect(() => {
    if (!path) return
    let live = true
    const response = revision ? request<T>(path) : read<T>(path)
    response
      .then((result) => {
        if (live) {
          setError('')
          setData(result)
        }
      })
      .catch((err) => {
        if (live) setError(err.message)
      })
    return () => {
      live = false
    }
  }, [path, revision, read])
  return { data, error, refresh, setData }
}

export const message = (error: unknown) =>
  error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.'
export const label = (value?: string | null) =>
  value ? value.replace(/[-_]/g, ' ').replace(/^./, (s) => s.toUpperCase()) : ''
export const when = (value: string) =>
  new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value))
export function money(value?: number | null) {
  if (value == null) return 'Price on request'
  const format = (n: number) =>
    new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)
  return value >= 10000000
    ? '₹' + format(value / 10000000) + ' Cr'
    : value >= 100000
      ? '₹' + format(value / 100000) + ' lakh'
      : '₹' + format(value)
}
export const themes = [
  { value: 'signature', name: 'Signature black', label: 'Signature' },
  { value: 'editorial', name: 'Editorial grey', label: 'Editorial' },
  { value: 'classic', name: 'Classic white', label: 'Classic' },
] as const
export const constructionOptions = [
  'ready-to-move',
  'under-construction',
  'upcoming',
]
export const reraOptions = [
  'registered',
  'not-registered',
  'exempt',
  'not-applicable',
  'unverified',
]

export function Feedback({
  error,
  notice,
  retry,
}: {
  error?: string
  notice?: string
  retry?: () => void
}) {
  if (error)
    return (
      <p className="bk-error" role="alert">
        <CircleAlert size={18} aria-hidden />
        <span>{error}</span>
        {retry && (
          <button type="button" onClick={retry}>
            <RotateCw size={15} aria-hidden /> Retry
          </button>
        )}
      </p>
    )
  return notice ? (
    <p className="bk-notice" role="status">
      <CircleCheck size={18} aria-hidden />
      <span>{notice}</span>
    </p>
  ) : null
}
export function Loading() {
  return (
    <div aria-label="Loading" className="bk-loading" role="status">
      <i />
      <i />
      <i />
    </div>
  )
}
export function PageTitle({
  title,
  children,
  back,
}: {
  title: string
  children?: ReactNode
  back?: string
}) {
  return (
    <div className="bk-page-title">
      {back && (
        <WorkspaceLink href={back} className="bk-back">
          <ArrowLeft size={16} /> Back
        </WorkspaceLink>
      )}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}
export function Sheet({
  title,
  onClose,
  children,
  busy = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const trigger = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = overflow
      trigger?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="bk-sheet"
      data-lenis-prevent=""
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(e) => {
        if (!busy && e.target === ref.current) {
          const r = ref.current!.getBoundingClientRect()
          if (
            e.clientY < r.top ||
            e.clientY > r.bottom ||
            e.clientX < r.left ||
            e.clientX > r.right
          )
            onClose()
        }
      }}
    >
      <div className="bk-sheet-head">
        <h2>{title}</h2>
        <button
          className="bk-round"
          type="button"
          aria-label="Close"
          disabled={busy}
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function MenuLink({
  href,
  icon,
  children,
  detail,
}: {
  href: string
  icon: ReactNode
  children: ReactNode
  detail?: string
}) {
  return (
    <WorkspaceLink className="bk-menu-link" href={href}>
      {icon}
      <span>
        {children}
        {detail && <small aria-hidden>{detail}</small>}
      </span>
      <ChevronRight size={17} />
    </WorkspaceLink>
  )
}
