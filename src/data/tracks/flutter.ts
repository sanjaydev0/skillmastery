import type { PracticeLoop, Subject } from '../../types/schema'
import { buildConcepts } from '../../engine/concepts'
import { FLUTTER_BLUEPRINT } from '../curriculum/blueprint'
import { FLUTTER_PHASES } from '../curriculum/outline'
import { seedCard, seedResource } from '../seedHelpers'
import { WEEK_CONTENT, contentForWeek } from '../weeks'
import { applyWeekContent } from '../weeks/apply'
import { flutterFoundation } from './flutterWeeks1to6'
import { flutterArchitecture } from './flutterWeeks7to12'
import { flutterSystems } from './flutterWeeks13to24'

const baseWeeks = [
  ...flutterFoundation.weeks,
  ...flutterArchitecture.weeks,
  ...flutterSystems.weeks,
]

const baseCards = [
  ...flutterFoundation.cards,
  ...flutterArchitecture.cards,
  ...flutterSystems.cards,
].map((card) => ({ ...card, nodeId: undefined }))

const baseResources = [
  ...flutterFoundation.resources,
  ...flutterArchitecture.resources,
  ...flutterSystems.resources,
]

/** Authored ids are stable; a duplicate id never replaces the canonical item. */
function uniqueById<T extends { id: string }>(base: T[], extra: T[]): T[] {
  const seen = new Set(base.map((entry) => entry.id))
  return [...base, ...extra.filter((entry) => !seen.has(entry.id))]
}

/**
 * Horizontal practice for the first weeks. Seed content carries no personal
 * timestamp; the first log or edit stamps the loop.
 */
const STARTER_LOOPS: PracticeLoop[] = [
  {
    id: 'fl-loop-name-the-tree',
    title: 'Name the widget tree out loud',
    instruction:
      'Pick one screen you built. Say its parent, its children, and what rebuilds when the state changes.',
    cadence: 'weekdays',
    estimate: { min: 5, max: 10 },
    level: 1,
    consecutiveEasyCount: 0,
    archived: false,
    logs: [],
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'fl-loop-rebuild-from-memory',
    title: 'Rebuild one small screen from memory',
    instruction:
      'Close the notes. Recreate yesterday\'s layout in a scratch file, then compare it with the original.',
    cadence: 'flexible',
    estimate: { min: 10, max: 15 },
    level: 1,
    consecutiveEasyCount: 0,
    archived: false,
    logs: [],
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'fl-loop-read-the-error',
    title: 'Read one error message slowly',
    instruction:
      'When something breaks, read the first line of the error before changing code. Say what it claims.',
    cadence: 'daily',
    estimate: { min: 2, max: 5 },
    level: 1,
    consecutiveEasyCount: 0,
    archived: false,
    logs: [],
    createdAt: 0,
    updatedAt: 0,
  },
]

const authoredCards = WEEK_CONTENT.flatMap((content) =>
  (content.cards ?? []).map((card) => seedCard({ ...card, weekId: content.weekId })),
)

const authoredResources = WEEK_CONTENT.flatMap((content) =>
  (content.resources ?? []).map((resource) =>
    seedResource(
      resource.id,
      resource.title,
      resource.url,
      resource.kind,
      content.weekId,
      resource.description,
      resource.tags ?? [],
    ),
  ),
)

export const flutterSubject: Subject = {
  id: 'flutter',
  name: 'Flutter, Dart & High-Craft UI/UX',
  shortName: 'Flutter',
  tagline:
    'A 24-week mastery track: Dart primitives, design systems, three-tree fluency, reactive architecture, offline sync, and production delivery.',
  accent: 'cobalt',
  status: 'active',
  phases: FLUTTER_PHASES.map((phase) => ({ ...phase })),
  // Each week module can replace a generic checklist with authored tasks.
  weeks: baseWeeks.map((week) => applyWeekContent(week, contentForWeek(week.weekNumber))),
  // Concepts are derived from the blueprint, never hand-built.
  concepts: buildConcepts(FLUTTER_BLUEPRINT, (weekNumber) => `fl-w${weekNumber}`),
  dayProofs: [],
  // Seeded cards predate the concept index, so their old node ids would point
  // at nothing. The week link already carries their context, and a learner can
  // link a card to a concept in the card form.
  cards: uniqueById(baseCards, authoredCards),
  loops: STARTER_LOOPS.map((loop) => ({ ...loop })),
  loopResetAt: 0,
  resources: uniqueById(baseResources, authoredResources),
  exploreSessions: [],
  progressResets: [],
}
