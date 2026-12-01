import type {
  Book,
  ChecklistItem,
  DaySlot,
  Estimate,
  Flashcard,
  Resource,
  ResourceKind,
  Week,
} from '../types/schema'
import { estimateForMinutes } from '../engine/estimates'

export interface CheckSpec {
  /** Stable id. Authored plans use it so a content refresh keeps progress. */
  id?: string
  label: string
  context: 'build' | 'explore'
  tier?: 'A' | 'B' | 'C'
  /** Day slot inside the course week, 1–7. Not a weekday. */
  day?: DaySlot
  minutes?: number
}

export function checks(weekId: string, specs: CheckSpec[]): ChecklistItem[] {
  return specs.map((spec, index) => {
    const minutes = spec.minutes ?? (spec.context === 'explore' ? 30 : 60)
    // Day 1 is the first day of the course week, whatever weekday it lands on.
    // Spreading tasks one per day gives every week a usable schedule until
    // authored day plans replace it.
    const day = spec.day ?? (((index % 7) + 1) as DaySlot)
    return {
      id: spec.id ?? `${weekId}-c${index + 1}`,
      label: spec.label,
      context: spec.context,
      ...(spec.tier ? { tier: spec.tier } : {}),
      day,
      minutes,
      estimate: estimateForMinutes(minutes),
      done: false,
    }
  })
}

/**
 * The shape every unauthored week follows: orient, orient, design, build,
 * break, apply, checkpoint. Estimate ranges live on the checklist; there is no
 * second lesson-minute field or weekly capacity budget.
 */
export function standardChecks(
  weekId: string,
  opts: { docs: string; book: string; paper: string; build: string; error: string; tests: string; gate: string },
): ChecklistItem[] {
  return checks(weekId, [
    { label: `Read the docs: ${opts.docs}`, context: 'explore', minutes: 30 },
    { label: `Read and note: ${opts.book} → 3 bullets`, context: 'explore', minutes: 30 },
    { label: `Sketch it on paper: ${opts.paper}`, context: 'explore', minutes: 30 },
    { label: `Build: ${opts.build}`, context: 'build', tier: 'A', minutes: 60 },
    { label: `Break it on purpose: ${opts.error}`, context: 'build', tier: 'A', minutes: 15 },
    {
      label: `Test and write it up: ${opts.tests} — then commit and push with a clear message`,
      context: 'build',
      tier: 'B',
      minutes: 60,
    },
    { label: `Weekly checkpoint: ${opts.gate}`, context: 'build', tier: 'C', minutes: 60 },
  ])
}

export interface WeekSpec {
  id: string
  weekNumber: number
  phaseId: string
  title: string
  anchor: string
  bookFocus: string
  gate: string
  checklist: ChecklistItem[]
  outcomes?: string[]
  rabbitHoles?: string[]
  prerequisiteWeekIds?: string[]
  capstone?: string
  detail?: 'full' | 'compact'
}

export function seedWeek(spec: WeekSpec): Week {
  const prefix = spec.id.replace(/w\d+$/, '')
  const defaultPrereq = spec.weekNumber === 1 ? [] : [`${prefix}w${spec.weekNumber - 1}`]
  return {
    id: spec.id,
    weekNumber: spec.weekNumber,
    phaseId: spec.phaseId,
    title: spec.title,
    anchor: spec.anchor,
    outcomes: spec.outcomes ?? [],
    rabbitHoles: spec.rabbitHoles ?? [],
    bookFocus: spec.bookFocus,
    prerequisiteWeekIds: spec.prerequisiteWeekIds ?? defaultPrereq,
    checklist: spec.checklist,
    gate: { attempts: [], notes: spec.gate },
    ...(spec.capstone ? { capstone: spec.capstone } : {}),
    detail: spec.detail ?? 'full',
  }
}

export interface CardSpec {
  id: string
  weekId: string
  nodeId?: string
  front: string
  back: string
  tags?: string[]
  source?: 'core' | 'mistake'
}

export function seedCard(spec: CardSpec): Flashcard {
  return {
    id: spec.id,
    weekId: spec.weekId,
    ...(spec.nodeId ? { nodeId: spec.nodeId } : {}),
    front: spec.front,
    back: spec.back,
    tags: spec.tags ?? [],
    source: spec.source ?? 'core',
    scheduleStep: 0,
    dueAt: 0,
    lapses: 0,
    reviews: 0,
    createdAt: 0,
    updatedAt: 0,
  }
}

export function seedResource(
  id: string,
  title: string,
  url: string,
  kind: ResourceKind,
  weekId?: string,
  description?: string,
  tags: string[] = [],
  estimate?: Estimate,
): Resource {
  return {
    id,
    title,
    url,
    kind,
    ...(description ? { description } : {}),
    tags,
    status: 'toRead',
    ...(weekId ? { weekId } : {}),
    ...(estimate ? { estimate } : {}),
  }
}

export function seedBook(input: {
  id: string
  title: string
  author: string
  url: string
  pillar?: string
  totalChapters: number
  weekFrom: number
  weekTo: number
}): Book {
  return {
    id: input.id,
    title: input.title,
    author: input.author,
    pillar: input.pillar ?? 'Timeless craft',
    url: input.url,
    totalChapters: input.totalChapters,
    currentChapter: 0,
    status: 'toRead',
    weekFrom: input.weekFrom,
    weekTo: input.weekTo,
  }
}
