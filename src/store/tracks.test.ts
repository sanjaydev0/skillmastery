import { beforeEach, describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import { clearHistory } from '../services/history'
import { useAppStore } from './AppStore'

function resetStore(): void {
  clearHistory()
  useAppStore.setState({ ...createSeedData(), hydrated: true })
}

beforeEach(resetStore)

function track(id: string) {
  return useAppStore.getState().subjects.find((subject) => subject.id === id)!
}

describe('track status', () => {
  it('changes attention without touching content', () => {
    const id = useAppStore.getState().subjects[0]!.id
    const before = track(id).weeks.length

    useAppStore.getState().setSubjectStatus(id, 'archived')
    expect(track(id).status).toBe('archived')
    expect(track(id).weeks).toHaveLength(before)

    useAppStore.getState().setSubjectStatus(id, 'active')
    expect(track(id).status).toBe('active')
  })
})

describe('reset a track that is not active', () => {
  it('clears that track only', () => {
    const state = useAppStore.getState()
    const first = state.subjects[0]!
    const second = state.subjects[0]!
    // A second track built from the same seed, so the ids differ from the first.
    useAppStore.getState().applySkillBlueprint({
      name: 'Second skill',
      shortName: 'Second',
      tagline: '',
      accent: 'sky',
      loops: [],
      weeks: [
        { title: 'Week one', anchor: '', outcomes: [], buildTasks: ['Build one small thing'] },
      ],
      recallSeed: [],
    })
    const created = useAppStore.getState().activeSubjectId
    expect(created).not.toBe(first.id)

    const before = track(first.id)
    const week = before.weeks[0]!
    const item = week.checklist.find((entry) => entry.context === 'build')!
    useAppStore.setState({
      activeSubjectId: first.id,
      subjects: useAppStore.getState().subjects.map((subject) =>
        subject.id === first.id
          ? {
              ...subject,
              weeks: subject.weeks.map((entry) =>
                entry.id === week.id
                  ? {
                      ...entry,
                      checklist: entry.checklist.map((check) =>
                        check.id === item.id ? { ...check, done: true, doneAt: 100 } : check,
                      ),
                    }
                  : entry,
              ),
            }
          : subject,
      ),
    })

    // Reset the non-active track by id.
    const result = useAppStore.getState().resetTrackProgress(created)
    expect(result.ok).toBe(true)
    expect(track(first.id).weeks[0]!.checklist.find((check) => check.id === item.id)!.done).toBe(true)
    expect(track(created).loopResetAt).toBeGreaterThan(0)
    expect(second.id).toBe(first.id)
  })
})

describe('apply a skill blueprint', () => {
  it('appends a usable track and makes it active', () => {
    const before = useAppStore.getState().subjects.length
    const result = useAppStore.getState().applySkillBlueprint({
      name: 'Rust systems',
      shortName: 'Rust',
      tagline: 'Own the machine.',
      accent: 'emerald',
      loops: [
        { title: 'Read one error', instruction: 'Say what it claims.', cadence: 'daily', min: 2, max: 5 },
      ],
      weeks: [
        { title: 'Borrowing', anchor: 'Own it or lend it.', outcomes: ['Explain a borrow'], buildTasks: ['Build a borrowing demo'] },
      ],
      recallSeed: [{ front: 'Borrow?', back: 'A temporary reference.' }],
    })

    expect(result.ok).toBe(true)
    const subjects = useAppStore.getState().subjects
    expect(subjects).toHaveLength(before + 1)
    const created = subjects.find((subject) => subject.shortName === 'Rust')!
    expect(useAppStore.getState().activeSubjectId).toBe(created.id)
    expect(created.weeks).toHaveLength(1)
    expect(created.loops).toHaveLength(1)
    expect(created.cards).toHaveLength(1)
  })

  it('refuses a blueprint with no Build task', () => {
    const before = useAppStore.getState().subjects.length
    const result = useAppStore.getState().applySkillBlueprint({
      name: 'Reading only',
      shortName: 'Read',
      tagline: '',
      accent: 'sky',
      loops: [],
      weeks: [{ title: 'Read', anchor: '', outcomes: [], buildTasks: [] }],
      recallSeed: [],
    })
    expect(result.ok).toBe(false)
    expect(useAppStore.getState().subjects).toHaveLength(before)
  })

  it('can be undone in one step', () => {
    const before = useAppStore.getState().subjects.length
    useAppStore.getState().applySkillBlueprint({
      name: 'One more',
      shortName: 'One',
      tagline: '',
      accent: 'amber',
      loops: [],
      weeks: [{ title: 'Start', anchor: '', outcomes: [], buildTasks: ['Build it'] }],
      recallSeed: [],
    })
    expect(useAppStore.getState().subjects).toHaveLength(before + 1)
    expect(useAppStore.getState().undo()).toBe(true)
    expect(useAppStore.getState().subjects).toHaveLength(before)
  })
})
