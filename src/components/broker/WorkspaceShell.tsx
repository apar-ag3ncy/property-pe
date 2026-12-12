'use client'
import { WorkspaceLink as Link, WorkspaceRequests } from './client'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useLinkStatus } from 'next/link'
import {
  Grid2X2,
  LayoutDashboard,
  Mail,
  Menu,
  ExternalLink,
  CalendarDays,
  Building2,
  Users,
  Settings2,
  UserRound,
} from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import './broker.css'
import './workspace-loading.css'

const tabs = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/properties', label: 'Listings', icon: Grid2X2 },
  { href: '/dashboard/enquiries', label: 'Inbox', icon: Mail },
  { href: '/dashboard/more', label: 'More', icon: Menu },
]
const workspaceLinks = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/properties', label: 'Properties', icon: Grid2X2 },
  { href: '/dashboard/enquiries', label: 'Enquiries', icon: Mail },
  { href: '/dashboard/site-visits', label: 'Site visits', icon: CalendarDays },
  { href: '/dashboard/projects', label: 'Projects', icon: Building2 },
  { href: '/dashboard/developers', label: 'Developers', icon: Users },
  { href: '/dashboard/settings', label: 'Agency profile', icon: Settings2 },
  { href: '/dashboard/more', label: 'Account', icon: UserRound },
]
function NavLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus()
  return (
    <span className="bk-nav-label" aria-busy={pending}>
      {label}
    </span>
  )
}

export default function WorkspaceShell({
  children,
  initials,
}: {
  children: ReactNode
  initials: string
}) {
  const path = usePathname()
  const current = path.startsWith('/dashboard/properties')
    ? 1
    : /enquiries|site-visits/.test(path)
      ? 2
      : path === '/dashboard'
        ? 0
        : 3
  const editing = /\/properties\/(new|[^/]+\/edit)$/.test(path)
  const view = editing ? 'editor' : path.split('/')[2] || 'overview'
  const desktopIndex = workspaceLinks.findIndex(
    ({ href }) => href === (editing ? '/dashboard/properties' : path),
  )
  return (
    <WorkspaceRequests>
      <div className="bk-root bk-workspace">
        <header className="bk-header">
          <Link href="/dashboard" aria-label="Agent overview">
            <Image
              width={680}
              height={599}
              sizes="55px"
              loading="eager"
              src="/brand/logo.png"
              className="bk-logo"
              alt="Property Pe"
            />
          </Link>
          <span className="bk-workspace-label">Agent workspace</span>
          <Link href="/" className="bk-public-link">
            View site <ExternalLink size={15} aria-hidden />
          </Link>
          <Link
            className="bk-account"
            href="/dashboard/more"
            aria-label="Workspace settings"
            aria-current={path === '/dashboard/more' ? 'page' : undefined}
          >
            {initials || <UserRound size={18} aria-hidden />}
          </Link>
        </header>
        <nav
          className="bk-desktop-nav"
          aria-label="Workspace sections"
          style={{ '--selected': desktopIndex } as CSSProperties}
        >
          {workspaceLinks.map(({ href, label, icon: Icon }, i) => (
            <Link
              key={href}
              href={href}
              title={label}
              aria-current={path === href ? 'page' : undefined}
              data-selected={i === desktopIndex}
            >
              <Icon size={19} aria-hidden />
              <NavLabel label={label} />
            </Link>
          ))}
        </nav>
        <main
          className={'bk-main' + (editing ? ' bk-edit-main' : '')}
          data-view={view}
        >
          {children}
        </main>
        {!editing && (
          <nav
            className="bk-tabs"
            aria-label="Agent navigation"
            style={{ '--selected': current } as CSSProperties}
          >
            {tabs.map(({ href, label, icon: Icon }, i) => (
              <Link
                key={href}
                href={href}
                aria-current={current === i ? 'page' : undefined}
              >
                <Icon
                  size={21}
                  aria-hidden
                  strokeWidth={current === i ? 2.3 : 1.7}
                />
                <NavLabel label={label} />
              </Link>
            ))}
          </nav>
        )}
      </div>
    </WorkspaceRequests>
  )
}
