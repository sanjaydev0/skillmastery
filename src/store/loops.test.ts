import { beforeEach, describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import { clearHistory } from '../services/history'
import { dateKey } from '../lib/dates'
import { useAppStore } from './AppStore'

function resetStore(): void {
  clearHistory()
  useAppStore.setState({ ...createSeedData(), hydrated: true })
}

beforeEach(resetStore)

function activeTrack() {
  const state = useAppStore.getState()
  return state.subjects.find((subject) => subject.id === state.activeSubjectId)!
}

describe('practice loops', () => {
  it('adds a loop at level one with no history', () => {
    const result = useAppStore.getState().addLoop({
      title: 'Say the tree',
      instruction: 'Out loud.',
      cadence: 'daily',
      estimate: { min: 5, max: 10 },
    })

    expect(result.ok).toBe(true)
    const loop = activeTrack().loops.find((entry) => entry.title === 'Say the tree')!
    expect(loop.level).toBe(1)
    expect(loop.logs).toEqual([])
    expect(loop.archived).toBe(false)
  })

  it('refuses a loop with no name', () => {
    const result = useAppStore.getState().addLoop({
      title: '   ',
      instruction: '',
      cadence: 'flexible',
      estimate: { min: 5, max: 10 },
    })
    expect(result.ok).toBe(false)
  })

  it('logs one tap, then replaces the same day', () => {
    const loop = activeTrack().loops[0]!
    expect(useAppStore.getState().logLoop(loop.id, 'hard').ok).toBe(true)
    expect(useAppStore.getState().logLoop(loop.id, 'easy').ok).toBe(true)

    const logged = activeTrack().loops.find((entry) => entry.id === loop.id)!
    expect(logged.logs).toHaveLength(1)
    expect(logged.logs[0]).toMatchObject({ d: dateKey(), r: 'easy' })
    expect(logged.consecutiveEasyCount).toBe(1)
  })

  it('archives without deleting history', () => {
    const loop = activeTrack().loops[0]!
    useAppStore.getState().logLoop(loop.id, 'steady')
    useAppStore.getState().setLoopArchived(loop.id, true)

    const archived = activeTrack().loops.find((entry) => entry.id === loop.id)!
    expect(archived.archived).toBe(true)
    expect(archived.logs).toHaveLength(1)
  })

  it('deletes a loop and keeps undo able to bring it back', () => {
    const loop = activeTrack().loops[0]!
    useAppStore.getState().deleteLoop(loop.id)
    expect(activeTrack().loops.some((entry) => entry.id === loop.id)).toBe(false)

    expect(useAppStore.getState().undo()).toBe(true)
    expect(activeTrack().loops.some((entry) => entry.id === loop.id)).toBe(true)
  })

  it('clears loop history on reset progress but keeps the definitions', () => {
    const loop = activeTrack().loops[0]!
    useAppStore.getState().logLoop(loop.id, 'easy')
    useAppStore.getState().updateLoop(loop.id, { level: 3 })

    const result = useAppStore.getState().resetProgress('subject')
    expect(result.ok).toBe(true)

    const after = activeTrack()
    expect(after.loopResetAt).toBeGreaterThan(0)
    expect(after.loops).toHaveLength(activeTrack().loops.length)
    const cleared = after.loops.find((entry) => entry.id === loop.id)!
    expect(cleared.logs).toEqual([])
    expect(cleared.level).toBe(1)
    expect(cleared.title).toBe(loop.title)
  })
})
