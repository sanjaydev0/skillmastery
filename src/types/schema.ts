/**
 * Single source of truth for every persisted entity.
 * All timestamps are epoch milliseconds. Reviews due "today" are resolved
 * against the user's local timezone at read time, never stored as dates.
 */

/**
 * v11 sharded persistence: one document became one shard per track, recall
 * ledger and week of day cards. The `AppData` shape did not change, so a v10
 * backup imports untouched.
 *
 * v12 adds `trackTombstones`, so a deleted track stays deleted across a sync
 * and a deliberate restore is not undone by an older copy.
 */
export const SCHEMA_VERSION = 14
export const SEED_VERSION = 14

/** A prompt skill is edited text, not a document. Keep it well under the AI cap. */
export const PROMPT_TEMPLATE_MAX_CHARS = 20_000

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type SubjectAccent = 'cobalt' | 'sky' | 'emerald' | 'violet' | 'amber'

/**
 * A track's place in the learner's attention, never a gate.
 * `backlog` means "not now"; `archived` means "out of the switcher".
 */
export type TrackStatus = 'active' | 'backlog' | 'archived'

export type WeekStatus = 'locked' | 'ready' | 'in-progress' | 'mastered'

export type MasteryCategory = 'concept' | 'implementation' | 'craft' | 'debugging'

export type MasteryScores = Record<MasteryCategory, number>

export type Mode = 'passive' | 'active'

/** The two useful learning contexts. Legacy active/passive values migrate to these. */
export type LearningKind = 'build' | 'explore'

export type Theme = 'light' | 'dark' | 'system'

export type ResourceKind = 'docs' | 'curriculum' | 'article' | 'video' | 'example'

export type SessionAllowance = 20 | 45 | 60 | 120

export type TextScale = 100 | 112 | 125

export type ResourceStatus = 'toRead' | 'reading' | 'done'

export type CardSource = 'core' | 'mistake'

export type DetailLevel = 'full' | 'compact'

/**
 * A planned effort range, in minutes. Estimates are deliberately vague: the
 * planner budgets with `max`, while progress reports the whole range.
 */
export interface Estimate {
  min: number
  max: number
}

/** One device-local suggestion. Today always lets the learner change it. */
export interface PlannerSettings {
  sessionMinutes: SessionAllowance
}

export const DEFAULT_PLANNER: PlannerSettings = {
  sessionMinutes: 45,
}

/** 1–7: the day slot inside a course week, independent of weekday names. */
export type DaySlot = 1 | 2 | 3 | 4 | 5 | 6 | 7

export type DayPlanOrigin = 'authored' | 'ai' | 'user'

export interface DayResource {
  label: string
  url?: string
  kind: ResourceKind
}

/**
 * The editorial layer: what a day is asking of the learner and why.
 * The checklist stays the evidence layer — only checked items earn credit.
 */
export interface DayPlan {
  day: DaySlot
  title: string
  /** Up to 400 words of explanation written for a beginner. Shorter is fine. */
  summary: string
  resources: DayResource[]
  tasks: string[]
  /** "Do this, not that" — the one instruction that prevents a common detour. */
  direction: string
  /** The design lesson this day carries, tied to the week's artefact. */
  designNote: string
  /**
   * The idea that outlives Flutter, in one sentence. Optional so that older
   * weeks and AI drafts remain valid until they are reviewed.
   */
  transferNote?: string
  /** Legacy v1–v9 lesson-minute field, import-only. Never display or plan from it. */
  estMinutes?: number
  origin: DayPlanOrigin
  model?: string
  generatedAt?: number
}

/** A stretch of the course where the clock is stopped. `to: null` = active. */
export interface Pause {
  from: number
  to: number | null
}

/** The course clock. Drives the week number, the day number and consistency. */
export interface Journey {
  /** Local midnight of Day 1. Null until the learner presses Start. */
  startedAt: number | null
  /** Weekday of Day 1, captured at Start so day slots can be labelled. */
  startWeekday: Weekday
  pauses: Pause[]
  /** The gamified layer can be switched off without losing progress. */
  gameLayer: boolean
  onboardedAt: number | null
}

export const DEFAULT_JOURNEY: Journey = {
  startedAt: null,
  startWeekday: 1,
  pauses: [],
  gameLayer: false,
  onboardedAt: null,
}

export type TrashKind = 'week' | 'subject' | 'dayPlans' | 'resource'

export interface TrashCounts {
  weeks?: number
  concepts?: number
  dayProofs?: number
  cards?: number
  days?: number
  resources?: number
}

export interface TrashEntry {
  id: string
  kind: TrashKind
  deletedAt: number
  label: string
  subjectId: string
  subjectName: string
  /** A complete copy, so restore never depends on anything still living. */
  payload: Week | Subject | DayPlan[] | Concept | Resource
  /** Concepts deleted with the week. Restoring the week restores them. */
  concepts?: Concept[]
  /** Day proofs deleted with the week. Restoring the week restores them. */
  dayProofs?: DayProof[]
  /** Cards deleted with the week. Restoring the week restores them. */
  cards?: Flashcard[]
  /** Surviving weeks that listed the deleted week as a prerequisite. */
  weekLinks?: string[]
  counts: TrashCounts
}

/** Oldest entries are dropped once this many are kept. */
export const TRASH_LIMIT = 20

export interface ChecklistItem {
  id: string
  label: string
  context: LearningKind
  tier?: 'A' | 'B' | 'C'
  /**
   * Day slot inside the course week, 1–7. This is deliberately not a weekday:
   * the course keeps its own seven-day cycle even when Day 1 is a Wednesday.
   * The real weekday is derived with `weekdayOfSlot(journey.startWeekday, slot)`.
   */
  day?: DaySlot
  /** Legacy planned minutes from schema v1. Superseded by `estimate`. */
  minutes?: number
  /** v2 planned effort range. Falls back to `minutes` when absent. */
  estimate?: Estimate
  done: boolean
  /** When the task was last checked. Cleared on uncheck; drives consistency. */
  doneAt?: number
  /** When done last changed, check or uncheck. Sync uses it to pick a winner. */
  touchedAt?: number
}

/**
 * v6: the record-book evidence layer.
 *
 * A proof is something the learner did, never a number they guessed. Three
 * outcomes cover both proof scales (day and checkpoint) and concept reviews.
 */
export type ProofOutcome = 'cold' | 'warm' | 'failed'

export interface ProofCheck {
  at: number
  outcome: ProofOutcome
  note?: string
}

/** The four questions a checkpoint asks. All four yes clears the week. */
export interface GateChecks {
  /** Can you explain it in your own words? */
  explain: boolean
  /** Can you build it without the notes? */
  build: boolean
  /** Does it look right on the phone? */
  finish: boolean
  /** Can you fix it when it breaks? */
  debug: boolean
}

/** One closed-book answer for one day of one week. */
export interface DayProof {
  weekId: string
  /** Day slot 1–7 inside the course week. */
  day: DaySlot
  at: number
  outcome: ProofOutcome
  note?: string
}

/** One sentence to next week's learner, saved with the weekly review. */
export interface WeekReview {
  at: number
  note: string
}

/**
 * A concept is a read-only record derived from the authored route. The only
 * learner data it carries is the proof history and a review date; nothing
 * here is hand-scored.
 */
export interface Concept {
  id: string
  weekId: string
  weekNumber: number
  term: string
  definition: string
  failureMode: string
  /** Newest last. Empty until the first proof or review. */
  checks: ProofCheck[]
  /** Index into PROOF_INTERVALS. -1 before the first check. */
  step: number
  /** Epoch ms. 0 means "never scheduled". */
  dueAt: number
  notes?: string
  createdAt: number
  updatedAt: number
}

export interface GateAttempt {
  at: number
  /** v6 yes/no answers. Legacy v5 attempts kept their numeric scores. */
  checks?: GateChecks
  /** Legacy v5 scores. Read on import only. */
  scores?: MasteryScores
  average?: number
  passed: boolean
  note?: string
}

export interface MasteryGate {
  /** The four yes/no answers a learner can actually judge. */
  checks?: GateChecks
  /** Legacy v5 scores. Read on import only. */
  scores?: MasteryScores
  attempts: GateAttempt[]
  passedAt?: number
  notes?: string
}

export interface Week {
  id: string
  weekNumber: number
  phaseId: string
  title: string
  /** One sentence, first-principles anchor. */
  anchor: string
  outcomes: string[]
  /** "Do NOT rabbit hole" items — defer these until their real week. */
  rabbitHoles: string[]
  /** The 30-min canon assignment for this week. */
  bookFocus: string
  prerequisiteWeekIds: string[]
  checklist: ChecklistItem[]
  gate: MasteryGate
  /** A v9 pass remains valid even when its old task mixture predates Build-only mastery. */
  legacyMasteryAt?: number
  capstone?: string
  detail: DetailLevel
  /** One sentence for next week's learner, saved on the weekly review. */
  review?: WeekReview
}

export interface Phase {
  id: string
  name: string
  subtitle: string
}

export interface Flashcard {
  id: string
  weekId?: string
  nodeId?: string
  front: string
  back: string
  tags: string[]
  source: CardSource
  /** Index into SRS_INTERVALS. */
  scheduleStep: number
  dueAt: number
  lapses: number
  reviews: number
  createdAt: number
  updatedAt: number
}

export interface Resource {
  id: string
  title: string
  url: string
  kind: ResourceKind
  description?: string
  tags: string[]
  status: ResourceStatus
  weekId?: string
  /** Optional planning estimate. Unknown-length resources are not auto-fitted. */
  estimate?: Estimate
}

export type ExploreActivityType = 'task' | 'resource' | 'concept' | 'book'

export interface ExploreActivityRef {
  type: ExploreActivityType
  id: string
}

export type ExploreSessionStatus = 'ready' | 'done' | 'cleared'

/** A planned or completed Explore intention. There is deliberately no elapsed time. */
export interface ExploreSession {
  id: string
  weekId: string
  day: DaySlot
  allowance: SessionAllowance
  activities: ExploreActivityRef[]
  status: ExploreSessionStatus
  createdAt: number
  updatedAt: number
  completedAt?: number
  note?: string
}

/** A sync-safe reset watermark. Evidence earned after `at` is retained. */
export interface ProgressReset {
  scope: 'week' | 'day'
  weekId: string
  day?: DaySlot
  at: number
}

export interface Book {
  id: string
  title: string
  author: string
  pillar: string
  url: string
  /** 0 when the book has no useful chapter granularity. */
  totalChapters: number
  currentChapter: number
  status: ResourceStatus
  weekFrom: number
  weekTo: number
  notes?: string
}

export interface Subject {
  id: string
  name: string
  shortName: string
  tagline: string
  accent: SubjectAccent
  /** Attention, not access: every status still opens. */
  status: TrackStatus
  phases: Phase[]
  weeks: Week[]
  /** The concept index, derived from the authored route. */
  concepts: Concept[]
  /** Closed-book proofs, one row per week and day. */
  dayProofs: DayProof[]
  cards: Flashcard[]
  /** Horizontal practice. Never evidence for a week or a checkpoint. */
  loops: PracticeLoop[]
  /** Watermark for "Reset progress": loop logs dated on or before it are cleared. */
  loopResetAt: number
  resources: Resource[]
  exploreSessions: ExploreSession[]
  progressResets: ProgressReset[]
}

export interface DayLog {
  items: string[]
}

export interface AppPrefs {
  theme: Theme
  mode: Mode
  sidebarCollapsed: boolean
  lastExportAt?: number
  lastBackupReminderAt?: number
  /** Device-local reading size. Never imported or synced over another device's choice. */
  textScale: TextScale
}

export interface Overrides {
  weeks: Record<string, number>
}

/**
 * A Practice Loop is horizontal practice: a short drill you can repeat at any
 * point in the programme.
 *
 * Loops never advance a week. They are not Build evidence, they never count
 * toward the four checkpoint answers, and they never gate a lesson. Build
 * remains the only evidence that moves the programme forward.
 */
export type LoopCadence = 'daily' | 'weekdays' | 'flexible'
export type LoopRating = 'hard' | 'steady' | 'easy'

export interface LoopLog {
  /** Local date, `YYYY-MM-DD`. One entry per loop per day. */
  d: string
  r: LoopRating
  n?: string
}

export interface PracticeLoop {
  id: string
  title: string
  /** One or two lines of plain instruction. Never a duration or a timer. */
  instruction: string
  cadence: LoopCadence
  estimate: Estimate
  /** Starts at 1. Only a deliberate level-up changes it. */
  level: number
  /** Consecutive `easy` ratings. `hard` or `steady` resets it to 0. */
  consecutiveEasyCount: number
  archived: boolean
  /** Oldest first, at most 730 entries. */
  logs: LoopLog[]
  createdAt: number
  updatedAt: number
}

/**
 * The last deletion or restoration intent for a track. The newest `at` wins, so
 * a merge never resurrects a deleted track, and a deliberate restore is not
 * undone by a device that still holds the tombstone.
 */
export interface TrackTombstone {
  at: number
  deleted: boolean
}

export interface AppData {
  schemaVersion: number
  seedVersion: number
  createdAt: number
  updatedAt: number
  activeSubjectId: string
  subjects: Subject[]
  /** The 30-min passive canon is shared across tracks. */
  books: Book[]
  dailyLog: Record<string, DayLog>
  /** One line per local date: what broke and how it was fixed. */
  bugLog: Record<string, string>
  overrides: Overrides
  prefs: AppPrefs
  planner: PlannerSettings
  /** User-edited prompt skills, keyed by the authored prompt id. */
  promptOverrides: Record<string, string>
  /** The course clock, start date and pause history. */
  journey: Journey
  /** Editorial day cards, keyed by week id. Absent weeks are generation-ready. */
  dayPlans: Record<string, DayPlan[]>
  /** Recently deleted content, restorable, newest first. */
  trash: TrashEntry[]
  /** Delete and restore intent per track id, so a sync cannot resurrect one. */
  trackTombstones: Record<string, TrackTombstone>
}

export interface RhythmItem {
  id: string
  label: string
  detail: string
  mode: Mode | 'both'
  minutes: number
  /** Core items count toward the streak. */
  core: boolean
}

export interface PromptTemplate {
  id: string
  title: string
  description: string
  category: 'socratic' | 'review' | 'design' | 'wiki' | 'meta'
  template: string
  tags: string[]
}
