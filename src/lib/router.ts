import { useMemo, useSyncExternalStore } from 'react'

export type ViewName =
  | 'today'
  | 'tracks'
  | 'plan'
  | 'map'
  | 'practice'
  | 'library'
  | 'progress'
  | 'help'
  | 'more'
  | 'start'

export interface Route {
  view: ViewName
  detail?: { kind: 'week' | 'concept'; id: string }
  /** `#/practice?quick=5` opens a five-card burst on a phone. */
  quick?: number
}

/**
 * Day 0 and the course clock are a route, not a tab. It is reachable from
 * Today, the command palette and the More screen, and it must stay out of the
 * daily views so the navigation does not grow a second settings item.
 */
export const START_VIEW = { id: 'start', label: 'Day 0', hash: '#/start' } as const

export const VIEWS: { id: ViewName; label: string; hash: string }[] = [
  { id: 'today', label: 'Today', hash: '#/today' },
  { id: 'tracks', label: 'Tracks', hash: '#/tracks' },
  { id: 'map', label: 'Review', hash: '#/map' },
  { id: 'practice', label: 'Practice', hash: '#/practice' },
  { id: 'library', label: 'Library', hash: '#/library' },
  { id: 'progress', label: 'Progress', hash: '#/progress' },
  { id: 'help', label: 'Help', hash: '#/help' },
  { id: 'more', label: 'More', hash: '#/more' },
]

/**
 * The four things the shell offers. Everything else is a utility slot, so the
 * phone tab bar never grows a fifth item.
 */
export const DESTINATIONS: { id: ViewName; label: string; hash: string }[] = [
  { id: 'today', label: 'Today', hash: '#/today' },
  { id: 'tracks', label: 'Tracks', hash: '#/tracks' },
  { id: 'map', label: 'Review', hash: '#/map' },
  { id: 'progress', label: 'Progress', hash: '#/progress' },
]

/** Labels for routes that are not destinations, such as week detail. */
export const VIEW_LABELS: Partial<Record<ViewName, string>> = {
  plan: 'Week',
  start: 'Day 0',
}

/** Old links keep working after the information architecture change. */
const LEGACY_VIEWS: Record<string, ViewName> = {
  overview: 'today',
  curriculum: 'tracks',
  nodes: 'map',
  recall: 'practice',
  vault: 'library',
}

function subscribe(listener: () => void): () => void {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

function getHash(): string {
  return window.location.hash || '#/today'
}

export function parseHash(hash: string): Route {
  const [rawPath, rawQuery = ''] = hash.replace(/^#\/?/, '').split('?')
  const path = rawPath ?? ''
  const [head, id] = path.split('/')
  if ((head === 'week' || head === 'plan') && id) return { view: 'plan', detail: { kind: 'week', id } }
  // The old list route now opens Tracks, which absorbed the course list.
  if (head === 'plan') return { view: 'tracks' }
  // `#/node/<id>` is the v5 link shape; concept ids match the old node ids,
  // so a saved link still opens the right record.
  if ((head === 'concept' || head === 'node') && id) return { view: 'map', detail: { kind: 'concept', id } }
  if (head === 'start') return { view: 'start' }
  if (head && LEGACY_VIEWS[head]) return { view: LEGACY_VIEWS[head] }
  const view = VIEWS.find((entry) => entry.id === head)?.id ?? 'today'
  const requested = Number(new URLSearchParams(rawQuery).get('quick'))
  const quick =
    Number.isFinite(requested) && requested > 0 ? Math.min(20, Math.floor(requested)) : undefined
  return quick && view === 'practice' ? { view, quick } : { view }
}

export function useHashRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getHash, () => '#/today')
  return useMemo(() => parseHash(hash), [hash])
}

export function navigate(hash: string): void {
  if (window.location.hash === hash) return
  window.location.hash = hash
}

export function go(view: ViewName): void {
  navigate(`#/${view}`)
}
