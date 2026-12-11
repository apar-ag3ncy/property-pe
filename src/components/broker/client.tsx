'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight, X } from 'lucide-react'
import Link from 'next/link'
import { useRef, type ReactNode } from 'react'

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

export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((v) => v + 1), [])
  useEffect(() => {
    let live = true
    request<T>(path)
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
  }, [path, revision])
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
  { value: 'signature', name: 'Signature black' },
  { value: 'editorial', name: 'Editorial grey' },
  { value: 'classic', name: 'Classic white' },
] as const

export function Feedback({
  error,
  notice,
}: {
  error?: string
  notice?: string
}) {
  if (error)
    return (
      <p className="bk-error" role="alert">
        {error}
      </p>
    )
  return notice ? (
    <p className="bk-notice" role="status">
      {notice}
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
        <Link href={back} className="bk-back">
          <ArrowLeft size={16} /> Back
        </Link>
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
}: {
  title: string
  onClose: () => void
  children: ReactNode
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
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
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
}: {
  href: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <Link className="bk-menu-link" href={href}>
      {icon}
      <span>{children}</span>
      <ChevronRight size={17} />
    </Link>
  )
}
