import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import type { DayProof, ExploreSession, Subject } from '../types/schema'
import { addProgressReset, applyProgressResets, mergeProgressResets } from './resets'

function seedSubject(): Subject {
  const data = createSeedData()
  const subject = data.subjects[0]!
  const week = subject.weeks[0]!
  const build = week.checklist.find((item) => item.context === 'build')!
  const doneChecklist = week.checklist.map((item) => ({
    ...item,
    done: true,
    doneAt: 100,
    touchedAt: 100,
  }))
  const proof: DayProof = { weekId: week.id, day: build.day!, at: 100, outcome: 'cold' }
  const session: ExploreSession = {
    id: 'session-1',
    weekId: week.id,
    day: build.day!,
    allowance: 45,
    activities: [],
    status: 'done',
    createdAt: 100,
    updatedAt: 100,
    completedAt: 100,
  }
  return {
    ...subject,
    weeks: subject.weeks.map((entry) =>
      entry.id === week.id
        ? {
            ...entry,
            checklist: doneChecklist,
            gate: {
              attempts: [{ at: 100, passed: true, checks: { explain: true, build: true, finish: true, debug: true } }],
              passedAt: 100,
              checks: { explain: true, build: true, finish: true, debug: true },
            },
            legacyMasteryAt: 100,
          }
        : entry,
    ),
    concepts: subject.concepts.map((concept) =>
      concept.weekId === week.id
        ? {
            ...concept,
            checks: [{ at: 100, outcome: 'cold' as const }],
            step: 0,
            dueAt: 500,
            updatedAt: 100,
          }
        : concept,
    ),
    cards: subject.cards.map((card) =>
      card.weekId === week.id
        ? { ...card, scheduleStep: 2, dueAt: 500, reviews: 2, updatedAt: 100 }
        : card,
    ),
    dayProofs: [proof],
    exploreSessions: [session],
    progressResets: [],
  }
}

describe('scoped reset watermarks', () => {
  it('a day reset clears only that day and keeps week-level mastery', () => {
    const subject = seedSubject()
    const week = subject.weeks[0]!
    const firstBuild = week.checklist.find((item) => item.context === 'build')!
    const nextBuild = week.checklist.find(
      (item) => item.context === 'build' && item.day !== firstBuild.day,
    )!

    const reset = applyProgressResets(
      addProgressReset(subject, { scope: 'day', weekId: week.id, day: firstBuild.day, at: 1000 }),
    )
    const updatedWeek = reset.weeks[0]!
    expect(updatedWeek.checklist.find((item) => item.id === firstBuild.id)?.done).toBe(false)
    expect(updatedWeek.checklist.find((item) => item.id === nextBuild.id)?.done).toBe(true)
    expect(updatedWeek.gate.passedAt).toBe(100)
    expect(updatedWeek.legacyMasteryAt).toBe(100)
    expect(reset.dayProofs).toEqual([])
    expect(reset.exploreSessions[0]!.status).toBe('cleared')
    expect(reset.concepts.find((concept) => concept.weekId === week.id)?.checks).toHaveLength(1)
  })

  it('a week reset clears practical, concept, card and Explore evidence', () => {
    const subject = seedSubject()
    const week = subject.weeks[0]!
    const reset = applyProgressResets(
      addProgressReset(subject, { scope: 'week', weekId: week.id, at: 1000 }),
    )
    const updated = reset.weeks[0]!
    expect(updated.checklist.every((item) => !item.done)).toBe(true)
    expect(updated.checklist.every((item) => item.touchedAt === 1000)).toBe(true)
    expect(updated.gate.passedAt).toBeUndefined()
    expect(updated.gate.attempts).toEqual([])
    expect(updated.legacyMasteryAt).toBeUndefined()
    expect(reset.dayProofs).toEqual([])
    expect(reset.concepts.find((concept) => concept.weekId === week.id)).toMatchObject({
      checks: [],
      step: -1,
      dueAt: 0,
    })
    expect(reset.cards.find((card) => card.weekId === week.id)).toMatchObject({
      scheduleStep: 0,
      dueAt: 0,
      reviews: 0,
    })
    expect(reset.exploreSessions[0]!.status).toBe('cleared')
  })

  it('retains evidence earned after the reset watermark', () => {
    const subject = seedSubject()
    const week = subject.weeks[0]!
    const lateCheck = week.checklist[0]!
    const withLate: Subject = {
      ...subject,
      weeks: subject.weeks.map((entry) =>
        entry.id === week.id
          ? {
              ...entry,
              checklist: entry.checklist.map((item) =>
                item.id === lateCheck.id
                  ? { ...item, done: true, doneAt: 2000, touchedAt: 2000 }
                  : item,
              ),
            }
          : entry,
      ),
      exploreSessions: subject.exploreSessions.map((session) => ({
        ...session,
        status: 'done',
        updatedAt: 2000,
        completedAt: 2000,
      })),
    }
    const reset = applyProgressResets(
      addProgressReset(withLate, { scope: 'week', weekId: week.id, at: 1000 }),
    )
    expect(reset.weeks[0]!.checklist.find((item) => item.id === lateCheck.id)?.done).toBe(true)
    expect(reset.exploreSessions[0]!.status).toBe('done')
  })

  it('keeps the newest watermark for each scope', () => {
    const merged = mergeProgressResets(
      [{ scope: 'week', weekId: 'w1', at: 100 }],
      [
        { scope: 'week', weekId: 'w1', at: 300 },
        { scope: 'day', weekId: 'w1', day: 2, at: 200 },
      ],
    )
    expect(merged).toEqual([
      { scope: 'day', weekId: 'w1', day: 2, at: 200 },
      { scope: 'week', weekId: 'w1', at: 300 },
    ])
  })
})
