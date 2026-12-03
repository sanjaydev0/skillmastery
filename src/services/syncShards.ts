import {
  DAY_CARDS_PREFIX,
  LOOPS_PREFIX,
  MANIFEST_KEY,
  META_KEY,
  RECALL_PREFIX,
  RECOVERY_KEY,
  TRACK_PREFIX,
  TRASH_KEY,
  type ShardManifest,
} from './shards'

/**
 * The bridge between local shard ids and Firestore documents.
 *
 * Local storage can use any key it likes; Firestore paths cannot. This module is
 * the only place that knows the mapping, so a rename stays a one-line change.
 */
export const SHARD_LIMIT_BYTES = 750_000

export type RemoteCollection = 'meta' | 'tracks' | 'loops' | 'recall' | 'dayCards' | 'loopArchive'

export interface RemotePath {
  collection: RemoteCollection
  doc: string
}

/** Firestore reserves these in a map key. */
const UNSAFE_KEY = /[./~*[\]]/

export function isSafeShardKey(id: string): boolean {
  return id.length > 0 && !UNSAFE_KEY.test(id)
}

export function remotePathForShard(id: string): RemotePath | null {
  if (id === META_KEY) return { collection: 'meta', doc: 'core' }
  if (id === TRASH_KEY) return { collection: 'meta', doc: 'trash' }
  // The manifest is written field by field, and the recovery copy never leaves
  // the device that wrote it.
  if (id === MANIFEST_KEY || id === RECOVERY_KEY) return null
  if (id.startsWith(TRACK_PREFIX)) {
    return { collection: 'tracks', doc: id.slice(TRACK_PREFIX.length) }
  }
  if (id.startsWith(LOOPS_PREFIX)) {
    return { collection: 'loops', doc: id.slice(LOOPS_PREFIX.length) }
  }
  if (id.startsWith(RECALL_PREFIX)) {
    return { collection: 'recall', doc: id.slice(RECALL_PREFIX.length) }
  }
  if (id.startsWith(DAY_CARDS_PREFIX)) {
    return { collection: 'dayCards', doc: id.slice(DAY_CARDS_PREFIX.length) }
  }
  return null
}

export function isLoopsShard(id: string): boolean {
  return id.startsWith(LOOPS_PREFIX)
}

export interface ShardDiff {
  /** Remote shards whose content differs and must be fetched. */
  pull: string[]
  /** Local shards whose content differs and must be written. */
  push: string[]
}

/**
 * Hash equality, not timestamps. A clock that is wrong by an hour cannot lose a
 * check, and two devices that already agree do no work at all.
 */
export function diffShards(
  localHashes: Map<string, string>,
  remote: ShardManifest,
): ShardDiff {
  const pull: string[] = []
  const push: string[] = []

  for (const [id, hash] of localHashes) {
    if (!remotePathForShard(id)) continue
    if (remote[id]?.hash !== hash) push.push(id)
  }

  for (const id of Object.keys(remote)) {
    if (!remotePathForShard(id)) continue
    if (localHashes.get(id) !== remote[id]?.hash) pull.push(id)
  }

  return { pull, push }
}

/** UTF-8 byte length, which is what Firestore's 1 MiB limit counts. */
export function byteSize(text: string): number {
  return new TextEncoder().encode(text).length
}

export interface LoopLogLike {
  d: string
  r?: string
  n?: string
}

export interface LoopLike {
  id: string
  logs?: LoopLogLike[]
}

export interface LoopShardLike {
  loops: LoopLike[]
}

export interface LoopArchiveSplit {
  /** The shard trimmed to the retained window. */
  hot: LoopShardLike
  /** Old logs, one bucket per calendar year. */
  archive: Record<number, LoopLike[]>
}

/**
 * Cold practice history rolls into one archive document per year, so a loops
 * shard can never approach the 1 MiB document ceiling. Nothing is discarded:
 * the archive keeps the log lines, leaving only the level and count behind.
 */
export function archiveLoopLogs(
  shard: LoopShardLike,
  keepYears = 2,
  now = Date.now(),
): LoopArchiveSplit {
  const cutoff = new Date(now)
  cutoff.setFullYear(cutoff.getFullYear() - keepYears)
  const cutoffKey = [
    cutoff.getFullYear(),
    String(cutoff.getMonth() + 1).padStart(2, '0'),
    String(cutoff.getDate()).padStart(2, '0'),
  ].join('-')

  const archive: Record<number, LoopLike[]> = {}
  const hot: LoopShardLike = { loops: [] }

  for (const loop of shard.loops) {
    const kept: LoopLogLike[] = []
    for (const log of loop.logs ?? []) {
      if (log.d >= cutoffKey) {
        kept.push(log)
        continue
      }
      const year = Number(log.d.slice(0, 4))
      if (!Number.isFinite(year)) continue
      const bucket = (archive[year] ??= [])
      const existing = bucket.find((candidate) => candidate.id === loop.id)
      if (existing) existing.logs = [...(existing.logs ?? []), log]
      else bucket.push({ id: loop.id, logs: [log] })
    }
    hot.loops.push({ ...loop, logs: kept })
  }

  return { hot, archive }
}
