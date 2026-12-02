import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { cn } from '../../lib/utils'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  /** The accessible name when the visible label is shortened, e.g. "20 min" → "20 minutes". */
  ariaLabel?: string
  disabled?: boolean
}

/**
 * An iOS segmented control. Two to four mutually exclusive choices on a 32px
 * inset track with a sliding thumb. Semantics are a radiogroup: ArrowLeft and
 * ArrowRight move the selection and focus together.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  className,
}: {
  label: string
  value: T
  options: SegmentedOption<T>[]
  onChange: (value: T) => void
  disabled?: boolean
  className?: string
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const count = options.length || 1
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )

  const step = (from: number, direction: number): number => {
    for (let offset = 1; offset <= options.length; offset += 1) {
      const candidate = (from + direction * offset + options.length * 2) % options.length
      const option = options[candidate]
      if (option && !option.disabled) return candidate
    }
    return from
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, from: number) => {
    let next = from
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = step(from, 1)
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = step(from, -1)
    else if (event.key === 'Home') next = step(options.length - 1, 1)
    else if (event.key === 'End') next = step(0, -1)
    else return

    event.preventDefault()
    const option = options[next]
    if (!option || next === from) return
    onChange(option.value)
    refs.current[next]?.focus()
  }

  return (
    <div className={cn('segmented', className)} role="radiogroup" aria-label={label}>
      <span
        className="segmented-thumb"
        aria-hidden
        style={{ width: `calc((100% - 8px) / ${count})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((option, position) => {
        const checked = option.value === value
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[position] = node
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.ariaLabel}
            aria-disabled={disabled || option.disabled || undefined}
            tabIndex={checked ? 0 : -1}
            className="segmented-option"
            onClick={() => {
              if (disabled || option.disabled) return
              onChange(option.value)
            }}
            onKeyDown={(event) => onKeyDown(event, position)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
