import { describe, expect, it } from 'vitest'
import {
  SHARD_LIMIT_BYTES,
  archiveLoopLogs,
  byteSize,
  diffShards,
  isLoopsShard,
  isSafeShardKey,
  remotePathForShard,
} from './syncShards'
import type { ShardManifest } from './shards'

const entry = (hash: string) => ({ version: 1, updatedAt: 1, hash })

describe('remote shard paths', () => {
  it('maps every synced shard to one document', () => {
    expect(remotePathForShard('sm:meta')).toEqual({ collection: 'meta', doc: 'core' })
    expect(remotePathForShard('sm:trash')).toEqual({ collection: 'meta', doc: 'trash' })
    expect(remotePathForShard('sm:track:flutter')).toEqual({
      collection: 'tracks',
      doc: 'flutter',
    })
    expect(remotePathForShard('sm:loops:flutter')).toEqual({ collection: 'loops', doc: 'flutter' })
    expect(remotePathForShard('sm:recall:flutter')).toEqual({
      collection: 'recall',
      doc: 'flutter',
    })
    expect(remotePathForShard('sm:dayCards:fl-w1')).toEqual({
      collection: 'dayCards',
      doc: 'fl-w1',
    })
  })

  it('never syncs the manifest or the local recovery copy', () => {
    expect(remotePathForShard('sm:manifest')).toBeNull()
    expect(remotePathForShard('sm:recovery')).toBeNull()
    expect(remotePathForShard('something-else')).toBeNull()
  })

  it('rejects shard keys Firestore would read as a field path', () => {
    expect(isSafeShardKey('sm:track:flutter')).toBe(true)
    expect(isSafeShardKey('sm:track:fl.w1')).toBe(false)
    expect(isSafeShardKey('sm:track:fl/w1')).toBe(false)
    expect(isSafeShardKey('sm:track:fl*w1')).toBe(false)
    expect(isSafeShardKey('')).toBe(false)
  })

  it('recognises a loops shard', () => {
    expect(isLoopsShard('sm:loops:flutter')).toBe(true)
    expect(isLoopsShard('sm:recall:flutter')).toBe(false)
  })
})

describe('shard diff', () => {
  it('does no work when both sides agree', () => {
    const local = new Map([['sm:meta', 'a'], ['sm:track:flutter', 'b']])
    const remote: ShardManifest = { 'sm:meta': entry('a'), 'sm:track:flutter': entry('b') }
    expect(diffShards(local, remote)).toEqual({ pull: [], push: [] })
  })

  it('pushes a shard the other device has never seen', () => {
    const local = new Map([['sm:meta', 'a'], ['sm:track:flutter', 'b']])
    const remote: ShardManifest = { 'sm:meta': entry('a') }
    expect(diffShards(local, remote)).toEqual({ pull: [], push: ['sm:track:flutter'] })
  })

  it('pulls a shard this device has never seen', () => {
    const local = new Map([['sm:meta', 'a']])
    const remote: ShardManifest = { 'sm:meta': entry('a'), 'sm:recall:rust': entry('c') }
    expect(diffShards(local, remote)).toEqual({ pull: ['sm:recall:rust'], push: [] })
  })

  it('pulls and pushes when both sides changed', () => {
    const local = new Map([['sm:track:flutter', 'local']])
    const remote: ShardManifest = { 'sm:track:flutter': entry('remote') }
    expect(diffShards(local, remote)).toEqual({
      pull: ['sm:track:flutter'],
      push: ['sm:track:flutter'],
    })
  })

  it('ignores the recovery copy on both sides', () => {
    const local = new Map([['sm:recovery', 'x']])
    const remote: ShardManifest = { 'sm:recovery': entry('y') }
    expect(diffShards(local, remote)).toEqual({ pull: [], push: [] })
  })
})

describe('sync size', () => {
  it('counts UTF-8 bytes, not characters', () => {
    expect(byteSize('abc')).toBe(3)
    expect(byteSize('é')).toBe(2)
    expect(SHARD_LIMIT_BYTES).toBe(750_000)
  })
})

describe('loop archive', () => {
  const now = new Date(2026, 8, 7).getTime()

  it('moves logs older than the window into one bucket per year', () => {
    const shard = {
      loops: [
        {
          id: 'a',
          logs: [
            { d: '2023-04-01', r: 'easy' },
            { d: '2024-05-01', r: 'hard' },
            { d: '2026-09-01', r: 'steady' },
          ],
        },
        { id: 'b', logs: [{ d: '2023-04-02', r: 'easy' }] },
      ],
    }

    const { hot, archive } = archiveLoopLogs(shard, 2, now)
    expect(hot.loops[0]!.logs!.map((log) => log.d)).toEqual(['2026-09-01'])
    expect(hot.loops[1]!.logs).toEqual([])
    expect(Object.keys(archive).sort()).toEqual(['2023', '2024'])
    expect(archive[2023]).toEqual([
      { id: 'a', logs: [{ d: '2023-04-01', r: 'easy' }] },
      { id: 'b', logs: [{ d: '2023-04-02', r: 'easy' }] },
    ])
  })

  it('keeps everything inside the window untouched', () => {
    const shard = { loops: [{ id: 'a', logs: [{ d: '2026-01-01', r: 'easy' }] }] }
    const { hot, archive } = archiveLoopLogs(shard, 2, now)
    expect(hot.loops[0]!.logs).toHaveLength(1)
    expect(archive).toEqual({})
  })

  it('keeps an unreadable date rather than guessing its year', () => {
    const shard = { loops: [{ id: 'a', logs: [{ d: 'someday', r: 'easy' }] }] }
    const { hot, archive } = archiveLoopLogs(shard, 2, now)
    expect(hot.loops[0]!.logs).toEqual([{ d: 'someday', r: 'easy' }])
    expect(archive).toEqual({})
  })
})
