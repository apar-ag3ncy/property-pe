import Link from 'next/link'
import { ArrowRight, House } from 'lucide-react'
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
          Browse properties <ArrowRight size={17} aria-hidden />
        </Link>
      </main>
      <BottomTabs preview={preview} />
    </>
  )
}
