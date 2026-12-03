import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { Check, ChevronDown, Layers, MoreHorizontal, Plus } from 'lucide-react'
import type { Subject, TrackStatus } from '../../types/schema'
import { useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { useHashRoute, navigate } from '../../lib/router'
import { cn } from '../../lib/utils'
import { Sheet } from '../../components/ui/Sheet'
import { Button, IconButton, ProgressBar } from '../ui/primitives'

const STATUS_COPY: Record<TrackStatus, string> = {
  active: 'Active',
  backlog: 'Later',
  archived: 'Archived',
}

export function TrackSwitcher({ compact = false, dense = false, shell = false }: { compact?: boolean; dense?: boolean; shell?: boolean }) {
  const subjects = useAppStore((state) => state.subjects)
  const activeId = useAppStore((state) => state.activeSubjectId)
  const setActiveSubject = useAppStore((state) => state.setActiveSubject)
  const openSubjectSheet = useUiStore((state) => state.openSubjectSheet)
  const openTrackActions = useUiStore((state) => state.openTrackActions)
  const [open, setOpen] = useState(false)
  const route = useHashRoute()
  const active = subjects.find((subject) => subject.id === activeId) ?? subjects[0]

  if (!active) return null

  const switchTo = (id: string) => {
    setActiveSubject(id)
    setOpen(false)
    if (route.detail) navigate(`#/${route.view}`)
  }

  const manage = (id: string) => {
    setOpen(false)
    openTrackActions(id)
  }

  const sheet = (
    <SwitchSheet
      open={open}
      onClose={() => setOpen(false)}
      onSwitch={switchTo}
      onManage={manage}
      onCreate={() => {
        setOpen(false)
        openSubjectSheet()
      }}
    />
  )


  if (compact) {
    return (
      <>
        <button
          type="button"
          className="icon-btn"
          aria-label={`Switch track. Current: ${active.name}`}
          title={`Track: ${active.name}`}
          onClick={() => setOpen(true)}
        >
          <Layers size={17} />
        </button>
        {sheet}
      </>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex w-full items-center rounded-xl border text-left transition',
          shell
            ? 'border-shell-line bg-shell-raised text-shell-text hover:border-accent'
            : 'border-line bg-s1 hover:border-line-strong hover:bg-s2',
          dense ? 'min-h-12 gap-1.5 px-2 py-1' : 'gap-2.5 px-3 py-2.5',
        )}
        aria-haspopup="dialog"
        aria-label={`Switch subject track. Current: ${active.name}`}
        title="Switch subject track"
      >
        <span
          className={cn(
            'grid flex-none place-items-center rounded-lg font-bold',
            dense ? 'h-6 w-6 text-[0.75rem]' : 'h-8 w-8 text-[0.75rem]',
          )}
          style={{ background: 'var(--accent-soft)', color: 'var(--accent-strong)' }}
          aria-hidden
        >
          {active.shortName.slice(0, 2).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate font-semibold', dense ? 'text-[0.75rem]' : 'text-[0.875rem]')}>
            {active.shortName}
          </span>
          {!dense ? (
            <span className="faint block text-[0.75rem]">{active.weeks.length} weeks, switch track</span>
          ) : null}
        </span>
        <ChevronDown size={14} className={cn('flex-none', shell ? 'text-shell-muted' : 'text-t3')} aria-hidden />
      </button>
      {sheet}
    </>
  )
}

const LONG_PRESS_MS = 500

/**
 * A row switches the track on tap and opens its actions on a long press. The
 * visible button beside it does the same thing, so the long press is only ever
 * an accelerant: keyboard and desktop never need it.
 */
function TrackRow({
  subject,
  isActive,
  onSwitch,
  onManage,
}: {
  subject: Subject
  isActive: boolean
  onSwitch: () => void
  onManage: () => void
}) {
  const timer = useRef<number | undefined>(undefined)
  const fired = useRef(false)

  const start = () => {
    fired.current = false
    timer.current = window.setTimeout(() => {
      fired.current = true
      onManage()
    }, LONG_PRESS_MS)
  }
  const cancel = () => {
    if (timer.current !== undefined) window.clearTimeout(timer.current)
    timer.current = undefined
  }

  const proved = subject.concepts.filter(
    (concept) => concept.checks[concept.checks.length - 1]?.outcome === 'cold',
  ).length
  const gates = subject.weeks.filter((week) => week.gate.passedAt).length

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 rounded-xl border p-1.5',
        isActive ? 'border-accent/40 bg-accent-soft' : 'border-line bg-s1',
      )}
    >
      <button
        type="button"
        onClick={() => {
          if (fired.current) {
            fired.current = false
            return
          }
          onSwitch()
        }}
        onPointerDown={(event: ReactPointerEvent<HTMLButtonElement>) => {
          if (event.pointerType === 'mouse' && event.button !== 0) return
          start()
        }}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(event) => event.preventDefault()}
        className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1 text-left"
        aria-label={`Switch to ${subject.name}`}
      >
        <span
          className="grid h-8 w-8 flex-none place-items-center rounded-lg text-[0.75rem] font-bold"
          style={{
            background: isActive ? 'var(--accent)' : 'var(--surface-3)',
            color: isActive ? 'var(--accent-contrast)' : 'var(--text-2)',
          }}
          aria-hidden
        >
          {subject.shortName.slice(0, 2).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[0.875rem] font-semibold">{subject.name}</span>
            {isActive ? <Check size={14} className="flex-none text-accent" aria-label="Active" /> : null}
          </span>
          <span className="faint mt-0.5 block text-[0.75rem]">
            {gates}/{subject.weeks.length} weeks cleared, {proved} concepts proved
          </span>
          <ProgressBar
            value={subject.concepts.length ? proved / subject.concepts.length : 0}
            className="mt-2 !h-1.5"
            label={`${subject.name} concepts proved`}
          />
        </span>
      </button>
      <IconButton label={`Manage ${subject.name}`} onClick={() => onManage()}>
        <MoreHorizontal size={17} />
      </IconButton>
    </div>
  )
}

function SwitchSheet({
  open,
  onClose,
  onSwitch,
  onManage,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onSwitch: (id: string) => void
  onManage: (id: string) => void
  onCreate: () => void
}) {
  const subjects = useAppStore((state) => state.subjects)
  const activeId = useAppStore((state) => state.activeSubjectId)
  const openLoops = useUiStore((state) => state.openLoops)

  if (!open) return null

  const groups = (
    [
      { status: 'active' as const, rows: subjects.filter((subject) => subject.status === 'active') },
      { status: 'backlog' as const, rows: subjects.filter((subject) => subject.status === 'backlog') },
      { status: 'archived' as const, rows: subjects.filter((subject) => subject.status === 'archived') },
    ] satisfies { status: TrackStatus; rows: Subject[] }[]
  ).filter((group) => group.rows.length > 0)

  const activeCount = subjects.filter((subject) => subject.status === 'active').length

  return (
    <Sheet
      title="Switch learning track"
      meta="One canon, separate routes"
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          <Button
            variant="soft"
            icon={<Plus size={14} />}
            onClick={onCreate}
            className="w-full"
          >
            Add a skill
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              onClose()
              openLoops()
            }}
            className="w-full"
          >
            Open practice loops
          </Button>
        </div>
      }
    >
      <p className="muted mb-4 text-[0.875rem]">
        Each track keeps its own weeks, concepts, loops and deck. The 30-minute canon is shared because
        reading progress belongs to you, not to a technology.
        {activeCount > 3
          ? ' Three or more tracks are active at once. Moving one to Later keeps the daily plan calm.'
          : ''}
      </p>

      <div className="space-y-4">
        {groups.map((group) => (
          <div key={group.status}>
            <p className="list-group-header footnote">{STATUS_COPY[group.status]}</p>
            <div className="space-y-2">
              {group.rows.map((subject) => (
                <TrackRow
                  key={subject.id}
                  subject={subject}
                  isActive={subject.id === activeId}
                  onSwitch={() => onSwitch(subject.id)}
                  onManage={() => onManage(subject.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  )
}
