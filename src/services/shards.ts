import type { AppData, Concept, DayPlan, Flashcard, Subject } from '../types/schema'

/**
 * Sharded persistence.
 *
 * The app still thinks in one `AppData` object; only the way it reaches disk is
 * sharded. A shard is a key that can be written on its own, so checking one task
 * rewrites one track, not the whole programme.
 *
 * Shard ids are also used as Firestore map keys during sync, so they must never
 * contain a dot, slash, tilde, asterisk or bracket.
 */
export const MANIFEST_KEY = 'sm:manifest'
export const META_KEY = 'sm:meta'
export const TRASH_KEY = 'sm:trash'
export const RECOVERY_KEY = 'sm:recovery'
export const TRACK_PREFIX = 'sm:track:'
export const LOOPS_PREFIX = 'sm:loops:'
export const RECALL_PREFIX = 'sm:recall:'
export const DAY_CARDS_PREFIX = 'sm:dayCards:'

export interface ShardEntry {
  /** Monotonic per shard, so a sync can order two writes. */
  version: number
  updatedAt: number
  /** FNV-1a of the serialised shard. Detects a torn or foreign write. */
  hash: string
}

export type ShardManifest = Record<string, ShardEntry>

/** Everything that is not a track: the shared canon, preferences and the route index. */
export type MetaShard = Omit<AppData, 'subjects' | 'dayPlans' | 'trash'> & { trackIds: string[] }

/** A track's route and evidence, without the recall ledger or practice loops. */
export type TrackShard = Omit<Subject, 'concepts' | 'cards' | 'loops'>

/** Practice Loops arrive in schema v13. v11 never writes this shard. */
export interface LoopsShard {
  loops: unknown[]
}

export interface RecallShard {
  concepts: Concept[]
  cards: Flashcard[]
}

/**
 * A shard's inputs. `refs` decides dirtiness by identity: the store replaces
 * only the objects it changes, so an untouched track keeps its reference and is
 * never rewritten. `value` builds the payload only when the shard is dirty.
 */
export interface ShardInput {
  refs: unknown[]
  value: () => unknown
}

export type ShardInputs = Record<string, ShardInput>

type SubjectWithLoops = Subject & { loops?: unknown }

export function shardInputs(data: AppData): ShardInputs {
  const trackIds = data.subjects.map((subject) => subject.id)
  const meta: MetaShard = {
    schemaVersion: data.schemaVersion,
    seedVersion: data.seedVersion,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    activeSubjectId: data.activeSubjectId,
    books: data.books,
    dailyLog: data.dailyLog,
    bugLog: data.bugLog,
    overrides: data.overrides,
    prefs: data.prefs,
    planner: data.planner,
    promptOverrides: data.promptOverrides,
    journey: data.journey,
    trackTombstones: data.trackTombstones,
    trackIds,
  }

  const inputs: ShardInputs = {
    [META_KEY]: {
      // The updatedAt stamp moves on every mutation, so the meta shard is small
      // and correct rather than clever. It holds no track checklists and no
      // trash payloads.
      refs: [
        data.schemaVersion,
        data.seedVersion,
        data.createdAt,
        data.updatedAt,
        data.activeSubjectId,
        data.books,
        data.dailyLog,
        data.bugLog,
        data.overrides,
        data.prefs,
        data.planner,
        data.promptOverrides,
        data.journey,
        data.trackTombstones,
        trackIds.join('|'),
      ],
      value: () => meta,
    },
    [TRASH_KEY]: {
      // Recently deleted can hold whole weeks and tracks, so it gets its own
      // shard and is never rewritten by a checkbox.
      refs: [data.trash],
      value: () => data.trash,
    },
  }

  for (const raw of data.subjects) {
    const subject = raw as SubjectWithLoops
    const { concepts, cards, loops, ...track } = subject
    inputs[TRACK_PREFIX + subject.id] = {
      refs: [subject],
      value: () => track,
    }
    inputs[RECALL_PREFIX + subject.id] = {
      refs: [subject.concepts, subject.cards],
      value: (): RecallShard => ({ concepts, cards }),
    }
    if (Array.isArray(loops)) {
      inputs[LOOPS_PREFIX + subject.id] = {
        refs: [loops],
        value: (): LoopsShard => ({ loops }),
      }
    }
  }

  for (const [weekId, plans] of Object.entries(data.dayPlans)) {
    if (!plans || plans.length === 0) continue
    inputs[DAY_CARDS_PREFIX + weekId] = {
      refs: [plans],
      value: () => plans,
    }
  }

  return inputs
}

/**
 * Rebuild `AppData` from shards. Returns null when a track named by the meta
 * shard is missing, which is the signal to fall back to the recovery copy.
 */
export function assembleAppData(shards: Record<string, unknown>): Record<string, unknown> | null {
  const meta = shards[META_KEY] as MetaShard | undefined
  if (!meta || !Array.isArray(meta.trackIds)) return null

  const subjects: Subject[] = []
  for (const id of meta.trackIds) {
    const track = shards[TRACK_PREFIX + id] as TrackShard | undefined
    if (!track) return null
    const recall = shards[RECALL_PREFIX + id] as RecallShard | undefined
    const loops = shards[LOOPS_PREFIX + id] as LoopsShard | undefined
    subjects.push({
      ...track,
      concepts: recall?.concepts ?? [],
      cards: recall?.cards ?? [],
      loops: loops ? loops.loops : [],
    } as Subject)
  }

  const dayPlans: Record<string, DayPlan[]> = {}
  for (const [id, value] of Object.entries(shards)) {
    if (!id.startsWith(DAY_CARDS_PREFIX)) continue
    dayPlans[id.slice(DAY_CARDS_PREFIX.length)] = value as DayPlan[]
  }

  const rest: Record<string, unknown> = { ...meta }
  delete rest.trackIds
  const trash = Array.isArray(shards[TRASH_KEY]) ? (shards[TRASH_KEY] as unknown[]) : []
  return { ...rest, subjects, dayPlans, trash }
}

/** FNV-1a, 32-bit, hexadecimal. Cheap and stable across browsers. */
export function hashShard(text: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}
