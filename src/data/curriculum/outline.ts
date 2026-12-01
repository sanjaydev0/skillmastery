import { FLUTTER_BLUEPRINT } from './blueprint.ts'

/**
 * The one static description of the bundled course.
 *
 * It is deliberately importable from Node: no `import.meta.glob`, no app state,
 * no store. The Vite build uses it to emit the machine-readable files, and the
 * Flutter track builds its phases from the same list, so the published copy can
 * never drift from the course the learner sees.
 */
export interface OutlinePhase {
  id: string
  name: string
  subtitle: string
}

export interface OutlineWeek {
  weekNumber: number
  phaseId: string
  theme: string
  project: string
  checkpoint: string
  dart: string
  flutter: string
  design: string
  git: string
  prerequisites: number[]
  terms: string[]
}

export interface CourseOutline {
  name: string
  shortName: string
  description: string
  phases: OutlinePhase[]
  weeks: OutlineWeek[]
}

export const FLUTTER_PHASES: OutlinePhase[] = [
  {
    id: 'fl-p1',
    name: 'Phase 1 · Foundations',
    subtitle: 'Dart core, visual systems, three trees, and static/adaptive layout',
  },
  {
    id: 'fl-p2',
    name: 'Phase 2 · Reactive systems',
    subtitle: 'Riverpod, GoRouter, resilient networking, auth, and real-time streams',
  },
  {
    id: 'fl-p3',
    name: 'Phase 3 · Offline-first',
    subtitle: 'Drift, outbox sync, Postgres RLS, delta pulls, and isolates',
  },
  {
    id: 'fl-p4',
    name: 'Phase 4 · Production',
    subtitle: 'Slivers, canvas, motion, testing, profiling, and delivery',
  },
]

export const COURSE_OUTLINE: CourseOutline = {
  name: 'Flutter, Dart & High-Craft UI/UX',
  shortName: 'Flutter',
  description:
    'A 24-week self-paced route through Dart primitives, design systems, three-tree fluency, reactive architecture, offline sync and production delivery.',
  phases: FLUTTER_PHASES,
  weeks: FLUTTER_BLUEPRINT.map((week) => ({
    weekNumber: week.weekNumber,
    phaseId: week.phaseId,
    theme: week.theme,
    project: week.project,
    checkpoint: week.checkpoint,
    dart: week.dart,
    flutter: week.flutter,
    design: week.design,
    git: week.git,
    prerequisites: [...week.prerequisites],
    terms: [...week.termsIntroduced],
  })),
}
