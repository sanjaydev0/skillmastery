import { describe, expect, it } from 'vitest'
import { parseHash } from './router'

describe('hash routes', () => {
  it('keeps the daily views and the legacy aliases', () => {
    expect(parseHash('#/practice').view).toBe('practice')
    expect(parseHash('#/recall').view).toBe('practice')
    expect(parseHash('#/today').view).toBe('today')
  })

  it('serves More as its own screen', () => {
    expect(parseHash('#/more')).toEqual({ view: 'more' })
    expect(parseHash('#/more/')).toEqual({ view: 'more' })
  })

  it('resolves every legacy hash to a real screen', () => {
    expect(parseHash('#/overview').view).toBe('today')
    expect(parseHash('#/curriculum').view).toBe('tracks')
    expect(parseHash('#/nodes').view).toBe('map')
    expect(parseHash('#/recall').view).toBe('practice')
    expect(parseHash('#/vault').view).toBe('library')
  })

  it('serves the four destinations', () => {
    expect(parseHash('#/today').view).toBe('today')
    expect(parseHash('#/tracks').view).toBe('tracks')
    expect(parseHash('#/map').view).toBe('map')
    expect(parseHash('#/progress').view).toBe('progress')
  })

  it('sends the old course list to Tracks but keeps week detail', () => {
    expect(parseHash('#/plan').view).toBe('tracks')
    expect(parseHash('#/plan/fl-w1')).toEqual({ view: 'plan', detail: { kind: 'week', id: 'fl-w1' } })
  })

  it('keeps week and concept detail links working', () => {
    expect(parseHash('#/plan/fl-w1')).toEqual({ view: 'plan', detail: { kind: 'week', id: 'fl-w1' } })
    expect(parseHash('#/week/fl-w1')).toEqual({ view: 'plan', detail: { kind: 'week', id: 'fl-w1' } })
    expect(parseHash('#/concept/c-1')).toEqual({ view: 'map', detail: { kind: 'concept', id: 'c-1' } })
    expect(parseHash('#/node/c-1')).toEqual({ view: 'map', detail: { kind: 'concept', id: 'c-1' } })
  })

  it('reads a quick-recall count from the query only for practice', () => {
    expect(parseHash('#/practice?quick=5')).toEqual({ view: 'practice', quick: 5 })
    expect(parseHash('#/practice?quick=999').quick).toBe(20)
    expect(parseHash('#/today?quick=5')).toEqual({ view: 'today' })
    expect(parseHash('#/practice?quick=0')).toEqual({ view: 'practice' })
    expect(parseHash('#/practice?quick=abc')).toEqual({ view: 'practice' })
  })
})
