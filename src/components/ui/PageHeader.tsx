import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

/**
 * The large page title block. At rest it is the `.h1` statement; once the page
 * scrolls past the threshold the same title condenses to `.h1-bar` so it can
 * live in the navigation bar without a second copy of the page name.
 */
export function PageHeader({
  title,
  meta,
  actions,
  condensed = false,
  className,
}: {
  title: ReactNode
  meta?: ReactNode
  actions?: ReactNode
  condensed?: boolean
  className?: string
}) {
  return (
    <header
      className={cn('page-header', className)}
      data-page-header
      data-condensed={condensed ? 'true' : 'false'}
    >
      <div className="min-w-0">
        {condensed ? <h1 className="h1-bar">{title}</h1> : <h1 className="h1">{title}</h1>}
        {meta ? <p className="page-header-meta footnote">{meta}</p> : null}
      </div>
      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </header>
  )
}
