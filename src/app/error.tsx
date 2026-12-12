'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useTransition } from 'react'
import { RefreshCw } from 'lucide-react'

export default function PageError({ retry }: { retry: () => void }) {
  const [pending, start] = useTransition()
  return (
    <main className="page-recovery">
      <Image src="/brand/logo.png" width={62} height={55} alt="Property Pe" />
      <h1>We couldn’t load this page.</h1>
      <p>Check your connection and try again.</p>
      <button
        className="primary"
        disabled={pending}
        onClick={() => start(retry)}
      >
        <RefreshCw size={17} /> {pending ? 'Trying again…' : 'Try again'}
      </button>
      <Link href="/">Browse properties</Link>
    </main>
  )
}
