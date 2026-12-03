import { clear, createStore, del, get, set } from 'idb-keyval'
import type { AppData, Theme } from '../types/schema'
import { SCHEMA_VERSION } from '../types/schema'
import { appDataSchema, migrateAppData } from './validation'
import {
  MANIFEST_KEY,
  RECOVERY_KEY,
  assembleAppData,
  hashShard,
  shardInputs,
  type ShardEntry,
  type ShardManifest,
} from './shards'

const DB_STORE = createStore('skillmastery', 'state')
const LEGACY_DB_STORE = createStore('masteryharness', 'state')
/**
 * The pre-v11 one-document key. It is read once during migration and removed
 * after the first successful shard write.
 */
const LEGACY_DATA_KEY = 'app-data-v1'
/** Pre-v11 localStorage mirror. Read once, never written again. */
export const LOCAL_DATA_KEY = 'skillmastery:data'
export const LOCAL_THEME_KEY = 'skillmastery:theme'
const LEGACY_LOCAL_DATA_KEY = 'mh:data'
const LEGACY_LOCAL_THEME_KEY = 'mh:theme'
const QUARANTINE_PREFIX = 'skillmastery:corrupt:'
const PERSIST_ASKED_KEY = 'skillmastery:persist-asked'
/** Kept until the next successful manual export, so a bad migration is recoverable. */
export const MIGRATION_BACKUP_KEY = 'skillmastery:pre-migration-backup'
export const MIGRATION_BACKUP_META_KEY = 'skillmastery:pre-migration-meta'
/** Warn once real browser usage passes this share of the browser's own quota. */
export const STORAGE_WARN_RATIO = 0.8

export interface LoadResult {
  data: AppData | null
  source: 'indexeddb' | 'localstorage' | 'seed'
  /** `recovered` means the shard set was incomplete and the last good copy was used. */
  issue?: 'corrupt' | 'empty' | 'recovered'
}

interface WrittenShard {
  refs: unknown[]
  serialised: string
  hash: string
}

/** What this tab last wrote, so an untouched shard is never rewritten. */
const written = new Map<string, WrittenShard>()
/** Signature of the shard ids the recovery copy was taken from. */
let recoverySignature = ''

/**
 * Writes are serialised. A pagehide flush can start while a debounced save is
 * still running, and two manifest writes must never interleave.
 */
let queue: Promise<void> = Promise.resolve()

function enqueue(task: () => Promise<void>): Promise<void> {
  const run = queue.then(task, task)
  queue = run.catch(() => undefined)
  return run
}

function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function parseSingle(raw: string | null | undefined): { data: AppData; version: number } | null {
  if (!raw) return null
  try {
    const parsed = appDataSchema.parse(JSON.parse(raw)) as AppData
    return { data: migrateAppData(parsed), version: parsed.schemaVersion }
  } catch {
    return null
  }
}

function parseAssembled(shards: Record<string, unknown>): AppData | null {
  const assembled = assembleAppData(shards)
  if (!assembled) return null
  try {
    const parsed = appDataSchema.parse(assembled) as AppData
    return migrateAppData(parsed)
  } catch {
    return null
  }
}

function quarantine(raw: string | null | undefined): void {
  if (!raw) return
  try {
    localStorage.setItem(`${QUARANTINE_PREFIX}${Date.now()}`, raw.slice(0, 2_000_000))
  } catch {
    // Storage is full or unavailable; the original copy stays where it was.
  }
}

/**
 * A migration rewrites every checklist item, so keep the exact pre-upgrade
 * payload. The mirror can hold ~4.5 MB; if the raw copy is larger than that,
 * skip the backup rather than silently truncating it into something that looks
 * valid but is not.
 */
function backupBeforeMigration(raw: string | null | undefined, fromVersion: number): void {
  if (!raw) return
  if (raw.length > 4_500_000) return
  try {
    localStorage.setItem(MIGRATION_BACKUP_KEY, raw)
    localStorage.setItem(
      MIGRATION_BACKUP_META_KEY,
      JSON.stringify({ fromVersion, toVersion: SCHEMA_VERSION, at: Date.now(), bytes: raw.length }),
    )
  } catch {
    // Quota exceeded: the migration is still safe because it is additive.
  }
}

async function removeLegacyCopies(): Promise<void> {
  for (const store of [DB_STORE, LEGACY_DB_STORE]) {
    try {
      await del(LEGACY_DATA_KEY, store)
    } catch {
      // A stale old copy is harmless: the shards are newer.
    }
  }
  try {
    localStorage.removeItem(LEGACY_LOCAL_DATA_KEY)
    localStorage.removeItem(LOCAL_DATA_KEY)
  } catch {
    // ignore
  }
}

async function readManifest(): Promise<ShardManifest | null> {
  try {
    const manifest = await get<ShardManifest>(MANIFEST_KEY, DB_STORE)
    if (!manifest || typeof manifest !== 'object') return null
    return Object.keys(manifest).length > 0 ? manifest : null
  } catch {
    return null
  }
}

/** Read every shard named by the manifest and verify its hash. */
async function readShards(manifest: ShardManifest): Promise<AppData | null> {
  const shards: Record<string, unknown> = {}
  for (const [id, entry] of Object.entries(manifest)) {
    let raw: string | undefined
    try {
      raw = await get<string>(id, DB_STORE)
    } catch {
      return null
    }
    if (typeof raw !== 'string') return null
    if (entry?.hash && hashShard(raw) !== entry.hash) return null
    try {
      shards[id] = JSON.parse(raw)
    } catch {
      return null
    }
  }
  return parseAssembled(shards)
}

async function readRecovery(): Promise<{ data: AppData; raw: string } | null> {
  try {
    const raw = await get<string>(RECOVERY_KEY, DB_STORE)
    if (typeof raw !== 'string') return null
    const parsed = parseSingle(raw)
    return parsed ? { data: parsed.data, raw } : null
  } catch {
    return null
  }
}

async function writeShards(data: AppData, flush = false): Promise<void> {
  const inputs = shardInputs(data)
  const manifest = (await readManifest()) ?? {}
  const next: ShardManifest = { ...manifest }
  const ids = Object.keys(inputs).sort()
  const at = Date.now()
  let changed = false

  for (const id of ids) {
    const input = inputs[id]!
    const previous = written.get(id)
    if (previous && sameRefs(previous.refs, input.refs)) continue
    const serialised = JSON.stringify(input.value())
    if (previous && previous.serialised === serialised) {
      written.set(id, { ...previous, refs: input.refs })
      continue
    }
    await set(id, serialised, DB_STORE)
    const hash = hashShard(serialised)
    written.set(id, { refs: input.refs, serialised, hash })
    const entry: ShardEntry = {
      version: (manifest[id]?.version ?? 0) + 1,
      updatedAt: at,
      hash,
    }
    next[id] = entry
    changed = true
  }

  // A track or week that disappeared must not leave its shard behind.
  for (const id of Object.keys(next)) {
    if (id in inputs) continue
    await del(id, DB_STORE)
    delete next[id]
    written.delete(id)
    changed = true
  }

  const signature = ids.join('|')
  if (flush || signature !== recoverySignature) {
    await set(RECOVERY_KEY, JSON.stringify(data), DB_STORE)
    recoverySignature = signature
  }

  if (changed) await set(MANIFEST_KEY, next, DB_STORE)
}

function sameRefs(previous: unknown[], next: unknown[]): boolean {
  if (previous.length !== next.length) return false
  return previous.every((value, index) => value === next[index])
}

/**
 * Load the newest usable copy. Order matters: a complete shard set wins, then
 * the recovery snapshot, then a pre-v11 single document, then a seed.
 */
export async function loadPersisted(): Promise<LoadResult> {
  const manifest = await readManifest()
  if (manifest) {
    const shards = await readShards(manifest)
    if (shards) {
      await removeLegacyCopies()
      return { data: shards, source: 'indexeddb' }
    }
    const recovery = await readRecovery()
    if (recovery) {
      return { data: recovery.data, source: 'indexeddb', issue: 'recovered' }
    }
  }

  const legacyIdbRaw = await readIndexed(DB_STORE)
  const legacyStoreRaw = await readIndexed(LEGACY_DB_STORE)
  const localRaw = readLocal(LOCAL_DATA_KEY)
  const legacyLocalRaw = readLocal(LEGACY_LOCAL_DATA_KEY)

  const candidates: { raw: string | null | undefined; source: LoadResult['source'] }[] = [
    { raw: legacyIdbRaw, source: 'indexeddb' },
    { raw: legacyStoreRaw, source: 'indexeddb' },
    { raw: localRaw, source: 'localstorage' },
    { raw: legacyLocalRaw, source: 'localstorage' },
  ]

  const valid: { data: AppData; version: number; raw: string; source: LoadResult['source'] }[] = []
  for (const candidate of candidates) {
    const parsed = parseSingle(candidate.raw)
    if (parsed && typeof candidate.raw === 'string') {
      valid.push({ ...parsed, raw: candidate.raw, source: candidate.source })
    }
  }

  if (valid.length) {
    const chosen = valid.reduce((newest, candidate) =>
      candidate.data.updatedAt > newest.data.updatedAt ? candidate : newest,
    )
    if (chosen.version < SCHEMA_VERSION) backupBeforeMigration(chosen.raw, chosen.version)
    try {
      await enqueue(() => writeShards(chosen.data, true))
    } catch {
      // The in-memory copy is migrated and the autosave will retry.
    }
    await removeLegacyCopies()
    return { data: chosen.data, source: chosen.source }
  }

  const corruptRaw = legacyIdbRaw ?? localRaw ?? legacyStoreRaw ?? legacyLocalRaw
  if (corruptRaw) {
    quarantine(corruptRaw)
    return { data: null, source: 'seed', issue: 'corrupt' }
  }
  return { data: null, source: 'seed', issue: 'empty' }
}

async function readIndexed(store: ReturnType<typeof createStore>): Promise<string | null> {
  try {
    return (await get<string>(LEGACY_DATA_KEY, store)) ?? null
  } catch {
    return null
  }
}

export async function savePersisted(data: AppData): Promise<'indexeddb'> {
  await enqueue(() => writeShards(data))
  void ensurePersistentStorage()
  return 'indexeddb'
}

/** Last-chance write for pagehide and visibilitychange. */
export async function flushPersisted(data: AppData): Promise<void> {
  await enqueue(() => writeShards(data, true))
}

let persistAsked = false

/**
 * Ask the browser to protect this origin from automatic eviction, once. A
 * refusal is not an error: Settings keeps showing the request button.
 */
async function ensurePersistentStorage(): Promise<void> {
  if (persistAsked) return
  persistAsked = true
  try {
    if (localStorage.getItem(PERSIST_ASKED_KEY)) return
  } catch {
    // Private mode: the request below still runs.
  }
  try {
    if (!navigator.storage?.persist) return
    const already = (await navigator.storage.persisted?.()) ?? false
    if (!already) await navigator.storage.persist()
    localStorage.setItem(PERSIST_ASKED_KEY, '1')
  } catch {
    // Denied or unavailable. The data is still written; it is just evictable.
  }
}

export async function clearPersisted(): Promise<void> {
  written.clear()
  recoverySignature = ''
  persistAsked = false
  try {
    await clear(DB_STORE)
  } catch {
    // ignore
  }
  try {
    await clear(LEGACY_DB_STORE)
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(LOCAL_DATA_KEY)
    localStorage.removeItem(LEGACY_LOCAL_DATA_KEY)
  } catch {
    // ignore
  }
}

/** Read and migrate the pre-rename theme key. */
export function readThemePreference(): string | null {
  try {
    const current = localStorage.getItem(LOCAL_THEME_KEY)
    if (current === 'dark' || current === 'light') {
      localStorage.removeItem(LEGACY_LOCAL_THEME_KEY)
      return current
    }
    const legacy = localStorage.getItem(LEGACY_LOCAL_THEME_KEY)
    if (legacy === 'dark' || legacy === 'light') {
      localStorage.setItem(LOCAL_THEME_KEY, legacy)
      localStorage.removeItem(LEGACY_LOCAL_THEME_KEY)
      return legacy
    }
  } catch {
    // localStorage can be unavailable in private modes.
  }
  return null
}

export function persistTheme(theme: Theme, resolvedDark: boolean): void {
  try {
    if (theme === 'system') localStorage.removeItem(LOCAL_THEME_KEY)
    else localStorage.setItem(LOCAL_THEME_KEY, resolvedDark ? 'dark' : 'light')
    localStorage.removeItem(LEGACY_LOCAL_THEME_KEY)
  } catch {
    // ignore
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist()
  } catch {
    // ignore
  }
  return false
}

export interface StorageEstimate {
  usage: number
  quota: number
  persisted: boolean
}

export async function storageEstimate(): Promise<StorageEstimate> {
  let usage = 0
  let quota = 0
  let persisted = false
  try {
    const estimate = await navigator.storage?.estimate?.()
    usage = estimate?.usage ?? 0
    quota = estimate?.quota ?? 0
    persisted = (await navigator.storage?.persisted?.()) ?? false
  } catch {
    // ignore
  }
  return { usage, quota, persisted }
}

/**
 * True when saved data is close to the browser's real quota. This is telemetry,
 * never a limit: nothing is deleted and no write is blocked.
 */
export function isStorageTight(usage: number, quota: number): boolean {
  return quota > 0 && usage / quota > STORAGE_WARN_RATIO
}
