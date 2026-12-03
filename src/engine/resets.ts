import type { ProgressReset, Subject } from '../types/schema'
import { dateKey } from '../lib/dates'

function resetKey(marker: ProgressReset): string {
  return marker.scope === 'week' ? `week:${marker.weekId}` : `day:${marker.weekId}:${marker.day}`
}

/** One watermark per scope; the newest timestamp wins. */
export function mergeProgressResets(
  local: ProgressReset[],
  remote: ProgressReset[],
): ProgressReset[] {
  const merged = new Map<string, ProgressReset>()
  for (const marker of [...local, ...remote]) {
    const key = resetKey(marker)
    const current = merged.get(key)
    if (!current || marker.at > current.at) merged.set(key, marker)
  }
  return [...merged.values()].sort((a, b) => a.at - b.at)
}

export function addProgressReset(subject: Subject, marker: ProgressReset): Subject {
  return {
    ...subject,
    progressResets: mergeProgressResets(subject.progressResets, [marker]),
  }
}

/**
 * Clear loop history without touching the loop definitions, which are content.
 * A log dated after the reset survives, so resetting on one device never erases
 * practice done on another. A loop edited after the reset keeps its level.
 */
export function applyLoopReset(subject: Subject): Subject {
  const at = subject.loopResetAt ?? 0
  if (!at) return subject
  const cutoff = dateKey(new Date(at))
  return {
    ...subject,
    loops: (subject.loops ?? []).map((loop) => {
      const logs = loop.logs.filter((log) => log.d > cutoff)
      const stale = loop.updatedAt <= at
      if (!stale && logs.length === loop.logs.length) return loop
      return {
        ...loop,
        logs,
        ...(stale ? { level: 1, consecutiveEasyCount: 0 } : {}),
      }
    }),
  }
}

function resetChecklistItem(
  item: Subject['weeks'][number]['checklist'][number],
  at: number,
  day?: number,
) {
  if (day !== undefined && item.day !== day) return item
  const changedAt = item.touchedAt ?? item.doneAt ?? 0
  if (!item.done && !item.doneAt) return item
  if (changedAt > at) return item
  return { ...item, done: false, doneAt: undefined, touchedAt: at }
}

/**
 * Apply sync-safe reset watermarks to one subject. Evidence with timestamps
 * newer than a marker survives, so work done after a reset is never discarded.
 */
export function applyProgressResets(subject: Subject): Subject {
  if (subject.progressResets.length === 0) return subject
  const markers = mergeProgressResets([], subject.progressResets)
  const weekResets = new Map<string, ProgressReset>()
  const dayResets = new Map<string, ProgressReset>()
  for (const marker of markers) {
    if (marker.scope === 'week') weekResets.set(marker.weekId, marker)
    else dayResets.set(`${marker.weekId}:${marker.day}`, marker)
  }

  return {
    ...subject,
    progressResets: markers,
    weeks: subject.weeks.map((week) => {
      const weekReset = weekResets.get(week.id)
      const dayMarkers = [...dayResets.entries()]
        .filter(([key]) => key.startsWith(`${week.id}:`))
        .map(([, marker]) => marker)
      if (!weekReset && dayMarkers.length === 0) return week

      let checklist = week.checklist
      if (weekReset) {
        checklist = checklist.map((item) => resetChecklistItem(item, weekReset.at))
      }
      for (const marker of dayMarkers) {
        checklist = checklist.map((item) => resetChecklistItem(item, marker.at, marker.day))
      }

      let gate = week.gate
      let legacyMasteryAt = week.legacyMasteryAt
      if (weekReset) {
        const attempts = gate.attempts.filter((attempt) => attempt.at > weekReset.at)
        const passedAfter = gate.passedAt !== undefined && gate.passedAt > weekReset.at
        gate = {
          ...gate,
          attempts,
          ...(passedAfter ? { passedAt: gate.passedAt } : { passedAt: undefined }),
          ...(passedAfter && gate.checks ? { checks: gate.checks } : { checks: undefined }),
        }
        if (legacyMasteryAt !== undefined && legacyMasteryAt <= weekReset.at) legacyMasteryAt = undefined
      }

      return {
        ...week,
        checklist,
        ...(gate === week.gate ? {} : { gate }),
        ...(legacyMasteryAt === undefined ? { legacyMasteryAt: undefined } : { legacyMasteryAt }),
      }
    }),
    dayProofs: subject.dayProofs.filter((proof) => {
      const weekReset = weekResets.get(proof.weekId)
      if (weekReset && proof.at <= weekReset.at) return false
      const dayReset = dayResets.get(`${proof.weekId}:${proof.day}`)
      return !(dayReset && proof.at <= dayReset.at)
    }),
    concepts: subject.concepts.map((concept) => {
      const marker = weekResets.get(concept.weekId)
      if (!marker) return concept
      const checks = concept.checks.filter((check) => check.at > marker.at)
      if (checks.length > 0 || concept.updatedAt > marker.at) return { ...concept, checks }
      return { ...concept, checks: [], step: -1, dueAt: 0, updatedAt: marker.at }
    }),
    cards: subject.cards.map((card) => {
      if (!card.weekId) return card
      const marker = weekResets.get(card.weekId)
      if (!marker || card.updatedAt > marker.at) return card
      return {
        ...card,
        scheduleStep: 0,
        dueAt: 0,
        lapses: 0,
        reviews: 0,
        updatedAt: marker.at,
      }
    }),
    exploreSessions: subject.exploreSessions.map((session) => {
      const weekReset = weekResets.get(session.weekId)
      const dayReset = dayResets.get(`${session.weekId}:${session.day}`)
      const marker =
        weekReset && dayReset
          ? weekReset.at >= dayReset.at
            ? weekReset
            : dayReset
          : (weekReset ?? dayReset)
      if (!marker || session.updatedAt > marker.at) return session
      return { ...session, status: 'cleared', updatedAt: marker.at, completedAt: undefined }
    }),
  }
}
