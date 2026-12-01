import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  GitBranch,
  Hammer,
  Sparkles,
} from 'lucide-react'
import type { DayPlan, DaySlot, Week } from '../../types/schema'
import { useActiveSubject, useAppStore, useActiveWeek } from '../../store/AppStore'
import { weekStatus } from '../../engine/gating'
import { conceptBadge, conceptsForWeek } from '../../engine/concepts'
import type { DaySummary } from '../../engine/estimates'
import {
  estimateOf,
  formatEstimate,
  formatTotal,
  summariseWeek,
} from '../../engine/estimates'
import { formatShortDate } from '../../lib/dates'
import { blueprintFor } from '../../data/curriculum/blueprint'
import { currentLearningPosition } from '../../engine/learning'
import { cn, percent } from '../../lib/utils'
import { navigate } from '../../lib/router'
import {
  Alert,
  Badge,
  Button,
  CheckRow,
  ConceptBadgePill,
  ProgressBar,
  WeekBadge,
} from '../../components/ui/primitives'
import { WeekSheet } from '../curriculum/WeekSheet'
import { WeekReviewCard } from '../today/WeekReviewCard'
import { GenerateWeekPanel } from './GenerateWeekPanel'
import { PrerequisiteSummary } from './PrerequisiteSummary'
import { ResetLearningMenu } from './ResetLearningMenu'
import { DAY_SLOTS, dayName, modeLabel } from './dayPlan'

export function PlanWeekPage({ weekId }: { weekId: string }) {
  const subject = useActiveSubject()
  const activeWeek = useActiveWeek()
  const overrides = useAppStore((state) => state.overrides)
  const journey = useAppStore((state) => state.journey)
  const dayPlans = useAppStore((state) => state.dayPlans)
  const toggleChecklist = useAppStore((state) => state.toggleChecklist)
  const [advancedOpen, setAdvancedOpen] = useState(false)

  const week = subject.weeks.find((entry) => entry.id === weekId)
  const summary = useMemo(
    () => (week ? summariseWeek(week, journey.startWeekday) : null),
    [week, journey.startWeekday],
  )

  if (!week || !summary) return null

  const status = weekStatus(week, subject.weeks, overrides)
  const phase = subject.phases.find((entry) => entry.id === week.phaseId)
  const concepts = conceptsForWeek(subject.concepts, week.weekNumber)
  const position = currentLearningPosition(subject, overrides)
  const isCurrentWeek = position?.week.id === week.id
  const doneTasks = week.checklist.filter((item) => item.done).length
  const ratio = summary.planned.max > 0 ? summary.done.max / summary.planned.max : 0
  const left = summary.remaining
  const blueprint = blueprintFor(subject.id, week.weekNumber)

  return (
    <div>
      <a
        href="#/plan"
        className="link inline-flex items-center gap-1 text-[0.75rem]"
        aria-label="Back to all weeks"
      >
        <ArrowLeft size={12} aria-hidden /> All weeks
      </a>

      <header className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="h1">{week.title}</h1>
          <p className="meta mt-2">
            Week {week.weekNumber}, {phase?.name.replace(/^Phase \d+ · /, '') ?? 'Phase'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <WeekBadge status={status} />
            {activeWeek?.id === week.id ? <Badge tone="accent">Current week</Badge> : null}
            {week.capstone ? <Badge tone="warn">Capstone</Badge> : null}
            <span className="faint text-[0.75rem]">{doneTasks}/{week.checklist.length} tasks done</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={<Sparkles size={14} />} onClick={() => setAdvancedOpen(true)}>
            Advanced workshop
          </Button>
          <Button variant="primary" onClick={() => navigate('#/today')}>
            {isCurrentWeek ? 'Continue in Today' : 'Return to current lesson'}
          </Button>
        </div>
      </header>

      <div className="card mt-4 p-4 sm:p-5">
        <h2 className="h2">The one idea</h2>
        <p className="lesson-copy mt-2">{week.anchor}</p>
        <ResetLearningMenu weekId={week.id} />
      </div>

      {blueprint ? (
        <section className="card mt-3 divide-y divide-line" aria-label="Week purpose and git habit">
          <div className="flex items-start gap-3 p-4">
            <Hammer size={17} className="mt-0.5 flex-none text-accent-strong" aria-hidden />
            <div>
              <h2 className="h2">You build</h2>
              <p className="mt-1 text-[0.875rem] leading-relaxed font-medium">{blueprint.project}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4">
            <GitBranch size={17} className="mt-0.5 flex-none text-accent-strong" aria-hidden />
            <div>
              <h2 className="h2">Git habit</h2>
              <p className="mt-1 text-[0.875rem] leading-relaxed font-medium">{blueprint.git}</p>
            </div>
          </div>
        </section>
      ) : null}

      <PrerequisiteSummary week={week} />

      {blueprint ? (
        <section className="card mt-2 p-3" aria-labelledby="threads-heading">
          <h2 id="threads-heading" className="h2">Dart, Flutter and design</h2>
          <p className="meta mt-1">Three threads, one week</p>
          <dl className="mt-2 space-y-1.5">
            <div className="flex gap-2">
              <dt className="w-14 flex-none text-[0.75rem] font-medium text-t3">Dart</dt>
              <dd className="min-w-0 text-[0.75rem] leading-snug">{blueprint.dart}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-14 flex-none text-[0.75rem] font-medium text-t3">Flutter</dt>
              <dd className="min-w-0 text-[0.75rem] leading-snug">{blueprint.flutter}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-14 flex-none text-[0.75rem] font-medium text-t3">Design</dt>
              <dd className="min-w-0 text-[0.75rem] leading-snug">{blueprint.design}</dd>
            </div>
          </dl>
          {blueprint.termsIntroduced.length > 0 ? (
            <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-line pt-2">
              <span className="faint mr-1 text-[0.75rem]">New terms</span>
              {blueprint.termsIntroduced.map((term) => (
                <Badge key={term} tone="neutral">
                  {term}
                </Badge>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="ledger mt-3" aria-label="Week totals">
        <WeekStat label="Planned" value={formatTotal(summary.planned)} meta={`${week.checklist.length} tasks`} />
        <WeekStat label="Done" value={formatTotal(summary.done)} meta={`${doneTasks} checked`} />
        <WeekStat label="Left" value={formatTotal(left)} meta="Across seven days" />
        <WeekStat
          label="Checkpoint"
          value={week.gate.passedAt ? 'Cleared' : 'Open'}
          meta={
            week.gate.passedAt
              ? formatShortDate(week.gate.passedAt)
              : week.gate.attempts.length > 0
                ? `${week.gate.attempts.length} attempt${week.gate.attempts.length === 1 ? '' : 's'}`
                : 'No attempt yet'
          }
        />
      </section>

      <div className="mt-3 flex items-center gap-2">
        <ProgressBar value={ratio} tone={week.gate.passedAt ? 'good' : 'accent'} className="flex-1 !h-2" label={`Week ${week.weekNumber} estimate`} />
        <span className="faint num text-[0.75rem]">{percent(ratio)}% of planned estimate</span>
      </div>

      {week.outcomes.length > 0 ? (
        <section className="card mt-4 p-3.5" aria-labelledby="outcomes-heading">
          <h2 id="outcomes-heading" className="h2">You can do these without notes</h2>
          <p className="meta mt-1">By the end of this week</p>
          <ul className="mt-2 space-y-1.5">
            {week.outcomes.map((outcome) => (
              <li key={outcome} className="flex items-start gap-2 text-[0.875rem] leading-relaxed">
                <CheckCircle2 size={14} className="mt-0.5 flex-none text-good" aria-hidden />
                <span>{outcome}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-4" aria-labelledby="days-heading">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-2">
          <div>
            <h2 id="days-heading" className="h2">Seven lessons</h2>
            <p className="meta mt-1">Lesson slots 1 to 7</p>
          </div>
          <span className="faint text-[0.75rem]">Self-paced, no calendar deadline</span>
        </div>

        <GenerateWeekPanel subject={subject} week={week} hasCards={(dayPlans[week.id]?.length ?? 0) > 0} />

        <div className="mt-3 space-y-2.5">
          {DAY_SLOTS.map((slot) => {
            const daySummary = summary.days.find((entry) => entry.slot === slot)!
            return (
              <DayCard
                key={slot}
                week={week}
                slot={slot}
                summary={daySummary}
                plan={dayPlans[week.id]?.find((entry) => entry.day === slot)}
                isToday={isCurrentWeek && position?.day === slot}
                onToggle={(itemId) => toggleChecklist(week.id, itemId)}
              />
            )
          })}
        </div>
      </section>

      <WeekReviewCard week={week} />

      <details className="card mt-4 overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3.5 [&::-webkit-details-marker]:hidden">
          <div>
            <p className="meta">Go deeper</p>
            <p className="mt-0.5 text-[0.875rem] font-semibold">The computer science behind this week</p>
          </div>
          <ChevronRight size={16} className="flex-none text-t3" aria-hidden />
        </summary>
        <div className="space-y-4 border-t border-line p-3.5">
          <section>
            <p className="meta">Checkpoint</p>
            <p className="muted mt-1 text-[0.875rem] leading-relaxed">{week.gate.notes}</p>
            {week.gate.attempts.length > 0 ? (
              <ul className="mt-2 space-y-1">
                {week.gate.attempts.map((attempt) => (
                  <li key={attempt.at} className="flex items-center justify-between gap-2 rounded-lg bg-s2 px-2.5 py-1.5 text-[0.75rem]">
                    <span className="num">{formatShortDate(attempt.at)}</span>
                    <span className={attempt.passed ? 'text-good' : 'text-warn'}>
                      {attempt.passed ? 'cleared' : 'not yet'}
                      {attempt.average !== undefined ? `, ${attempt.average.toFixed(1)} avg` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <section>
            <p className="meta">Reading this week</p>
            <p className="muted mt-1 text-[0.875rem]">{week.bookFocus}</p>
          </section>

          {concepts.length > 0 ? (
            <section>
              <p className="meta">Concepts behind the tasks</p>
              <div className="mt-1.5 space-y-1.5">
                {concepts.map((concept) => (
                  <div key={concept.id} className="rounded-xl border border-line bg-s1 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[0.875rem] font-semibold">{concept.term}</p>
                      <ConceptBadgePill status={conceptBadge(concept)} />
                    </div>
                    <p className="faint mt-1 text-[0.75rem]">
                      {concept.checks.length} proof{concept.checks.length === 1 ? '' : 's'} recorded
                    </p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="link mt-2 inline-flex items-center gap-1 text-[0.75rem]"
                onClick={() => navigate(`#/concept/${concepts[0]!.id}`)}
              >
                Open the first concept <ExternalLink size={11} aria-hidden />
              </button>
            </section>
          ) : null}

          {week.rabbitHoles.length > 0 ? (
            <Alert tone="warn" title="Do not rabbit-hole this week">
              <ul className="list-disc space-y-1 pl-4">
                {week.rabbitHoles.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Alert>
          ) : null}

          <section className="flex flex-wrap items-start justify-between gap-3 border-t border-line pt-3">
            <div className="min-w-0">
              <p className="text-[0.875rem] font-semibold">Need the full workshop?</p>
              <p className="faint mt-0.5 max-w-md text-[0.75rem]">
                Score the checkpoint, edit tasks and manage the concept graph. Changes are local and undoable.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="soft" size="sm" icon={<BookOpen size={13} />} onClick={() => setAdvancedOpen(true)}>
                Open workshop
              </Button>
            </div>
          </section>
        </div>
      </details>

      {advancedOpen ? <WeekSheet weekId={week.id} onClose={() => setAdvancedOpen(false)} /> : null}
    </div>
  )
}

function DayCard({
  week,
  slot,
  summary,
  plan,
  isToday,
  onToggle,
}: {
  week: Week
  slot: DaySlot
  summary: DaySummary
  plan?: DayPlan
  isToday: boolean
  onToggle: (itemId: string) => void
}) {
  const done = summary.items.filter((item) => item.done).length
  const total = summary.items.length

  return (
    <details
      id={`day-${slot}`}
      open={isToday}
      className={cn('card overflow-hidden', isToday && 'border-accent/60')}
      aria-label={`Lesson ${slot}, ${dayName(summary.weekday)}`}
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[1rem] font-semibold">Lesson {slot}, {dayName(summary.weekday)}{plan ? `: ${plan.title}` : ''}</h3>
            {isToday ? <Badge tone="accent">Current</Badge> : null}
          </div>
          <p className="faint mt-1 text-[0.75rem]">
            {dayName(summary.weekday)}, {total === 0 ? 'buffer day' : `${done} of ${total} done`}, {formatTotal(summary.planned)}
          </p>
        </div>
        <span className="flex-none text-right">
          <span className="num block text-[0.75rem] font-semibold">{formatTotal(summary.done)}</span>
          <span className="faint block text-[0.75rem]">credited</span>
        </span>
      </summary>

      <div className="border-t border-line p-4 sm:px-5">
        {plan ? (
          <div>
            <div className="lesson-copy whitespace-pre-line">{plan.summary}</div>
            {plan.direction ? (
              <div className="callout callout--warn mt-3">
                <span className="callout-label">Common failure</span>
                <p>{plan.direction}</p>
              </div>
            ) : null}
            {plan.designNote ? (
              <div className="callout callout--note mt-3">
                <span className="callout-label">Design note</span>
                <p>{plan.designNote}</p>
              </div>
            ) : null}
            {plan.transferNote ? (
              <div className="callout callout--transfer mt-3">
                <span className="callout-label">What transfers</span>
                <p>{plan.transferNote}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        <p className="meta mt-4">Build {formatEstimate(summary.build)}, Explore {formatEstimate(summary.explore)}</p>

        {total === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-line px-3 py-3">
            <p className="text-[0.875rem]">Nothing scheduled. Catch up, review your notes, or rest.</p>
            {plan && plan.tasks.length > 0 ? (
              <ul className="mt-2 space-y-1">
                {plan.tasks.map((task) => <li key={task} className="text-[0.875rem] leading-snug">{task}</li>)}
              </ul>
            ) : null}
          </div>
        ) : (
          <div className="mt-2 space-y-0.5">
            {summary.items.map((item) => (
              <CheckRow
                key={item.id}
                checked={item.done}
                onToggle={() => onToggle(item.id)}
                label={item.label}
                meta={`${modeLabel(item.context)}, ${formatEstimate(estimateOf(item))}`}
              />
            ))}
          </div>
        )}

        {summary.items.length > 0 ? (
          <p className="faint mt-3 border-t border-line pt-2 text-[0.75rem]">Lesson {slot}, estimated range, no timer</p>
        ) : null}
        <ResetLearningMenu weekId={week.id} day={slot} />
      </div>
    </details>
  )
}

function WeekStat({ label, value, meta }: { label: string; value: string; meta: string }) {
  return (
    <div>
      <p className="meta truncate">{label}</p>
      <p className="num mt-1 text-[1.1875rem] leading-none font-semibold">{value}</p>
      <p className="faint mt-1 text-[0.75rem]">{meta}</p>
    </div>
  )
}
