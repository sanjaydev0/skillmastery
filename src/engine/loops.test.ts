import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import type { PracticeLoop, Subject } from '../types/schema'
import {
  MAX_LOOP_LOGS,
  dueLoops,
  isLoopDue,
  levelSuggestion,
  logLoop,
  loggedOn,
  resumeLightly,
  rhythmRatio,
  todaysPractice,
} from './loops'

const MONDAY = new Date(2026, 8, 7).getTime()
const SATURDAY = new Date(2026, 8, 5).getTime()

function baseLoop(patch: Partial<PracticeLoop> = {}): PracticeLoop {
  return {
    id: 'loop-1',
    title: 'Name the tree',
    instruction: 'Say the parent and children out loud.',
    cadence: 'daily',
    estimate: { min: 5, max: 10 },
    level: 1,
    consecutiveEasyCount: 0,
    archived: false,
    logs: [],
    createdAt: 0,
    updatedAt: 0,
    ...patch,
  }
}

function subjectWith(loops: PracticeLoop[]): Subject {
  const subject = createSeedData().subjects[0]!
  return { ...subject, loops, loopResetAt: 0 }
}

describe('loop cadence', () => {
  it('is due every day when daily', () => {
    expect(isLoopDue(baseLoop(), new Date(MONDAY))).toBe(true)
    expect(isLoopDue(baseLoop(), new Date(SATURDAY))).toBe(true)
  })

  it('is due only Monday to Friday when weekdays', () => {
    const loop = baseLoop({ cadence: 'weekdays' })
    expect(isLoopDue(loop, new Date(MONDAY))).toBe(true)
    expect(isLoopDue(loop, new Date(SATURDAY))).toBe(false)
  })

  it('is never due when flexible, but stays selectable', () => {
    const loop = baseLoop({ cadence: 'flexible' })
    expect(isLoopDue(loop, new Date(MONDAY))).toBe(false)
    expect(subjectWith([loop]).loops).toHaveLength(1)
  })

  it('never treats an archived loop as due', () => {
    expect(isLoopDue(baseLoop({ archived: true }), new Date(MONDAY))).toBe(false)
  })
})

describe('logging a loop', () => {
  it('writes one entry and keeps it sorted', () => {
    let loop = baseLoop()
    loop = logLoop(loop, 'steady', '2026-09-08', MONDAY)
    loop = logLoop(loop, 'easy', '2026-09-07', MONDAY)
    expect(loop.logs.map((log) => log.d)).toEqual(['2026-09-07', '2026-09-08'])
    expect(loop.consecutiveEasyCount).toBe(1)
  })

  it('replaces the same day instead of stacking a second entry', () => {
    let loop = baseLoop()
    loop = logLoop(loop, 'hard', '2026-09-07', MONDAY)
    loop = logLoop(loop, 'easy', '2026-09-07', MONDAY)
    expect(loop.logs).toHaveLength(1)
    expect(loop.logs[0]).toMatchObject({ d: '2026-09-07', r: 'easy' })
  })

  it('resets the easy count on a hard or steady tap', () => {
    let loop = baseLoop({ consecutiveEasyCount: 4 })
    loop = logLoop(loop, 'hard', '2026-09-07', MONDAY)
    expect(loop.consecutiveEasyCount).toBe(0)
    loop = logLoop(loop, 'easy', '2026-09-08', MONDAY)
    expect(loop.consecutiveEasyCount).toBe(1)
    loop = logLoop(loop, 'steady', '2026-09-09', MONDAY)
    expect(loop.consecutiveEasyCount).toBe(0)
  })

  it('trims the note and stores it', () => {
    const loop = logLoop(baseLoop(), 'easy', '2026-09-07', MONDAY, '  clicked at last  ')
    expect(loop.logs[0]!.n).toBe('clicked at last')
  })

  it('keeps the log bounded', () => {
    let loop = baseLoop()
    for (let index = 0; index < MAX_LOOP_LOGS + 5; index += 1) {
      const day = new Date(2026, 0, 1 + index)
      const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(
        day.getDate(),
      ).padStart(2, '0')}`
      loop = logLoop(loop, 'steady', key, MONDAY)
    }
    expect(loop.logs).toHaveLength(MAX_LOOP_LOGS)
  })

  it('stops offering a loop as due once it is logged today', () => {
    const loop = logLoop(baseLoop(), 'steady', '2026-09-07', MONDAY)
    expect(loggedOn(loop, '2026-09-07')).toBe(true)
    expect(dueLoops(subjectWith([loop]), MONDAY)).toHaveLength(0)
  })
})

describe('level suggestion', () => {
  it('stays quiet below five easy taps', () => {
    expect(levelSuggestion(baseLoop({ consecutiveEasyCount: 4 }))).toBeNull()
  })

  it('suggests a level up at five', () => {
    expect(levelSuggestion(baseLoop({ consecutiveEasyCount: 5 }))).toBe('level-up')
  })

  it('suggests maintenance at the top level', () => {
    expect(levelSuggestion(baseLoop({ consecutiveEasyCount: 5, level: 5 }))).toBe('maintenance')
  })

  it('stays quiet for an archived loop', () => {
    expect(levelSuggestion(baseLoop({ consecutiveEasyCount: 9, archived: true }))).toBeNull()
  })
})

describe('rhythm and return', () => {
  it('counts distinct days with evidence inside the window', () => {
    const subject = subjectWith([baseLoop()])
    const withLogs: Subject = {
      ...subject,
      loops: [
        logLoop(baseLoop(), 'steady', '2026-09-07', MONDAY),
        logLoop(baseLoop(), 'steady', '2026-09-06', MONDAY),
      ],
    }
    expect(rhythmRatio([withLogs], MONDAY)).toEqual({ days: 2, window: 7 })
  })

  it('counts one day once even with several kinds of evidence', () => {
    const subject = subjectWith([baseLoop()])
    const week = subject.weeks[0]!
    const checked = {
      ...week,
      checklist: week.checklist.map((item) => ({ ...item, done: true, doneAt: MONDAY })),
    }
    const both: Subject = {
      ...subject,
      weeks: [checked, ...subject.weeks.slice(1)],
      loops: [logLoop(baseLoop(), 'easy', '2026-09-07', MONDAY)],
    }
    expect(rhythmRatio([both], MONDAY).days).toBe(1)
  })

  it('suggests a light return after three quiet days', () => {
    const subject = subjectWith([baseLoop()])
    const week = subject.weeks[0]!
    const quiet = new Date(2026, 8, 1).getTime()
    const checked = {
      ...week,
      checklist: week.checklist.map((item) => ({ ...item, done: true, doneAt: quiet })),
    }
    const stale: Subject = { ...subject, weeks: [checked, ...subject.weeks.slice(1)] }
    expect(resumeLightly([stale], MONDAY)).toBe(true)
  })

  it('does not suggest a light return for a new learner', () => {
    const subject = subjectWith([baseLoop()])
    expect(resumeLightly([subject], MONDAY)).toBe(false)
  })

  it('does not suggest a light return after yesterday', () => {
    const subject = subjectWith([baseLoop()])
    const week = subject.weeks[0]!
    const yesterday = new Date(2026, 8, 6).getTime()
    const checked = {
      ...week,
      checklist: week.checklist.map((item) => ({ ...item, done: true, doneAt: yesterday })),
    }
    const recent: Subject = { ...subject, weeks: [checked, ...subject.weeks.slice(1)] }
    expect(resumeLightly([recent], MONDAY)).toBe(false)
  })
})

describe('today selection', () => {
  it('offers at most three loops, and two when a Build slot is reserved', () => {
    const loops = [1, 2, 3, 4, 5].map((index) => baseLoop({ id: `loop-${index}` }))
    expect(todaysPractice(subjectWith(loops), MONDAY)).toHaveLength(3)
    expect(todaysPractice(subjectWith(loops), MONDAY, true)).toHaveLength(2)
  })
})
