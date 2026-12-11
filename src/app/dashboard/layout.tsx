import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { getSession } from '@/lib/server/data'
import { isPublicPreview } from '@/lib/server/validation'
import WorkspaceShell from '@/components/broker/WorkspaceShell'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Broker workspace',
  robots: { index: false, follow: false },
}
export default async function DashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  if (isPublicPreview()) redirect('/')
  if (!(await getSession())) redirect('/login')
  return <WorkspaceShell>{children}</WorkspaceShell>
}
