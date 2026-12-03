import { create } from 'zustand'
import type {
  AppData,
  Book,
  CardSource,
  ChecklistItem,
  Concept,
  DayPlan,
  DayPlanOrigin,
  DayProof,
  DaySlot,
  Estimate,
  ExploreSession,
  Flashcard,
  GateChecks,
  LoopCadence,
  LoopRating,
  Mode,
  Overrides,
  PlannerSettings,
  PracticeLoop,
  ProofOutcome,
  Resource,
  ResourceKind,
  ResourceStatus,
  Subject,
  Theme,
  TrackStatus,
  TrackTombstone,
  TrashEntry,
  Week,
  Weekday,
} from '../types/schema'
import { PROMPT_TEMPLATE_MAX_CHARS, TRASH_LIMIT } from '../types/schema'
import { createSeedData } from '../data/seedData'
import { activeWeek } from '../engine/gating'
import { buildItems, canPassCheckpoint } from '../engine/learning'
import { addProgressReset, applyLoopReset, applyProgressResets } from '../engine/resets'
import { nextProofStep, proofDueAt, PROOF_INTERVALS } from '../engine/proofs'
import { gradeCard } from '../engine/srs'
import type { Grade } from '../engine/srs'
import { deletedTrackIds, mergeTrackTombstones } from '../engine/tombstones'
import { logLoop as recordLoop } from '../engine/loops'
import {
  buildTrackFromBlueprint,
  checkBlueprint,
  type ApplyBlueprintInput,
} from '../services/skillBlueprint'
import { recordAttempt } from '../engine/mastery'
import { estimateForMinutes } from '../engine/estimates'
import { seedBook } from '../data/seedHelpers'
import { uniqueId } from '../lib/utils'
import { isPaused, startOfLocalDay } from '../lib/courseClock'
import { dateKey } from '../lib/dates'
import { flushPersisted, savePersisted } from '../services/storage'
import { refreshSeedContent } from '../services/seedUpgrade'
import { setSaveState } from '../services/saveStatus'
import {
  popRedo,
  popUndo,
  recordHistory,
  snapshotOf,
  snapshotsEqual,
} from '../services/history'

export interface ActionResult {
  ok: boolean
  message: string
}

interface AppStore extends AppData {
  hydrated: boolean
  /** `recovered` means a shard was missing and the last good copy was opened. */
  bootIssue?: 'corrupt' | 'recovered' | null
  setActiveSubject: (id: string) => void
  addSubject: (input: {
    name: string
    shortName: string
    tagline: string
    accent: Subject['accent']
  }) => ActionResult
  setMode: (mode: Mode) => void
  setTheme: (theme: Theme) => void
  toggleSidebar: () => void
  /** Stamp Day 1 and start the course clock. */
  startCourse: () => ActionResult
  /** Reset the clock to today without deleting any progress. */
  restartCourse: () => ActionResult
  pauseCourse: () => ActionResult
  resumeCourse: () => ActionResult
  completeOnboarding: () => void
  setGameLayer: (on: boolean) => void
  /** Replace a week's editorial day cards, keeping their origin. */
  saveDayPlans: (weekId: string, plans: DayPlan[], origin: DayPlanOrigin) => ActionResult
  deleteDayPlans: (weekId: string) => ActionResult
  deleteSubject: (subjectId: string) => ActionResult
  restoreTrash: (entryId: string) => ActionResult
  purgeTrash: (entryId: string) => void
  emptyTrash: () => void
  toggleChecklist: (weekId: string, itemId: string) => void
  saveGate: (weekId: string, checks: GateChecks, note?: string) => ActionResult
  addWeek: (input: { phaseId: string; title: string; anchor: string }) => ActionResult
  updateWeek: (weekId: string, patch: Partial<Week>) => void
  deleteWeek: (weekId: string) => string | null
  /** Append one proof to a concept and reschedule its next review. */
  checkConcept: (conceptId: string, outcome: ProofOutcome, note?: string) => ActionResult
  setConceptNote: (conceptId: string, note: string) => void
  saveDayProof: (weekId: string, day: DaySlot, outcome: ProofOutcome, note?: string) => ActionResult
  clearDayProof: (weekId: string, day: DaySlot) => void
  saveWeekReview: (weekId: string, note: string) => ActionResult
  addCard: (input: {
    front: string
    back: string
    tags: string
    source: CardSource
    weekId?: string
    nodeId?: string
  }) => ActionResult
  updateCard: (cardId: string, patch: Partial<Flashcard>) => void
  deleteCard: (cardId: string) => void
  reviewCard: (cardId: string, grade: Grade) => void
  addLoop: (input: {
    title: string
    instruction: string
    cadence: LoopCadence
    estimate: Estimate
  }) => ActionResult
  updateLoop: (loopId: string, patch: Partial<PracticeLoop>) => void
  setLoopArchived: (loopId: string, archived: boolean) => void
  deleteLoop: (loopId: string) => void
  /** One tap: hard, steady or easy. Never a duration. */
  logLoop: (loopId: string, rating: LoopRating, note?: string) => ActionResult
  /** System write after a sync archived old practice on the remote copy. */
  trimLoopLogs: (trackId: string, loops: PracticeLoop[]) => void
  addResource: (input: {
    title: string
    url: string
    kind: ResourceKind
    description?: string
    tags: string
    weekId?: string
    estimate?: Estimate
  }) => ActionResult
  cycleResource: (resourceId: string) => void
  updateResource: (resourceId: string, patch: Partial<Resource>) => void
  deleteResource: (resourceId: string) => string | null
  updateBook: (bookId: string, patch: Partial<Book>) => void
  addBook: (input: {
    title: string
    author: string
    url: string
    totalChapters: number
    pillar?: string
    weekFrom?: number
    weekTo?: number
  }) => void
  deleteBook: (bookId: string) => void
  toggleDailyItem: (itemId: string) => void
  saveBugNote: (note: string) => void
  unlockWeek: (weekId: string) => void
  clearOverride: (id: string) => void
  importData: (data: AppData, mode: 'replace' | 'merge') => void
  resetToSeed: () => void
  saveExploreSession: (session: ExploreSession) => void
  finishExploreSession: (sessionId: string, note?: string) => ActionResult
  clearReadyExploreSession: (sessionId: string) => void
  resetChecklistItem: (weekId: string, itemId: string) => void
  resetDayProgress: (weekId: string, day: DaySlot) => ActionResult
  resetProgress: (scope: ResetScope, id?: string) => ActionResult
  /** The same reset, aimed at a track that is not the active one. */
  resetTrackProgress: (trackId: string) => ActionResult
  /** Attention, not access. Every status still opens the track. */
  setSubjectStatus: (trackId: string, status: TrackStatus) => void
  /** Append a track built from a Quick Start or a validated AI blueprint. */
  applySkillBlueprint: (input: ApplyBlueprintInput) => ActionResult
  undo: () => boolean
  redo: () => boolean
  markExported: () => void
  updatePrefs: (patch: Partial<AppData['prefs']>) => void
  updatePlanner: (patch: Partial<PlannerSettings>) => void
  savePromptOverride: (promptId: string, template: string) => void
  resetPromptOverride: (promptId: string) => void
}

export type ResetScope = 'week' | 'subject' | 'all'

const now = () => Date.now()

function activeSubjectOf(state: AppData): Subject | undefined {
  return state.subjects.find((subject) => subject.id === state.activeSubjectId) ?? state.subjects[0]
}

/**
 * The deletion or restoration timestamp must move forward even when two actions
 * land in the same millisecond, or a merge would keep the older intent.
 */
function nextTombstone(previous: TrackTombstone | undefined, deleted: boolean): TrackTombstone {
  return { at: Math.max(now(), (previous?.at ?? 0) + 1), deleted }
}

function patchSubject(state: AppData, updater: (subject: Subject) => Subject, timestamp: number): Partial<AppData> {
  return {
    subjects: state.subjects.map((subject) =>
      subject.id === state.activeSubjectId ? updater(subject) : subject,
    ),
    updatedAt: timestamp,
  }
}

/**
 * Day cards are keyed by week id and deliberately outlive a deletion, so a
 * restore brings them back. Only a permanent delete removes them.
 */
function plansWithout(
  dayPlans: Record<string, DayPlan[]>,
  entries: TrashEntry[],
): Record<string, DayPlan[]> {
  const weekIds = new Set<string>()
  for (const entry of entries) {
    if (entry.kind === 'week') weekIds.add((entry.payload as Week).id)
    else if (entry.kind === 'subject') {
      for (const week of (entry.payload as Subject).weeks) weekIds.add(week.id)
    }
  }
  if (weekIds.size === 0) return dayPlans
  const next = { ...dayPlans }
  for (const weekId of weekIds) delete next[weekId]
  return next
}

function makeChecklist(weekId: string, title: string): ChecklistItem[] {
  const items: Array<Omit<ChecklistItem, 'id' | 'estimate' | 'day'>> = [
    { label: `Read the docs for ${title}`, context: 'explore', done: false, minutes: 45 },
    { label: 'Sketch the idea on paper before coding', context: 'explore', done: false, minutes: 45 },
    { label: 'Build the main feature', context: 'build', tier: 'A', done: false, minutes: 60 },
    { label: 'Break it on purpose, then fix it', context: 'build', tier: 'A', done: false, minutes: 20 },
    { label: 'Test it and write what you learned', context: 'build', tier: 'B', done: false, minutes: 60 },
    { label: 'Weekly checkpoint: rebuild it without notes', context: 'build', tier: 'C', done: false, minutes: 60 },
  ]
  return items.map((item, index) => ({
    ...item,
    id: `${weekId}-c${index + 1}`,
    day: (((index % 7) + 1) as DaySlot),
    estimate: estimateForMinutes(item.minutes),
  }))
}

function pruneOverrides(overrides: Overrides, weekIds: Set<string>): Overrides {
  return {
    ...overrides,
    weeks: Object.fromEntries(Object.entries(overrides.weeks).filter(([key]) => !weekIds.has(key))),
  }
}

export const useAppStore = create<AppStore>()((set, get) => ({
  ...createSeedData(),
  hydrated: false,

  setActiveSubject: (id) =>
    set((state) =>
      state.subjects.some((subject) => subject.id === id)
        ? { activeSubjectId: id, updatedAt: now() }
        : {},
    ),

  addSubject: (input) => {
    if (!input.name.trim()) return { ok: false, message: 'Give the track a name first.' }
    const at = now()
    const id = uniqueId('track')
    const phases = [
      { id: `${id}-p1`, name: 'Phase 1 · Foundations', subtitle: 'Core primitives and first-principles vocabulary' },
      { id: `${id}-p2`, name: 'Phase 2 · Application', subtitle: 'Apply the primitives in a real, constrained build' },
      { id: `${id}-p3`, name: 'Phase 3 · Systems', subtitle: 'Integrate, harden and connect the pieces' },
      { id: `${id}-p4`, name: 'Phase 4 · Mastery', subtitle: 'Ship, defend and teach the system' },
    ]
    const weekId = `${id}-w1`
    const week: Week = {
      id: weekId,
      weekNumber: 1,
      phaseId: phases[0]?.id ?? `${id}-p1`,
      title: 'Orientation & first principles',
      anchor:
        'Define what mastery means for this subject: the core primitive, the proof of understanding, and the failure mode that would reveal a shallow model.',
      outcomes: [
        'Write the first-principles anchor for this track',
        'Choose a real artifact you will build by Week 4',
        'Define the blind-gate challenge you will have to pass',
      ],
      rabbitHoles: ['Tools, frameworks and optimisations that are not on the critical path yet'],
      bookFocus: 'Choose one timeless book and assign 30 minutes per day',
      prerequisiteWeekIds: [],
      checklist: makeChecklist(weekId, 'Orientation & first principles'),
      gate: { attempts: [], notes: 'Design a 60-minute, closed-book challenge that proves the core primitive without notes or AI.' },
      detail: 'compact',
    }
    const subject: Subject = {
      id,
      name: input.name.trim(),
      shortName: input.shortName.trim() || input.name.trim().split(/\s+/)[0] || 'Track',
      tagline: input.tagline.trim(),
      accent: input.accent,
      status: 'active',
      phases,
      weeks: [week],
      concepts: [],
      dayProofs: [],
      cards: [],
      loops: [],
      loopResetAt: 0,
      resources: [],
      exploreSessions: [],
      progressResets: [],
    }
    set({
      subjects: [...get().subjects, subject],
      activeSubjectId: id,
      updatedAt: at,
    })
    return { ok: true, message: `${subject.shortName} track created with a starter week.` }
  },

  setMode: (mode) => set((state) => ({ prefs: { ...state.prefs, mode }, updatedAt: now() })),

  setTheme: (theme) => set((state) => ({ prefs: { ...state.prefs, theme }, updatedAt: now() })),

  toggleSidebar: () =>
    set((state) => ({
      prefs: { ...state.prefs, sidebarCollapsed: !state.prefs.sidebarCollapsed },
    })),

  startCourse: () => {
    const state = get()
    if (state.journey.startedAt !== null) {
      return { ok: false, message: 'The course is already running. Use restart if you need to.' }
    }
    const startedAt = startOfLocalDay(now())
    set({
      journey: {
        ...state.journey,
        startedAt,
        startWeekday: new Date(startedAt).getDay() as Weekday,
        pauses: [],
      },
      updatedAt: now(),
    })
    return { ok: true, message: 'Day 1 begins today. The clock is running.' }
  },

  restartCourse: () => {
    const startedAt = startOfLocalDay(now())
    set((state) => ({
      journey: {
        ...state.journey,
        startedAt,
        startWeekday: new Date(startedAt).getDay() as Weekday,
        pauses: [],
      },
      updatedAt: now(),
    }))
    return { ok: true, message: 'The clock starts again today. Your progress is untouched.' }
  },

  pauseCourse: () => {
    const state = get()
    if (state.journey.startedAt === null) {
      return { ok: false, message: 'The course has not started yet.' }
    }
    if (isPaused(state.journey)) {
      return { ok: false, message: 'The course is already paused.' }
    }
    const at = now()
    set({
      journey: { ...state.journey, pauses: [...state.journey.pauses, { from: at, to: null }] },
      updatedAt: at,
    })
    return { ok: true, message: 'Paused. The course day will wait for you.' }
  },

  resumeCourse: () => {
    const state = get()
    const open = state.journey.pauses.some((pause) => pause.to === null)
    if (!open) return { ok: false, message: 'The course is not paused.' }
    const at = now()
    const pauses = state.journey.pauses.map((pause) =>
      pause.to === null ? { ...pause, to: at } : pause,
    )
    set({ journey: { ...state.journey, pauses }, updatedAt: at })
    return { ok: true, message: 'Back on. The clock picks up where it stopped.' }
  },

  completeOnboarding: () => set((state) => ({ journey: { ...state.journey, onboardedAt: now() }, updatedAt: now() })),

  setGameLayer: (on) =>
    set((state) => ({ journey: { ...state.journey, gameLayer: on }, updatedAt: now() })),

  saveDayPlans: (weekId, plans, origin) => {
    const state = get()
    const subject = activeSubjectOf(state)
    if (!subject) return { ok: false, message: 'No active subject.' }
    if (!subject.weeks.some((week) => week.id === weekId)) {
      return { ok: false, message: 'That week no longer exists.' }
    }
    const clean = plans
      .filter((plan) => plan.day >= 1 && plan.day <= 7)
      .map((plan) => ({ ...plan, origin }))
      .sort((a, b) => a.day - b.day)
    if (clean.length !== 7) {
      return { ok: false, message: `A week needs seven day cards. This draft has ${clean.length}.` }
    }
    if (new Set(clean.map((plan) => plan.day)).size !== 7) {
      return { ok: false, message: 'Two day cards claim the same day.' }
    }
    set({ dayPlans: { ...state.dayPlans, [weekId]: clean }, updatedAt: now() })
    return { ok: true, message: 'Seven day cards saved.' }
  },

  deleteDayPlans: (weekId) => {
    const state = get()
    const plans = state.dayPlans[weekId]
    if (!plans || plans.length === 0) return { ok: false, message: 'That week has no day cards.' }
    const subject = activeSubjectOf(state)
    const week = subject?.weeks.find((entry) => entry.id === weekId)
    const entry: TrashEntry = {
      id: uniqueId('trash'),
      kind: 'dayPlans',
      deletedAt: now(),
      label: week ? `${week.title} day cards` : 'Day cards',
      // For this kind the subjectId field carries the week id.
      subjectId: weekId,
      subjectName: subject?.shortName ?? '',
      payload: plans,
      counts: { days: plans.length },
    }
    const dayPlans = { ...state.dayPlans }
    delete dayPlans[weekId]
    set({
      dayPlans,
      trash: [entry, ...state.trash].slice(0, TRASH_LIMIT),
      updatedAt: now(),
    })
    return { ok: true, message: 'Day cards moved to trash.' }
  },

  deleteSubject: (subjectId) => {
    const state = get()
    if (state.subjects.length <= 1) {
      return { ok: false, message: 'That is the only track left. Reset it instead.' }
    }
    const subject = state.subjects.find((entry) => entry.id === subjectId)
    if (!subject) return { ok: false, message: 'That track no longer exists.' }
    const entry: TrashEntry = {
      id: uniqueId('trash'),
      kind: 'subject',
      deletedAt: now(),
      label: subject.name,
      subjectId: subject.id,
      subjectName: subject.shortName,
      payload: subject,
      counts: {
        weeks: subject.weeks.length,
        concepts: subject.concepts.length,
        cards: subject.cards.length,
      },
    }
    // Day cards stay keyed by week id, so restoring the track restores them
    // with it. They are simply unreachable while the track is gone.
    const subjects = state.subjects.filter((entry2) => entry2.id !== subjectId)
    set({
      subjects,
      activeSubjectId: state.activeSubjectId === subjectId ? subjects[0]!.id : state.activeSubjectId,
      trash: [entry, ...state.trash].slice(0, TRASH_LIMIT),
      // The tombstone outlives the trash entry, so a sync never brings the
      // track back and a permanent purge stays permanent.
      trackTombstones: {
        ...state.trackTombstones,
        [subjectId]: nextTombstone(state.trackTombstones[subjectId], true),
      },
      updatedAt: now(),
    })
    return { ok: true, message: `“${subject.shortName}” moved to trash.` }
  },

  restoreTrash: (entryId) => {
    const state = get()
    const entry = state.trash.find((candidate) => candidate.id === entryId)
    if (!entry) return { ok: false, message: 'That item is no longer in the trash.' }

    if (entry.kind === 'week') {
      const week = entry.payload as Week
      const subject = state.subjects.find((candidate) => candidate.id === entry.subjectId)
      if (!subject) return { ok: false, message: 'The track that owned that week is gone.' }
      if (subject.weeks.some((candidate) => candidate.id === week.id)) {
        return { ok: false, message: 'That week is already back.' }
      }
      const knownConcepts = new Set(subject.concepts.map((concept) => concept.id))
      const knownCards = new Set(subject.cards.map((card) => card.id))
      const knownProofs = new Set(subject.dayProofs.map((proof) => `${proof.weekId}:${proof.day}`))
      const dependedOnIt = new Set(entry.weekLinks ?? [])

      const weeks = [...subject.weeks, week]
        .sort((a, b) => a.weekNumber - b.weekNumber)
        .map((candidate) =>
          dependedOnIt.has(candidate.id) && !candidate.prerequisiteWeekIds.includes(week.id)
            ? { ...candidate, prerequisiteWeekIds: [...candidate.prerequisiteWeekIds, week.id] }
            : candidate,
        )
      const concepts = [
        ...subject.concepts,
        ...(entry.concepts ?? []).filter((concept) => !knownConcepts.has(concept.id)),
      ]
      const dayProofs = [
        ...subject.dayProofs,
        ...(entry.dayProofs ?? []).filter((proof) => !knownProofs.has(`${proof.weekId}:${proof.day}`)),
      ]
      const cards = [
        ...subject.cards,
        ...(entry.cards ?? []).filter((card) => !knownCards.has(card.id)),
      ]

      set({
        subjects: state.subjects.map((candidate) =>
          candidate.id === subject.id ? { ...candidate, weeks, concepts, dayProofs, cards } : candidate,
        ),
        trash: state.trash.filter((candidate) => candidate.id !== entryId),
        updatedAt: now(),
      })
      return { ok: true, message: `“${entry.label}” restored.` }
    }

    if (entry.kind === 'subject') {
      const subject = entry.payload as Subject
      if (state.subjects.some((candidate) => candidate.id === subject.id)) {
        return { ok: false, message: 'That track is already back.' }
      }
      set({
        subjects: [...state.subjects, subject],
        trash: state.trash.filter((candidate) => candidate.id !== entryId),
        // A restore is a newer intent than the deletion, so a merge keeps it.
        trackTombstones: {
          ...state.trackTombstones,
          [subject.id]: nextTombstone(state.trackTombstones[subject.id], false),
        },
        updatedAt: now(),
      })
      return { ok: true, message: `"${entry.label}" restored.` }
    }

    if (entry.kind === 'resource') {
      const resource = entry.payload as Resource
      const subject = state.subjects.find((candidate) => candidate.id === entry.subjectId)
      if (!subject) return { ok: false, message: 'The track that owned that resource is gone.' }
      if (subject.resources.some((candidate) => candidate.id === resource.id)) {
        return { ok: false, message: 'That resource is already back.' }
      }
      set({
        subjects: state.subjects.map((candidate) =>
          candidate.id === subject.id
            ? { ...candidate, resources: [...candidate.resources, resource] }
            : candidate,
        ),
        trash: state.trash.filter((candidate) => candidate.id !== entryId),
        updatedAt: now(),
      })
      return { ok: true, message: `"${entry.label}" restored.` }
    }

    const weekId = entry.subjectId
    if (state.dayPlans[weekId]) {
      return { ok: false, message: 'That week already has day cards.' }
    }
    set({
      dayPlans: { ...state.dayPlans, [weekId]: entry.payload as DayPlan[] },
      trash: state.trash.filter((candidate) => candidate.id !== entryId),
      updatedAt: now(),
    })
    return { ok: true, message: `“${entry.label}” restored.` }
  },

  purgeTrash: (entryId) =>
    set((state) => {
      const entry = state.trash.find((candidate) => candidate.id === entryId)
      if (!entry) return {}
      // A purged week is never coming back, so a card that pointed at one of
      // its concepts loses the link now instead of keeping a dangling id.
      const removedConcepts = new Set((entry.concepts ?? []).map((concept) => concept.id))
      const subjects =
        entry.kind === 'week' && removedConcepts.size > 0
          ? state.subjects.map((subject) =>
              subject.id === entry.subjectId
                ? {
                    ...subject,
                    cards: subject.cards.map((card) =>
                      card.nodeId && removedConcepts.has(card.nodeId)
                        ? { ...card, nodeId: undefined }
                        : card,
                    ),
                  }
                : subject,
            )
          : state.subjects
      return {
        trash: state.trash.filter((candidate) => candidate.id !== entryId),
        dayPlans: plansWithout(state.dayPlans, [entry]),
        subjects,
        updatedAt: now(),
      }
    }),

  emptyTrash: () =>
    set((state) => ({
      trash: [],
      dayPlans: plansWithout(state.dayPlans, state.trash),
      updatedAt: now(),
    })),

  toggleChecklist: (weekId, itemId) =>
    set((state) => {
      const at = now()
      return patchSubject(
        state,
        (subject) => ({
          ...subject,
          weeks: subject.weeks.map((week) =>
            week.id === weekId
              ? {
                  ...week,
                  checklist: week.checklist.map((item) =>
                    item.id === itemId
                      ? item.done
                        ? { ...item, done: false, doneAt: undefined, touchedAt: at }
                        : { ...item, done: true, doneAt: at, touchedAt: at }
                      : item,
                  ),
                }
              : week,
          ),
        }),
        at,
      )
    }),

  saveGate: (weekId, checks, note) => {
    if (
      !checks ||
      typeof checks.explain !== 'boolean' ||
      typeof checks.build !== 'boolean' ||
      typeof checks.finish !== 'boolean' ||
      typeof checks.debug !== 'boolean'
    ) {
      return { ok: false, message: 'Answer all four questions first.' }
    }
    const state = get()
    const subject = activeSubjectOf(state)
    const week = subject?.weeks.find((entry) => entry.id === weekId)
    if (!subject || !week) return { ok: false, message: 'Week not found.' }
    const wouldPass = checks.explain && checks.build && checks.finish && checks.debug
    if (wouldPass && !canPassCheckpoint(week)) {
      const left = buildItems(week).filter((item) => !item.done).length
      return {
        ok: false,
        message: left
          ? `Finish ${left} Build ${left === 1 ? 'task' : 'tasks'} before clearing the checkpoint.`
          : 'Add a Build task to this week before clearing the checkpoint.',
      }
    }
    const at = now()
    const wasPassed = Boolean(week.gate.passedAt)
    const gate = recordAttempt(
      week.gate,
      checks,
      at,
    )
    const attempt = gate.attempts[gate.attempts.length - 1]
    if (attempt && note?.trim()) attempt.note = note.trim().slice(0, 200)
    const justPassed = !wasPassed && Boolean(gate.passedAt)
    const overrides = justPassed ? pruneOverrides(state.overrides, new Set([weekId])) : state.overrides
    set({
      ...patchSubject(
        state,
        (current) => ({
          ...current,
          weeks: current.weeks.map((entry) => (entry.id === weekId ? { ...entry, gate } : entry)),
        }),
        at,
      ),
      overrides,
    })
    return {
      ok: true,
      message: gate.passedAt
        ? justPassed
          ? `Gate cleared. Week ${week.weekNumber + 1} unlocked.`
          : 'Gate already cleared — attempt saved.'
        : 'Attempt saved. Not cleared yet.',
    }
  },

  addWeek: (input) => {
    const state = get()
    const subject = activeSubjectOf(state)
    if (!subject) return { ok: false, message: 'No active subject.' }
    const at = now()
    const number = Math.max(0, ...subject.weeks.map((week) => week.weekNumber)) + 1
    const id = uniqueId('week')
    const week: Week = {
      id,
      weekNumber: number,
      phaseId: input.phaseId,
      title: input.title || `Week ${number}`,
      anchor: input.anchor || 'Define the first-principles anchor for this week.',
      outcomes: [],
      rabbitHoles: [],
      bookFocus: '',
      prerequisiteWeekIds: [],
      checklist: makeChecklist(id, input.title || `Week ${number}`),
      gate: { attempts: [] },
      detail: 'compact',
    }
    set({
      ...patchSubject(
        state,
        (current) => ({ ...current, weeks: [...current.weeks, week] }),
        at,
      ),
    })
    return { ok: true, message: `Week ${number} added.` }
  },

  updateWeek: (weekId, patch) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({
          ...subject,
          weeks: subject.weeks.map((week) => (week.id === weekId ? { ...week, ...patch } : week)),
        }),
        now(),
      ),
    ),

  deleteWeek: (weekId) => {
    const state = get()
    const subject = activeSubjectOf(state)
    const week = subject?.weeks.find((entry) => entry.id === weekId)
    if (!subject || !week) return null
    const entry: TrashEntry = {
      id: uniqueId('trash'),
      kind: 'week',
      deletedAt: now(),
      label: `Week ${week.weekNumber}: ${week.title}`,
      subjectId: subject.id,
      subjectName: subject.shortName,
      payload: week,
      // A complete copy, so restoring the week restores its whole record.
      concepts: subject.concepts.filter((concept) => concept.weekId === weekId),
      dayProofs: subject.dayProofs.filter((proof) => proof.weekId === weekId),
      cards: subject.cards.filter((card) => card.weekId === weekId),
      weekLinks: subject.weeks
        .filter((candidate) => candidate.id !== weekId && candidate.prerequisiteWeekIds.includes(weekId))
        .map((candidate) => candidate.id),
      counts: {
        concepts: subject.concepts.filter((concept) => concept.weekId === weekId).length,
        dayProofs: subject.dayProofs.filter((proof) => proof.weekId === weekId).length,
        cards: subject.cards.filter((card) => card.weekId === weekId).length,
        days: state.dayPlans[weekId]?.length ?? 0,
      },
    }
    set((current) => ({
      ...patchSubject(
        current,
        (active) => ({
          ...active,
          weeks: active.weeks
            .filter((candidate) => candidate.id !== weekId)
            .map((candidate) => ({
              ...candidate,
              prerequisiteWeekIds: candidate.prerequisiteWeekIds.filter((id) => id !== weekId),
            })),
          concepts: active.concepts.filter((concept) => concept.weekId !== weekId),
          dayProofs: active.dayProofs.filter((proof) => proof.weekId !== weekId),
          cards: active.cards.filter((card) => card.weekId !== weekId),
        }),
        now(),
      ),
      // Day cards stay keyed by week id so a restore brings them back with it.
      trash: [entry, ...current.trash].slice(0, TRASH_LIMIT),
    }))
    return entry.id
  },

  checkConcept: (conceptId, outcome, note) => {
    const state = get()
    const subject = activeSubjectOf(state)
    const concept = subject?.concepts.find((entry) => entry.id === conceptId)
    if (!subject || !concept) return { ok: false, message: 'That concept no longer exists.' }
    const at = now()
    const step = nextProofStep(concept.step, outcome)
    const checks = [...concept.checks, { at, outcome, ...(note?.trim() ? { note: note.trim().slice(0, 200) } : {}) }]
    const updated: Concept = {
      ...concept,
      checks: checks.slice(-24),
      step,
      dueAt: proofDueAt(step, at),
      updatedAt: at,
    }
    set({
      ...patchSubject(
        state,
        (current) => ({
          ...current,
          concepts: current.concepts.map((entry) => (entry.id === conceptId ? updated : entry)),
        }),
        at,
      ),
    })
    return {
      ok: true,
      message:
        outcome === 'cold'
          ? `“${concept.term}” proved. Next review in ${PROOF_INTERVALS[step]} days.`
          : outcome === 'warm'
            ? `“${concept.term}” needs notes. Review tomorrow.`
            : `“${concept.term}” back to the start. Review tomorrow.`,
    }
  },

  setConceptNote: (conceptId, note) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({
          ...subject,
          concepts: subject.concepts.map((entry) =>
            entry.id === conceptId ? { ...entry, notes: note.trim() || undefined, updatedAt: now() } : entry,
          ),
        }),
        now(),
      ),
    ),

  saveDayProof: (weekId, day, outcome, note) => {
    const state = get()
    const subject = activeSubjectOf(state)
    const week = subject?.weeks.find((entry) => entry.id === weekId)
    if (!subject || !week) return { ok: false, message: 'That week is not in the active track.' }
    const at = now()
    const proof: DayProof = {
      weekId,
      day,
      at,
      outcome,
      ...(note?.trim() ? { note: note.trim().slice(0, 200) } : {}),
    }
    set({
      ...patchSubject(
        state,
        (current) => ({
          ...current,
          dayProofs: [
            ...current.dayProofs.filter((entry) => !(entry.weekId === weekId && entry.day === day)),
            proof,
          ],
        }),
        at,
      ),
    })
    return {
      ok: true,
      message:
        outcome === 'cold'
          ? `Day ${day} proved without notes.`
          : outcome === 'warm'
            ? `Day ${day} recorded with notes. Prove it cold when you can.`
            : `Day ${day} recorded as not yet. That is an honest answer.`,
    }
  },

  clearDayProof: (weekId, day) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({
          ...subject,
          dayProofs: subject.dayProofs.filter((entry) => !(entry.weekId === weekId && entry.day === day)),
        }),
        now(),
      ),
    ),

  saveWeekReview: (weekId, note) => {
    const state = get()
    const subject = activeSubjectOf(state)
    const week = subject?.weeks.find((entry) => entry.id === weekId)
    if (!subject || !week) return { ok: false, message: 'That week is not in the active track.' }
    const at = now()
    const trimmed = note.trim().slice(0, 240)
    set({
      ...patchSubject(
        state,
        (current) => ({
          ...current,
          weeks: current.weeks.map((entry) =>
            entry.id === weekId
              ? { ...entry, review: trimmed ? { at, note: trimmed } : undefined }
              : entry,
          ),
        }),
        at,
      ),
    })
    return {
      ok: true,
      message: trimmed ? 'One sentence saved for next week.' : 'Review note cleared.',
    }
  },

  addCard: (input) => {
    const state = get()
    const subject = activeSubjectOf(state)
    if (!subject) return { ok: false, message: 'No active subject.' }
    if (!input.front.trim() || !input.back.trim()) return { ok: false, message: 'Front and back are both required.' }
    const at = now()
    const card: Flashcard = {
      id: uniqueId('card'),
      weekId: input.weekId || undefined,
      nodeId: input.nodeId || undefined,
      front: input.front.trim(),
      back: input.back.trim(),
      tags: input.tags
        .split(/[,\s]+/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      source: input.source,
      scheduleStep: 0,
      dueAt: at,
      lapses: 0,
      reviews: 0,
      createdAt: at,
      updatedAt: at,
    }
    set({ ...patchSubject(state, (current) => ({ ...current, cards: [card, ...current.cards] }), at) })
    return { ok: true, message: 'Flashcard added to the deck.' }
  },

  updateCard: (cardId, patch) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({
          ...subject,
          cards: subject.cards.map((card) =>
            card.id === cardId ? { ...card, ...patch, updatedAt: now() } : card,
          ),
        }),
        now(),
      ),
    ),

  deleteCard: (cardId) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({ ...subject, cards: subject.cards.filter((card) => card.id !== cardId) }),
        now(),
      ),
    ),

  addLoop: (input) => {
    const state = get()
    const subject = activeSubjectOf(state)
    if (!subject) return { ok: false, message: 'No active track.' }
    if (!input.title.trim()) return { ok: false, message: 'Give the loop a name first.' }
    if (input.estimate.max < input.estimate.min) {
      return { ok: false, message: 'The estimate range is backwards.' }
    }
    const at = now()
    const loop: PracticeLoop = {
      id: uniqueId('loop'),
      title: input.title.trim(),
      instruction: input.instruction.trim(),
      cadence: input.cadence,
      estimate: { min: Math.max(0, input.estimate.min), max: Math.max(0, input.estimate.max) },
      level: 1,
      consecutiveEasyCount: 0,
      archived: false,
      logs: [],
      createdAt: at,
      updatedAt: at,
    }
    set({
      ...patchSubject(
        state,
        (current) => ({ ...current, loops: [...(current.loops ?? []), loop] }),
        at,
      ),
    })
    return { ok: true, message: `“${loop.title}” added. One tap logs it.` }
  },

  updateLoop: (loopId, patch) =>
    set((state) => {
      const at = now()
      return patchSubject(
        state,
        (subject) => ({
          ...subject,
          loops: (subject.loops ?? []).map((loop) => {
            if (loop.id !== loopId) return loop
            const level = patch.level ?? loop.level
            return {
              ...loop,
              ...patch,
              id: loop.id,
              logs: loop.logs,
              createdAt: loop.createdAt,
              level,
              consecutiveEasyCount:
                level === loop.level ? loop.consecutiveEasyCount : 0,
              updatedAt: at,
            }
          }),
        }),
        at,
      )
    }),

  setLoopArchived: (loopId, archived) =>
    set((state) => {
      const at = now()
      return patchSubject(
        state,
        (subject) => ({
          ...subject,
          loops: (subject.loops ?? []).map((loop) =>
            loop.id === loopId ? { ...loop, archived, updatedAt: at } : loop,
          ),
        }),
        at,
      )
    }),

  deleteLoop: (loopId) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({ ...subject, loops: (subject.loops ?? []).filter((loop) => loop.id !== loopId) }),
        now(),
      ),
    ),

  logLoop: (loopId, rating, note) => {
    const state = get()
    const subject = activeSubjectOf(state)
    if (!subject) return { ok: false, message: 'No active track.' }
    const loop = (subject.loops ?? []).find((entry) => entry.id === loopId)
    if (!loop) return { ok: false, message: 'That loop is gone.' }
    const at = now()
    const next = recordLoop(loop, rating, dateKey(new Date(at)), at, note)
    set({
      ...patchSubject(
        state,
        (current) => ({
          ...current,
          loops: (current.loops ?? []).map((entry) => (entry.id === loopId ? next : entry)),
        }),
        at,
      ),
    })
    return { ok: true, message: `${rating === 'easy' ? 'Easy' : rating === 'steady' ? 'Steady' : 'Hard'} logged for “${loop.title}”.` }
  },

  trimLoopLogs: (trackId, loops) =>
    set((state) => ({
      subjects: state.subjects.map((subject) =>
        subject.id === trackId ? { ...subject, loops } : subject,
      ),
      updatedAt: now(),
    })),

  reviewCard: (cardId, grade) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({
          ...subject,
          cards: subject.cards.map((card) =>
            card.id === cardId ? gradeCard(card, grade, now()) : card,
          ),
        }),
        now(),
      ),
    ),

  addResource: (input) => {
    const state = get()
    const subject = activeSubjectOf(state)
    if (!subject) return { ok: false, message: 'No active subject.' }
    try {
      const parsed = new URL(input.url)
      if (!/^https?:$/.test(parsed.protocol)) throw new Error('bad protocol')
    } catch {
      return { ok: false, message: 'Enter a full https:// URL.' }
    }
    const resource: Resource = {
      id: uniqueId('res'),
      title: input.title.trim() || input.url,
      url: input.url.trim(),
      kind: input.kind,
      description: input.description?.trim() || undefined,
      tags: input.tags
        .split(/[,\s]+/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      status: 'toRead',
      weekId: input.weekId || undefined,
      ...(input.estimate ? { estimate: input.estimate } : {}),
    }
    set({
      ...patchSubject(state, (current) => ({ ...current, resources: [resource, ...current.resources] }), now()),
    })
    return { ok: true, message: 'Resource added to the vault.' }
  },

  cycleResource: (resourceId) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({
          ...subject,
          resources: subject.resources.map((resource) => {
            if (resource.id !== resourceId) return resource
            const order: ResourceStatus[] = ['toRead', 'reading', 'done']
            const next = order[(order.indexOf(resource.status) + 1) % order.length] ?? 'toRead'
            return { ...resource, status: next }
          }),
        }),
        now(),
      ),
    ),

  updateResource: (resourceId, patch) =>
    set((state) =>
      patchSubject(
        state,
        (subject) => ({
          ...subject,
          resources: subject.resources.map((resource) =>
            resource.id === resourceId ? { ...resource, ...patch } : resource,
          ),
        }),
        now(),
      ),
    ),

  deleteResource: (resourceId) => {
    const state = get()
    const subject = activeSubjectOf(state)
    if (!subject) return null
    const resource = subject.resources.find((entry) => entry.id === resourceId)
    if (!resource) return null
    const entry: TrashEntry = {
      id: uniqueId('trash'),
      kind: 'resource',
      deletedAt: now(),
      label: resource.title,
      subjectId: subject.id,
      subjectName: subject.shortName,
      payload: resource,
      counts: {
        resources: 1,
      },
    }
    set((current) => ({
      ...patchSubject(
        current,
        (subj) => ({
          ...subj,
          resources: subj.resources.filter((r) => r.id !== resourceId),
        }),
        now(),
      ),
      trash: [entry, ...current.trash].slice(0, TRASH_LIMIT),
    }))
    return entry.id
  },

  updateBook: (bookId, patch) =>
    set((state) => ({
      books: state.books.map((book) => (book.id === bookId ? { ...book, ...patch } : book)),
      updatedAt: now(),
    })),

  addBook: (input) =>
    set((state) => ({
      books: [
        ...state.books,
        seedBook({
          id: uniqueId('book'),
          title: input.title,
          author: input.author,
          pillar: input.pillar,
          url: input.url,
          totalChapters: input.totalChapters,
          weekFrom: input.weekFrom ?? 1,
          weekTo: input.weekTo ?? 24,
        }),
      ],
      updatedAt: now(),
    })),

  deleteBook: (bookId) =>
    set((state) => ({
      books: state.books.filter((book) => book.id !== bookId),
      updatedAt: now(),
    })),

  toggleDailyItem: (itemId) =>
    set((state) => {
      const key = dateKey()
      const existing = state.dailyLog[key]?.items ?? []
      const items = existing.includes(itemId)
        ? existing.filter((id) => id !== itemId)
        : [...existing, itemId]
      return {
        dailyLog: { ...state.dailyLog, [key]: { items } },
        updatedAt: now(),
      }
    }),

  saveBugNote: (note) =>
    set((state) => {
      const key = dateKey()
      const trimmed = note.trim().slice(0, 280)
      const bugLog = { ...state.bugLog }
      if (trimmed) bugLog[key] = trimmed
      else delete bugLog[key]
      return { bugLog, updatedAt: now() }
    }),

  unlockWeek: (weekId) =>
    set((state) => ({
      overrides: { ...state.overrides, weeks: { ...state.overrides.weeks, [weekId]: now() } },
      updatedAt: now(),
    })),

  clearOverride: (id) =>
    set((state) => {
      const weeks = { ...state.overrides.weeks }
      delete weeks[id]
      const overrides = { ...state.overrides, weeks }
      return { overrides, updatedAt: now() }
    }),

  importData: (incoming, mode) => {
    const state = get()
    if (mode === 'replace') {
      const { data: refreshed } = refreshSeedContent(incoming)
      const tombstones = mergeTrackTombstones(state.trackTombstones, refreshed.trackTombstones)
      const blocked = deletedTrackIds(tombstones)
      set({
        ...refreshed,
        subjects: refreshed.subjects.filter((subject) => !blocked.has(subject.id)),
        hydrated: true,
        activeSubjectId: refreshed.subjects.some((subject) => subject.id === state.activeSubjectId)
          ? state.activeSubjectId
          : refreshed.activeSubjectId,
        prefs: { ...refreshed.prefs, theme: state.prefs.theme },
        // The session suggestion belongs to this device, not to the imported file.
        planner: { ...state.planner },
        trackTombstones: tombstones,
      })
      return
    }
    const tombstones = mergeTrackTombstones(state.trackTombstones, incoming.trackTombstones)
    const blocked = deletedTrackIds(tombstones)
    const subjects = [...state.subjects]
    for (const incomingSubject of incoming.subjects) {
      if (blocked.has(incomingSubject.id)) continue
      const index = subjects.findIndex((subject) => subject.id === incomingSubject.id)
      if (index >= 0) subjects[index] = incomingSubject
      else subjects.push(incomingSubject)
    }
    const dailyLog = { ...state.dailyLog }
    for (const [key, value] of Object.entries(incoming.dailyLog)) {
      const currentItems = dailyLog[key]?.items ?? []
      dailyLog[key] = { items: Array.from(new Set([...currentItems, ...value.items])) }
    }
    // A merge fills missing days from the file; this device wins a shared date.
    const bugLog = { ...incoming.bugLog, ...state.bugLog }
    const books = state.books.map((book) => {
      const incomingBook = incoming.books.find((entry) => entry.id === book.id)
      if (!incomingBook) return book
      return incomingBook.currentChapter > book.currentChapter ? incomingBook : book
    })
    for (const book of incoming.books) {
      if (!books.some((entry) => entry.id === book.id)) books.push(book)
    }
    set({
      subjects,
      books,
      dailyLog,
      bugLog,
      overrides: {
        weeks: { ...incoming.overrides.weeks, ...state.overrides.weeks },
      },
      // Local prompt edits win a merge; an incoming file only fills gaps.
      promptOverrides: { ...incoming.promptOverrides, ...state.promptOverrides },
      trackTombstones: tombstones,
      seedVersion: Math.max(state.seedVersion, incoming.seedVersion),
      updatedAt: now(),
    })
  },

  resetToSeed: () => {
    const state = get()
    const seed = createSeedData()
    set({
      ...seed,
      prefs: { ...seed.prefs, theme: state.prefs.theme, mode: state.prefs.mode },
      planner: { ...state.planner },
      hydrated: true,
    })
  },

  resetChecklistItem: (weekId, itemId) =>
    set((state) => {
      const at = now()
      return patchSubject(
        state,
        (subject) => ({
          ...subject,
          weeks: subject.weeks.map((week) =>
            week.id === weekId
              ? {
                  ...week,
                  checklist: week.checklist.map((item) =>
                    item.id === itemId ? { ...item, done: false, doneAt: undefined } : item,
                  ),
                }
              : week,
          ),
        }),
        at,
      )
    }),

  saveExploreSession: (session) =>
    set((state) => {
      const at = now()
      return patchSubject(
        state,
        (subject) => {
          const exists = subject.exploreSessions.some((entry) => entry.id === session.id)
          const next: ExploreSession = {
            ...session,
            createdAt: session.createdAt || at,
            updatedAt: at,
          }
          return {
            ...subject,
            exploreSessions: exists
              ? subject.exploreSessions.map((entry) => (entry.id === session.id ? next : entry))
              : [...subject.exploreSessions, next],
          }
        },
        at,
      )
    }),

  finishExploreSession: (sessionId, note) => {
    const state = get()
    const subject = activeSubjectOf(state)
    const session = subject?.exploreSessions.find((entry) => entry.id === sessionId)
    if (!subject || !session) return { ok: false, message: 'Explore session not found.' }
    const at = now()
    set({
      ...patchSubject(
        state,
        (current) => ({
          ...current,
          exploreSessions: current.exploreSessions.map((entry) =>
            entry.id === sessionId
              ? {
                  ...entry,
                  status: 'done',
                  completedAt: entry.completedAt ?? at,
                  updatedAt: at,
                  ...(note?.trim() ? { note: note.trim().slice(0, 1000) } : {}),
                }
              : entry,
          ),
        }),
        at,
      ),
    })
    return {
      ok: true,
      message: 'Explore session recorded. No practical week was advanced, and you can stop here.',
    }
  },

  clearReadyExploreSession: (sessionId) =>
    set((state) => {
      const at = now()
      return patchSubject(
        state,
        (subject) => ({
          ...subject,
          exploreSessions: subject.exploreSessions.map((entry) =>
            entry.id === sessionId && entry.status !== 'done'
              ? { ...entry, status: 'cleared', updatedAt: at }
              : entry,
          ),
        }),
        at,
      )
    }),

  resetDayProgress: (weekId, day) => {
    const state = get()
    const subject = activeSubjectOf(state)
    const week = subject?.weeks.find((entry) => entry.id === weekId)
    if (!subject || !week) return { ok: false, message: 'Week not found.' }
    const at = now()
    set({
      ...patchSubject(
        state,
        (current) =>
          applyProgressResets(
            addProgressReset(current, { scope: 'day', weekId, day, at }),
          ),
        at,
      ),
    })
    return {
      ok: true,
      message: `Day ${day} progress cleared. The week's checkpoint and concept history are untouched, and Undo restores it.`,
    }
  },

  resetProgress: (scope, id) => {
    const state = get()
    const at = now()

    if (scope === 'week') {
      if (!id) return { ok: false, message: 'Choose a week to reset.' }
      const subject = activeSubjectOf(state)
      const week = subject?.weeks.find((entry) => entry.id === id)
      if (!subject || !week) return { ok: false, message: 'Week not found.' }
      set({
        ...patchSubject(
          state,
          (current) =>
            applyProgressResets(
              addProgressReset(current, { scope: 'week', weekId: id, at }),
            ),
          at,
        ),
        overrides: pruneOverrides(state.overrides, new Set([id])),
      })
      return {
        ok: true,
        message: `Week ${week.weekNumber} progress cleared. Content is untouched, and Undo restores it.`,
      }
    }

    if (scope === 'subject') {
      const subject = activeSubjectOf(state)
      if (!subject) return { ok: false, message: 'No active subject.' }
      return get().resetTrackProgress(subject.id)
    }

    const seed = createSeedData()
    set({
      ...seed,
      prefs: {
        ...seed.prefs,
        theme: state.prefs.theme,
        mode: state.prefs.mode,
        sidebarCollapsed: state.prefs.sidebarCollapsed,
      },
      planner: { ...state.planner },
      hydrated: true,
    })
    return {
      ok: true,
      message: 'Everything reset to the seed plan. Undo restores the previous state; export a backup first for a permanent copy.',
    }
  },

  resetTrackProgress: (trackId) => {
    const state = get()
    const subject = state.subjects.find((entry) => entry.id === trackId)
    if (!subject) return { ok: false, message: 'That track no longer exists.' }
    const at = now()
    const weekIds = new Set(subject.weeks.map((week) => week.id))
    set({
      subjects: state.subjects.map((entry) => {
        if (entry.id !== trackId) return entry
        let next: Subject = {
          ...entry,
          loopResetAt: at,
          resources: entry.resources.map((resource) => ({ ...resource, status: 'toRead' })),
        }
        for (const week of entry.weeks) {
          next = addProgressReset(next, { scope: 'week', weekId: week.id, at })
        }
        return applyLoopReset(applyProgressResets(next))
      }),
      overrides: pruneOverrides(state.overrides, weekIds),
      updatedAt: at,
    })
    return {
      ok: true,
      message: `${subject.shortName} progress cleared. Content is untouched, and Undo restores it.`,
    }
  },

  setSubjectStatus: (trackId, status) =>
    set((state) => ({
      subjects: state.subjects.map((subject) =>
        subject.id === trackId ? { ...subject, status } : subject,
      ),
      updatedAt: now(),
    })),

  applySkillBlueprint: (input) => {
    const state = get()
    const issues = checkBlueprint(input)
    if (issues.errors.length) return { ok: false, message: issues.errors[0]! }
    const track = buildTrackFromBlueprint(input)
    set({
      subjects: [...state.subjects, track],
      activeSubjectId: track.id,
      updatedAt: now(),
    })
    return {
      ok: true,
      message: `${track.shortName} created with ${track.loops.length} loop${
        track.loops.length === 1 ? '' : 's'
      } and ${track.weeks.length} week${track.weeks.length === 1 ? '' : 's'}.`,
    }
  },

  undo: () => {
    const entry = popUndo()
    if (!entry) return false
    set({ ...entry.before })
    return true
  },

  redo: () => {
    const entry = popRedo()
    if (!entry) return false
    set({ ...entry.after })
    return true
  },

  markExported: () => set((state) => ({ prefs: { ...state.prefs, lastExportAt: now() } })),

  updatePrefs: (patch) =>
    set((state) => ({ prefs: { ...state.prefs, ...patch }, updatedAt: now() })),

  updatePlanner: (patch) =>
    set((state) => {
      const next = { ...state.planner, ...patch }
      return {
        planner: {
          sessionMinutes: ([20, 45, 60, 120] as const).reduce((nearest, candidate) =>
            Math.abs(candidate - next.sessionMinutes) < Math.abs(nearest - next.sessionMinutes)
              ? candidate
              : nearest,
          ),
        },
        updatedAt: now(),
      }
    }),

  savePromptOverride: (promptId, template) => {
    const trimmed = template.trim().slice(0, PROMPT_TEMPLATE_MAX_CHARS)
    if (!trimmed) return
    set((state) => ({
      promptOverrides: {
        ...state.promptOverrides,
        [promptId]: trimmed,
      },
      updatedAt: now(),
    }))
  },

  resetPromptOverride: (promptId) =>
    set((state) => {
      const promptOverrides = { ...state.promptOverrides }
      delete promptOverrides[promptId]
      return { promptOverrides, updatedAt: now() }
    }),
}))

export function useActiveSubject(): Subject {
  return useAppStore((state) => activeSubjectOf(state) ?? state.subjects[0]!)
}

export function useActiveWeek(): Week | undefined {
  const subject = useActiveSubject()
  const overrides = useAppStore((state) => state.overrides)
  return activeWeek(subject.weeks, overrides)
}

export function getStoredAppData(): AppData {
  const state = useAppStore.getState()
  return {
    schemaVersion: state.schemaVersion,
    seedVersion: state.seedVersion,
    createdAt: state.createdAt,
    updatedAt: state.updatedAt,
    activeSubjectId: state.activeSubjectId,
    subjects: state.subjects,
    books: state.books,
    dailyLog: state.dailyLog,
    bugLog: state.bugLog,
    overrides: state.overrides,
    prefs: state.prefs,
    planner: state.planner,
    promptOverrides: state.promptOverrides,
    journey: state.journey,
    dayPlans: state.dayPlans,
    trash: state.trash,
    trackTombstones: state.trackTombstones,
  }
}

let autosaveStarted = false
let saveTimer: ReturnType<typeof setTimeout> | undefined
let pending = false
let running = false

async function flush(): Promise<void> {
  if (running) return
  running = true
  try {
    while (pending) {
      pending = false
      try {
        await savePersisted(getStoredAppData())
        setSaveState('saved')
      } catch (error) {
        setSaveState('error', error instanceof Error ? error.message : 'Unknown storage error')
        break
      }
    }
  } finally {
    running = false
  }
}

/** Sharded writes are cheap, so the debounce can be short enough to feel instant. */
const AUTOSAVE_DEBOUNCE_MS = 150

function scheduleSave(): void {
  pending = true
  setSaveState('saving')
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    void flush()
  }, AUTOSAVE_DEBOUNCE_MS)
}

export function startAutosave(): void {
  if (autosaveStarted) return
  autosaveStarted = true
  useAppStore.subscribe(() => scheduleSave())
  const flushNow = () => {
    if (saveTimer) clearTimeout(saveTimer)
    void flushPersisted(getStoredAppData()).catch(() => undefined)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushNow()
  })
  window.addEventListener('pagehide', flushNow)
}

export function applyHydratedData(data: AppData, issue: 'corrupt' | 'recovered' | null): void {
  const { data: refreshed } = refreshSeedContent(data)
  useAppStore.setState({
    ...refreshed,
    hydrated: true,
    bootIssue: issue,
  })
}

/**
 * Every user-visible content mutation is undoable. Preferences and navigation
 * are deliberately excluded: undoing a theme change is confusing, and undoing
 * a tab switch is meaningless.
 */
const UNDOABLE_ACTIONS: Record<string, string> = {
  addSubject: 'Create track',
  startCourse: 'Start course',
  restartCourse: 'Restart clock',
  pauseCourse: 'Pause course',
  resumeCourse: 'Resume course',
  saveDayPlans: 'Save day cards',
  deleteDayPlans: 'Delete day cards',
  deleteSubject: 'Delete track',
  setSubjectStatus: 'Change track status',
  applySkillBlueprint: 'Create track',
  resetTrackProgress: 'Reset track progress',
  restoreTrash: 'Restore from trash',
  toggleChecklist: 'Toggle task',
  saveGate: 'Save checkpoint',
  addWeek: 'Add week',
  updateWeek: 'Edit week',
  deleteWeek: 'Delete week',
  checkConcept: 'Review concept',
  setConceptNote: 'Note concept',
  addCard: 'Add flashcard',
  updateCard: 'Edit flashcard',
  deleteCard: 'Delete flashcard',
  reviewCard: 'Review flashcard',
  addLoop: 'Add practice loop',
  updateLoop: 'Edit practice loop',
  setLoopArchived: 'Archive practice loop',
  deleteLoop: 'Delete practice loop',
  logLoop: 'Log practice',
  addResource: 'Add resource',
  cycleResource: 'Update resource status',
  updateResource: 'Edit resource',
  deleteResource: 'Delete resource',
  updateBook: 'Update book progress',
  addBook: 'Add book',
  deleteBook: 'Delete book',
  toggleDailyItem: 'Toggle daily habit',
  unlockWeek: 'Unlock week',
  clearOverride: 'Clear override',
  importData: 'Import data',
  resetToSeed: 'Reset to seed',
  saveExploreSession: 'Save Explore session',
  finishExploreSession: 'Finish Explore session',
  clearReadyExploreSession: 'Clear Explore session',
  resetChecklistItem: 'Uncheck task',
  resetDayProgress: 'Reset day',
  resetProgress: 'Reset progress',
  savePromptOverride: 'Edit prompt skill',
  resetPromptOverride: 'Reset prompt skill',
}

function installUndo(): void {
  const initial = useAppStore.getState()
  const patch: Record<string, unknown> = {}
  for (const [key, label] of Object.entries(UNDOABLE_ACTIONS)) {
    const original = initial[key as keyof typeof initial]
    if (typeof original !== 'function') continue
    patch[key] = (...args: unknown[]) => {
      const before = snapshotOf(getStoredAppData())
      const result = (original as (...inner: unknown[]) => unknown).apply(null, args)
      const after = snapshotOf(getStoredAppData())
      if (!snapshotsEqual(before, after)) recordHistory(label, before, after)
      return result
    }
  }
  useAppStore.setState(patch as Partial<AppStore>)
}

installUndo()
