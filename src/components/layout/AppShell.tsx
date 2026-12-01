import { useEffect } from 'react'
import type { ReactNode } from 'react'
import {
  BrainCircuit,
  CalendarDays,
  CalendarRange,
  ChevronsLeft,
  ChevronsRight,
  Command,
  HelpCircle,
  LayoutDashboard,
  Library,
  Moon,
  MoreHorizontal,
  Redo2,
  Search,
  Settings,
  Sun,
  Target,
  TrendingUp,
  Undo2,
} from 'lucide-react'
import type { ViewName } from '../../lib/router'
import { VIEWS, START_VIEW, navigate, useHashRoute } from '../../lib/router'
import { useActiveSubject, useActiveWeek, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { cn } from '../../lib/utils'
import { formatShortDate } from '../../lib/dates'
import { weekProgress } from '../../engine/gating'
import { persistTheme } from '../../services/storage'
import { themeColorFor } from '../../lib/theme'
import { listHistory } from '../../services/history'
import { useRedoDepth, useUndoDepth } from '../../hooks/useHistoryDepth'
import { TrackSwitcher } from './TrackSwitcher'
import { SavedIndicator } from './SavedIndicator'
import { CloudSyncButton } from './CloudSyncButton'
import { SubjectCreateSheet } from './SubjectCreateSheet'
import { MobileMoreSheet } from './MobileMoreSheet'
import { IconButton } from '../ui/primitives'

const NAV_ICONS: Record<ViewName, typeof LayoutDashboard> = {
  today: LayoutDashboard,
  plan: CalendarRange,
  map: BrainCircuit,
  practice: BrainCircuit,
  library: Library,
  progress: TrendingUp,
  help: HelpCircle,
  start: CalendarDays,
}

const MOBILE_LABELS: Record<ViewName, string> = {
  today: 'Today',
  plan: 'Course',
  map: 'Review',
  practice: 'Review',
  library: 'Library',
  progress: 'Progress',
  help: 'Help',
  start: 'Setup',
}

const MOBILE_TABS: ViewName[] = ['today', 'plan', 'map']
const MORE_VIEWS: ViewName[] = ['library', 'progress', 'help', 'start']
const PRIMARY_NAV: ViewName[] = ['today', 'plan', 'map', 'library', 'progress']

function viewLabel(view: ViewName): string {
  if (view === 'start') return START_VIEW.label
  if (view === 'practice') return 'Review'
  return VIEWS.find((entry) => entry.id === view)?.label ?? 'Today'
}

function isNavActive(route: ReturnType<typeof useHashRoute>, id: ViewName): boolean {
  return route.view === id || (id === 'map' && route.view === 'practice')
}

export function AppShell({ children, route }: { children: ReactNode; route: ReturnType<typeof useHashRoute> }) {
  const subject = useActiveSubject()
  const prefs = useAppStore((state) => state.prefs)
  const setTheme = useAppStore((state) => state.setTheme)
  const toggleSidebar = useAppStore((state) => state.toggleSidebar)
  const undo = useAppStore((state) => state.undo)
  const redo = useAppStore((state) => state.redo)
  const openPalette = useUiStore((state) => state.openPalette)
  const openSettings = useUiStore((state) => state.openSettings)
  const togglePalette = useUiStore((state) => state.togglePalette)
  const openMore = useUiStore((state) => state.openMore)
  const subjectSheetOpen = useUiStore((state) => state.subjectSheetOpen)
  const closeSubjectSheet = useUiStore((state) => state.closeSubjectSheet)
  const moreOpen = useUiStore((state) => state.moreOpen)
  const toast = useUiStore((state) => state.toast)
  const undoDepth = useUndoDepth()
  const redoDepth = useRedoDepth()
  const week = useActiveWeek()

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const root = document.documentElement
    const apply = () => {
      const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && media.matches)
      root.classList.toggle('dark', dark)
      root.style.colorScheme = dark ? 'dark' : 'light'
      root.dataset.textScale = String(prefs.textScale)
      persistTheme(prefs.theme, dark)
      const meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', themeColorFor(dark))
    }
    apply()
    if (prefs.theme !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [prefs.theme, prefs.textScale])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        togglePalette()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePalette])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [route.view, route.detail?.id])

  const nextTheme = prefs.theme === 'dark' ? 'light' : 'dark'
  const moreActive = MORE_VIEWS.includes(route.view)

  const handleUndo = () => {
    const entry = listHistory()[0]
    const ok = undo()
    toast(ok ? `Undid: ${entry?.label ?? 'last change'}` : 'Nothing to undo.', 'info', 3000)
  }

  const handleRedo = () => {
    const ok = redo()
    toast(ok ? 'Redid the last change.' : 'Nothing to redo.', 'info', 3000)
  }

  return (
    <div className="app-bg min-h-dvh">
      <aside
        className={cn(
          'petrol-shell no-print fixed inset-y-0 left-0 z-30 hidden flex-col border-r md:flex',
          prefs.sidebarCollapsed ? 'w-[80px]' : 'w-[248px]',
        )}
        aria-label="Primary sidebar"
      >
        <div
          className={cn(
            'flex h-[72px] flex-none items-center gap-3 border-b border-shell-line px-4',
            prefs.sidebarCollapsed && 'justify-center px-0',
          )}
        >
          <span className="grid h-9 w-9 flex-none place-items-center rounded-[10px] border border-shell-line bg-shell-raised text-accent" aria-hidden>
            <Target size={18} strokeWidth={2.3} />
          </span>
          {!prefs.sidebarCollapsed ? (
            <div className="min-w-0">
              <p className="truncate text-[1rem] font-semibold tracking-tight">SkillMastery</p>
              <p className="meta mt-0.5">Learning programme</p>
            </div>
          ) : null}
        </div>

        <div className={cn('flex-none', prefs.sidebarCollapsed ? 'px-3 py-3' : 'p-3')}>
          <TrackSwitcher compact={prefs.sidebarCollapsed} shell />
        </div>

        <nav className="scroll-thin min-h-0 flex-1 overflow-y-auto px-3 pt-2" aria-label="Views">
          <ul className="space-y-1.5">
            {PRIMARY_NAV.map((id) => VIEWS.find((entry) => entry.id === id)!).map((entry) => {
              const Icon = NAV_ICONS[entry.id]
              const active = isNavActive(route, entry.id)
              return (
                <li key={entry.id}>
                  <a
                    href={entry.hash}
                    aria-current={active ? 'page' : undefined}
                    title={prefs.sidebarCollapsed ? entry.label : undefined}
                    className={cn(
                      'group flex min-h-11 items-center gap-3 rounded-[10px] border border-transparent px-3 text-[0.875rem] font-medium transition-colors',
                      active
                        ? 'border-shell-line bg-shell-raised text-shell-text'
                        : 'text-shell-muted hover:bg-shell-raised hover:text-shell-text',
                      prefs.sidebarCollapsed && 'justify-center px-0',
                    )}
                  >
                    <Icon
                      size={18}
                      strokeWidth={active ? 2.35 : 2}
                      className={cn('flex-none', active ? 'text-accent' : 'text-shell-muted group-hover:text-shell-text')}
                      aria-hidden
                    />
                    {!prefs.sidebarCollapsed ? <span>{entry.label}</span> : null}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        {!prefs.sidebarCollapsed ? (
          <div className="flex-none px-3 pb-2">
            {week ? (
              <button
                type="button"
                onClick={() => navigate(`#/plan/${week.id}`)}
                className="w-full rounded-xl border border-shell-line bg-shell-raised p-3 text-left transition-colors hover:border-accent"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="meta">Current week</span>
                  <span className="num faint text-[0.75rem]">
                    {week.weekNumber}/{subject.weeks.length}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[0.875rem] leading-snug font-semibold">{week.title}</p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="rail !h-1.5 flex-1 !bg-shell-line">
                    <span style={{ width: `${Math.round(weekProgress(week) * 100)}%` }} />
                  </div>
                  <span className="faint num text-[0.75rem]">{Math.round(weekProgress(week) * 100)}%</span>
                </div>
                {week.gate.attempts.length > 0 ? (
                  <p className="faint mt-1.5 text-[0.75rem]">
                    Last checkpoint {formatShortDate(week.gate.attempts[week.gate.attempts.length - 1]!.at)}
                  </p>
                ) : null}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('#/plan')}
                className="w-full rounded-xl border border-dashed border-shell-line p-3 text-left text-[0.75rem] text-shell-muted hover:bg-shell-raised"
              >
                Add this track&apos;s first week
              </button>
            )}
          </div>
        ) : null}

        <div className={cn('mt-2 flex flex-none items-center gap-1 border-t border-shell-line p-3', prefs.sidebarCollapsed && 'flex-col')}>
          <button
            type="button"
            onClick={toggleSidebar}
            className="icon-btn"
            aria-label={prefs.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={prefs.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {prefs.sidebarCollapsed ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}
          </button>
          {!prefs.sidebarCollapsed ? (
            <div className="min-w-0 flex-1 px-1">
              <p className="truncate text-[0.75rem] font-medium">{subject.shortName}</p>
              <p className="faint text-[0.75rem]">Saved on this device</p>
            </div>
          ) : null}
          <a className="icon-btn" href="#/help" aria-label="Help" title="Help">
            <HelpCircle size={17} />
          </a>
          <IconButton label="Open settings" onClick={openSettings}>
            <Settings size={17} />
          </IconButton>
        </div>
      </aside>

      <div
        className={cn(
          'min-h-dvh transition-[padding] duration-200 md:pl-[248px]',
          prefs.sidebarCollapsed && 'md:pl-[80px]',
        )}
      >
        <header className="no-print sticky top-0 z-20 hidden h-[68px] items-center gap-4 border-b border-line bg-bg px-6 md:flex lg:px-8">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.875rem] font-semibold">{viewLabel(route.view)}</p>
            <p className="meta mt-0.5 truncate">{subject.shortName}{route.detail ? ', detail view' : ', self-paced programme'}</p>
          </div>

          <button
            type="button"
            onClick={openPalette}
            className="hidden h-10 w-[min(360px,34vw)] items-center gap-2 rounded-[10px] border border-line bg-s1 px-3 text-left text-[0.75rem] text-t3 transition-colors hover:border-line-strong xl:flex"
          >
            <Search size={15} className="flex-none" aria-hidden />
            <span className="flex-1 truncate">Search weeks, concepts, cards…</span>
            <span className="flex items-center gap-0.5 rounded border border-line bg-s2 px-1.5 py-0.5 text-[0.75rem]">
              <Command size={10} /> K
            </span>
          </button>

          <div className="flex flex-none items-center gap-1">
            <span className="hidden items-center gap-1 lg:flex">
              <IconButton label={`Undo${undoDepth > 0 ? ` (${undoDepth})` : ''}`} onClick={handleUndo} disabled={undoDepth === 0}>
                <Undo2 size={16} />
              </IconButton>
              <IconButton label={`Redo${redoDepth > 0 ? ` (${redoDepth})` : ''}`} onClick={handleRedo} disabled={redoDepth === 0}>
                <Redo2 size={16} />
              </IconButton>
            </span>
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
            <SavedIndicator />
            <CloudSyncButton />
            <IconButton
              label={`Switch to ${nextTheme} theme`}
              onClick={() => setTheme(nextTheme)}
              title={`Theme: ${prefs.theme}. Switch to ${nextTheme}.`}
            >
              {prefs.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </IconButton>
            <IconButton label="Search" onClick={openPalette} className="xl:hidden">
              <Search size={17} />
            </IconButton>
            <IconButton label="Open settings" onClick={openSettings}>
              <Settings size={17} />
            </IconButton>
          </div>
        </header>

        <header className="petrol-shell no-print sticky top-0 z-20 flex h-[64px] items-center gap-2 border-b px-3 md:hidden">
          <span className="grid h-8 w-8 flex-none place-items-center rounded-[9px] border border-shell-line bg-shell-raised text-accent" aria-hidden>
            <Target size={16} strokeWidth={2.3} />
          </span>
          <div className="min-w-0 flex-1">
            <TrackSwitcher dense shell />
          </div>
          <IconButton label="Search everything" onClick={openPalette}>
            <Search size={18} />
          </IconButton>
          <IconButton label="Open settings" onClick={openSettings}>
            <Settings size={18} />
          </IconButton>
        </header>

        <main className="page">{children}</main>
      </div>

      <nav
        className="petrol-shell no-print fixed inset-x-0 bottom-0 z-40 border-t md:hidden"
        aria-label="Mobile views"
      >
        <div className="safe-bottom grid grid-cols-4">
          {MOBILE_TABS.map((id) => {
            const entry = VIEWS.find((view) => view.id === id)!
            const Icon = NAV_ICONS[id]
            const active = isNavActive(route, id)
            return (
              <a
                key={id}
                href={entry.hash}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 text-[0.75rem] font-medium transition-colors',
                  active ? 'text-accent' : 'text-shell-muted',
                )}
              >
                <span className={cn('grid h-7 w-11 place-items-center rounded-full', active && 'bg-shell-raised')}>
                  <Icon size={19} strokeWidth={active ? 2.35 : 2} aria-hidden />
                </span>
                <span>{MOBILE_LABELS[id]}</span>
              </a>
            )
          })}
          <button
            type="button"
            onClick={openMore}
            aria-expanded={moreOpen}
            aria-current={moreActive ? 'page' : undefined}
            className={cn(
              'flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 text-[0.75rem] font-medium transition-colors',
              moreActive || moreOpen ? 'text-accent' : 'text-shell-muted',
            )}
          >
            <span className={cn('grid h-7 w-11 place-items-center rounded-full', (moreActive || moreOpen) && 'bg-shell-raised')}>
              <MoreHorizontal size={19} strokeWidth={moreActive || moreOpen ? 2.35 : 2} aria-hidden />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>

      {subjectSheetOpen ? <SubjectCreateSheet onClose={closeSubjectSheet} /> : null}
      {moreOpen ? <MobileMoreSheet /> : null}
    </div>
  )
}
