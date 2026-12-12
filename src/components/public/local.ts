'use client'
import { useSyncExternalStore } from 'react'
const empty = '[]'
function subscribe(notify: () => void) {
  window.addEventListener('storage', notify)
  window.addEventListener('pp:library', notify)
  return () => {
    window.removeEventListener('storage', notify)
    window.removeEventListener('pp:library', notify)
  }
}
function read(key: string) {
  try {
    return localStorage.getItem(key) || empty
  } catch {
    return empty
  }
}
function write(key: string, data: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    window.dispatchEvent(new Event('pp:library'))
    return true
  } catch {
    return false
  }
}
function parse(value: string): unknown[] {
  try {
    const arr = JSON.parse(value)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}
export function useSaved() {
  const value = useSyncExternalStore(
    subscribe,
    () => read('property-pe:saved'),
    () => empty,
  )
  return parse(value).filter((v): v is string => typeof v === 'string')
}
export function setSaved(id: string, save: boolean) {
  const list = parse(read('property-pe:saved')).filter(
    (v) => typeof v === 'string',
  )
  return write(
    'property-pe:saved',
    save ? [...new Set([id, ...list])] : list.filter((v) => v !== id),
  )
}
export type Receipt = {
  slug: string
  title: string
  date: string
  time: string
  id: string
}
export function rememberVisit(r: Receipt) {
  return write(
    'property-pe:visits',
    [r, ...parse(read('property-pe:visits'))].slice(0, 80),
  )
}
export function useVisits() {
  return parse(
    useSyncExternalStore(
      subscribe,
      () => read('property-pe:visits'),
      () => empty,
    ),
  ).filter(
    (r): r is Receipt =>
      !!r &&
      typeof r === 'object' &&
      ['id', 'slug', 'title', 'date', 'time'].every(
        (k) => typeof (r as Record<string, unknown>)[k] === 'string',
      ),
  )
}
export function track(
  propertyId: string,
  eventType: 'view' | 'share' | 'call' | 'whatsapp',
) {
  void fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ propertyId, eventType, source: 'property-page' }),
    keepalive: true,
  }).catch(() => {})
}
