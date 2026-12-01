import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import type { DaySlot, Resource, Subject } from '../types/schema'
import { composeSession, doneExploreSessions, REVIEW_ESTIMATE, BOOK_ESTIMATE } from './sessions'

const NOW = new Date(2026, 10, 27, 12).getTime()

function subject(): Subject {
  const data = createSeedData()
  return data.subjects[0]!
}

function firstBuildDay(week: Subject['weeks'][number]): DaySlot {
  return week.checklist.find((item) => item.context === 'build')!.day ?? 1
}

describe('Build composition', () => {
  it('prioritises the first unchecked Build task and uses whole activities', () => {
    const current = subject()
    const week = current.weeks[0]!
    const day = firstBuildDay(week)
    const recommendation = composeSession({
      subject: current,
      week,
      day,
      kind: 'build',
      allowance: 120,
      now: NOW,
      online: true,
    })

    expect(recommendation.activities[0]!.ref.type).toBe('task')
    expect(recommendation.activities[0]!.ref.id).toBe(
      week.checklist.find((item) => item.context === 'build' && !item.done)!.id,
    )
    expect(recommendation.activities.length).toBeLessThanOrEqual(3)
    expect(recommendation.activities.every((activity) => activity.ref.type === 'task')).toBe(true)
    expect(recommendation.overflow).toBe(false)
  })

  it('keeps an oversized next Build task visible and honest', () => {
    const current = subject()
    const week = current.weeks[0]!
    const day = firstBuildDay(week)
    const task = week.checklist.find((item) => item.context === 'build')!
    task.estimate = { min: 50, max: 70 }

    const recommendation = composeSession({
      subject: current,
      week,
      day,
      kind: 'build',
      allowance: 20,
      now: NOW,
      online: true,
    })
    expect(recommendation.activities[0]!.ref.id).toBe(task.id)
    expect(recommendation.activities).toHaveLength(1)
    expect(recommendation.overflow).toBe(true)
    expect(recommendation.estimate).toEqual({ min: 50, max: 70 })
  })

  it('adds only later Build tasks that fit the upper bound', () => {
    const current = subject()
    const week = current.weeks[0]!
    const day = firstBuildDay(week)
    for (const item of week.checklist.filter((entry) => entry.context === 'build')) {
      item.estimate = { min: 15, max: 20 }
    }

    const one = composeSession({
      subject: current,
      week,
      day,
      kind: 'build',
      allowance: 20,
      now: NOW,
      online: true,
    })
    const three = composeSession({
      subject: current,
      week,
      day,
      kind: 'build',
      allowance: 60,
      now: NOW,
      online: true,
    })
    expect(one.activities).toHaveLength(1)
    expect(three.activities).toHaveLength(3)
  })
})

describe('Explore composition', () => {
  function exploreSubject(): { subject: Subject; week: Subject['weeks'][number]; day: DaySlot } {
    const current = subject()
    const week = current.weeks[0]!
    const day = week.checklist.find((item) => item.context === 'explore')!.day ?? 1
    const dueConcept = current.concepts.find((concept) => concept.weekId === week.id)!
    current.concepts = current.concepts.map((concept) =>
      concept.id === dueConcept.id ? { ...concept, dueAt: NOW - 1000 } : concept,
    )
    const resource: Resource = {
      id: 'resource-linked',
      title: 'A short explainer',
      url: 'https://example.com/video',
      kind: 'video',
      tags: [],
      status: 'toRead',
      weekId: week.id,
      estimate: { min: 10, max: 15 },
    }
    current.resources = [resource, ...current.resources]
    return { subject: { ...current, cards: current.cards }, week, day }
  }

  it('prioritises due review, then Explore tasks, then linked resources', () => {
    const { subject: current, week, day } = exploreSubject()
    const recommendation = composeSession({
      subject: current,
      week,
      day,
      kind: 'explore',
      allowance: 120,
      now: NOW,
      online: true,
    })

    expect(recommendation.activities).toHaveLength(3)
    expect(recommendation.activities[0]!.ref.type).toBe('concept')
    expect(recommendation.activities[0]!.estimate).toEqual(REVIEW_ESTIMATE)
    expect(recommendation.activities[0]!.reason).toBe('Due for review')
    expect(recommendation.activities[1]!.ref.type).toBe('task')
    expect(recommendation.activities[2]!.ref.type).toBe('resource')
    expect(recommendation.activities[2]!.external).toBe(true)
  })

  it('excludes unknown-length resources from automatic fitting', () => {
    const { subject: current, week, day } = exploreSubject()
    current.resources = [
      {
        ...current.resources[0]!,
        id: 'unknown-length',
        estimate: undefined,
      },
      ...current.resources,
    ]
    const recommendation = composeSession({
      subject: current,
      week,
      day,
      kind: 'explore',
      allowance: 120,
      now: NOW,
      online: true,
    })
    expect(recommendation.activities.some((activity) => activity.ref.id === 'unknown-length')).toBe(
      false,
    )
  })

  it('hides external material offline but keeps local review available', () => {
    const { subject: current, week, day } = exploreSubject()
    const recommendation = composeSession({
      subject: current,
      week,
      day,
      kind: 'explore',
      allowance: 120,
      now: NOW,
      online: false,
    })
    expect(recommendation.activities.every((activity) => !activity.external)).toBe(true)
    expect(recommendation.activities[0]!.ref.type).toBe('concept')
  })

  it('uses the current book only when it fits and a connection exists', () => {
    const base = exploreSubject()
    const current: Subject = {
      ...base.subject,
      concepts: base.subject.concepts.map((concept) => ({ ...concept, dueAt: 0 })),
      resources: [],
      exploreSessions: [],
    }
    const week = {
      ...base.week,
      checklist: base.week.checklist.filter((item) => item.context === 'build'),
    }
    const day = base.day
    const rec = composeSession({
      subject: current,
      week,
      day,
      kind: 'explore',
      allowance: 120,
      now: NOW,
      online: true,
    })
    // The book comes from AppData, not Subject, so a book-only composition is
    // represented by the optional books argument.
    expect(rec.activities.some((activity) => activity.ref.type === 'book')).toBe(false)

    const withBook = composeSession({
      subject: current,
      week,
      day,
      kind: 'explore',
      allowance: 120,
      now: NOW,
      online: true,
      books: [
        {
          id: 'book-linked',
          title: 'The Design of Everyday Things',
          author: 'Don Norman',
          pillar: 'Design',
          url: 'https://example.com/book',
          totalChapters: 10,
          currentChapter: 2,
          status: 'reading',
          weekFrom: 1,
          weekTo: 3,
        },
      ],
    })
    expect(withBook.activities.some((activity) => activity.ref.type === 'book')).toBe(true)
    expect(withBook.activities.find((activity) => activity.ref.type === 'book')?.estimate).toEqual(
      BOOK_ESTIMATE,
    )

    const offline = composeSession({
      subject: current,
      week,
      day,
      kind: 'explore',
      allowance: 120,
      now: NOW,
      online: false,
      books: [
        {
          id: 'book-linked',
          title: 'The Design of Everyday Things',
          author: 'Don Norman',
          pillar: 'Design',
          url: 'https://example.com/book',
          totalChapters: 10,
          currentChapter: 2,
          status: 'reading',
          weekFrom: 1,
          weekTo: 3,
        },
      ],
    })
    expect(offline.activities.some((activity) => activity.ref.type === 'book')).toBe(false)
  })
})

describe('Explore evidence', () => {
  it('counts only done sessions and can scope to one week', () => {
    const current = subject()
    current.exploreSessions = [
      {
        id: 'ready',
        weekId: current.weeks[0]!.id,
        day: 1,
        allowance: 45,
        activities: [],
        status: 'ready',
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 'done',
        weekId: current.weeks[0]!.id,
        day: 1,
        allowance: 45,
        activities: [],
        status: 'done',
        createdAt: 1,
        updatedAt: 2,
        completedAt: 2,
      },
      {
        id: 'cleared',
        weekId: current.weeks[1]!.id,
        day: 1,
        allowance: 45,
        activities: [],
        status: 'cleared',
        createdAt: 1,
        updatedAt: 3,
      },
    ]
    expect(doneExploreSessions(current).map((session) => session.id)).toEqual(['done'])
    expect(doneExploreSessions(current, current.weeks[0]!.id).map((session) => session.id)).toEqual([
      'done',
    ])
  })
})
