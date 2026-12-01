import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from 'react'
import {
  AlertTriangle,
  Circle,
  Clock,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDot,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react'
import type { ConceptBadge } from '../../engine/concepts'
import type { WeekStatus } from '../../types/schema'
import { cn, percent } from '../../lib/utils'

/* ---------------- buttons ---------------- */

type ButtonVariant = 'default' | 'primary' | 'soft' | 'outline' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  default: '',
  primary: 'btn-primary',
  soft: 'btn-soft',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
}

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
  trailingIcon?: ReactNode
}

export function Button({
  variant = 'default',
  size = 'md',
  loading = false,
  icon,
  trailingIcon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn('btn', VARIANT_CLASS[variant], SIZE_CLASS[size], className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 size={15} className="animate-spin" aria-hidden /> : icon}
      {children}
      {trailingIcon}
    </button>
  )
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" className={cn('icon-btn', className)} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  )
}

/* ---------------- badges ---------------- */

export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'accent'

const TONE_CLASS: Record<Tone, string> = {
  neutral: 'badge-neutral',
  good: 'badge-good',
  warn: 'badge-warn',
  bad: 'badge-bad',
  info: 'badge-info',
  accent: 'badge-accent',
}

export function Badge({
  tone = 'neutral',
  children,
  className,
  icon,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
  icon?: ReactNode
}) {
  return (
    <span className={cn('badge', TONE_CLASS[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

const WEEK_LABEL: Record<WeekStatus, string> = {
  locked: 'Locked',
  ready: 'Ready',
  'in-progress': 'In progress',
  mastered: 'Mastered',
}

const WEEK_TONE: Record<WeekStatus, Tone> = {
  locked: 'neutral',
  ready: 'accent',
  'in-progress': 'info',
  mastered: 'good',
}

const CONCEPT_LABEL: Record<ConceptBadge, string> = {
  new: 'Not proved',
  learning: 'Shaky',
  proved: 'Proved',
  due: 'Due',
}

const CONCEPT_TONE: Record<ConceptBadge, Tone> = {
  new: 'neutral',
  learning: 'info',
  proved: 'good',
  due: 'accent',
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'mastered') return <CheckCircle2 size={11} aria-hidden />
  if (status === 'locked') return <Lock size={11} aria-hidden />
  if (status === 'needs-repair') return <Wrench size={11} aria-hidden />
  if (status === 'learning') return <CircleDot size={11} aria-hidden />
  if (status === 'in-progress') return <CircleDot size={11} aria-hidden />
  return <Sparkles size={11} aria-hidden />
}

export function WeekBadge({ status }: { status: WeekStatus }) {
  return (
    <Badge tone={WEEK_TONE[status]} icon={<StatusIcon status={status} />}>
      {WEEK_LABEL[status]}
    </Badge>
  )
}

export function ConceptBadgePill({ status }: { status: ConceptBadge }) {
  const icon =
    status === 'proved' ? <CheckCircle2 size={11} aria-hidden /> : status === 'due' ? <Clock size={11} aria-hidden /> : status === 'learning' ? <CircleDot size={11} aria-hidden /> : <Circle size={11} aria-hidden />
  return (
    <Badge tone={CONCEPT_TONE[status]} icon={icon}>
      {CONCEPT_LABEL[status]}
    </Badge>
  )
}

export function ResourceBadge({ status }: { status: 'toRead' | 'reading' | 'done' }) {
  if (status === 'done') return <Badge tone="good">Read</Badge>
  if (status === 'reading') return <Badge tone="info">Reading</Badge>
  return <Badge tone="neutral">To read</Badge>
}

/* ---------------- progress ---------------- */

export function ProgressBar({
  value,
  tone = 'accent',
  className,
  label,
}: {
  value: number
  tone?: 'accent' | 'good' | 'warn' | 'bad'
  className?: string
  label?: string
}) {
  const width = Math.max(0, Math.min(100, percent(value)))
  const colour =
    tone === 'good'
      ? 'var(--good)'
      : tone === 'warn'
        ? 'var(--warn)'
        : tone === 'bad'
          ? 'var(--bad)'
          : 'var(--accent)'
  return (
    <div
      className={cn('rail', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={width}
      aria-label={label ?? 'Progress'}
    >
      <span style={{ width: `${width}%`, background: colour }} />
    </div>
  )
}

export function ProgressRing({
  value,
  size = 56,
  stroke = 5,
  label,
  sublabel,
}: {
  value: number
  size?: number
  stroke?: number
  label?: ReactNode
  sublabel?: string
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const ratio = Math.max(0, Math.min(1, value))
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-3)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <span className="absolute text-center leading-none">
        <span className="num block text-[0.875rem] font-semibold">{label ?? `${percent(ratio)}%`}</span>
        {sublabel ? <span className="faint mt-0.5 block text-[0.75rem] tracking-wide">{sublabel}</span> : null}
      </span>
    </div>
  )
}

/* ---------------- structure ---------------- */

export function SectionHead({
  title,
  meta,
  action,
  description,
}: {
  title: ReactNode
  meta?: string
  action?: ReactNode
  description?: ReactNode
}) {
  return (
    <div className="section-head">
      <div>
        <h2 className="h2">{title}</h2>
        {description ? <p className="muted mt-1 text-[0.875rem]">{description}</p> : null}
        {meta ? <p className="meta mt-1">{meta}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function Stat({
  label,
  value,
  meta,
  icon,
  tone = 'neutral',
  onClick,
}: {
  label: string
  value: ReactNode
  meta?: ReactNode
  icon?: ReactNode
  tone?: Tone
  onClick?: () => void
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="meta">{label}</span>
        {icon ? (
          <span className={cn('badge', TONE_CLASS[tone], '!p-1.5 !rounded-lg')} aria-hidden>
            {icon}
          </span>
        ) : null}
      </div>
      <div className="num mt-2 text-[1.45rem] font-semibold leading-none tracking-tight">{value}</div>
      {meta ? <div className="faint mt-1.5 text-[0.75rem]">{meta}</div> : null}
    </>
  )
  if (onClick) {
    return (
      <button type="button" className="card card-pad card-hover text-left" onClick={onClick}>
        {content}
      </button>
    )
  }
  return <div className="card card-pad">{content}</div>
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon?: ReactNode
  title: string
  description?: ReactNode
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'px-4 py-6' : 'px-4 py-12')}>
      {icon ? (
        <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl border border-line bg-s2 text-t3">
          {icon}
        </div>
      ) : null}
      <p className="text-[1rem] font-semibold">{title}</p>
      {description ? <p className="muted mt-1 max-w-sm text-[0.875rem]">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function Tabs({
  items,
  value,
  onChange,
  className,
  label = 'Sections',
}: {
  items: { id: string; label: string; count?: number }[]
  value: string
  onChange: (id: string) => void
  className?: string
  label?: string
}) {
  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % items.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    else return
    event.preventDefault()
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')
    buttons?.[next]?.focus()
    onChange(items[next]!.id)
  }

  return (
    <div className={cn('seg flex-wrap', className)} role="group" aria-label={label}>
      {items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={value === item.id}
          onClick={() => onChange(item.id)}
          onKeyDown={(event) => move(event, index)}
        >
          {item.label}
          {typeof item.count === 'number' ? (
            <span className="num ml-0.5 rounded-full bg-s3 px-1.5 text-[0.75rem] text-t2">{item.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  )
}

/* ---------------- checklist ---------------- */

export function CheckRow({
  checked,
  onToggle,
  label,
  meta,
  children,
}: {
  checked: boolean
  onToggle: () => void
  label: ReactNode
  meta?: ReactNode
  children?: ReactNode
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      data-done={checked}
      className="check"
      onClick={onToggle}
    >
      <span className="check-box" aria-hidden>
        <Check size={13} strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="check-label block text-[0.875rem] leading-snug">{label}</span>
        {meta ? <span className="faint mt-0.5 block text-[0.75rem]">{meta}</span> : null}
        {children}
      </span>
    </button>
  )
}

/* ---------------- forms ---------------- */

export function Field({
  label,
  hint,
  children,
  className,
  error,
}: {
  label: string
  hint?: string
  children: ReactNode
  className?: string
  error?: string
}) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {error ? <p className="mt-1 text-[0.75rem] text-bad">{error}</p> : null}
      {hint && !error ? <p className="faint mt-1 text-[0.75rem]">{hint}</p> : null}
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-s2 px-1.5 py-0.5 font-mono text-[0.75rem] text-t2">{children}</kbd>
  )
}

export function Spinner({ size = 16 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin" aria-label="Loading" />
}

export function Alert({
  tone = 'warn',
  icon,
  title,
  children,
  action,
}: {
  tone?: 'warn' | 'bad' | 'info'
  icon?: ReactNode
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
}) {
  const classes =
    tone === 'bad'
      ? 'border-bad/30 bg-bad-soft'
      : tone === 'info'
        ? 'border-info/30 bg-info-soft'
        : 'border-warn/30 bg-warn-soft'
  const colour = tone === 'bad' ? 'text-bad' : tone === 'info' ? 'text-info' : 'text-warn'
  return (
    <div className={cn('rounded-xl border p-3.5', classes)}>
      <div className="flex items-start gap-2.5">
        <span className={cn('mt-0.5 flex-none', colour)}>
          {icon ?? <AlertTriangle size={16} aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn('text-[0.875rem] font-semibold', colour)}>{title}</p>
          {children ? <div className="muted mt-1 text-[0.875rem] leading-relaxed">{children}</div> : null}
        </div>
        {action ? <div className="flex-none">{action}</div> : null}
      </div>
    </div>
  )
}

export function LinkArrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-accent">
      {children}
      <ArrowRight size={12} aria-hidden />
    </span>
  )
}

export function InlineError({ children }: { children: ReactNode }) {
  return (
    <p className="mt-2 flex items-start gap-1.5 text-[0.75rem] text-bad" role="alert">
      <AlertTriangle size={13} className="mt-0.5 flex-none" aria-hidden />
      {children}
    </p>
  )
}

export function ToastIcon({ kind }: { kind: 'success' | 'error' | 'info' }) {
  if (kind === 'success') return <CheckCircle2 size={16} className="mt-0.5 flex-none text-good" aria-hidden />
  if (kind === 'error') return <AlertTriangle size={16} className="mt-0.5 flex-none text-bad" aria-hidden />
  return <Sparkles size={16} className="mt-0.5 flex-none text-accent" aria-hidden />
}

export function CloseX() {
  return <X size={16} aria-hidden />
}

export function RotateIcon() {
  return <RotateCcw size={13} aria-hidden />
}
