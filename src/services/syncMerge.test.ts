import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import { mergeAppData } from './syncMerge'

function seed() {
  return createSeedData()
}

describe('cloud sync merge', () => {
  it('never un-earns a checked task and keeps the earliest check time', () => {
    const local = seed()
    const remote = seed()
    const week = local.subjects[0]!.weeks[0]!
    week.checklist[0] = { ...week.checklist[0]!, done: true, doneAt: 1000 }
    const remoteWeek = remote.subjects[0]!.weeks[0]!
    remoteWeek.checklist[0] = { ...remoteWeek.checklist[0]!, done: false, doneAt: undefined }

    const merged = mergeAppData(local, remote)
    const item = merged.subjects[0]!.weeks[0]!.checklist[0]!
    expect(item.done).toBe(true)
    expect(item.doneAt).toBe(1000)
  })

  it('lets the newest action win when a task is unchecked', () => {
    const local = seed()
    const remote = seed()
    const localWeek = local.subjects[0]!.weeks[0]!
    localWeek.checklist[0] = {
      ...localWeek.checklist[0]!,
      done: true,
      doneAt: 1000,
      touchedAt: 1000,
    }
    const remoteWeek = remote.subjects[0]!.weeks[0]!
    remoteWeek.checklist[0] = {
      ...remoteWeek.checklist[0]!,
      done: false,
      doneAt: undefined,
      touchedAt: 2000,
    }

    const merged = mergeAppData(local, remote)
    const item = merged.subjects[0]!.weeks[0]!.checklist[0]!
    expect(item.done).toBe(false)
    expect(item.doneAt).toBeUndefined()
  })

  it('keeps a passed checkpoint passed and takes the first pass time', () => {
    const local = seed()
    const remote = seed()
    const localWeek = local.subjects[0]!.weeks[0]!
    localWeek.gate = {
      ...localWeek.gate,
      checks: { explain: true, build: true, finish: true, debug: true },
      passedAt: 500,
    }
    const remoteWeek = remote.subjects[0]!.weeks[0]!
    remoteWeek.gate = { ...remoteWeek.gate, checks: undefined, passedAt: undefined }

    const merged = mergeAppData(local, remote)
    const gate = merged.subjects[0]!.weeks[0]!.gate
    expect(gate.checks?.debug).toBe(true)
    expect(gate.passedAt).toBe(500)
  })

  it('keeps the card with more reviews and the higher review steps', () => {
    const local = seed()
    const remote = seed()
    const card = {
      id: 'card-test',
      front: 'front',
      back: 'back',
      tags: ['bug'],
      source: 'mistake' as const,
      scheduleStep: 3,
      dueAt: 9000,
      lapses: 1,
      reviews: 4,
      createdAt: 100,
      updatedAt: 400,
    }
    local.subjects[0]!.cards = [card]
    remote.subjects[0]!.cards = [{ ...card, scheduleStep: 1, dueAt: 1000, reviews: 1, updatedAt: 300 }]

    const merged = mergeAppData(local, remote)
    const result = merged.subjects[0]!.cards.find((entry) => entry.id === 'card-test')!
    expect(result.reviews).toBe(4)
    expect(result.scheduleStep).toBe(3)
    expect(result.dueAt).toBe(9000)
  })

  it('does not resurrect a week that sits in the trash', () => {
    const local = seed()
    const remote = seed()
    const week = local.subjects[0]!.weeks[0]!
    local.subjects[0]!.weeks = local.subjects[0]!.weeks.filter((entry) => entry.id !== week.id)
    local.trash = [
      {
        id: 'trash-1',
        kind: 'week',
        deletedAt: 2000,
        label: week.title,
        subjectId: local.subjects[0]!.id,
        subjectName: local.subjects[0]!.name,
        payload: week,
        counts: {},
      },
    ]

    const merged = mergeAppData(local, remote)
    expect(merged.subjects[0]!.weeks.some((entry) => entry.id === week.id)).toBe(false)
  })

  it('keeps device-local planning, theme and prompt edits', () => {
    const local = seed()
    const remote = seed()
    local.planner.sessionMinutes = 60
    local.prefs.theme = 'light'
    local.promptOverrides['skill-x'] = 'local edit'
    remote.planner.sessionMinutes = 120
    remote.prefs.theme = 'dark'
    remote.promptOverrides['skill-x'] = 'remote edit'

    const merged = mergeAppData(local, remote)
    expect(merged.planner.sessionMinutes).toBe(60)
    expect(merged.prefs.theme).toBe('light')
    expect(merged.promptOverrides['skill-x']).toBe('local edit')
  })

  it('does not resurrect evidence covered by a newer week reset', () => {
    const local = seed()
    const remote = seed()
    const weekId = local.subjects[0]!.weeks[0]!.id
    local.subjects[0]!.progressResets = [{ scope: 'week', weekId, at: 1000 }]

    const remoteSubject = remote.subjects[0]!
    const remoteWeek = remoteSubject.weeks[0]!
    remoteWeek.checklist = remoteWeek.checklist.map((item) => ({
      ...item,
      done: true,
      doneAt: 100,
      touchedAt: 100,
    }))
    remoteWeek.gate = {
      attempts: [
        {
          at: 100,
          passed: true,
          checks: { explain: true, build: true, finish: true, debug: true },
        },
      ],
      passedAt: 100,
      checks: { explain: true, build: true, finish: true, debug: true },
    }
    remoteSubject.dayProofs = [{ weekId, day: 1, at: 100, outcome: 'cold' }]
    remoteSubject.concepts = remoteSubject.concepts.map((concept) =>
      concept.weekId === weekId
        ? {
            ...concept,
            checks: [{ at: 100, outcome: 'cold' as const }],
            step: 0,
            dueAt: 500,
            updatedAt: 100,
          }
        : concept,
    )
    remoteSubject.cards = remoteSubject.cards.map((card) =>
      card.weekId === weekId
        ? { ...card, scheduleStep: 2, dueAt: 500, reviews: 2, updatedAt: 100 }
        : card,
    )
    remoteSubject.exploreSessions = [
      {
        id: 's1',
        weekId,
        day: 1,
        allowance: 45,
        activities: [],
        status: 'done',
        createdAt: 100,
        updatedAt: 100,
        completedAt: 100,
      },
    ]

    const merged = mergeAppData(local, remote).subjects[0]!
    expect(merged.weeks[0]!.checklist.every((item) => !item.done)).toBe(true)
    expect(merged.weeks[0]!.gate.passedAt).toBeUndefined()
    expect(merged.dayProofs).toEqual([])
    expect(merged.concepts.find((concept) => concept.weekId === weekId)?.checks).toEqual([])
    expect(merged.cards.find((card) => card.weekId === weekId)?.reviews).toBe(0)
    expect(merged.exploreSessions[0]!.status).toBe('cleared')
  })

  it('keeps evidence created after a reset watermark', () => {
    const local = seed()
    const remote = seed()
    const weekId = local.subjects[0]!.weeks[0]!.id
    local.subjects[0]!.progressResets = [{ scope: 'week', weekId, at: 1000 }]
    const remoteWeek = remote.subjects[0]!.weeks[0]!
    const build = remoteWeek.checklist.find((item) => item.context === 'build')!
    remoteWeek.checklist = remoteWeek.checklist.map((item) =>
      item.id === build.id
        ? { ...item, done: true, doneAt: 2000, touchedAt: 2000 }
        : item,
    )
    remote.subjects[0]!.exploreSessions = [
      {
        id: 's1',
        weekId,
        day: 1,
        allowance: 45,
        activities: [],
        status: 'done',
        createdAt: 1500,
        updatedAt: 2000,
        completedAt: 2000,
      },
    ]

    const merged = mergeAppData(local, remote).subjects[0]!
    expect(merged.weeks[0]!.checklist.find((item) => item.id === build.id)?.done).toBe(true)
    expect(merged.exploreSessions[0]!.status).toBe('done')
  })

  it('keeps the newest Explore session state and the earliest creation time', () => {
    const local = seed()
    const remote = seed()
    const weekId = local.subjects[0]!.weeks[0]!.id
    const base = {
      id: 'session-shared',
      weekId,
      day: 1 as const,
      allowance: 45 as const,
      activities: [],
      status: 'ready' as const,
      createdAt: 100,
      updatedAt: 100,
    }
    local.subjects[0]!.exploreSessions = [{ ...base, createdAt: 50, updatedAt: 100 }]
    remote.subjects[0]!.exploreSessions = [
      {
        ...base,
        createdAt: 100,
        updatedAt: 300,
        status: 'done',
        completedAt: 300,
      },
    ]

    const merged = mergeAppData(local, remote).subjects[0]!
    const session = merged.exploreSessions.find((entry) => entry.id === base.id)!
    expect(session.status).toBe('done')
    expect(session.completedAt).toBe(300)
    expect(session.createdAt).toBe(50)
  })

  it('unions daily items and fills missing bug notes without overwriting today', () => {
    const local = seed()
    const remote = seed()
    local.dailyLog['2026-11-26'] = { items: ['a'] }
    remote.dailyLog['2026-11-26'] = { items: ['a', 'b'] }
    local.bugLog['2026-11-26'] = 'local fix'
    remote.bugLog['2026-11-26'] = 'remote fix'
    remote.bugLog['2026-11-25'] = 'older fix'

    const merged = mergeAppData(local, remote)
    expect(merged.dailyLog['2026-11-26']!.items.sort()).toEqual(['a', 'b'])
    expect(merged.bugLog['2026-11-26']).toBe('local fix')
    expect(merged.bugLog['2026-11-25']).toBe('older fix')
  })

  it('does not resurrect a track deleted on this device', () => {
    const local = seed()
    const remote = seed()
    const id = local.subjects[0]!.id
    local.subjects = []
    local.trackTombstones = { [id]: { at: 100, deleted: true } }

    const merged = mergeAppData(local, remote)
    expect(merged.subjects.some((subject) => subject.id === id)).toBe(false)
    expect(merged.trackTombstones[id]).toEqual({ at: 100, deleted: true })
  })

  it('does not resurrect a track deleted on the other device', () => {
    const local = seed()
    const remote = seed()
    const id = local.subjects[0]!.id
    remote.subjects = []
    remote.trackTombstones = { [id]: { at: 100, deleted: true } }

    const merged = mergeAppData(local, remote)
    expect(merged.subjects.some((subject) => subject.id === id)).toBe(false)
  })

  it('brings a track back after a deliberate newer restore', () => {
    const local = seed()
    const remote = seed()
    const id = local.subjects[0]!.id
    remote.subjects = []
    remote.trackTombstones = { [id]: { at: 100, deleted: true } }
    local.trackTombstones = { [id]: { at: 200, deleted: false } }

    const merged = mergeAppData(local, remote)
    expect(merged.subjects.some((subject) => subject.id === id)).toBe(true)
    expect(merged.trackTombstones[id]).toEqual({ at: 200, deleted: false })
    expect(merged.activeSubjectId).toBe(id)
  })

  it('keeps practice logged on both devices and the higher level', () => {
    const local = seed()
    const remote = seed()
    const base = {
      id: 'loop-1',
      title: 'Name the tree',
      instruction: '',
      cadence: 'daily' as const,
      estimate: { min: 5, max: 10 },
      level: 1,
      consecutiveEasyCount: 1,
      archived: false,
      createdAt: 0,
      updatedAt: 10,
      logs: [{ d: '2026-09-07', r: 'easy' as const }],
    }
    local.subjects[0]!.loops = [base]
    remote.subjects[0]!.loops = [
      {
        ...base,
        level: 3,
        consecutiveEasyCount: 2,
        updatedAt: 20,
        logs: [{ d: '2026-09-08', r: 'hard' as const }],
      },
    ]

    const merged = mergeAppData(local, remote)
    const loops = merged.subjects[0]!.loops
    expect(loops).toHaveLength(1)
    expect(loops[0]!.logs.map((log) => log.d)).toEqual(['2026-09-07', '2026-09-08'])
    expect(loops[0]!.level).toBe(3)
  })

  it('applies a loop reset after the merge', () => {
    const local = seed()
    const remote = seed()
    const at = new Date(2026, 8, 7).getTime()
    const base = {
      id: 'loop-1',
      title: 'Name the tree',
      instruction: '',
      cadence: 'daily' as const,
      estimate: { min: 5, max: 10 },
      level: 2,
      consecutiveEasyCount: 3,
      archived: false,
      createdAt: 0,
      updatedAt: 0,
      logs: [{ d: '2026-09-06', r: 'easy' as const }],
    }
    local.subjects[0]!.loops = [base]
    local.subjects[0]!.loopResetAt = at
    remote.subjects[0]!.loops = [base]

    const merged = mergeAppData(local, remote)
    expect(merged.subjects[0]!.loops[0]!.logs).toEqual([])
    expect(merged.subjects[0]!.loopResetAt).toBe(at)
  })
})
