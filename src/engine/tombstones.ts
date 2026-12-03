import type { TrackTombstone } from '../types/schema'

/**
 * Track tombstones are monotonic intent, not a flag.
 *
 * Deleting a track records `{ at, deleted: true }`; restoring it records
 * `{ at, deleted: false }`. A merge keeps the newest intent per track, so a
 * device that still holds the old deletion cannot undo a deliberate restore, and
 * a stale restore cannot resurrect a track deleted elsewhere. On an exact
 * timestamp tie the deletion wins, because losing a track is recoverable from
 * Recently deleted and resurrecting one is not.
 */
export function mergeTrackTombstones(
  local: Record<string, TrackTombstone>,
  remote: Record<string, TrackTombstone>,
): Record<string, TrackTombstone> {
  const merged: Record<string, TrackTombstone> = { ...remote }
  for (const [id, candidate] of Object.entries(local)) {
    const current = merged[id]
    if (!current || candidate.at > current.at) {
      merged[id] = candidate
      continue
    }
    if (candidate.at === current.at && candidate.deleted && !current.deleted) {
      merged[id] = candidate
    }
  }
  return merged
}

export function isTrackDeleted(
  tombstones: Record<string, TrackTombstone>,
  trackId: string,
): boolean {
  return tombstones[trackId]?.deleted === true
}

/** Track ids a merge must not resurrect. */
export function deletedTrackIds(tombstones: Record<string, TrackTombstone>): Set<string> {
  return new Set(
    Object.entries(tombstones)
      .filter(([, value]) => value.deleted)
      .map(([id]) => id),
  )
}
