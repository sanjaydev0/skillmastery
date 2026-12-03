import type { LoopLog, LoopRating, PracticeLoop, Subject } from '../types/schema'
import { addDaysToKey, dateKey, startOfLocalDay, weekdayOf } from '../lib/dates'

/**
 * Practice Loops are horizontal practice, never evidence.
 *
 * A loop never advances a week, never counts toward the four checkpoint answers
 * and never gates a lesson. Build remains the only evidence that moves the
 * programme forward. Nothing here measures elapsed time: a loop has an estimated
 * range, and a log records a rating and a date.
 */

/** Two years of daily practice, then the oldest entry leaves. */
export const MAX_LOOP_LOGS = 730
export const RHYTHM_WINDOW_DAYS = 7
export const RESUME_AFTER_DAYS = 3
export const EASY_STREAK_FOR_SUGGESTION = 5
export const MAX_TODAY_LOOPS = 3
export const MAX_LOOP_NOTE_CHARS = 160

function keyToDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1)
}

/** The local calendar date of a log or timestamp, as `YYYY-MM-DD`. */
export function loopDateAt(timestamp: number): string {
  return dateKey(new Date(timestamp))
}

export function isLoopDue(loop: PracticeLoop, date: Date = new Date()): boolean {
  if (loop.archived) return false
  if (loop.cadence === 'flexible') return false
  if (loop.cadence === 'daily') return true
  // weekdayOf is Monday-first: 0 = Monday, 6 = Sunday.
  return weekdayOf(date) <= 4
}

export function loggedOn(loop: PracticeLoop, key: string): boolean {
  return loop.logs.some((log) => log.d === key)
}

export function dueLoops(subject: Subject, now = Date.now()): PracticeLoop[] {
  const today = loopDateAt(now)
  return (subject.loops ?? []).filter(
    (loop) => isLoopDue(loop, new Date(now)) && !loggedOn(loop, today),
  )
}

/**
 * One tap writes one log. A second tap on the same day replaces that day's
 * rating rather than stacking a second entry.
 */
export function logLoop(
  loop: PracticeLoop,
  rating: LoopRating,
  day: string,
  at: number,
  note?: string,
): PracticeLoop {
  const clean = note?.trim().slice(0, MAX_LOOP_NOTE_CHARS)
  const entry: LoopLog = { d: day, r: rating, ...(clean ? { n: clean } : {}) }
  const logs = loop.logs.filter((log) => log.d !== day)
  logs.push(entry)
  logs.sort((a, b) => a.d.localeCompare(b.d))
  return {
    ...loop,
    logs: logs.slice(-MAX_LOOP_LOGS),
    consecutiveEasyCount: rating === 'easy' ? loop.consecutiveEasyCount + 1 : 0,
    updatedAt: at,
  }
}

/**
 * Five easy taps in a row is a signal, not an instruction. The learner decides
 * whether to tighten the drill or move it to maintenance.
 */
export function levelSuggestion(loop: PracticeLoop): 'level-up' | 'maintenance' | null {
  if (loop.archived) return null
  if (loop.consecutiveEasyCount < EASY_STREAK_FOR_SUGGESTION) return null
  return loop.level >= 5 ? 'maintenance' : 'level-up'
}

/** Every date with any evidence of any kind, as `YYYY-MM-DD` keys. */
function evidenceKeys(subjects: Subject[]): Set<string> {
  const keys = new Set<string>()
  for (const subject of subjects) {
    for (const week of subject.weeks) {
      for (const item of week.checklist) {
        if (item.doneAt) keys.add(dateKey(new Date(item.doneAt)))
      }
      for (const attempt of week.gate.attempts) {
        keys.add(dateKey(new Date(attempt.at)))
      }
    }
    for (const proof of subject.dayProofs) keys.add(dateKey(new Date(proof.at)))
    for (const concept of subject.concepts) {
      for (const check of concept.checks) keys.add(dateKey(new Date(check.at)))
    }
    for (const loop of subject.loops ?? []) {
      for (const log of loop.logs) keys.add(log.d)
    }
  }
  return keys
}

/**
 * A plain ratio of days with evidence, never a streak. Missing a day is not a
 * broken chain; it is one day out of seven.
 */
export function rhythmRatio(
  subjects: Subject[],
  now = Date.now(),
  window = RHYTHM_WINDOW_DAYS,
): { days: number; window: number } {
  const keys = evidenceKeys(subjects)
  const today = dateKey(new Date(now))
  let days = 0
  for (let offset = 0; offset < window; offset += 1) {
    if (keys.has(addDaysToKey(today, -offset))) days += 1
  }
  return { days, window }
}

function newestEvidenceAt(subjects: Subject[]): number {
  let newest = 0
  const keep = (value: number | undefined) => {
    if (value && value > newest) newest = value
  }
  for (const subject of subjects) {
    for (const week of subject.weeks) {
      for (const item of week.checklist) keep(item.doneAt)
      for (const attempt of week.gate.attempts) keep(attempt.at)
    }
    for (const proof of subject.dayProofs) keep(proof.at)
    for (const concept of subject.concepts) {
      for (const check of concept.checks) keep(check.at)
    }
    for (const loop of subject.loops ?? []) {
      for (const log of loop.logs) keep(keyToDate(log.d).getTime())
    }
  }
  return newest
}

/**
 * After a gap, Today offers a lighter version of the plan instead of a warning.
 * Derived from timestamps only: it never reads the pause state or the calendar.
 */
export function resumeLightly(subjects: Subject[], now = Date.now()): boolean {
  const newest = newestEvidenceAt(subjects)
  if (!newest) return false
  const days = Math.round(
    (startOfLocalDay(new Date(now)) - startOfLocalDay(new Date(newest))) / 86_400_000,
  )
  return days >= RESUME_AFTER_DAYS
}

/**
 * At most three whole activities fit a sitting. When an oversized Build task is
 * already on screen, it keeps its slot and two loops are offered beside it.
 */
export function todaysPractice(
  subject: Subject,
  now = Date.now(),
  reserveBuildSlot = false,
): PracticeLoop[] {
  const cap = reserveBuildSlot ? MAX_TODAY_LOOPS - 1 : MAX_TODAY_LOOPS
  return dueLoops(subject, now).slice(0, Math.max(1, cap))
}
