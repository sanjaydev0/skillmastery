import type {
  Book,
  DaySlot,
  Estimate,
  ExploreActivityRef,
  ExploreSession,
  LearningKind,
  SessionAllowance,
  Subject,
  Week,
} from '../types/schema'
import { dueConcepts } from './concepts'
import { addEstimates, estimateOf } from './estimates'
import { buildItems, exploreItems } from './learning'

export const REVIEW_ESTIMATE: Estimate = { min: 5, max: 10 }
export const CARD_ESTIMATE: Estimate = { min: 1, max: 2 }
export const BOOK_ESTIMATE: Estimate = { min: 25, max: 30 }
const MAX_ACTIVITIES = 3

export interface ComposerActivity {
  ref: ExploreActivityRef
  title: string
  reason: string
  estimate: Estimate
  external: boolean
}

export interface SessionRecommendation {
  activities: ComposerActivity[]
  estimate: Estimate
  /** The next Build task is honest but larger than the chosen allowance. */
  overflow: boolean
}

export interface ComposeSessionInput {
  subject: Subject
  week: Week
  day: DaySlot | null
  kind: LearningKind
  allowance: SessionAllowance
  now: number
  online: boolean
  books?: Book[]
}

export function doneExploreSessions(subject: Subject, weekId?: string): ExploreSession[] {
  return subject.exploreSessions
    .filter((session) => session.status === 'done' && (!weekId || session.weekId === weekId))
    .sort((a, b) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt))
}

function activityKey(ref: ExploreActivityRef): string {
  return `${ref.type}:${ref.id}`
}

function composeBuild(input: ComposeSessionInput): SessionRecommendation {
  const preferredDay = input.day
  const candidates = buildItems(input.week)
    .filter((item) => !item.done)
    .sort((a, b) => {
      if (preferredDay !== null) {
        const aPreferred = a.day === preferredDay ? 0 : 1
        const bPreferred = b.day === preferredDay ? 0 : 1
        if (aPreferred !== bPreferred) return aPreferred - bPreferred
      }
      return (a.day ?? 8) - (b.day ?? 8)
    })
  if (candidates.length === 0) {
    return { activities: [], estimate: { min: 0, max: 0 }, overflow: false }
  }

  const first = candidates[0]!
  const activities: ComposerActivity[] = [
    {
      ref: { type: 'task', id: first.id },
      title: first.label,
      reason: first.day === input.day ? 'Next Build task' : `Build task from lesson ${first.day ?? 1}`,
      estimate: estimateOf(first),
      external: false,
    },
  ]
  let max = estimateOf(first).max
  for (const item of candidates.slice(1)) {
    if (activities.length >= MAX_ACTIVITIES) break
    const estimate = estimateOf(item)
    if (max + estimate.max > input.allowance) continue
    activities.push({
      ref: { type: 'task', id: item.id },
      title: item.label,
      reason: 'Another Build task that fits',
      estimate,
      external: false,
    })
    max += estimate.max
  }
  return {
    activities,
    estimate: addEstimates(activities.map((activity) => activity.estimate)),
    overflow: estimateOf(first).max > input.allowance,
  }
}

function composeExplore(input: ComposeSessionInput): SessionRecommendation {
  const used = new Set<string>()
  const candidates: ComposerActivity[] = []
  const add = (activity: ComposerActivity) => {
    const key = activityKey(activity.ref)
    if (used.has(key)) return
    used.add(key)
    candidates.push(activity)
  }

  for (const concept of dueConcepts(input.subject.concepts, input.now)) {
    add({
      ref: { type: 'concept', id: concept.id },
      title: concept.term,
      reason: 'Due for review',
      estimate: REVIEW_ESTIMATE,
      external: false,
    })
  }

  const tasks = exploreItems(input.week)
    .filter((item) => !item.done && (input.day === null || item.day === input.day))
    .sort((a, b) => {
      const aPreferred = a.day === input.day ? 0 : 1
      const bPreferred = b.day === input.day ? 0 : 1
      if (aPreferred !== bPreferred) return aPreferred - bPreferred
      return (a.day ?? 8) - (b.day ?? 8)
    })
  for (const task of tasks) {
    add({
      ref: { type: 'task', id: task.id },
      title: task.label,
      reason: 'Linked to this lesson',
      estimate: estimateOf(task),
      external: false,
    })
  }

  const resources = input.subject.resources
    .filter(
      (resource) =>
        resource.weekId === input.week.id &&
        resource.status !== 'done' &&
        resource.estimate !== undefined,
    )
    .sort((a, b) => a.title.localeCompare(b.title))
  for (const resource of resources) {
    if (!input.online) continue
    add({
      ref: { type: 'resource', id: resource.id },
      title: resource.title,
      reason: 'Read or watch for this lesson',
      estimate: resource.estimate!,
      external: true,
    })
  }

  for (const book of input.books ?? []) {
    if (book.status === 'done') continue
    if (input.week.weekNumber < book.weekFrom || input.week.weekNumber > book.weekTo) continue
    if (!input.online) continue
    add({
      ref: { type: 'book', id: book.id },
      title: `Read ${book.title}`,
      reason: 'Your current book',
      estimate: BOOK_ESTIMATE,
      external: true,
    })
  }

  const activities: ComposerActivity[] = []
  let max = 0
  for (const candidate of candidates) {
    if (activities.length >= MAX_ACTIVITIES) break
    if (max + candidate.estimate.max > input.allowance) continue
    activities.push(candidate)
    max += candidate.estimate.max
  }

  return {
    activities,
    estimate: addEstimates(activities.map((activity) => activity.estimate)),
    overflow: false,
  }
}

/**
 * Compose a whole-activity session without a timer. The upper bound is used so
 * a suggestion never pretends the work will fit when it likely will not.
 */
export function composeSession(input: ComposeSessionInput): SessionRecommendation {
  return input.kind === 'build' ? composeBuild(input) : composeExplore(input)
}
