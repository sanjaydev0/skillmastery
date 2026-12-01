import type { CourseOutline } from '../data/curriculum/outline.ts'

/**
 * The machine-readable description of the bundled course.
 *
 * Everything an outside agent needs, and nothing it may not have: the bundled
 * route is public by nature, while learner progress never leaves the device.
 * Keep this file pure — it is imported by `vite.config.ts`, so it must not
 * reach for `import.meta.glob`, the store or the DOM.
 */
export interface AgentFile {
  path: string
  content: string
  type: string
}

export interface AgentFileOptions {
  /** Absolute origin, no trailing slash, e.g. `https://skillmastery-jay.vercel.app`. */
  origin: string
  /** ISO date (YYYY-MM-DD) used for `lastmod`. */
  today: string
}

const VIEWS: { name: string; hash: string; purpose: string }[] = [
  { name: 'Today', hash: '#/today', purpose: 'the current lesson, the session composer and today’s evidence' },
  { name: 'Course', hash: '#/plan', purpose: 'the stage-by-stage route, week pages and checkpoints' },
  { name: 'Review', hash: '#/map', purpose: 'the concept index, proofs, spaced cards and prompt skills' },
  { name: 'Library', hash: '#/library', purpose: 'curated resources and the shared reading canon' },
  { name: 'Progress', hash: '#/progress', purpose: 'derived marks, honest ranges and backups' },
  { name: 'Help', hash: '#/help', purpose: 'setup, offline limits and how mastery is decided' },
]

function phaseName(outline: CourseOutline, phaseId: string): string {
  return outline.phases.find((phase) => phase.id === phaseId)?.name ?? phaseId
}

function weekLines(outline: CourseOutline): string[] {
  return outline.weeks.map(
    (week) =>
      `- **Week ${week.weekNumber} — ${week.theme}.** ${phaseName(outline, week.phaseId)}. You build: ${week.project}. Proof: ${week.checkpoint}.`,
  )
}

function detailFor(outline: CourseOutline, weekNumber: number): string[] {
  const week = outline.weeks.find((entry) => entry.weekNumber === weekNumber)!
  const prerequisites =
    week.prerequisites.length === 0
      ? 'none — this is the entry point'
      : week.prerequisites.map((number) => `week ${number}`).join(', ')
  return [
    `### Week ${week.weekNumber} — ${week.theme}`,
    '',
    `- Stage: ${phaseName(outline, week.phaseId)}`,
    `- Prerequisites: ${prerequisites}`,
    `- You build: ${week.project}`,
    `- Proof you can do it without notes: ${week.checkpoint}`,
    `- Git habit: ${week.git}`,
    `- Threads: Dart — ${week.dart}. Flutter — ${week.flutter}. Design — ${week.design}.`,
    '',
  ]
}

function llms(outline: CourseOutline, options: AgentFileOptions): string {
  return [
    '# SkillMastery',
    '',
    '> An offline-first learning programme for adults: a 24-week Dart, Flutter and UI/UX route with honest time ranges, proof-based mastery and spaced recall.',
    '',
    '## What this is',
    '',
    'SkillMastery is a single-page app you install or open in a browser. It has no account, no analytics and no tracking. Everything you check, write or review stays on your own device; nothing about a learner is ever sent to this host. The course is self-paced: each week has seven lesson slots, not calendar dates, and a week is mastered only when its build tasks are done and you answer four checkpoint questions honestly.',
    '',
    '## How it is organised',
    '',
    ...VIEWS.map((view) => `- ${view.name} (${options.origin}/${view.hash}): ${view.purpose}.`),
    '',
    '## The course',
    '',
    `${outline.weeks.length} weeks across ${outline.phases.length} stages.`,
    '',
    ...weekLines(outline),
    '',
    '## Evidence, not scores',
    '',
    'Build work proves, Explore work prepares. Checking a task credits its whole estimate range; nothing measures elapsed time. A cold closed-book proof advances a concept’s review ladder and a missed one does not. Weekly checkpoints are four yes/no questions you answer yourself, never a machine guess.',
    '',
    '## Machine-readable',
    '',
    `- ${options.origin}/llms-full.md — every week with its project, proof and threads.`,
    `- ${options.origin}/sitemap.xml — the single URL this app is served from.`,
    `- ${options.origin}/ — the app itself. Its routes are hash-based, so every screen is the same document.`,
    '',
    '## What this app is not',
    '',
    'It is not a code editor, a terminal, a video player or an account-based platform. It does not stream lessons, and it does not measure your time.',
    '',
  ].join('\n')
}

function llmsFull(outline: CourseOutline, options: AgentFileOptions): string {
  const body: string[] = [
    '# SkillMastery — full course outline',
    '',
    `> ${outline.description} Published from the same data the app renders, on ${options.today}.`,
    '',
    '## Shape of the programme',
    '',
    ...outline.phases.map((phase) => `- ${phase.name}: ${phase.subtitle}.`),
    '',
    '## Weeks',
    '',
  ]
  for (const week of outline.weeks) body.push(...detailFor(outline, week.weekNumber))
  body.push(
    '## How a learner moves',
    '',
    '1. Today shows the first available week with unfinished build work, plus a session that fits the time they chose.',
    '2. A week unlocks when the previous week is mastered, or when they record an audited override.',
    '3. Mastered means every build task is checked and all four checkpoint answers are yes. Explore work never opens a week.',
    '4. Concepts are revisited on a fixed ladder of 1, 3, 7, 14, 30 and 60 days; only a cold, closed-book answer advances it.',
    '',
    '## Privacy',
    '',
    'No account, no analytics, no telemetry and no runtime curriculum fetch. Progress lives in the browser’s IndexedDB with a local mirror. Optional cloud sync is built in and strictly opt-in, and signing out leaves the local app untouched.',
    '',
  )
  return body.join('\n')
}

function robots(): string {
  return [
    '# SkillMastery is a public single-page app. Nothing here is private.',
    'User-agent: *',
    'Allow: /',
    '',
    '# Named agents, allowed explicitly so a policy change upstream cannot silently lock them out.',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: Claude-User',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    'User-agent: Applebot-Extended',
    'Allow: /',
    '',
    '# Markdown summary for language models: /llms.txt (full outline at /llms-full.md)',
    '',
  ].join('\n')
}

function sitemap(options: AgentFileOptions): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${options.origin}/</loc>`,
    `    <lastmod>${options.today}</lastmod>`,
    '    <changefreq>monthly</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>',
    '</urlset>',
    '',
  ].join('\n')
}

export function buildAgentFiles(outline: CourseOutline, options: AgentFileOptions): AgentFile[] {
  return [
    { path: 'robots.txt', content: robots(), type: 'text/plain; charset=utf-8' },
    { path: 'sitemap.xml', content: sitemap(options), type: 'application/xml; charset=utf-8' },
    { path: 'llms.txt', content: llms(outline, options), type: 'text/plain; charset=utf-8' },
    { path: 'llms-full.md', content: llmsFull(outline, options), type: 'text/markdown; charset=utf-8' },
  ]
}

export function buildJsonLd(outline: CourseOutline, origin: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'SkillMastery',
        url: `${origin}/`,
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Any',
        description: outline.description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        isAccessibleForFree: true,
      },
      {
        '@type': 'Course',
        name: outline.name,
        description: outline.description,
        provider: { '@type': 'Organization', name: 'SkillMastery', url: `${origin}/` },
        isAccessibleForFree: true,
        numberOfCredits: outline.weeks.length,
        hasPart: outline.weeks.map((week) => ({
          '@type': 'LearningResource',
          name: `Week ${week.weekNumber} — ${week.theme}`,
          description: week.project,
          position: week.weekNumber,
          educationalLevel: 'beginner',
        })),
      },
    ],
  }
}
