import { describe, expect, it } from 'vitest'
import { weekOneDayPlans } from './week1'
import { createSeedData } from '../seedData'
import { checkDayPlans, sentences, wordCount } from '../../content/style'
import { DAY_SLOTS } from '../../engine/estimates'

const seed = createSeedData()
const week = seed.subjects.find((subject) => subject.id === 'flutter')!.weeks.find(
  (entry) => entry.id === 'fl-w1',
)!

describe('Week 1 day cards', () => {
  it('passes the prose standard', () => {
    expect(checkDayPlans(weekOneDayPlans)).toEqual([])
  })

  it('covers every day slot exactly once and keeps the card order', () => {
    expect(weekOneDayPlans.map((plan) => plan.day)).toEqual(DAY_SLOTS)
    expect(weekOneDayPlans.every((plan) => plan.origin === 'authored')).toBe(true)
  })

  it('carries a plan whose day has Build evidence and honest task ranges', () => {
    for (const slot of DAY_SLOTS) {
      const plan = weekOneDayPlans.find((entry) => entry.day === slot)!
      const items = week.checklist.filter((item) => item.day === slot)
      expect(items.length, `day ${slot} has checklist tasks`).toBeGreaterThan(0)
      expect(items.some((item) => item.context === 'build'), `day ${slot} has Build evidence`).toBe(true)
      expect(items.every((item) => item.estimate && item.estimate.max >= item.estimate.min)).toBe(true)
      expect(plan).not.toHaveProperty('minutes')
    }
  })

  it('shows a real resource link on every card', () => {
    for (const plan of weekOneDayPlans) {
      expect(plan.resources.length).toBeGreaterThan(0)
      for (const resource of plan.resources) {
        expect(resource.url).toMatch(/^https:\/\//)
        expect(resource.kind === 'docs' || resource.kind === 'article').toBe(true)
      }
    }
  })

  it('opens with one visible paragraph a beginner can read in one go', () => {
    for (const plan of weekOneDayPlans) {
      const first = plan.summary.split('\n\n')[0]!
      expect(wordCount(first)).toBeLessThanOrEqual(60)
      expect(sentences(first).length).toBeLessThanOrEqual(3)
    }
  })
})
