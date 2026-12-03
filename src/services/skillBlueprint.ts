import type {
  ChecklistItem,
  Estimate,
  LoopCadence,
  PracticeLoop,
  Subject,
  SubjectAccent,
  Week,
} from '../types/schema'
import { uniqueId } from '../lib/utils'
import { z } from 'zod'

/**
 * A skill blueprint is the small, honest answer one AI call can give: a name, a
 * one-line goal, one to three practice loops, one or two weeks with real Build
 * tasks, and a few seed recall cards.
 *
 * It is deliberately not a 24-week syllabus. The proxy caps output at 8,000
 * tokens, and a week's day cards already have a generator of their own.
 */
export interface SkillBlueprint {
  name: string
  shortName: string
  tagline: string
  loops: Array<{
    title: string
    instruction: string
    cadence: LoopCadence
    min: number
    max: number
  }>
  weeks: Array<{
    title: string
    anchor: string
    outcomes: string[]
    buildTasks: string[]
  }>
  recallSeed: Array<{ front: string; back: string }>
}

export const BLUEPRINT_MAX_TOKENS = 3_000
export const BLUEPRINT_MAX_WEEKS = 2
export const BLUEPRINT_MAX_LOOPS = 3
export const BLUEPRINT_MAX_CARDS = 20

const CADENCES: LoopCadence[] = ['daily', 'weekdays', 'flexible']

/** The prompt a learner can copy when they have no API key at all. */
export function blueprintPrompt(goal: string): string {
  return `You design a small, honest learning track. Answer with JSON only, no prose and no markdown fence.

Goal: ${goal.trim() || 'a skill the learner wants to practise'}

Shape:
{
  "name": "Track name, at most 80 characters",
  "shortName": "At most 24 characters",
  "tagline": "One sentence on what mastery means here",
  "loops": [
    { "title": "Short drill name", "instruction": "One or two lines", "cadence": "daily" | "weekdays" | "flexible", "min": 5, "max": 10 }
  ],
  "weeks": [
    { "title": "Week title", "anchor": "One sentence", "outcomes": ["What you can do after this week"], "buildTasks": ["A concrete thing to build, at most 12 words"] }
  ],
  "recallSeed": [ { "front": "Question", "back": "Answer in one sentence" } ]
}

Rules:
- 1 to ${BLUEPRINT_MAX_LOOPS} loops, each 2 to 60 minutes, no timers.
- 1 to ${BLUEPRINT_MAX_WEEKS} weeks. Each week has 1 to 4 buildTasks. Every task is something the learner makes, not something they read.
- At most ${BLUEPRINT_MAX_CARDS} recall cards.
- Plain English for an adult beginner. Define any technical term the first time it appears.
- Never mention time spent, streaks, deadlines or scores.`
}

export interface BlueprintIssues {
  errors: string[]
}/**
 * Shape validation, separate from JSON parsing, so a pasted answer and a
 * generated one go through exactly the same gate.
 */
export function checkBlueprint(blueprint: SkillBlueprint): BlueprintIssues {
  const errors: string[] = []
  if (!blueprint.name.trim()) errors.push('The track needs a name.')
  if (blueprint.name.length > 80) errors.push('The track name is over 80 characters.')
  if (!blueprint.shortName.trim()) errors.push('The track needs a short name for the switcher.')
  if (blueprint.shortName.length > 24) errors.push('The short name is over 24 characters.')
  if (blueprint.tagline.length > 220) errors.push('The tagline is over 220 characters.')

  const loops = blueprint.loops ?? []
  if (loops.length > BLUEPRINT_MAX_LOOPS) errors.push(`Use at most ${BLUEPRINT_MAX_LOOPS} practice loops.`)
  for (const loop of loops) {
    if (!loop.title?.trim()) errors.push('Every loop needs a title.')
    if (!CADENCES.includes(loop.cadence)) errors.push(`“${loop.title}” has an unknown cadence.`)
    if (!Number.isFinite(loop.min) || !Number.isFinite(loop.max) || loop.min < 0) {
      errors.push(`“${loop.title}” needs an estimate range.`)
    } else if (loop.max < loop.min) {
      errors.push(`“${loop.title}” has an estimate range that runs backwards.`)
    } else if (loop.max > 60) {
      errors.push(`“${loop.title}” is estimated over an hour. Keep a loop short.`)
    }
  }

  const weeks = blueprint.weeks ?? []
  if (weeks.length === 0) errors.push('A track needs at least one week.')
  if (weeks.length > BLUEPRINT_MAX_WEEKS) {
    errors.push(`Ask for at most ${BLUEPRINT_MAX_WEEKS} weeks in one blueprint.`)
  }
  const hasBuild = weeks.some((week) => (week.buildTasks ?? []).some((task) => task.trim().length > 0))
  if (!hasBuild) errors.push('A track needs at least one Build task. Reading alone cannot be mastered.')

  for (const week of weeks) {
    if (!week.title?.trim()) errors.push('Every week needs a title.')
    if ((week.buildTasks ?? []).length > 4) errors.push(`“${week.title}” has more than four Build tasks.`)
    for (const task of week.buildTasks ?? []) {
      if (task.length > 120) errors.push(`A Build task in “${week.title}” is over 120 characters.`)
    }
  }

  const cards = blueprint.recallSeed ?? []
  if (cards.length > BLUEPRINT_MAX_CARDS) errors.push(`Use at most ${BLUEPRINT_MAX_CARDS} recall cards.`)
  for (const card of cards) {
    if (!card.front?.trim() || !card.back?.trim()) errors.push('Every seed card needs a front and a back.')
  }

  return { errors }
}

function estimateFor(taskCount: number): Estimate {
  return taskCount > 3 ? { min: 30, max: 45 } : { min: 20, max: 30 }
}

function buildWeek(
  weekId: string,
  phaseId: string,
  weekNumber: number,
  input: SkillBlueprint['weeks'][number],
): Week {
  const tasks = input.buildTasks.map((task) => task.trim()).filter(Boolean).slice(0, 4)
  const checklist: ChecklistItem[] = tasks.map((label, index) => ({
    id: `${weekId}-b${index + 1}`,
    label,
    context: 'build',
    tier: index === 0 ? 'A' : 'B',
    day: ((index % 7) + 1) as ChecklistItem['day'],
    estimate: estimateFor(tasks.length),
    done: false,
  }))
  checklist.push({
    id: `${weekId}-checkpoint`,
    label: 'Weekly checkpoint: rebuild the main piece without notes',
    context: 'build',
    tier: 'C',
    day: 7,
    estimate: { min: 30, max: 45 },
    done: false,
  })

  return {
    id: weekId,
    weekNumber,
    phaseId,
    title: input.title,
    anchor: input.anchor || input.title,
    outcomes: input.outcomes?.length ? input.outcomes.slice(0, 4) : [input.title],
    rabbitHoles: ['Tools and optimisations that are not on the critical path yet'],
    bookFocus: 'Choose one short source and read it once, without notes',
    prerequisiteWeekIds: weekNumber > 1 ? [] : [],
    checklist,
    gate: { attempts: [] },
    detail: 'compact',
  }
}

export interface ApplyBlueprintInput extends SkillBlueprint {
  accent: SubjectAccent
}

/** Pure: turn a validated blueprint into a track the store can append. */
export function buildTrackFromBlueprint(input: ApplyBlueprintInput, at = Date.now()): Subject {
  const trackId = uniqueId('track')
  const phases = [
    { id: `${trackId}-p1`, name: 'Phase 1 · Foundations', subtitle: 'Core primitives and vocabulary' },
    { id: `${trackId}-p2`, name: 'Phase 2 · Application', subtitle: 'Apply the primitives in a real build' },
    { id: `${trackId}-p3`, name: 'Phase 3 · Systems', subtitle: 'Integrate and harden the pieces' },
    { id: `${trackId}-p4`, name: 'Phase 4 · Mastery', subtitle: 'Ship, explain and teach it' },
  ]

  const weeks = (input.weeks ?? []).slice(0, BLUEPRINT_MAX_WEEKS).map((week, index) =>
    buildWeek(`${trackId}-w${index + 1}`, phases[Math.min(index, phases.length - 1)]!.id, index + 1, week),
  )

  const loops: PracticeLoop[] = (input.loops ?? []).map((loop) => ({
    id: uniqueId('loop'),
    title: loop.title.trim(),
    instruction: loop.instruction?.trim() ?? '',
    cadence: loop.cadence,
    estimate: { min: loop.min, max: loop.max },
    level: 1,
    consecutiveEasyCount: 0,
    archived: false,
    logs: [],
    createdAt: at,
    updatedAt: at,
  }))

  const firstWeekId = weeks[0]?.id
  const cards = (input.recallSeed ?? []).slice(0, BLUEPRINT_MAX_CARDS).map((card) => ({
    id: uniqueId('card'),
    ...(firstWeekId ? { weekId: firstWeekId } : {}),
    front: card.front.trim(),
    back: card.back.trim(),
    tags: ['seed'],
    source: 'core' as const,
    scheduleStep: 0,
    dueAt: 0,
    lapses: 0,
    reviews: 0,
    createdAt: at,
    updatedAt: at,
  }))

  return {
    id: trackId,
    name: input.name.trim(),
    shortName: input.shortName.trim() || input.name.trim().split(/\s+/)[0] || 'Track',
    tagline: input.tagline.trim(),
    accent: input.accent,
    status: 'active',
    phases,
    weeks,
    concepts: [],
    dayProofs: [],
    cards,
    loops,
    loopResetAt: 0,
    resources: [],
    exploreSessions: [],
    progressResets: [],
  }
}

const blueprintSchema = z.object({
  name: z.string(),
  shortName: z.string().default(''),
  tagline: z.string().default(''),
  loops: z
    .array(
      z.object({
        title: z.string(),
        instruction: z.string().default(''),
        cadence: z.enum(['daily', 'weekdays', 'flexible']).default('flexible'),
        min: z.number(),
        max: z.number(),
      }),
    )
    .default([]),
  weeks: z
    .array(
      z.object({
        title: z.string(),
        anchor: z.string().default(''),
        outcomes: z.array(z.string()).default([]),
        buildTasks: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  recallSeed: z
    .array(z.object({ front: z.string(), back: z.string() }))
    .default([]),
})

/** Strip a markdown fence and any chatter around the JSON object. */
function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const body = (fenced?.[1] ?? raw).trim()
  const start = body.indexOf('{')
  const end = body.lastIndexOf('}')
  return start >= 0 && end > start ? body.slice(start, end + 1) : body
}

export type BlueprintParse =
  | { ok: true; blueprint: SkillBlueprint }
  | { ok: false; error: string }

/**
 * One parser for both a generated answer and a pasted one. Shape first, then
 * the content rules in `checkBlueprint`.
 */
export function parseBlueprint(raw: string): BlueprintParse {
  let json: unknown
  try {
    json = JSON.parse(extractJson(raw))
  } catch {
    return { ok: false, error: 'That is not valid JSON. Copy the whole answer, including the braces.' }
  }
  const parsed = blueprintSchema.safeParse(json)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return {
      ok: false,
      error: `The blueprint is missing something: ${first?.path.join('.') || 'unknown field'} ${first?.message ?? ''}`.trim(),
    }
  }
  const blueprint: SkillBlueprint = {
    ...parsed.data,
    shortName: parsed.data.shortName || parsed.data.name.slice(0, 24),
  }
  const issues = checkBlueprint(blueprint)
  if (issues.errors.length) return { ok: false, error: issues.errors[0]! }
  return { ok: true, blueprint }
}
