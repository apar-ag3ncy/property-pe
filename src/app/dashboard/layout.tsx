import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { getSession } from '@/lib/server/data'
import WorkspaceShell from '@/components/broker/WorkspaceShell'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Agent workspace',
  robots: { index: false, follow: false },
}
export default async function DashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const initials = session.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase()
  return <WorkspaceShell initials={initials}>{children}</WorkspaceShell>
}
