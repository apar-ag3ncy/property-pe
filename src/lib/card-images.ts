// Each open sheet owns one small set of images. Never reuse an image across
// listings, sessions or sheet openings, where publication status may change.
export function createCardImages() {
  const requests = new Map<string, Promise<Blob>>()
  const controllers = new Set<AbortController>()

  function load(url: string, priority: RequestPriority = 'high') {
    const existing = requests.get(url)
    if (existing) return existing
    const controller = new AbortController()
    controllers.add(controller)
    const timer = setTimeout(() => controller.abort(), 20000)
    const request = fetch(url, { signal: controller.signal, priority })
      .then(async (response) => {
        if (!response.ok) throw new Error('Image unavailable')
        const blob = await response.blob()
        if (!blob.size || blob.type !== 'image/jpeg')
          throw new Error('Invalid image')
        return blob
      })
      .catch((error) => {
        if (requests.get(url) === request) requests.delete(url)
        throw error
      })
      .finally(() => {
        clearTimeout(timer)
        controllers.delete(controller)
      })
    requests.set(url, request)
    return request
  }

  function clear() {
    requests.clear()
    for (const controller of controllers) controller.abort()
    controllers.clear()
  }

  return { load, clear }
}
