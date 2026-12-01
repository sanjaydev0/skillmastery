import { beforeEach, describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import { clearHistory, historyDepth, listHistory } from '../services/history'
import type { Week } from '../types/schema'
import { DEFAULT_PLANNER } from '../types/schema'
import { useAppStore } from './AppStore'

function resetStore(): void {
  clearHistory()
  useAppStore.setState({ ...createSeedData(), hydrated: true })
}

function firstWeek(): Week {
  return useAppStore.getState().subjects[0]!.weeks[0]!
}

beforeEach(resetStore)

describe('undo and redo', () => {
  it('reverses and reapplies a task toggle', () => {
    const week = firstWeek()
    const taskId = week.checklist[0]!.id

    useAppStore.getState().toggleChecklist(week.id, taskId)
    expect(useAppStore.getState().subjects[0]!.weeks[0]!.checklist[0]!.done).toBe(true)
    expect(historyDepth()).toEqual({ undo: 1, redo: 0 })

    expect(useAppStore.getState().undo()).toBe(true)
    expect(useAppStore.getState().subjects[0]!.weeks[0]!.checklist[0]!.done).toBe(false)
    expect(historyDepth()).toEqual({ undo: 0, redo: 1 })

    expect(useAppStore.getState().redo()).toBe(true)
    expect(useAppStore.getState().subjects[0]!.weeks[0]!.checklist[0]!.done).toBe(true)
  })

  it('does not record preference or navigation changes', () => {
    useAppStore.getState().setTheme('light')
    useAppStore.getState().setMode('passive')
    expect(historyDepth()).toEqual({ undo: 0, redo: 0 })
  })

  it('drops the redo branch after a new action', () => {
    const week = firstWeek()
    const [first, second] = week.checklist
    useAppStore.getState().toggleChecklist(week.id, first!.id)
    useAppStore.getState().undo()
    expect(historyDepth()).toEqual({ undo: 0, redo: 1 })

    useAppStore.getState().toggleChecklist(week.id, second!.id)
    expect(historyDepth()).toEqual({ undo: 1, redo: 0 })
  })

  it('caps history at fifty entries', () => {
    const week = firstWeek()
    const taskId = week.checklist[0]!.id
    for (let index = 0; index < 55; index++) {
      useAppStore.getState().toggleChecklist(week.id, taskId)
    }
    expect(historyDepth().undo).toBe(50)
    expect(listHistory()).toHaveLength(50)
  })
})

describe('scoped resets', () => {
  it('clears only the chosen week and restores it through undo', () => {
    const week = firstWeek()
    const taskId = week.checklist[0]!.id
    const store = useAppStore.getState()
    store.toggleChecklist(week.id, taskId)
    for (const item of week.checklist.filter((entry) => entry.context === 'build')) {
      if (!item.done) useAppStore.getState().toggleChecklist(week.id, item.id)
    }
    store.saveGate(week.id, { explain: true, build: true, finish: true, debug: true })

    const result = useAppStore.getState().resetProgress('week', week.id)
    expect(result.ok).toBe(true)

    const reset = useAppStore.getState().subjects[0]!.weeks[0]!
    expect(reset.checklist.every((item) => !item.done)).toBe(true)
    expect(reset.gate.attempts).toHaveLength(0)
    expect(reset.gate.notes).toBe(week.gate.notes)
    // Other weeks keep their progress.
    expect(useAppStore.getState().subjects[0]!.weeks[1]!.checklist.every((item) => !item.done)).toBe(true)

    useAppStore.getState().undo()
    const restored = useAppStore.getState().subjects[0]!.weeks[0]!
    expect(restored.checklist[0]!.done).toBe(true)
    expect(restored.gate.attempts).toHaveLength(1)
  })

  it('a day reset keeps week-level evidence and is undoable', () => {
    const week = firstWeek()
    const firstBuild = week.checklist.find((item) => item.context === 'build')!
    const otherBuild = week.checklist.find(
      (item) => item.context === 'build' && item.day !== firstBuild.day,
    )!
    const day = firstBuild.day!
    useAppStore.getState().toggleChecklist(week.id, firstBuild.id)
    useAppStore.getState().toggleChecklist(week.id, otherBuild.id)
    useAppStore.getState().saveDayProof(week.id, day, 'cold')

    const result = useAppStore.getState().resetDayProgress(week.id, day)
    expect(result.ok).toBe(true)
    const reset = useAppStore.getState().subjects[0]!.weeks[0]!
    expect(reset.checklist.find((item) => item.id === firstBuild.id)?.done).toBe(false)
    expect(reset.checklist.find((item) => item.id === otherBuild.id)?.done).toBe(true)
    expect(useAppStore.getState().subjects[0]!.dayProofs).toEqual([])
    expect(reset.gate.passedAt).toBeUndefined()

    useAppStore.getState().undo()
    const restored = useAppStore.getState().subjects[0]!
    expect(restored.weeks[0]!.checklist.find((item) => item.id === firstBuild.id)?.done).toBe(true)
    expect(restored.dayProofs).toHaveLength(1)
  })

  it('clears the week’s concept proofs and restores them through undo', () => {
    const week = firstWeek()
    const concept = useAppStore
      .getState()
      .subjects[0]!.concepts.find((entry) => entry.weekId === week.id)!
    expect(useAppStore.getState().checkConcept(concept.id, 'cold', 'from memory').ok).toBe(true)
    expect(
      useAppStore.getState().subjects[0]!.concepts.find((entry) => entry.id === concept.id)!.checks,
    ).toHaveLength(1)

    useAppStore.getState().resetProgress('week', week.id)
    const after = useAppStore.getState().subjects[0]!.concepts.find((entry) => entry.id === concept.id)!
    expect(after.checks).toEqual([])
    expect(after.step).toBe(-1)
    expect(after.dueAt).toBe(0)

    useAppStore.getState().undo()
    expect(
      useAppStore.getState().subjects[0]!.concepts.find((entry) => entry.id === concept.id)!.checks,
    ).toHaveLength(1)
  })

  it('resets a whole subject while keeping the planner and theme', () => {
    const week = firstWeek()
    useAppStore.getState().toggleChecklist(week.id, week.checklist[0]!.id)
    useAppStore.getState().setTheme('light')
    useAppStore.setState({ planner: { ...DEFAULT_PLANNER, sessionMinutes: 60 } })

    const result = useAppStore.getState().resetProgress('subject')
    expect(result.ok).toBe(true)
    expect(useAppStore.getState().subjects[0]!.weeks[0]!.checklist[0]!.done).toBe(false)
    expect(useAppStore.getState().planner.sessionMinutes).toBe(60)
    expect(useAppStore.getState().prefs.theme).toBe('light')
  })

  it('resets everything to the seed and remains undoable', () => {
    const week = firstWeek()
    useAppStore.getState().toggleChecklist(week.id, week.checklist[0]!.id)
    useAppStore.getState().resetProgress('all')
    expect(useAppStore.getState().subjects[0]!.weeks[0]!.checklist[0]!.done).toBe(false)

    useAppStore.getState().undo()
    expect(useAppStore.getState().subjects[0]!.weeks[0]!.checklist[0]!.done).toBe(true)
  })
})

describe('planner settings', () => {
  it('normalises the session allowance and never enters the undo history', () => {
    useAppStore.getState().updatePlanner({ sessionMinutes: 1 as never })
    const planner = useAppStore.getState().planner
    expect(planner).toEqual({ sessionMinutes: 20 })
    expect(historyDepth()).toEqual({ undo: 0, redo: 0 })
  })
})
