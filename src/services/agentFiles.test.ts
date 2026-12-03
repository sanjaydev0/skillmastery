import { describe, expect, it } from 'vitest'
import { COURSE_OUTLINE } from '../data/curriculum/outline'
import { buildAgentFiles, buildJsonLd } from './agentFiles'

const options = { origin: 'https://skillmastery-jay.vercel.app', today: '2026-12-01' }

function file(path: string): string {
  const found = buildAgentFiles(COURSE_OUTLINE, options).find((entry) => entry.path === path)
  if (!found) throw new Error(`missing ${path}`)
  return found.content
}

describe('agent files', () => {
  it('publishes exactly the four artefacts', () => {
    expect(buildAgentFiles(COURSE_OUTLINE, options).map((entry) => entry.path)).toEqual([
      'robots.txt',
      'sitemap.xml',
      'llms.txt',
      'llms-full.md',
    ])
  })

  it('names every week in llms.txt', () => {
    const body = file('llms.txt')
    for (const week of COURSE_OUTLINE.weeks) {
      expect(body).toContain(`Week ${week.weekNumber} — ${week.theme}`)
    }
    expect(body).toContain('no account')
  })

  it('describes every week in full', () => {
    const body = file('llms-full.md')
    for (const week of COURSE_OUTLINE.weeks) {
      expect(body).toContain(`### Week ${week.weekNumber} — ${week.theme}`)
      expect(body).toContain(week.project)
    }
  })

  it('publishes nothing about a learner', () => {
    const all = buildAgentFiles(COURSE_OUTLINE, options)
      .map((entry) => entry.content)
      .join('\n')
      .toLowerCase()
    for (const forbidden of ['skillmastery:ai-key', 'firebase', 'aiza', 'doneat', 'touchedat', 'localstorage', 'users/']) {
      expect(all).not.toContain(forbidden)
    }
    expect(all).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
  })

  it('emits parseable JSON-LD with one entry per week', () => {
    const jsonLd = buildJsonLd(COURSE_OUTLINE, options.origin) as {
      '@graph': Array<Record<string, unknown>>
    }
    const parsed = JSON.parse(JSON.stringify(jsonLd)) as typeof jsonLd
    const course = parsed['@graph'].find((node) => node['@type'] === 'Course')
    expect(course).toBeDefined()
    expect((course!.hasPart as unknown[]).length).toBe(COURSE_OUTLINE.weeks.length)
  })

  it('allows every crawler, including Google-Extended', () => {
    const robots = file('robots.txt')
    expect(robots).toBe('User-agent: Google-Extended\nAllow: /\n\nUser-agent: *\nAllow: /\n')
    expect(robots).not.toMatch(/Disallow|noindex|nofollow|nosnippet/i)

    const entry = buildAgentFiles(COURSE_OUTLINE, options).find((file) => file.path === 'robots.txt')
    expect(entry?.type).toBe('text/plain; charset=utf-8')
    expect(file('sitemap.xml')).toContain(`<loc>${options.origin}/</loc>`)
  })
})
