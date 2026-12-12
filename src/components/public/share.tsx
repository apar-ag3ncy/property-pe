'use client'
import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { CardSharePanel } from '@/components/ui/image-share-actions'
import { Sheet } from '@/components/ui/sheet'
import type { HomeSummary } from '@/lib/presentation'
import { track } from './local'

export function ShareCard({
  property: p,
  siteUrl,
  iconOnly = false,
  preview = false,
}: {
  property: HomeSummary
  siteUrl: string
  iconOnly?: boolean
  preview?: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="card-share-buttons">
        <button
          type="button"
          aria-label="Share property card"
          aria-haspopup="dialog"
          className={iconOnly ? 'icon-button' : 'secondary'}
          onClick={() => {
            setOpen(true)
            if (!preview) track(p.id, 'share')
          }}
        >
          <Share2 size={19} />
          {!iconOnly && 'Share card'}
        </button>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="Share property card">
        {open && (
          <CardSharePanel
            property={p}
            siteUrl={siteUrl}
            onExplore={() => setOpen(false)}
          />
        )}
      </Sheet>
    </>
  )
}
