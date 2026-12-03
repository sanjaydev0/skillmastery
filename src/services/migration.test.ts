import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import type { AppData, ChecklistItem, MasteryScores, Subject, Week } from '../types/schema'
import { DEFAULT_PLANNER, SCHEMA_VERSION } from '../types/schema'
import type { MigratableAppData } from './validation'
import { appDataSchema, migrateAppData, parseBackupJson } from './validation'

function stripEstimates(subject: Subject): Subject {
  return {
    ...subject,
    weeks: subject.weeks.map((week) => ({
      ...week,
      checklist: week.checklist.map((item) => {
        const legacy: ChecklistItem = { ...item }
        delete legacy.estimate
        return legacy
      }),
    })),
  }
}

function v1Payload(): MigratableAppData {
  const seed = createSeedData()
  const {
    planner: _planner,
    promptOverrides: _prompts,
    journey: _journey,
    dayPlans: _dayPlans,
    trash: _trash,
    ...rest
  } = seed
  return {
    ...rest,
    schemaVersion: 1,
    subjects: rest.subjects.map(stripEstimates),
  } as MigratableAppData
}

function v2Payload(): MigratableAppData {
  const seed = createSeedData()
  const { promptOverrides: _prompts, journey: _journey, dayPlans: _dayPlans, trash: _trash, ...rest } = seed
  return {
    ...rest,
    schemaVersion: 2,
  } as MigratableAppData
}

function v3Payload(): MigratableAppData {
  const seed = createSeedData()
  const { journey: _journey, dayPlans: _dayPlans, trash: _trash, ...rest } = seed
  return {
    ...rest,
    schemaVersion: 3,
    planner: {
      weekdayActiveMinutes: 120,
      weekdayPassiveMinutes: 30,
      weekendActiveMinutes: 60,
      weekendPassiveMinutes: 15,
      studyDays: [1, 2, 3, 4, 5, 6],
      bufferDay: 0,
      sessionMinutes: 30,
    },
  } as unknown as MigratableAppData
}

describe('legacy planner migration', () => {
  it('accepts old capacity fields, drops them and keeps the nearest session allowance', () => {
    const migrated = migrateAppData(v3Payload())
    expect(migrated.planner).toEqual({ sessionMinutes: 20 })
    expect('weekdayActiveMinutes' in migrated.planner).toBe(false)
    expect('weeklyActiveMinutes' in migrated.planner).toBe(false)
  })

  it('adds an unstarted journey, empty day plans and an empty trash', () => {
    const migrated = migrateAppData(v3Payload())
    expect(migrated.journey).toEqual({
      startedAt: null,
      startWeekday: 1,
      pauses: [],
      gameLayer: false,
      onboardedAt: null,
    })
    expect(migrated.dayPlans).toEqual({})
    expect(migrated.trash).toEqual([])
    expect(migrated.bugLog).toEqual({})
  })

  it('keeps day cards that a v3 payload already carried', () => {
    const payload = v3Payload()
    payload.dayPlans = {
      'flutter-w1': [
        {
          day: 2,
          title: 'Second day',
          summary: 'Words.',
          resources: [],
          tasks: ['Do the thing'],
          direction: 'Not that.',
          designNote: 'Hierarchy.',
          estMinutes: 45,
          origin: 'ai',
        },
      ],
    }
    const migrated = migrateAppData(payload)
    expect(migrated.dayPlans['flutter-w1']).toHaveLength(1)
  })

  it('drops legacy study days and buffer settings without rejecting the backup', () => {
    const payload = v3Payload()
    payload.planner = {
      ...payload.planner,
      studyDays: [0, 1, 2, 3, 4, 5, 6],
      bufferDay: 0,
    }
    const migrated = migrateAppData(payload)
    expect(migrated.planner).toEqual({ sessionMinutes: 20 })
  })
})

function v4Payload(): MigratableAppData {
  const seed = createSeedData()
  // A real v4 payload stored Sunday as weekday 0, so the seventh slot was 0.
  const subjects = seed.subjects.map((subject) => ({
    ...subject,
    weeks: subject.weeks.map((week) => ({
      ...week,
      checklist: week.checklist.map((item) => (item.day === 7 ? { ...item, day: 0 } : item)),
    })),
  })) as AppData['subjects']
  return { ...seed, schemaVersion: 4, subjects } as MigratableAppData
}

describe('schema v5 day slots', () => {
  it('maps a stored weekday 0 onto slot 7', () => {
    const migrated = migrateAppData(v4Payload())
    const week = migrated.subjects[0]!.weeks[0] as Week
    expect(week.checklist.map((item) => item.day)).not.toContain(0)
    expect(week.checklist.some((item) => item.day === 7)).toBe(true)
    expect(week.checklist.map((item) => item.day)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7, 7])
  })

  it('fills a missing day for an older payload without inventing one for v5', () => {
    const payload = v4Payload()
    const week = payload.subjects[0]!.weeks[0]!
    week.checklist[0] = { ...week.checklist[0]!, day: undefined }
    const migrated = migrateAppData(payload)
    expect(migrated.subjects[0]!.weeks[0]!.checklist[0]!.day).toBe(1)

    const current = migrateAppData(v4Payload())
    current.schemaVersion = SCHEMA_VERSION
    current.subjects[0]!.weeks[0]!.checklist[0] = {
      ...current.subjects[0]!.weeks[0]!.checklist[0]!,
      day: undefined,
    }
    const again = migrateAppData(current)
    expect(again.subjects[0]!.weeks[0]!.checklist[0]!.day).toBeUndefined()
    expect(again.schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('still imports a v4 backup envelope', () => {
    const raw = JSON.stringify({
      app: 'skillmastery',
      exportedAt: '2026-06-01T00:00:00.000Z',
      data: v4Payload(),
    })
    const parsed = parseBackupJson(raw)
    expect(parsed.data.schemaVersion).toBe(SCHEMA_VERSION)
    expect(parsed.data.subjects[0]!.weeks[0]!.checklist.some((item) => item.day === 7)).toBe(true)
  })
})

describe('schema migration', () => {
  it('adds planner defaults without touching existing preferences', () => {
    const legacy = v1Payload()
    const migrated = migrateAppData(legacy)
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
    expect(migrated.planner).toEqual(DEFAULT_PLANNER)
    expect(migrated.prefs).toEqual(legacy.prefs)
  })

  it('fills an estimate for every task that only had minutes', () => {
    const migrated = migrateAppData(v1Payload())
    const week = migrated.subjects[0]!.weeks[0] as Week
    for (const item of week.checklist) {
      expect(item.estimate).toBeDefined()
      expect(item.estimate!.max).toBeGreaterThanOrEqual(item.estimate!.min)
    }
    // 60 minutes was the most common v1 task length.
    const sixty = week.checklist.find((item) => item.minutes === 60)
    expect(sixty?.estimate).toEqual({ min: 60, max: 75 })
  })

  it('keeps an already-migrated payload and its explicit estimates', () => {
    const current = createSeedData() as AppData
    const explicit = current.subjects[0]!.weeks[0]!.checklist[0]!
    explicit.estimate = { min: 5, max: 9 }
    const migrated = migrateAppData(current)
    expect(migrated.subjects[0]!.weeks[0]!.checklist[0]!.estimate).toEqual({ min: 5, max: 9 })
    expect(migrated.planner).toEqual(current.planner)
  })

  it('accepts a v1 backup envelope and migrates it on import', () => {
    const payload = v1Payload()
    const raw = JSON.stringify({ app: 'skillmastery', exportedAt: '2026-01-01T00:00:00.000Z', data: payload })
    const parsed = parseBackupJson(raw)
    expect(parsed.exportedAt).toBe('2026-01-01T00:00:00.000Z')
    expect(parsed.data.schemaVersion).toBe(SCHEMA_VERSION)
    expect(parsed.data.planner).toEqual(DEFAULT_PLANNER)
    expect(parsed.data.subjects[0]!.weeks[0]!.checklist[0]!.estimate).toBeDefined()
  })

  it('defaults a missing schema version to v1 and migrates it', () => {
    const payload = v1Payload() as Record<string, unknown>
    delete payload.schemaVersion
    const parsed = appDataSchema.parse(payload) as AppData
    expect(parsed.schemaVersion).toBe(1)
    expect(migrateAppData(parsed).schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('adds empty prompt overrides to a v2 payload', () => {
    const migrated = migrateAppData(v2Payload())
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
    expect(migrated.promptOverrides).toEqual({})
    expect(migrated.planner).toEqual(DEFAULT_PLANNER)
  })

  it('keeps edited prompt skills through a current-schema pass', () => {
    const current = createSeedData() as AppData
    current.promptOverrides = { 'socratic-tutor': 'My edited Socratic skill' }
    const migrated = migrateAppData(current)
    expect(migrated.promptOverrides['socratic-tutor']).toBe('My edited Socratic skill')
  })

  it('drops a blank prompt override instead of rejecting the backup', () => {
    const payload = v2Payload()
    payload.schemaVersion = SCHEMA_VERSION
    payload.promptOverrides = { 'socratic-tutor': '   ', 'anki-generator': 'Keep this skill' }
    const parsed = appDataSchema.parse(payload) as AppData
    const migrated = migrateAppData(parsed)
    expect(migrated.promptOverrides).toEqual({ 'anki-generator': 'Keep this skill' })
  })

  it('imports a v2 envelope with prompt overrides filled in', () => {
    const raw = JSON.stringify({ app: 'skillmastery', exportedAt: '2026-02-01T00:00:00.000Z', data: v2Payload() })
    const parsed = parseBackupJson(raw)
    expect(parsed.data.schemaVersion).toBe(SCHEMA_VERSION)
    expect(parsed.data.promptOverrides).toEqual({})
  })
})

describe('schema v6: the record book', () => {
  const v5Node = {
    id: 'fl-n1',
    weekId: 'fl-w1',
    title: 'final vs const',
    slug: 'final-vs-const',
    tags: [],
    prerequisiteIds: [],
    encompassedNodeIds: [],
    knowledgePoints: [
      {
        id: 'fl-n1-kp1',
        primitive: 'Stack bindings pointing at heap objects',
        concept: 'final locks the reference, const freezes the whole value',
        failureMode: 'Calling add() on a final list and expecting the UI to notice',
        fails: 0,
      },
    ],
    status: 'mastered',
    srs: { strength: 3, intervalDays: 7, dueAt: 99, implicitReviews: 2 },
    repairFlags: [],
    notes: 'My note',
    updatedAt: 50,
  }

  function v5Payload(): MigratableAppData {
    return {
      schemaVersion: 5,
      seedVersion: 5,
      createdAt: 1,
      updatedAt: 1,
      activeSubjectId: 'flutter',
      subjects: [
        {
          id: 'flutter',
          name: 'Flutter',
          shortName: 'Flutter',
          tagline: '',
          accent: 'sky',
          phases: [{ id: 'fl-p1', name: 'Phase 1', subtitle: '' }],
          weeks: [
            {
              id: 'fl-w1',
              weekNumber: 1,
              phaseId: 'fl-p1',
              title: 'Week 1',
              anchor: '',
              outcomes: [],
              rabbitHoles: [],
              bookFocus: '',
              prerequisiteWeekIds: [],
              encompassedNodeIds: [],
              checklist: [],
              detail: 'compact',
              gate: {
                scores: { concept: 5, implementation: 4, craft: 3, debugging: 3 },
                attempts: [],
                passedAt: 10,
              },
            },
          ],
          nodes: [v5Node],
          cards: [
            {
              id: 'c1',
              nodeId: 'fl-n1',
              front: 'Q',
              back: 'A',
              tags: [],
              source: 'core',
              scheduleStep: 0,
              dueAt: 0,
              lapses: 0,
              reviews: 0,
              createdAt: 1,
              updatedAt: 1,
            },
          ],
          resources: [],
        } as never,
      ],
      books: [],
      dailyLog: {},
      overrides: { weeks: {} },
      prefs: { theme: 'dark', mode: 'active', sidebarCollapsed: false, textScale: 100 },
      promptOverrides: {},
      journey: { startedAt: null, startWeekday: 1, pauses: [], gameLayer: false, onboardedAt: null },
      dayPlans: {},
      trash: [],
    }
  }

  it('migrates mastered nodes into carried concept checks', () => {
    const migrated = migrateAppData(v5Payload())
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
    const subject = migrated.subjects[0]!
    expect(subject.concepts).toHaveLength(1)
    expect(subject.concepts[0]).toMatchObject({
      id: 'fl-n1',
      weekNumber: 1,
      term: 'final vs const',
      definition: 'final locks the reference, const freezes the whole value',
      failureMode: 'Calling add() on a final list and expecting the UI to notice',
      notes: 'My note',
      step: 2,
      dueAt: 99,
    })
    expect(subject.concepts[0]!.checks).toHaveLength(1)
    expect(subject.concepts[0]!.checks[0]).toMatchObject({
      outcome: 'warm',
      note: 'Carried over from the old concept map',
    })
    expect(subject.dayProofs).toEqual([])
    // Cards keep their link, so a deck never loses its source concept.
    expect(subject.cards[0]!.nodeId).toBe('fl-n1')
  })

  it('keeps an unmastered node as an unproved concept', () => {
    const payload = v5Payload()
    const subjects = payload.subjects as unknown as { nodes: typeof v5Node[] }[]
    subjects[0]!.nodes[0]!.status = 'learning'
    subjects[0]!.nodes[0]!.srs.strength = 1
    const migrated = migrateAppData(payload)
    const concept = migrated.subjects[0]!.concepts[0]!
    expect(concept.checks).toEqual([])
    expect(concept.step).toBe(1)
  })

  it('turns numeric gate scores into four yes/no checks', () => {
    const week = migrateAppData(v5Payload()).subjects[0]!.weeks[0]!
    expect(week.gate.checks).toEqual({ explain: true, build: true, finish: false, debug: false })
    // A week the old scores did not honestly clear does not stay cleared.
    expect(week.gate.passedAt).toBeUndefined()
  })

  it('keeps a gate cleared when all four answers were yes', () => {
    const payload = v5Payload()
    const subjects = payload.subjects as unknown as { weeks: { gate: { scores: MasteryScores } }[] }[]
    subjects[0]!.weeks[0]!.gate.scores = { concept: 5, implementation: 5, craft: 5, debugging: 5 }
    const week = migrateAppData(payload).subjects[0]!.weeks[0]!
    expect(week.gate.passedAt).toBe(10)
  })

  it('drops concept trash entries from an old backup', () => {
    const payload = v5Payload()
    payload.trash = [
      { kind: 'node' },
    ]
    expect(migrateAppData(payload).trash).toEqual([])
  })

  it('keeps an old v3 backup importable', () => {
    const payload = v5Payload()
    payload.schemaVersion = 3
    expect(migrateAppData(payload).schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('round-trips a v6 payload without inventing concepts', () => {
    const seed = createSeedData()
    const migrated = migrateAppData(seed)
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
    expect(migrated.subjects[0]!.concepts).toEqual(seed.subjects[0]!.concepts)
    expect(migrated.subjects[0]!.dayProofs).toEqual([])
  })

  it('keeps a transfer note on a day card', () => {
    const seed = createSeedData()
    const weekId = seed.subjects[0]!.weeks[0]!.id
    const [first] = seed.dayPlans[weekId]!
    seed.dayPlans[weekId] = [
      { ...first!, transferNote: 'This is a typed box; every language checks types.' },
    ]
    const migrated = migrateAppData(seed)
    expect(migrated.dayPlans[weekId]![0]!.transferNote).toBe(
      'This is a typed box; every language checks types.',
    )
  })
})

function v9Payload(): MigratableAppData {
  const seed = createSeedData() as AppData
  seed.schemaVersion = 9
  for (const subject of seed.subjects) {
    delete (subject as Partial<Subject>).exploreSessions
    delete (subject as Partial<Subject>).progressResets
    for (const week of subject.weeks) {
      delete week.legacyMasteryAt
      for (const item of week.checklist) {
        ;(item as unknown as { context: string }).context =
          item.context === 'build' ? 'active' : 'passive'
      }
    }
  }
  return seed as unknown as MigratableAppData
}

describe('schema v10 guided learning', () => {
  it('maps active and passive tasks without losing their evidence', () => {
    const payload = v9Payload()
    const before = payload.subjects[0]!.weeks[0]!.checklist.find(
      (item) => (item.context as string) === 'active',
    )!
    before.done = true
    before.doneAt = 123
    before.touchedAt = 124
    before.estimate = { min: 12, max: 18 }

    const migrated = migrateAppData(payload)
    const subject = migrated.subjects[0]!
    const after = subject.weeks[0]!.checklist.find((item) => item.id === before.id)!

    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
    expect(after).toMatchObject({
      id: before.id,
      context: 'build',
      done: true,
      doneAt: 123,
      touchedAt: 124,
      estimate: { min: 12, max: 18 },
    })
    expect(new Set(subject.weeks.flatMap((week) => week.checklist.map((item) => item.context)))).toEqual(
      new Set(['build', 'explore']),
    )
    expect(subject.exploreSessions).toEqual([])
    expect(subject.progressResets).toEqual([])
  })

  it('starts a v13 payload with active track status', () => {
    const payload = createSeedData() as unknown as Record<string, unknown>
    payload.schemaVersion = 13
    for (const subject of payload.subjects as Array<Record<string, unknown>>) delete subject.status

    const migrated = migrateAppData(payload as unknown as MigratableAppData)
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
    expect(migrated.subjects.every((subject) => subject.status === 'active')).toBe(true)
  })

  it('starts a v11 payload with no track tombstones', () => {
    const payload = createSeedData() as unknown as Record<string, unknown>
    payload.schemaVersion = 11
    delete payload.trackTombstones

    const migrated = migrateAppData(payload as unknown as MigratableAppData)
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
    expect(migrated.trackTombstones).toEqual({})
  })

  it('keeps existing track tombstones through an import', () => {
    const data = createSeedData()
    data.trackTombstones = { 'track-gone': { at: 500, deleted: true } }
    const migrated = migrateAppData(data)
    expect(migrated.trackTombstones).toEqual({ 'track-gone': { at: 500, deleted: true } })
  })

  it('grandfathers a passed week whose migrated Build work is incomplete', () => {
    const payload = v9Payload()
    const week = payload.subjects[0]!.weeks[0]!
    week.gate.passedAt = 500
    week.checklist = week.checklist.map((item, index) => ({ ...item, done: index === 0 }))

    const migrated = migrateAppData(payload).subjects[0]!.weeks[0]!
    expect(migrated.legacyMasteryAt).toBe(500)
    expect(migrated.gate.passedAt).toBe(500)

    const unpassed = v9Payload()
    expect(migrateAppData(unpassed).subjects[0]!.weeks[0]!.legacyMasteryAt).toBeUndefined()
  })

  it('normalises the default session allowance and adds text-scale preference', () => {
    const payload = v9Payload()
    payload.planner = { ...payload.planner, sessionMinutes: 25 as never }
    const migrated = migrateAppData(payload)
    expect(migrated.planner.sessionMinutes).toBe(20)
    expect(migrated.prefs.textScale).toBe(100)
    expect(migrateAppData(v9Payload()).planner.sessionMinutes).toBe(45)
  })

  it('accepts video and design-example resources with honest estimates', () => {
    const payload = v9Payload()
    payload.subjects[0]!.resources[0] = {
      ...payload.subjects[0]!.resources[0]!,
      kind: 'video',
      estimate: { min: 18, max: 22 },
    }
    payload.subjects[0]!.resources[1] = {
      ...payload.subjects[0]!.resources[1]!,
      kind: 'example',
    }
    const migrated = migrateAppData(payload)
    expect(migrated.subjects[0]!.resources[0]).toMatchObject({
      kind: 'video',
      estimate: { min: 18, max: 22 },
    })
    expect(migrated.subjects[0]!.resources[1]!.kind).toBe('example')
  })
})
