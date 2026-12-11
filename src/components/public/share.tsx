'use client'
import Image from 'next/image'
import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { ImageShareActions } from '@/components/ui/image-share-actions'
import { Sheet } from '@/components/ui/sheet'
import {
  propertyRatesPath,
  shareImagePath,
  type HomeSummary,
} from '@/lib/presentation'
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
  const ratesPath = propertyRatesPath(p.slug)
  const imageUrl = shareImagePath(p)
  return (
    <>
      <button
        aria-label="Share property card"
        className={iconOnly ? 'icon-button' : 'secondary'}
        onClick={() => {
          setOpen(true)
          if (!preview) track(p.id, 'share')
        }}
      >
        <Share2 size={19} />
        {!iconOnly && 'Share card'}
      </button>
      <Sheet open={open} onOpenChange={setOpen} title="Share property card">
        {open && (
          <>
            <a
              href={ratesPath}
              aria-label={'Explore Rates for ' + p.title}
              className="share-preview-link"
              onClick={() => setOpen(false)}
            >
              <Image
                unoptimized
                className="share-preview"
                src={imageUrl}
                width={1200}
                height={630}
                alt={'Property card for ' + p.title}
              />
            </a>
            <ImageShareActions
              key={imageUrl}
              imageUrl={imageUrl}
              ratesUrl={new URL(ratesPath, siteUrl).href}
              slug={p.slug}
            />
          </>
        )}
      </Sheet>
    </>
  )
}
