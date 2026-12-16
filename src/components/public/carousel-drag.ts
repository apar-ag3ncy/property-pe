// Touch and trackpad scrolling stay native. A mouse drag is claimed only once
// it is clearly horizontal so pressing a picture still opens its link.
export function enableMouseDrag(
  track: HTMLElement,
  step: () => number,
  select: (index: number) => void,
) {
  let start: PointerEvent | undefined
  let left = 0
  let dragging = false

  function down(event: PointerEvent) {
    if (
      event.pointerType !== 'mouse' ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      !(event.target instanceof Element) ||
      !event.target.closest(
        '.feature-image > a, .gallery-track > :is(a, button), .photo-lightbox',
      )
    )
      return
    start = event
    left = track.scrollLeft
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    window.addEventListener('blur', end)
  }

  function move(event: PointerEvent) {
    if (!start || event.pointerId !== start.pointerId) return
    const dx = start.clientX - event.clientX
    if (!dragging) {
      if (Math.abs(dx) < 6) return
      if (Math.abs(dx) < Math.abs(event.clientY - start.clientY)) {
        reset()
        return
      }
      // Capture on the track, not the link, so releasing after a drag
      // cannot open the property, its map or the full-screen viewer.
      track.setPointerCapture(event.pointerId)
      dragging = true
      track.dataset.dragging = ''
    }
    track.scrollLeft = left + dx
  }

  function reset() {
    start = undefined
    dragging = false
    delete track.dataset.dragging
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('pointercancel', end)
    window.removeEventListener('blur', end)
  }

  function end(event: Event) {
    if (event instanceof PointerEvent && event.pointerId !== start?.pointerId)
      return
    const distance = track.scrollLeft - left
    const stride = step()
    if (dragging && stride > 0) {
      const from = Math.round(left / stride)
      const delta = Math.abs(distance) > stride * 0.18 ? Math.sign(distance) : 0
      // Start the glide before restoring snap, or the browser can jump back
      // to the previous card for one frame at pointer release.
      select(Math.max(0, Math.min(track.children.length - 1, from + delta)))
    }
    reset()
  }

  function preventGhost(event: DragEvent) {
    if (start) event.preventDefault()
  }
  track.addEventListener('pointerdown', down)
  track.addEventListener('dragstart', preventGhost)
  return () => {
    reset()
    track.removeEventListener('pointerdown', down)
    track.removeEventListener('dragstart', preventGhost)
  }
}
