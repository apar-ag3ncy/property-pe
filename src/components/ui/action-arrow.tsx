import { ArrowRight, ArrowUpRight } from 'lucide-react'

// Both arrows share one clipped circle. The label and hit area stay still.
export function ActionArrow({ diagonal = false }: { diagonal?: boolean }) {
  const Icon = diagonal ? ArrowUpRight : ArrowRight
  return (
    <span className="action-arrow" data-diagonal={diagonal} aria-hidden="true">
      <Icon size={18} strokeWidth={2.2} />
      <Icon size={18} strokeWidth={2.2} />
    </span>
  )
}
