import './card-placeholder.css'

// The parent reserves the exact dimensions of the final JPEG.
export function CardPlaceholder({ ready }: { ready: boolean }) {
  return <span className="card-placeholder" aria-hidden data-ready={ready} />
}
