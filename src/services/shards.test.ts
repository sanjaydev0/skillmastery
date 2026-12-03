import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import type { AppData } from '../types/schema'
import { appDataSchema, migrateAppData } from './validation'
import {
  DAY_CARDS_PREFIX,
  LOOPS_PREFIX,
  META_KEY,
  RECALL_PREFIX,
  TRACK_PREFIX,
  TRASH_KEY,
  assembleAppData,
  hashShard,
  shardInputs,
  type ShardInputs,
} from './shards'

function materialise(inputs: ShardInputs): Record<string, unknown> {
  return Object.fromEntries(Object.entries(inputs).map(([id, input]) => [id, input.value()]))
}

function roundTrip(data: AppData): AppData {
  const shards = materialise(shardInputs(data))
  const assembled = assembleAppData(shards)
  expect(assembled).not.toBeNull()
  return migrateAppData(appDataSchema.parse(assembled) as AppData)
}

describe('shard split', () => {
  it('round-trips AppData without losing a field', () => {
    const data = createSeedData()
    const subject = data.subjects[0]!
    const week = subject.weeks.find((entry) => entry.checklist.length > 0)!
    week.checklist[0]!.done = true
    week.checklist[0]!.doneAt = 1_700_000_000_000
    subject.concepts[0]!.checks.push({ at: 1_700_000_000_000, outcome: 'cold' })

    const restored = roundTrip(data)
    expect(restored.subjects).toHaveLength(data.subjects.length)
    expect(restored.subjects[0]!.weeks.map((entry) => entry.id)).toEqual(
      subject.weeks.map((entry) => entry.id),
    )
    const restoredWeek = restored.subjects[0]!.weeks.find((entry) => entry.id === week.id)!
    expect(restoredWeek.checklist[0]!.done).toBe(true)
    expect(restored.subjects[0]!.concepts[0]!.checks).toHaveLength(1)
    expect(restored.books).toEqual(data.books)
    expect(restored.prefs).toEqual(data.prefs)
  })

  it('keeps one shard per track, recall ledger and week of day cards', () => {
    const data = createSeedData()
    const subject = data.subjects[0]!
    const inputs = shardInputs(data)
    expect(inputs[META_KEY]).toBeDefined()
    expect(inputs[TRASH_KEY]).toBeDefined()
    expect(inputs[TRACK_PREFIX + subject.id]).toBeDefined()
    expect(inputs[RECALL_PREFIX + subject.id]).toBeDefined()
    expect(inputs[LOOPS_PREFIX + subject.id]).toBeDefined()
    for (const weekId of Object.keys(data.dayPlans)) {
      if (data.dayPlans[weekId]!.length === 0) continue
      expect(inputs[DAY_CARDS_PREFIX + weekId]).toBeDefined()
    }
  })

  it('never puts the recall ledger or the loops in the track shard', () => {
    const data = createSeedData()
    const subject = data.subjects[0]!
    const track = shardInputs(data)[TRACK_PREFIX + subject.id]!.value() as Record<string, unknown>
    expect(track).not.toHaveProperty('concepts')
    expect(track).not.toHaveProperty('cards')
    expect(track).not.toHaveProperty('loops')
    expect(track).toHaveProperty('weeks')
  })

  it('refuses to assemble when a track named by meta is missing', () => {
    const data = createSeedData()
    const shards = materialise(shardInputs(data))
    delete shards[TRACK_PREFIX + data.subjects[0]!.id]
    expect(assembleAppData(shards)).toBeNull()
  })

  it('refuses to assemble without a meta shard', () => {
    expect(assembleAppData({})).toBeNull()
  })

  it('reports a stable hash for identical content', () => {
    expect(hashShard('one track')).toBe(hashShard('one track'))
    expect(hashShard('one track')).not.toBe(hashShard('one track '))
    expect(hashShard('')).toHaveLength(8)
  })
})
