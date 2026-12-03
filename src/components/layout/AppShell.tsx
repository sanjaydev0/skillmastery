import { useEffect } from 'react'
import type { ReactNode } from 'react'
import {
  BrainCircuit,
  CalendarDays,
  CalendarRange,
  ChevronsLeft,
  ChevronsRight,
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
import { DESTINATIONS, VIEWS, VIEW_LABELS, START_VIEW, navigate, useHashRoute } from '../../lib/router'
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
import { AddSkillSheet } from './AddSkillSheet'
import { IconButton } from '../ui/primitives'

const NAV_ICONS: Record<ViewName, typeof LayoutDashboard> = {
  today: LayoutDashboard,
  tracks: CalendarRange,
  plan: CalendarRange,
  map: BrainCircuit,
  practice: BrainCircuit,
  library: Library,
  progress: TrendingUp,
  help: HelpCircle,
  more: MoreHorizontal,
  start: CalendarDays,
}

const MOBILE_LABELS: Record<ViewName, string> = {
  today: 'Today',
  tracks: 'Tracks',
  plan: 'Week',
  map: 'Review',
  practice: 'Review',
  library: 'Library',
  progress: 'Progress',
  help: 'Help',
  more: 'More',
  start: 'Setup',
}

function viewLabel(view: ViewName): string {
  const destination = DESTINATIONS.find((entry) => entry.id === view)
  if (destination) return destination.label
  if (view === 'start') return START_VIEW.label
  if (view === 'practice') return 'Review'
  return VIEW_LABELS[view] ?? VIEWS.find((entry) => entry.id === view)?.label ?? 'Today'
}

function isNavActive(route: ReturnType<typeof useHashRoute>, id: ViewName): boolean {
  if (id === 'tracks') return route.view === 'tracks' || route.view === 'plan'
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
  const subjectSheetOpen = useUiStore((state) => state.subjectSheetOpen)
  const closeSubjectSheet = useUiStore((state) => state.closeSubjectSheet)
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
            {DESTINATIONS.map((entry) => {
              const Icon = NAV_ICONS[entry.id]
              const active = isNavActive(route, entry.id)
              return (
                <li key={entry.id}>
                  <a
                    href={entry.hash}
                    aria-current={active ? 'page' : undefined}
                    title={prefs.sidebarCollapsed ? entry.label : undefined}
                    className={cn(
                      'group flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-[0.9375rem] font-medium transition-colors',
                      active
                        ? 'bg-accent-soft text-accent-ink'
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
                onClick={() => navigate('#/tracks')}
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
          <IconButton label="More options" onClick={() => navigate('#/more')}>
            <MoreHorizontal size={17} />
          </IconButton>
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
        <header className="chrome-nav no-print petrol-shell" data-chrome="nav">
          <div className="chrome-nav-inner">
            <div className="min-w-0 flex-1 md:max-w-[320px]">
              <TrackSwitcher dense shell />
            </div>
            <p className="meta hidden min-w-0 flex-1 truncate lg:block">
              {viewLabel(route.view)}
              {route.detail ? ', detail view' : ''}
            </p>
            <div className="flex flex-none items-center gap-1">
              <span className="chrome-desktop items-center gap-1">
                <IconButton label={`Undo${undoDepth > 0 ? ` (${undoDepth})` : ''}`} onClick={handleUndo} disabled={undoDepth === 0}>
                  <Undo2 size={16} />
                </IconButton>
                <IconButton label={`Redo${redoDepth > 0 ? ` (${redoDepth})` : ''}`} onClick={handleRedo} disabled={redoDepth === 0}>
                  <Redo2 size={16} />
                </IconButton>
                <SavedIndicator />
                <CloudSyncButton />
                <IconButton
                  label={`Switch to ${nextTheme} theme`}
                  onClick={() => setTheme(nextTheme)}
                  title={`Theme: ${prefs.theme}. Switch to ${nextTheme}.`}
                >
                  {prefs.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
                </IconButton>
              </span>
              <IconButton label="Search" onClick={openPalette}>
                <Search size={18} />
              </IconButton>
              <span className="chrome-mobile">
                <IconButton label="More options" onClick={() => navigate('#/more')}>
                  <MoreHorizontal size={18} />
                </IconButton>
              </span>
              <IconButton label="Open settings" onClick={openSettings}>
                <Settings size={18} />
              </IconButton>
            </div>
          </div>
        </header>

        <main className="page">{children}</main>
      </div>

      <nav className="chrome-tabbar no-print" aria-label="Mobile views" data-chrome="tabbar">
        {DESTINATIONS.map((entry) => {
          const Icon = NAV_ICONS[entry.id]
          const active = isNavActive(route, entry.id)
          return (
            <a
              key={entry.id}
              href={entry.hash}
              aria-current={active ? 'page' : undefined}
              className="chrome-tab"
            >
              <Icon size={22} strokeWidth={active ? 2.3 : 1.9} aria-hidden />
              <span>{MOBILE_LABELS[entry.id]}</span>
            </a>
          )
        })}
      </nav>

      {subjectSheetOpen ? <AddSkillSheet onClose={closeSubjectSheet} /> : null}
    </div>
  )
}
