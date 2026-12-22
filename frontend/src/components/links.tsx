import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'

interface RecordLinkProps {
  to: 'organizations' | 'contacts' | 'deals'
  id: number
  children: ReactNode
  className?: string
}

/** A link to a record's page, which can then link back to this view. */
export function RecordLink({ to, id, children, className = 'font-medium' }: RecordLinkProps) {
  const { pathname, search } = useLocation()
  return (
    <Link
      to={`/${to}/${id}`}
      state={{ from: pathname + search }}
      draggable={false}
      className={`break-words underline-offset-3 hover:underline ${className}`}
    >
      {children}
    </Link>
  )
}

/** Back to the table a record was opened from, as it was. */
export function BackLink({ to }: { to: 'organizations' | 'contacts' | 'deals' }) {
  const from: string | undefined = useLocation().state?.from
  const list = `/${to}`
  return (
    <Link to={from?.split('?')[0] === list ? from : list} className="inline-flex items-center gap-1.5 font-medium text-muted hover:text-ink">
      <ArrowLeft size={16} aria-hidden />
      All {to}
    </Link>
  )
}

/** A name and value in a record's details. */
export function Detail({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{name}</dt>
      <dd className="break-words whitespace-pre-line">{children ?? <span className="text-muted">Not set</span>}</dd>
    </div>
  )
}
