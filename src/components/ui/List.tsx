import { Children, cloneElement, isValidElement } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * The one list in the app: a single rounded container with rows inside it.
 * A row is never a card — no border, no radius, no shadow — and the hairline
 * divider is inset from the leading text edge and dropped on the last row.
 */
export function ListGroup({
  header,
  footer,
  inset = true,
  label,
  className,
  children,
}: {
  header?: ReactNode
  footer?: ReactNode
  inset?: boolean
  label?: string
  className?: string
  children: ReactNode
}) {
  const rows = Children.toArray(children)
  return (
    <div className={cn('min-w-0', className)}>
      {header ? <p className="list-group-header footnote">{header}</p> : null}
      <div
        className="list-group"
        data-inset={inset ? 'true' : 'false'}
        role={label ? 'group' : undefined}
        aria-label={label}
      >
        {rows.map((child, index) =>
          isValidElement<ListRowProps>(child)
            ? cloneElement(child, { last: child.props.last ?? index === rows.length - 1 })
            : child,
        )}
      </div>
      {footer ? <p className="list-group-footer footnote">{footer}</p> : null}
    </div>
  )
}

export interface ListRowProps {
  title: ReactNode
  detail?: ReactNode
  value?: ReactNode
  icon?: ReactNode
  chevron?: boolean
  href?: string
  onClick?: () => void
  selected?: boolean
  /** Marks one row as the current step in a sequence, e.g. the active week. */
  step?: boolean
  destructive?: boolean
  disabled?: boolean
  trailing?: ReactNode
  last?: boolean
  className?: string
}

export function ListRow({
  title,
  detail,
  value,
  icon,
  chevron = false,
  href,
  onClick,
  selected = false,
  step = false,
  destructive = false,
  disabled = false,
  trailing,
  last = false,
  className,
}: ListRowProps) {
  const inner = (
    <>
      {icon ? (
        <span className="list-row-icon" aria-hidden>
          {icon}
        </span>
      ) : null}
      <span className="list-row-text">
        <span className="list-row-title headline">{title}</span>
        {detail ? <span className="list-row-detail subhead">{detail}</span> : null}
      </span>
      {value !== undefined && value !== null ? <span className="list-row-value num">{value}</span> : null}
      {trailing}
      {chevron ? <ChevronRight className="list-row-chevron" size={18} aria-hidden /> : null}
      {last ? null : (
        <span
          className="list-row-divider"
          data-divider
          aria-hidden
          style={{ '--row-inset': icon ? '56px' : '16px' } as CSSProperties}
        />
      )}
    </>
  )

  const shared = {
    className: cn('list-row', className),
    'data-row-size': detail ? 'two-line' : 'one-line',
    'data-destructive': destructive ? 'true' : undefined,
    'aria-current': selected ? ('page' as const) : step ? ('step' as const) : undefined,
  }

  if (href) {
    return (
      <a {...shared} href={href} aria-disabled={disabled || undefined}>
        {inner}
      </a>
    )
  }

  if (onClick) {
    return (
      <button {...shared} type="button" onClick={onClick} disabled={disabled}>
        {inner}
      </button>
    )
  }

  return (
    <div {...shared} aria-disabled={disabled || undefined}>
      {inner}
    </div>
  )
}
