import { describe, expect, it } from 'vitest'
import { deletedTrackIds, isTrackDeleted, mergeTrackTombstones } from './tombstones'

describe('track tombstones', () => {
  it('keeps the newest intent', () => {
    const merged = mergeTrackTombstones(
      { a: { at: 20, deleted: false } },
      { a: { at: 10, deleted: true } },
    )
    expect(merged.a).toEqual({ at: 20, deleted: false })
    expect(isTrackDeleted(merged, 'a')).toBe(false)
  })

  it('lets a newer deletion win over an older restore', () => {
    const merged = mergeTrackTombstones(
      { a: { at: 5, deleted: false } },
      { a: { at: 9, deleted: true } },
    )
    expect(isTrackDeleted(merged, 'a')).toBe(true)
  })

  it('prefers the deletion on an exact tie', () => {
    const merged = mergeTrackTombstones(
      { a: { at: 7, deleted: false } },
      { a: { at: 7, deleted: true } },
    )
    expect(isTrackDeleted(merged, 'a')).toBe(true)
  })

  it('keeps tombstones from both sides', () => {
    const merged = mergeTrackTombstones(
      { a: { at: 1, deleted: true } },
      { b: { at: 2, deleted: true } },
    )
    expect(deletedTrackIds(merged)).toEqual(new Set(['a', 'b']))
  })

  it('treats a missing tombstone as alive', () => {
    expect(isTrackDeleted({}, 'a')).toBe(false)
  })
})
