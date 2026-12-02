import { useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { ChevronDown, Search, X } from 'lucide-react'
import { cn } from '../../lib/utils'

/* ---------------- search ---------------- */

/**
 * A 36px inset search field. The text is 16px so iOS never zooms the page, and
 * the clear button keeps a 44px touch target even though it paints at 28px.
 */
export function SearchField({
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('search-field', className)}>
      <Search className="search-field-icon" size={15} aria-hidden />
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="search"
        className="search-field-input"
        value={value}
        placeholder={placeholder}
        enterKeyHint="search"
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button type="button" className="search-field-clear" aria-label="Clear search" onClick={() => onChange('')}>
          <X size={13} aria-hidden />
        </button>
      ) : null}
    </div>
  )
}

/* ---------------- filter pills ---------------- */

export interface FilterOption {
  value: string
  label: string
}

/**
 * A single-choice filter strip. One pill per value, horizontally scrollable on
 * a narrow phone, with the selected pill carrying the accent tint.
 */
export function FilterPills({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  value: string
  options: FilterOption[]
  onChange: (value: string) => void
  className?: string
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, from: number) => {
    let next = from
    if (event.key === 'ArrowRight') next = (from + 1) % options.length
    else if (event.key === 'ArrowLeft') next = (from - 1 + options.length) % options.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = options.length - 1
    else return

    event.preventDefault()
    const option = options[next]
    if (!option) return
    onChange(option.value)
    refs.current[next]?.focus()
  }

  return (
    <div className={cn('filter-pills hide-scrollbar', className)} role="tablist" aria-label={label}>
      {options.map((option, position) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[position] = node
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="filter-pill"
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, position)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/* ---------------- disclosure ---------------- */

/**
 * A closed-by-default explainer. The trigger owns `aria-expanded` and the
 * content is a named region, so a screen reader can find what it controls.
 */
export function Disclosure({
  title,
  children,
  defaultOpen = false,
  className,
}: {
  title: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const triggerId = useId()
  const panelId = useId()

  return (
    <div className={cn('disclosure', className)}>
      <button
        id={triggerId}
        type="button"
        className="disclosure-trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((previous) => !previous)}
      >
        <span className="headline">{title}</span>
        <ChevronDown className="disclosure-chevron" size={18} aria-hidden />
      </button>
      <div
        id={panelId}
        className="disclosure-panel"
        data-open={open ? 'true' : 'false'}
        role="region"
        aria-labelledby={triggerId}
      >
        <div className="disclosure-inner">
          <div className="disclosure-content">{children}</div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- switch ---------------- */

/**
 * An iOS switch for settings. The whole row is the target, so the label is
 * part of the button and the state is never colour-only.
 */
export function Switch({
  label,
  checked,
  onChange,
  className,
}: {
  label: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={cn('switch', className)}
      onClick={() => onChange(!checked)}
    >
      <span className="min-w-0 flex-1">{label}</span>
      <span className="switch-track" aria-hidden>
        <span className="switch-thumb" />
      </span>
    </button>
  )
}

/* ---------------- action bar ---------------- */

/**
 * The one commit action for a screen. Sticky inside the scroll container so it
 * is never `fixed` over content and never covers the last row.
 */
export function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('action-bar', className)} data-action-bar>
      {children}
    </div>
  )
}
