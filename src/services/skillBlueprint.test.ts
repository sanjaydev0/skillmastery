import { describe, expect, it } from 'vitest'
import {
  BLUEPRINT_MAX_WEEKS,
  blueprintPrompt,
  buildTrackFromBlueprint,
  checkBlueprint,
  parseBlueprint,
  type SkillBlueprint,
} from './skillBlueprint'

function blueprint(patch: Partial<SkillBlueprint> = {}): SkillBlueprint {
  return {
    name: 'Rust systems',
    shortName: 'Rust',
    tagline: 'Own the machine.',
    loops: [
      { title: 'Read one error', instruction: 'Say what it claims.', cadence: 'daily', min: 2, max: 5 },
    ],
    weeks: [
      {
        title: 'First week',
        anchor: 'Start with ownership.',
        outcomes: ['Explain a borrow'],
        buildTasks: ['Write a program that borrows a string', 'Fix one borrow error'],
      },
    ],
    recallSeed: [{ front: 'What is a borrow?', back: 'A temporary reference.' }],
    ...patch,
  }
}

describe('blueprint shape', () => {
  it('accepts a small, honest blueprint', () => {
    expect(checkBlueprint(blueprint()).errors).toEqual([])
  })

  it('refuses a track with no Build task', () => {
    const errors = checkBlueprint(
      blueprint({
        weeks: [{ title: 'Reading week', anchor: '', outcomes: [], buildTasks: [] }],
      }),
    ).errors
    expect(errors.join(' ')).toMatch(/Build task/)
  })

  it('refuses a backwards estimate and an overlong loop', () => {
    const backwards = checkBlueprint(
      blueprint({ loops: [{ title: 'Drill', instruction: '', cadence: 'daily', min: 10, max: 5 }] }),
    ).errors
    expect(backwards.join(' ')).toMatch(/backwards/)

    const long = checkBlueprint(
      blueprint({ loops: [{ title: 'Drill', instruction: '', cadence: 'daily', min: 10, max: 90 }] }),
    ).errors
    expect(long.join(' ')).toMatch(/over an hour/)
  })

  it('refuses more weeks than one request can carry', () => {
    const weeks = Array.from({ length: BLUEPRINT_MAX_WEEKS + 1 }, (_, index) => ({
      title: `Week ${index + 1}`,
      anchor: '',
      outcomes: [],
      buildTasks: ['Build something'],
    }))
    expect(checkBlueprint(blueprint({ weeks })).errors.join(' ')).toMatch(/at most/)
  })

  it('refuses an unknown cadence', () => {
    const bad = checkBlueprint(
      blueprint({
        loops: [
          {
            title: 'Drill',
            instruction: '',
            cadence: 'monthly' as unknown as SkillBlueprint['loops'][number]['cadence'],
            min: 5,
            max: 10,
          },
        ],
      }),
    )
    expect(bad.errors.join(' ')).toMatch(/cadence/)
  })
})

describe('blueprint parsing', () => {
  it('reads JSON wrapped in a markdown fence and chatter', () => {
    const raw = `Here you go:\n\`\`\`json\n${JSON.stringify(blueprint())}\n\`\`\`\nEnjoy.`
    const parsed = parseBlueprint(raw)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.blueprint.name).toBe('Rust systems')
  })

  it('reports invalid JSON plainly', () => {
    const parsed = parseBlueprint('not json at all')
    expect(parsed.ok).toBe(false)
    if (!parsed.ok) expect(parsed.error).toMatch(/not valid JSON/)
  })

  it('reports the first content error, not a schema dump', () => {
    const parsed = parseBlueprint(
      JSON.stringify(blueprint({ weeks: [{ title: 'Reading', anchor: '', outcomes: [], buildTasks: [] }] })),
    )
    expect(parsed.ok).toBe(false)
    if (!parsed.ok) expect(parsed.error).toMatch(/Build task/)
  })

  it('fills a missing short name from the name', () => {
    const parsed = parseBlueprint(JSON.stringify(blueprint({ shortName: '' })))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.blueprint.shortName).toBe('Rust systems')
  })
})

describe('blueprint to track', () => {
  it('builds a usable track with weeks, loops and seed cards', () => {
    const track = buildTrackFromBlueprint({ ...blueprint(), accent: 'emerald' }, 1000)

    expect(track.status).toBe('active')
    expect(track.accent).toBe('emerald')
    expect(track.phases).toHaveLength(4)
    expect(track.weeks).toHaveLength(1)
    expect(track.weeks[0]!.checklist.some((item) => item.context === 'build' && item.done === false)).toBe(true)
    expect(track.weeks[0]!.checklist.some((item) => item.tier === 'C')).toBe(true)
    expect(track.loops).toHaveLength(1)
    expect(track.loops[0]!.level).toBe(1)
    expect(track.loops[0]!.estimate).toEqual({ min: 2, max: 5 })
    expect(track.cards).toHaveLength(1)
    expect(track.cards[0]!.weekId).toBe(track.weeks[0]!.id)
    expect(track.cards[0]!.source).toBe('core')
  })

  it('caps a week at four Build tasks', () => {
    const track = buildTrackFromBlueprint({
      ...blueprint({
        weeks: [
          {
            title: 'Big week',
            anchor: '',
            outcomes: [],
            buildTasks: ['one', 'two', 'three', 'four', 'five', 'six'],
          },
        ],
      }),
      accent: 'cobalt',
    })
    expect(track.weeks[0]!.checklist.filter((item) => item.context === 'build')).toHaveLength(5)
  })
})

describe('architect prompt', () => {
  it('names the goal and the hard limits', () => {
    const prompt = blueprintPrompt('Learn Rust ownership')
    expect(prompt).toContain('Learn Rust ownership')
    expect(prompt).toContain('JSON only')
    expect(prompt).toContain('1 to 2 weeks')
    expect(prompt).not.toContain('24 weeks')
  })
})
