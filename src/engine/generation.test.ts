import { describe, expect, it } from 'vitest'
import type { DayPlan, Subject } from '../types/schema'
import { createSeedData } from '../data/seedData'
import { weekOneDayPlans } from '../data/dayPlans/week1'
import { checkDayPlans } from '../content/style'
import { DAY_SLOTS } from './estimates'
import {
  GENERATION_MAX_TOKENS,
  GENERATION_PROMPT_MAX_CHARS,
  GenerationError,
  buildGenerationPrompt,
  buildWeekBrief,
  driftFlags,
  extractJson,
  parseWeekGeneration,
} from './generation'

const seed = createSeedData()
const subject = seed.subjects.find((entry) => entry.id === 'flutter') as Subject
const weekOne = subject.weeks.find((entry) => entry.weekNumber === 1)!
const weekTwo = subject.weeks.find((entry) => entry.weekNumber === 2)!
const journey = { ...seed.journey, startedAt: Date.UTC(2026, 9, 1, 12) }

function fixture(): string {
  return JSON.stringify({
    days: weekOneDayPlans.map((plan) => ({
      day: plan.day,
      title: plan.title,
      summary: plan.summary,
      tasks: plan.tasks,
      direction: plan.direction,
      designNote: plan.designNote,
      resources: plan.resources,
    })),
  })
}

describe('week brief', () => {
  it('carries the earlier week gate, artefact and proved concepts', () => {
    const earlier = subject.weeks.find((entry) => entry.weekNumber === 1)!
    const proved = subject.concepts.find((entry) => entry.weekId === earlier.id)!
    const shaky = subject.concepts.find(
      (entry) => entry.weekId === earlier.id && entry.id !== proved.id,
    )!
    proved.checks = [{ at: journey.startedAt!, outcome: 'cold' }]
    shaky.checks = [{ at: journey.startedAt!, outcome: 'failed' }]
    earlier.gate.attempts.push({
      at: journey.startedAt!,
      checks: { explain: true, build: true, finish: true, debug: true },
      passed: true,
    })

    const brief = buildWeekBrief(subject, weekTwo, journey)
    expect(brief.week.weekNumber).toBe(2)
    expect(brief.history.map((entry) => entry.weekNumber)).toContain(1)
    const first = brief.history.find((entry) => entry.weekNumber === 1)!
    expect(first.gate).toMatch(/passed/)
    expect(first.mastered).toContain(proved.term)
    expect(first.failures.join(' ')).toContain(shaky.failureMode)
    expect(brief.mastered).toContain(proved.term)
    expect(brief.failures.join(' ')).toContain(shaky.failureMode)
  })

  it('lists estimates and learning kinds against each day slot', () => {
    const brief = buildWeekBrief(subject, weekOne, journey, 60)
    expect(brief.week.checklist.length).toBeGreaterThan(0)
    expect(new Set(brief.week.checklist.map((item) => item.slot))).toEqual(new Set(DAY_SLOTS))
    expect(brief.week.checklist.every((item) => item.mode === 'build' || item.mode === 'explore')).toBe(true)
    expect(brief.week.checklist.every((item) => item.estimate.max >= item.estimate.min)).toBe(true)
    expect(brief.sessionMinutes).toBe(60)
    expect('capacity' in brief).toBe(false)
  })
})

describe('generation prompt', () => {
  const brief = buildWeekBrief(subject, weekOne, journey, 45)
  const prompt = buildGenerationPrompt(brief)

  it('states the self-paced week, artefact, Build/Explore model and style contract', () => {
    expect(prompt).toContain('Week 1')
    expect(prompt).toContain(brief.week.project)
    expect(prompt).toContain('self-paced 24-week programme')
    expect(prompt).toContain('Explore is optional')
    expect(prompt).toContain('Session suggestion: 45 minutes, advisory only')
    expect(prompt).toContain('Write in plain course English.')
    expect(prompt).toContain('Return JSON only')
  })

  it('quotes checklist ranges and kinds so a card cannot invent evidence', () => {
    const first = brief.week.checklist[0]!
    expect(prompt).toContain(first.label)
    expect(prompt).toContain(`[${first.mode}, ${first.estimate.min}–${first.estimate.max} min]`)
    expect(prompt).not.toContain('Weekly capacity')
    expect(prompt).not.toContain('active output')
  })

  it('stays well inside the transport guard', () => {
    expect(prompt.length).toBeLessThan(GENERATION_PROMPT_MAX_CHARS)
    expect(GENERATION_MAX_TOKENS).toBe(8000)
  })
})

describe('parseWeekGeneration', () => {
  it('accepts the authored week as valid JSON and keeps all seven slots', () => {
    const plans = parseWeekGeneration(fixture(), { model: 'test-model', generatedAt: 42 })
    expect(plans.map((plan) => plan.day)).toEqual(DAY_SLOTS)
    expect(plans.every((plan) => plan.origin === 'ai')).toBe(true)
    expect(plans[0]!.model).toBe('test-model')
    expect(checkDayPlans(plans)).toEqual([])
  })

  it('strips a code fence and surrounding chatter', () => {
    const fenced = `Here is the week:\n\`\`\`json\n${fixture()}\n\`\`\`\nGood luck.`
    expect(extractJson(fenced).startsWith('{')).toBe(true)
    expect(parseWeekGeneration(fenced)).toHaveLength(7)
  })

  it('rejects a week that is one card short', () => {
    const payload = JSON.parse(fixture())
    payload.days.pop()
    expect(() => parseWeekGeneration(JSON.stringify(payload))).toThrow(GenerationError)
    expect(() => parseWeekGeneration(JSON.stringify(payload))).toThrow(/seven/)
  })

  it('rejects two cards on the same slot', () => {
    const payload = JSON.parse(fixture())
    payload.days[1].day = 1
    expect(() => parseWeekGeneration(JSON.stringify(payload))).toThrow(/Two day cards/)
  })

  it('rejects an empty answer and prose without a JSON object', () => {
    expect(() => parseWeekGeneration('   ')).toThrow(/empty/)
    expect(() => parseWeekGeneration('I cannot write that.')).toThrow(/JSON/)
  })

  it('does not generate a second lesson-minute field', () => {
    const payload = JSON.parse(fixture())
    payload.days[0].estMinutes = 9_000
    const plans = parseWeekGeneration(JSON.stringify(payload))
    expect(plans[0]).not.toHaveProperty('estMinutes')
    expect(promptWithoutEstimateField()).toBe(true)
  })

  it('accepts video and example resources and drops an unknown kind', () => {
    const payload = JSON.parse(fixture())
    payload.days[0].resources = [
      { label: 'Flutter in 100 seconds', url: 'https://www.youtube.com/watch?v=lHhRhPV--G0', kind: 'video' },
      { label: 'Flutter samples', url: 'https://github.com/flutter/samples', kind: 'example' },
      { label: 'Unknown kind', url: 'https://dart.dev', kind: 'podcast' },
    ]
    const plans = parseWeekGeneration(JSON.stringify(payload))
    expect(plans[0]!.resources.map((resource) => resource.kind)).toEqual(['video', 'example', 'docs'])
  })
})

function promptWithoutEstimateField(): boolean {
  return !buildGenerationPrompt(buildWeekBrief(subject, weekOne, journey)).includes('"estMinutes"')
}

describe('driftFlags', () => {
  const brief = buildWeekBrief(subject, weekOne, journey)
  const base = weekOneDayPlans

  it('says nothing about the authored week', () => {
    expect(driftFlags(brief, base)).toEqual([])
  })

  it('flags timer pressure and a forward reference', () => {
    const withTimer = base.map((plan, index) =>
      index === 2 ? { ...plan, summary: `${plan.summary}\n\nKeep an eye on the timer.` } : plan,
    )
    expect(driftFlags(brief, withTimer).join(' ')).toMatch(/timer/)

    const withNextWeek = base.map((plan, index) =>
      index === 4 ? { ...plan, summary: `${plan.summary}\n\nWe cover lists next week.` } : plan,
    )
    expect(driftFlags(brief, withNextWeek).join(' ')).toMatch(/another week/)
  })

  it('flags a draft that never names the artefact', () => {
    const sanitised: DayPlan[] = base.map((plan) => ({
      ...plan,
      title: 'A lesson',
      summary: 'A plain explanation with enough words to stay plausible. It keeps going.',
      tasks: ['Open the file.'],
      direction: 'Do the work.',
      designNote: 'One number owns the screen.',
    }))
    expect(driftFlags(brief, sanitised).join(' ')).toMatch(/never names the week's artefact/)
    expect(driftFlags(brief, sanitised).join(' ')).toMatch(/never names the week's checkpoint/)
  })

  it('does not judge cards against a removed weekly capacity budget', () => {
    const heavy = base.map((plan) => ({ ...plan, estMinutes: 200 }))
    expect(driftFlags(brief, heavy).join(' ')).not.toMatch(/min against|weekly capacity/)
  })
})
