import type {
  ChecklistItem,
  Concept,
  DaySlot,
  Overrides,
  Subject,
  Week,
} from '../types/schema'

export interface LearningPosition {
  week: Week
  /** The first unfinished Build lesson. Null means the week is ready for its checkpoint. */
  day: DaySlot | null
}

export interface PrerequisiteConcept {
  concept: Concept
  state: 'cold' | 'warm' | 'unproved'
}

export interface PrerequisiteSummary {
  /** Prerequisite weeks that are not mastered yet. */
  required: Week[]
  outcomes: string[]
  concepts: PrerequisiteConcept[]
}

export function buildItems(week: Week): ChecklistItem[] {
  return week.checklist.filter((item) => item.context === 'build')
}

export function exploreItems(week: Week): ChecklistItem[] {
  return week.checklist.filter((item) => item.context === 'explore')
}

/** An empty week never earns practical mastery by vacuous truth. */
export function isBuildComplete(week: Week): boolean {
  const items = buildItems(week)
  return items.length > 0 && items.every((item) => item.done)
}

/**
 * A new pass needs complete Build evidence. A v9 pass carries
 * `legacyMasteryAt`, so upgrading never relocks a learner.
 */
export function isWeekMastered(week: Week): boolean {
  if (week.legacyMasteryAt !== undefined) return true
  return Boolean(week.gate.passedAt) && isBuildComplete(week)
}

export function canPassCheckpoint(week: Week): boolean {
  return isBuildComplete(week)
}

function available(week: Week, weeks: Week[], overrides: Overrides): boolean {
  if (overrides.weeks[week.id]) return true
  if (week.prerequisiteWeekIds.length === 0) return true
  return week.prerequisiteWeekIds.every((id) => {
    const prerequisite = weeks.find((entry) => entry.id === id)
    return prerequisite ? isWeekMastered(prerequisite) : false
  })
}

function firstUnfinishedBuildDay(week: Week): DaySlot | null {
  const unfinished = buildItems(week).filter((item) => !item.done)
  if (unfinished.length === 0) return null
  const days = unfinished
    .map((item) => item.day)
    .filter((day): day is DaySlot => day !== undefined)
    .sort((a, b) => a - b)
  return days[0] ?? 1
}

/**
 * The practical place to resume. Optional Explore work never changes it, and a
 * calendar date never selects it.
 */
export function currentLearningPosition(
  subject: Subject,
  overrides: Overrides,
): LearningPosition | undefined {
  const ordered = [...subject.weeks].sort((a, b) => a.weekNumber - b.weekNumber)
  for (const week of ordered) {
    if (!available(week, subject.weeks, overrides) || isWeekMastered(week)) continue
    return { week, day: firstUnfinishedBuildDay(week) }
  }
  return undefined
}

function conceptState(concept: Concept): PrerequisiteConcept['state'] {
  const latest = concept.checks[concept.checks.length - 1]
  if (!latest) return 'unproved'
  if (latest.outcome === 'cold') return 'cold'
  if (latest.outcome === 'warm') return 'warm'
  return 'unproved'
}

export function prerequisitesFor(
  week: Week,
  weeks: Week[],
  concepts: Concept[],
): PrerequisiteSummary {
  const prerequisites = week.prerequisiteWeekIds
    .map((id) => weeks.find((entry) => entry.id === id))
    .filter((entry): entry is Week => Boolean(entry))
  const required = prerequisites.filter((entry) => !isWeekMastered(entry))
  const weekIds = new Set(prerequisites.map((entry) => entry.id))
  return {
    required,
    outcomes: prerequisites.flatMap((entry) => entry.outcomes),
    concepts: concepts
      .filter((concept) => weekIds.has(concept.weekId))
      .map((concept) => ({ concept, state: conceptState(concept) })),
  }
}
