import type {
  ChecklistItem,
  DaySlot,
  Estimate,
  Subject,
  Week,
  Weekday,
} from '../types/schema'
import { weekdayOfSlot } from '../lib/courseClock'

export const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6]

export const DAY_SLOTS: DaySlot[] = [1, 2, 3, 4, 5, 6, 7]

export const DAY_LABELS: Record<Weekday, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
}

export function makeEstimate(min: number, max = min): Estimate {
  const low = Math.max(0, Math.round(min))
  const high = Math.max(low, Math.round(max))
  return { min: low, max: high }
}

/**
 * v1 stored a single `minutes` number. A task that says "60 minutes" in
 * practice takes 60–75, so the migration widens it by a small, predictable
 * margin instead of pretending the old number was exact.
 */
export function estimateForMinutes(minutes: number | undefined): Estimate {
  if (!minutes || minutes <= 0) return { min: 0, max: 0 }
  const spread = minutes >= 60 ? 15 : minutes >= 30 ? 10 : 5
  return makeEstimate(minutes, minutes + spread)
}

export function estimateOf(item: ChecklistItem): Estimate {
  if (item.estimate) return item.estimate
  return estimateForMinutes(item.minutes)
}

export function addEstimates(estimates: Estimate[]): Estimate {
  return estimates.reduce<Estimate>(
    (total, estimate) => ({ min: total.min + estimate.min, max: total.max + estimate.max }),
    { min: 0, max: 0 },
  )
}

export function sumItems(items: ChecklistItem[]): Estimate {
  return addEstimates(items.map(estimateOf))
}

export function formatEstimate(estimate: Estimate): string {
  if (estimate.max <= 0) return 'No estimate'
  if (estimate.max < 120) {
    return estimate.min === estimate.max
      ? `${estimate.max} min`
      : `${estimate.min}–${estimate.max} min`
  }
  const hours = (minutes: number) => {
    const value = minutes / 60
    return Number.isInteger(value) ? `${value}` : value.toFixed(1).replace(/\.0$/, '')
  }
  return estimate.min === estimate.max
    ? `${hours(estimate.max)} h`
    : `${hours(estimate.min)}–${hours(estimate.max)} h`
}

/** Aggregate display: an empty total is 0 min, not a missing estimate. */
export function formatTotal(estimate: Estimate): string {
  if (estimate.max <= 0) return '0 min'
  return formatEstimate(estimate)
}

export interface DaySummary {
  /** 1–7 inside the course week, independent of weekday names. */
  slot: DaySlot
  /** Retained for legacy schedule displays; never used for progression. */
  weekday: Weekday
  items: ChecklistItem[]
  /** Practical work only. */
  build: Estimate
  /** Optional Explore work, reported separately. */
  explore: Estimate
  planned: Estimate
  done: Estimate
}

export interface WeekSummary {
  days: DaySummary[]
  unassigned: ChecklistItem[]
  build: Estimate
  explore: Estimate
  planned: Estimate
  done: Estimate
  remaining: Estimate
}

/**
 * `startWeekday` only labels the legacy weekday strip. Lesson slots and
 * self-paced progression never depend on a calendar day.
 */
export function summariseWeek(week: Week, startWeekday: Weekday = 1): WeekSummary {
  const days: DaySummary[] = DAY_SLOTS.map((slot) => {
    const items = week.checklist.filter((item) => item.day === slot)
    return {
      slot,
      weekday: weekdayOfSlot(startWeekday, slot),
      items,
      build: sumItems(items.filter((item) => item.context === 'build')),
      explore: sumItems(items.filter((item) => item.context === 'explore')),
      planned: sumItems(items),
      done: sumItems(items.filter((item) => item.done)),
    }
  })
  const unassigned = week.checklist.filter((item) => item.day === undefined)
  const planned = sumItems(week.checklist)
  const done = sumItems(week.checklist.filter((item) => item.done))
  return {
    days,
    unassigned,
    build: sumItems(week.checklist.filter((item) => item.context === 'build')),
    explore: sumItems(week.checklist.filter((item) => item.context === 'explore')),
    planned,
    done,
    remaining: makeEstimate(planned.min - done.min, planned.max - done.max),
  }
}

export interface CourseTotals {
  /** Practical Build work is the course total. */
  planned: Estimate
  done: Estimate
  remaining: Estimate
  /** Optional Explore range, never counted as practical completion. */
  explorePlanned: Estimate
  exploreDone: Estimate
  items: number
  doneItems: number
  weeks: number
}

export function summariseSubject(subject: Subject): CourseTotals {
  const items = subject.weeks.flatMap((week) =>
    week.checklist.filter((item) => item.context === 'build'),
  )
  const explore = subject.weeks.flatMap((week) =>
    week.checklist.filter((item) => item.context === 'explore'),
  )
  const doneItems = items.filter((item) => item.done)
  const planned = sumItems(items)
  const done = sumItems(doneItems)
  return {
    planned,
    done,
    remaining: makeEstimate(planned.min - done.min, planned.max - done.max),
    explorePlanned: sumItems(explore),
    exploreDone: sumItems(explore.filter((item) => item.done)),
    items: items.length,
    doneItems: doneItems.length,
    weeks: subject.weeks.length,
  }
}
