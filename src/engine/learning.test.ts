import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import type { DaySlot, Subject, Week } from '../types/schema'
import {
  buildItems,
  canPassCheckpoint,
  currentLearningPosition,
  exploreItems,
  isBuildComplete,
  isWeekMastered,
  prerequisitesFor,
} from './learning'

function cloneWeek(week: Week): Week {
  return structuredClone(week)
}

function markBuildDone(week: Week): Week {
  return {
    ...week,
    checklist: week.checklist.map((item) =>
      item.context === 'build' ? { ...item, done: true, doneAt: 100 } : item,
    ),
  }
}

describe('Build and Explore evidence', () => {
  it('keeps optional Explore work separate from practical completion', () => {
    const seed = createSeedData()
    const week = seed.subjects[0]!.weeks[0]!
    const exploreOnly = {
      ...week,
      checklist: week.checklist.map((item) =>
        item.context === 'explore' ? { ...item, done: true } : { ...item, done: false },
      ),
    }

    expect(buildItems(exploreOnly).every((item) => !item.done)).toBe(true)
    expect(exploreItems(exploreOnly).every((item) => item.done)).toBe(true)
    expect(isBuildComplete(exploreOnly)).toBe(false)
    expect(canPassCheckpoint(exploreOnly)).toBe(false)
    expect(isWeekMastered({ ...exploreOnly, gate: { attempts: [], passedAt: 50 } })).toBe(false)
  })

  it('requires Build work before a new checkpoint can pass', () => {
    const seed = createSeedData()
    const week = markBuildDone(seed.subjects[0]!.weeks[0]!)
    expect(isBuildComplete(week)).toBe(true)
    expect(canPassCheckpoint(week)).toBe(true)
  })

  it('never masters a zero-Build week or an unconditional legacy pass by accident', () => {
    const seed = createSeedData()
    const week = seed.subjects[0]!.weeks[0]!
    const exploreOnly = {
      ...week,
      checklist: week.checklist
        .filter((item) => item.context === 'explore')
        .map((item) => ({ ...item, done: true })),
    }

    expect(canPassCheckpoint(exploreOnly)).toBe(false)
    expect(isWeekMastered({ ...exploreOnly, gate: { attempts: [], passedAt: 99 } })).toBe(false)
    expect(
      isWeekMastered({
        ...exploreOnly,
        gate: { attempts: [], passedAt: 99 },
        legacyMasteryAt: 99,
      }),
    ).toBe(true)
  })

  it('preserves a grandfathered v9 mastery even when Build work is incomplete', () => {
    const seed = createSeedData()
    const week = cloneWeek(seed.subjects[0]!.weeks[0]!)
    const legacy = {
      ...week,
      checklist: week.checklist.map((item) => ({ ...item, done: false })),
      gate: { attempts: [], passedAt: 500 },
      legacyMasteryAt: 500,
    }
    expect(isWeekMastered(legacy)).toBe(true)
    expect(canPassCheckpoint(legacy)).toBe(false)
  })
})

describe('current learning position', () => {
  it('uses the first unfinished Build lesson, never an optional Explore item', () => {
    const seed = createSeedData()
    const subject = seed.subjects[0]!
    const week = subject.weeks[0]!
    const buildDays = buildItems(week)
      .map((item) => item.day)
      .filter((day): day is DaySlot => day !== undefined)
    const firstDay = Math.min(...buildDays)

    const withExploreChecked: Subject = {
      ...subject,
      weeks: subject.weeks.map((entry) =>
        entry.id === week.id
          ? {
              ...entry,
              checklist: entry.checklist.map((item) =>
                item.context === 'explore' ? { ...item, done: true } : item,
              ),
            }
          : entry,
      ),
    }

    const position = currentLearningPosition(withExploreChecked, seed.overrides)
    expect(position?.week.id).toBe(week.id)
    expect(position?.day).toBe(firstDay)

    const firstBuild = buildItems(week).find((item) => item.day === firstDay)!
    const checkedFirst: Subject = {
      ...withExploreChecked,
      weeks: withExploreChecked.weeks.map((entry) =>
        entry.id === week.id
          ? {
              ...entry,
              checklist: entry.checklist.map((item) =>
                item.id === firstBuild.id ? { ...item, done: true } : item,
              ),
            }
          : entry,
      ),
    }
    expect(currentLearningPosition(checkedFirst, seed.overrides)?.day).not.toBe(firstDay)
  })

  it('returns a checkpoint position when every Build task is done', () => {
    const seed = createSeedData()
    const subject = seed.subjects[0]!
    const week = markBuildDone(subject.weeks[0]!)
    const next: Subject = {
      ...subject,
      weeks: subject.weeks.map((entry) => (entry.id === week.id ? week : entry)),
    }
    expect(currentLearningPosition(next, seed.overrides)).toMatchObject({
      week: { id: week.id },
      day: null,
    })
  })

  it('moves to the next week only after mastery or an audited override', () => {
    const seed = createSeedData()
    const subject = seed.subjects[0]!
    const weeks = [...subject.weeks].sort((a, b) => a.weekNumber - b.weekNumber)
    const first = markBuildDone(weeks[0]!)
    const mastered: Subject = {
      ...subject,
      weeks: subject.weeks.map((entry) =>
        entry.id === first.id ? { ...first, gate: { attempts: [], passedAt: 200 } } : entry,
      ),
    }
    expect(currentLearningPosition(mastered, seed.overrides)?.week.id).toBe(weeks[1]!.id)
  })
})

describe('prerequisites', () => {
  it('names expected abilities and maps concept proof states', () => {
    const seed = createSeedData()
    const subject = seed.subjects[0]!
    const weeks = [...subject.weeks].sort((a, b) => a.weekNumber - b.weekNumber)
    const second = weeks[1]!
    const concepts = subject.concepts
      .filter((concept) => concept.weekId === weeks[0]!.id)
      .map((concept, index) => ({
        ...concept,
        checks:
          index === 0
            ? [{ at: 10, outcome: 'cold' as const }]
            : index === 1
              ? [{ at: 10, outcome: 'warm' as const }]
              : [],
      }))

    const summary = prerequisitesFor(second, weeks, concepts)
    expect(summary.required.map((week) => week.id)).toEqual([weeks[0]!.id])
    expect(summary.outcomes).toEqual(weeks[0]!.outcomes)
    expect(summary.concepts[0]!.state).toBe('cold')
    expect(summary.concepts[1]!.state).toBe('warm')
    expect(summary.concepts[2]!.state).toBe('unproved')
  })
})
