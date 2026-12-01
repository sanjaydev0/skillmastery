import { describe, expect, it } from 'vitest'
import { createSeedData } from '../data/seedData'
import { buildWeekBrief } from '../engine/generation'
import { generateWeekFor } from './generateWeek'

describe('week generation boundary', () => {
  it('refuses to write cards for a week with no Build evidence', async () => {
    const seed = createSeedData()
    const subject = seed.subjects[0]!
    const week = subject.weeks.find((entry) => entry.weekNumber === 2)!
    week.checklist = week.checklist.filter((item) => item.context === 'explore')
    const brief = buildWeekBrief(subject, week, seed.journey)
    await expect(generateWeekFor(brief)).rejects.toThrow(/at least one Build task/i)
  })
})
