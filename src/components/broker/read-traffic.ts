import type { TrafficReport } from '@/lib/server/cloudflare'

export function isFresh(report: TrafficReport, now = Date.now()) {
  const age = now - Date.parse(report.asOf)
  return age >= 0 && age < 120000
}

// Only this read may retry. Never replay writes, HTTP errors or a request
// cancelled by switching periods or leaving the agent overview.
export async function readTraffic(
  period: TrafficReport['period'],
  signal: AbortSignal,
): Promise<TrafficReport> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController()
    const cancel = () => controller.abort()
    if (signal.aborted) throw signal.reason
    signal.addEventListener('abort', cancel, { once: true })
    const timer = setTimeout(cancel, 12000)
    try {
      const res = await fetch('/api/analytics?period=' + period, {
        cache: 'no-store',
        credentials: 'same-origin',
        signal: controller.signal,
      })
      const body = await res.json()
      if (!res.ok || body?.data?.period !== period)
        throw new Error(body?.error || 'Could not load property views.')
      return body.data
    } catch (err) {
      if (signal.aborted) throw err
      if (err instanceof SyntaxError)
        throw new Error('Could not load property views.')
      if (!(err instanceof TypeError || controller.signal.aborted)) throw err
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
    }
  }
  throw new Error('Connection interrupted. Check your internet and retry.')
}
