import Link from 'next/link'
import { House } from 'lucide-react'
import { ActionArrow } from '@/components/ui/action-arrow'
import { isPublicPreview } from '@/lib/server/validation'
import { BrandHeader, BottomTabs } from '@/components/public/chrome'
export default function Missing() {
  const preview = isPublicPreview()
  return (
    <>
      <BrandHeader preview={preview} />
      <main className="browse-body empty-list">
        <House size={32} aria-hidden />
        <h1>Page unavailable</h1>
        <p>
          This link may have changed or the agent may have taken the property
          offline.
        </p>
        <Link href="/" className="primary">
          Browse properties <ActionArrow />
        </Link>
      </main>
      <BottomTabs preview={preview} />
    </>
  )
}
