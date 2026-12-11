import Link from 'next/link'
import { isPublicPreview } from '@/lib/server/validation'
import { BrandHeader, BottomTabs } from '@/components/public/chrome'
export default function Missing() {
  const preview = isPublicPreview()
  return (
    <>
      <BrandHeader preview={preview} />
      <main className="browse-body empty-list">
        <h1>Property unavailable.</h1>
        <p>
          This link may have changed or the broker may have taken the property
          offline.
        </p>
        <Link href="/" className="primary">
          Browse properties
        </Link>
      </main>
      <BottomTabs preview={preview} />
    </>
  )
}
