import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * An iOS presentation sheet: opaque panel, flat scrim, 28px top corners and a
 * grabber. Focus is trapped, Escape closes, the background never scrolls and
 * the trigger gets focus back. No blur — the only translucent surface is the
 * scrim, and it is a solid token colour.
 */
export function Sheet({
  title,
  meta,
  onClose,
  children,
  footer,
  headerExtra,
  className,
}: {
  title: ReactNode
  meta?: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  headerExtra?: ReactNode
  className?: string
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const titleId = useId()
  const named = typeof title === 'string' ? { 'aria-label': title } : { 'aria-labelledby': titleId }

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusables = (): HTMLElement[] => {
      const root = panelRef.current
      if (!root) return []
      return Array.from(
        root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null)
    }

    const frame = window.requestAnimationFrame(() => {
      const target =
        panelRef.current?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0] ?? panelRef.current
      target?.focus()
    })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusables()
      if (items.length === 0) {
        event.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown, true)
      document.body.style.overflow = previousOverflow
      previous?.focus()
    }
  }, [])

  return createPortal(
    <>
      <div
        className="sheet-scrim no-print"
        data-scrim
        aria-hidden
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeRef.current()
        }}
      />
      <div className="sheet no-print">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          {...named}
          data-sheet="presentation"
          tabIndex={-1}
          className={cn('sheet-panel', className)}
        >
          <div className="sheet-grabber" aria-hidden />
          <header className="sheet-head">
            <div className="min-w-0">
              <h2 id={titleId} className="h3">
                {title}
              </h2>
              {meta ? <div className="footnote faint mt-1">{meta}</div> : null}
            </div>
            <div className="flex flex-none items-center gap-1">
              {headerExtra}
              <button type="button" className="icon-btn" onClick={() => closeRef.current()} aria-label="Close panel">
                <X size={17} />
              </button>
            </div>
          </header>
          <div className="sheet-body scroll-thin">{children}</div>
          {footer ? <footer className="sheet-foot">{footer}</footer> : null}
        </div>
      </div>
    </>,
    document.body,
  )
}
