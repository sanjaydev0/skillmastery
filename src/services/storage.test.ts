import { beforeEach, describe, expect, it } from 'vitest'
import { createStore, del, get, set } from 'idb-keyval'
import { createSeedData } from '../data/seedData'
import type { AppData, Subject } from '../types/schema'
import { SCHEMA_VERSION } from '../types/schema'
import {
  LOCAL_DATA_KEY,
  LOCAL_THEME_KEY,
  MIGRATION_BACKUP_KEY,
  MIGRATION_BACKUP_META_KEY,
  STORAGE_WARN_RATIO,
  clearPersisted,
  flushPersisted,
  isStorageTight,
  loadPersisted,
  readThemePreference,
  savePersisted,
} from './storage'
import {
  MANIFEST_KEY,
  META_KEY,
  RECALL_PREFIX,
  RECOVERY_KEY,
  TRACK_PREFIX,
  type ShardManifest,
} from './shards'

const LEGACY_KEY = 'app-data-v1'
const NEW_STORE = createStore('skillmastery', 'state')
const LEGACY_STORE = createStore('masteryharness', 'state')

function fixture(name: string, updatedAt: number, schemaVersion = 10): AppData {
  const data = createSeedData()
  data.subjects[0]!.name = name
  data.updatedAt = updatedAt
  data.schemaVersion = schemaVersion
  return data
}

async function readMeta(): Promise<Record<string, unknown>> {
  const raw = await get<string>(META_KEY, NEW_STORE)
  return JSON.parse(raw!) as Record<string, unknown>
}

beforeEach(async () => {
  await clearPersisted()
  localStorage.clear()
})

describe('sharded storage', () => {
  it('writes shards and reads the programme back', async () => {
    const data = createSeedData()
    const subject = data.subjects[0]!
    const week = subject.weeks.find((entry) => entry.checklist.length > 0)!
    week.checklist[0]!.done = true

    await savePersisted(data)

    expect(await get<ShardManifest>(MANIFEST_KEY, NEW_STORE)).toBeTruthy()
    expect(await get<string>(TRACK_PREFIX + subject.id, NEW_STORE)).toContain(subject.name)
    expect(await get<string>(RECALL_PREFIX + subject.id, NEW_STORE)).toContain('"concepts"')
    expect(await get<string>(RECOVERY_KEY, NEW_STORE)).toBeTruthy()

    const result = await loadPersisted()
    expect(result.source).toBe('indexeddb')
    expect(result.issue).toBeUndefined()
    const restoredWeek = result.data!.subjects[0]!.weeks.find((entry) => entry.id === week.id)!
    expect(restoredWeek.checklist[0]!.done).toBe(true)
  })

  it('no longer mirrors the whole payload into localStorage', async () => {
    await savePersisted(createSeedData())
    expect(localStorage.getItem(LOCAL_DATA_KEY)).toBeNull()
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull()
  })

  it('migrates a pre-v11 single document into shards and removes it', async () => {
    await set(LEGACY_KEY, JSON.stringify(fixture('Legacy Flutter', 101)), NEW_STORE)

    const result = await loadPersisted()
    expect(result.data?.subjects[0]?.name).toBe('Legacy Flutter')
    expect(result.source).toBe('indexeddb')
    expect(await get(LEGACY_KEY, NEW_STORE)).toBeUndefined()
    expect(await get<ShardManifest>(MANIFEST_KEY, NEW_STORE)).toBeTruthy()
    expect((await readMeta()).schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('migrates the legacy MasteryHarness namespace', async () => {
    await set(LEGACY_KEY, JSON.stringify(fixture('Legacy Store', 102)), LEGACY_STORE)

    const result = await loadPersisted()
    expect(result.data?.subjects[0]?.name).toBe('Legacy Store')
    expect(await get(LEGACY_KEY, LEGACY_STORE)).toBeUndefined()
    expect(result.data?.subjects[0]?.weeks.length).toBeGreaterThan(0)
  })

  it('migrates the pre-v11 localStorage mirror once', async () => {
    localStorage.setItem('mh:data', JSON.stringify(fixture('Legacy Local', 103)))

    const result = await loadPersisted()
    expect(result.data?.subjects[0]?.name).toBe('Legacy Local')
    expect(result.source).toBe('localstorage')
    expect(localStorage.getItem('mh:data')).toBeNull()
    expect(await get<ShardManifest>(MANIFEST_KEY, NEW_STORE)).toBeTruthy()
  })

  it('chooses the newest valid copy before migrating it', async () => {
    localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(fixture('Older mirror', 200)))
    await set(LEGACY_KEY, JSON.stringify(fixture('Newer document', 300)), NEW_STORE)

    const result = await loadPersisted()
    expect(result.data?.subjects[0]?.name).toBe('Newer document')
    expect(localStorage.getItem(LOCAL_DATA_KEY)).toBeNull()
  })

  it('quarantines a corrupt copy instead of opening it', async () => {
    localStorage.setItem(LOCAL_DATA_KEY, '{not-json')
    const result = await loadPersisted()
    expect(result.issue).toBe('corrupt')
    expect(result.data).toBeNull()
    expect(Object.keys(localStorage).some((key) => key.startsWith('skillmastery:corrupt:'))).toBe(true)
  })

  it('backs up a v1 copy before migrating it and persists v11', async () => {
    const legacy = fixture('V1 copy', 600) as unknown as Record<string, unknown>
    legacy.schemaVersion = 1
    delete legacy.planner
    for (const subject of legacy.subjects as Subject[]) {
      for (const week of subject.weeks) {
        for (const item of week.checklist) delete item.estimate
      }
    }
    localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(legacy))

    const result = await loadPersisted()
    expect(result.data?.schemaVersion).toBe(SCHEMA_VERSION)
    expect(result.data?.planner).toEqual({ sessionMinutes: 45 })
    expect(result.data?.subjects[0]!.weeks[0]!.checklist[0]!.estimate).toBeDefined()

    expect(localStorage.getItem(MIGRATION_BACKUP_KEY)).not.toBeNull()
    const meta = JSON.parse(localStorage.getItem(MIGRATION_BACKUP_META_KEY)!) as { fromVersion: number }
    expect(meta.fromVersion).toBe(1)
    expect((await readMeta()).schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('rewrites only the shard that changed', async () => {
    const data = createSeedData()
    const subject = data.subjects[0]!
    await savePersisted(data)
    const before = (await get<ShardManifest>(MANIFEST_KEY, NEW_STORE))!

    const next: AppData = {
      ...data,
      updatedAt: data.updatedAt + 1,
      subjects: [{ ...subject, name: 'Renamed' }, ...data.subjects.slice(1)],
    }
    await savePersisted(next)
    const after = (await get<ShardManifest>(MANIFEST_KEY, NEW_STORE))!

    expect(after[TRACK_PREFIX + subject.id]!.version).toBe(
      before[TRACK_PREFIX + subject.id]!.version + 1,
    )
    expect(after[META_KEY]!.version).toBe(before[META_KEY]!.version + 1)
    expect(after[RECALL_PREFIX + subject.id]!.version).toBe(
      before[RECALL_PREFIX + subject.id]!.version,
    )
  })

  it('drops the shards of a deleted track', async () => {
    const data = createSeedData()
    const clone: Subject = { ...data.subjects[0]!, id: 'track-second', name: 'Second', shortName: 'SEC' }
    const two: AppData = { ...data, subjects: [...data.subjects, clone] }
    await savePersisted(two)
    expect(await get(TRACK_PREFIX + 'track-second', NEW_STORE)).toBeTruthy()
    expect(await get(RECALL_PREFIX + 'track-second', NEW_STORE)).toBeTruthy()

    await savePersisted({ ...two, updatedAt: two.updatedAt + 1, subjects: data.subjects })
    expect(await get(TRACK_PREFIX + 'track-second', NEW_STORE)).toBeUndefined()
    expect(await get(RECALL_PREFIX + 'track-second', NEW_STORE)).toBeUndefined()
  })

  it('recovers from the last good copy when a shard is missing', async () => {
    const data = createSeedData()
    const subject = data.subjects[0]!
    await savePersisted(data)
    await del(TRACK_PREFIX + subject.id, NEW_STORE)

    const result = await loadPersisted()
    expect(result.issue).toBe('recovered')
    expect(result.data?.subjects[0]?.id).toBe(subject.id)
  })

  it('recovers when a shard was written by something else', async () => {
    const data = createSeedData()
    const subject = data.subjects[0]!
    await savePersisted(data)
    await set(TRACK_PREFIX + subject.id, '{"tampered":true}', NEW_STORE)

    const result = await loadPersisted()
    expect(result.issue).toBe('recovered')
    expect(result.data?.subjects[0]?.weeks.length).toBeGreaterThan(0)
  })

  it('flushes immediately and refreshes the recovery copy', async () => {
    const data = createSeedData()
    await flushPersisted(data)
    expect(await get(TRACK_PREFIX + data.subjects[0]!.id, NEW_STORE)).toBeTruthy()
    expect(await get<string>(RECOVERY_KEY, NEW_STORE)).toContain(data.subjects[0]!.name)
  })

  it('returns an empty result when nothing was ever saved', async () => {
    const result = await loadPersisted()
    expect(result.data).toBeNull()
    expect(result.issue).toBe('empty')
  })

  it('migrates the legacy theme key without losing the preference', () => {
    localStorage.setItem('mh:theme', 'light')
    expect(readThemePreference()).toBe('light')
    expect(localStorage.getItem(LOCAL_THEME_KEY)).toBe('light')
    expect(localStorage.getItem('mh:theme')).toBeNull()
  })
})

describe('storage quota', () => {
  it('warns above 80% of the real quota, never at a fixed budget', () => {
    expect(STORAGE_WARN_RATIO).toBe(0.8)
    expect(isStorageTight(800, 1000)).toBe(false)
    expect(isStorageTight(810, 1000)).toBe(true)
    expect(isStorageTight(10, 0)).toBe(false)
  })

  it('stores a payload larger than the old 4 MB budget', async () => {
    const big = createSeedData()
    big.subjects[0]!.weeks[0]!.anchor = 'x'.repeat(6_000_000)

    await expect(savePersisted(big)).resolves.toBe('indexeddb')
    expect(await get<string>(TRACK_PREFIX + big.subjects[0]!.id, NEW_STORE)).toBeTruthy()
    expect(localStorage.getItem(LOCAL_DATA_KEY)).toBeNull()
  })
})
