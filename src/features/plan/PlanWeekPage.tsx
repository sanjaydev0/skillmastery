import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Hammer,
  Sparkles,
} from 'lucide-react'
import type { DayPlan, DaySlot, Week } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { weekStatus } from '../../engine/gating'
import { buildItems, canPassCheckpoint, currentLearningPosition } from '../../engine/learning'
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
import { paragraphs } from '../../content/style'
import { navigate } from '../../lib/router'
import { Alert, Badge, Button, CheckRow, ConceptBadgePill } from '../../components/ui/primitives'
import { ListGroup, ListRow } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { ActionBar, Disclosure } from '../../components/ui/Controls'
import { WeekSheet } from '../curriculum/WeekSheet'
import { WeekReviewCard } from '../today/WeekReviewCard'
import { GenerateWeekPanel } from './GenerateWeekPanel'
import { PrerequisiteSummary } from './PrerequisiteSummary'
import { ResetLearningMenu } from './ResetLearningMenu'
import { DAY_SLOTS, WEEK_STATUS_TEXT, dayName, modeLabel } from './dayPlan'

/**
 * One week: the idea it teaches, the evidence it expects, its totals, and the
 * seven day cards in order. The checkpoint action stays in one sticky bar at
 * the bottom of the flow, never fixed over the reading column.
 */
export function PlanWeekPage({ weekId }: { weekId: string }) {
  const subject = useActiveSubject()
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
  const phaseName = phase?.name.replace(/^Phase \d+ · /, '') ?? 'Phase'
  const concepts = conceptsForWeek(subject.concepts, week.weekNumber)
  const position = currentLearningPosition(subject, overrides)
  const isCurrentWeek = position?.week.id === week.id
  const doneTasks = week.checklist.filter((item) => item.done).length
  const buildLeft = buildItems(week).filter((item) => !item.done).length
  const blueprint = blueprintFor(subject.id, week.weekNumber)
  const coldDays = subject.dayProofs.filter(
    (proof) => proof.weekId === week.id && proof.outcome === 'cold',
  ).length

  const action = week.gate.passedAt
    ? {
        label: 'Review the checkpoint',
        variant: 'soft' as const,
        note: `Cleared ${formatShortDate(week.gate.passedAt)}, ${coldDays} of 7 days proved cold`,
        run: () => setAdvancedOpen(true),
      }
    : canPassCheckpoint(week)
      ? {
          label: 'Open the checkpoint',
          variant: 'primary' as const,
          note: `Every Build task is checked, ${coldDays} of 7 days proved cold`,
          run: () => setAdvancedOpen(true),
        }
      : {
          label: isCurrentWeek ? 'Continue in Today' : 'Go to Today',
          variant: 'primary' as const,
          note: `${buildLeft} Build ${buildLeft === 1 ? 'task' : 'tasks'} left in this week`,
          run: () => navigate('#/today'),
        }

  return (
    <div>
      <a href="#/tracks" className="link inline-flex items-center gap-1 text-[0.8125rem]" aria-label="Back to all weeks">
        <ArrowLeft size={12} aria-hidden /> All weeks
      </a>

      <PageHeader
        title={`Week ${week.weekNumber}: ${week.title}`}
        meta={`${phaseName}, ${WEEK_STATUS_TEXT[status]}`}
        actions={
          <Button variant="outline" size="sm" icon={<Sparkles size={14} />} onClick={() => setAdvancedOpen(true)}>
            Advanced workshop
          </Button>
        }
      />

      <div className="space-y-6">
        <section className="group group-pad" aria-labelledby="one-idea-heading">
          <h2 id="one-idea-heading" className="h2">
            The one idea
          </h2>
          <p className="lesson-copy mt-2" data-measure="reading">
            {week.anchor}
          </p>
          <ResetLearningMenu weekId={week.id} />
        </section>

        {blueprint ? (
          <section className="group group-pad" aria-label="Week purpose and git habit">
            <div className="flex items-start gap-3">
              <Hammer size={17} className="mt-0.5 flex-none text-accent-strong" aria-hidden />
              <div className="min-w-0">
                <h2 className="h2">You build</h2>
                <p className="mt-1 text-[0.875rem] leading-relaxed font-medium">{blueprint.project}</p>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-3 border-t border-line pt-4">
              <GitBranch size={17} className="mt-0.5 flex-none text-accent-strong" aria-hidden />
              <div className="min-w-0">
                <h2 className="h2">Git habit</h2>
                <p className="mt-1 text-[0.875rem] leading-relaxed font-medium">{blueprint.git}</p>
              </div>
            </div>
          </section>
        ) : null}

        <PrerequisiteSummary week={week} />

        {blueprint ? (
          <section className="group group-pad" aria-labelledby="threads-heading">
            <h2 id="threads-heading" className="h2">
              Dart, Flutter and design
            </h2>
            <p className="meta mt-1">Three threads, one week</p>
            <dl className="mt-3 space-y-2">
              <div className="flex gap-2">
                <dt className="footnote w-14 flex-none font-medium text-t3">Dart</dt>
                <dd className="footnote min-w-0 leading-snug">{blueprint.dart}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="footnote w-14 flex-none font-medium text-t3">Flutter</dt>
                <dd className="footnote min-w-0 leading-snug">{blueprint.flutter}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="footnote w-14 flex-none font-medium text-t3">Design</dt>
                <dd className="footnote min-w-0 leading-snug">{blueprint.design}</dd>
              </div>
            </dl>
            {blueprint.termsIntroduced.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                <span className="footnote faint mr-1">New terms</span>
                {blueprint.termsIntroduced.map((term) => (
                  <Badge key={term} tone="neutral">
                    {term}
                  </Badge>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        <div className="group">
          <section className="mini-ledger week-totals" aria-label="Week totals">
            <WeekStat label="Build" value={formatTotal(summary.build)} meta="Practical range" />
            <WeekStat label="Explore" value={formatTotal(summary.explore)} meta="Optional range" />
            <WeekStat
              label="Done"
              value={formatTotal(summary.done)}
              meta={`${doneTasks} of ${week.checklist.length} tasks`}
            />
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
        </div>

        {week.outcomes.length > 0 ? (
          <section className="group group-pad" aria-labelledby="outcomes-heading">
            <h2 id="outcomes-heading" className="h2">
              You can do these without notes
            </h2>
            <p className="meta mt-1">By the end of this week</p>
            <ul className="mt-3 space-y-2">
              {week.outcomes.map((outcome) => (
                <li key={outcome} className="flex items-start gap-2 text-[0.875rem] leading-relaxed">
                  <CheckCircle2 size={14} className="mt-0.5 flex-none text-good" aria-hidden />
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="days-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="days-heading" className="h2">
                Seven lessons
              </h2>
              <p className="meta mt-1">Lesson slots 1 to 7</p>
            </div>
            <span className="footnote faint">Self-paced, no calendar deadline</span>
          </div>

          <GenerateWeekPanel subject={subject} week={week} hasCards={(dayPlans[week.id]?.length ?? 0) > 0} />

          <div className="mt-4 space-y-3">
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

        <Disclosure title="Go deeper">
          <div className="space-y-5">
            <section>
              <p className="headline">The checkpoint</p>
              <p className="muted mt-1 text-[0.875rem] leading-relaxed">{week.gate.notes}</p>
              {week.gate.attempts.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {week.gate.attempts.map((attempt) => (
                    <li
                      key={attempt.at}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-item)] bg-s2 px-2.5 py-1.5 text-[0.8125rem]"
                    >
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
              <p className="headline">Reading this week</p>
              <p className="muted mt-1 text-[0.875rem]">{week.bookFocus}</p>
            </section>

            {concepts.length > 0 ? (
              <section>
                <p className="headline">Concepts behind the tasks</p>
                <ListGroup className="mt-2" label="Concepts behind the tasks">
                  {concepts.map((concept) => (
                    <ListRow
                      key={concept.id}
                      title={concept.term}
                      value={`${concept.checks.length} proof${concept.checks.length === 1 ? '' : 's'}`}
                      trailing={<ConceptBadgePill status={conceptBadge(concept)} />}
                      onClick={() => navigate(`#/concept/${concept.id}`)}
                      chevron
                    />
                  ))}
                </ListGroup>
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

            <section className="flex flex-wrap items-start justify-between gap-3 border-t border-line pt-4">
              <div className="min-w-0">
                <p className="text-[0.875rem] font-semibold">Need the full workshop?</p>
                <p className="footnote faint mt-0.5 max-w-md">
                  Score the checkpoint, edit tasks and manage the concept graph. Changes are local and undoable.
                </p>
              </div>
              <Button variant="soft" size="sm" onClick={() => setAdvancedOpen(true)}>
                Open workshop
                <ExternalLink size={12} aria-hidden />
              </Button>
            </section>
          </div>
        </Disclosure>
      </div>

      <ActionBar>
        <div className="min-w-0 flex-1">
          <p className="headline truncate">Checkpoint</p>
          <p className="footnote faint truncate">{action.note}</p>
        </div>
        <Button variant={action.variant} className="flex-none" onClick={action.run}>
          {action.label}
        </Button>
      </ActionBar>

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
  const parts = plan ? paragraphs(plan.summary) : []
  const lead = parts[0]
  const rest = parts.slice(1)

  return (
    <details
      id={`day-${slot}`}
      open={isToday}
      className="group"
      aria-label={`Lesson ${slot}, ${dayName(summary.weekday)}`}
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[1rem] font-semibold">
              Lesson {slot}, {dayName(summary.weekday)}
              {plan ? `: ${plan.title}` : ''}
            </h3>
            {isToday ? <Badge tone="accent">Current</Badge> : null}
          </div>
          <p className="footnote faint mt-1">
            {dayName(summary.weekday)}, {total === 0 ? 'buffer day' : `${done} of ${total} done`},{' '}
            {formatTotal(summary.planned)}
          </p>
        </div>
        <span className="flex-none text-right">
          <span className="num block text-[0.875rem] font-semibold">{formatTotal(summary.done)}</span>
          <span className="footnote faint block">credited</span>
        </span>
      </summary>

      <div className="border-t border-line p-4">
        {plan ? (
          <div>
            {lead ? (
              <div className="callout callout--idea">
                <span className="callout-label">One idea</span>
                <p>{lead}</p>
              </div>
            ) : null}
            {rest.length > 0 ? (
              <details className="mt-3">
                <summary className="link inline-flex min-h-12 cursor-pointer items-center text-[0.875rem] sm:min-h-6">
                  Read the explanation
                </summary>
                <div className="lesson-copy mt-2 space-y-3">
                  {rest.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                </div>
              </details>
            ) : null}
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

        <p className="meta mt-4">
          Build {formatEstimate(summary.build)}, Explore {formatEstimate(summary.explore)}
        </p>

        {total === 0 ? (
          <div className="mt-3 rounded-[var(--radius-item)] bg-s2 px-3 py-3">
            <p className="text-[0.875rem]">Nothing scheduled. Catch up, review your notes, or rest.</p>
            {plan && plan.tasks.length > 0 ? (
              <ul className="mt-2 space-y-1">
                {plan.tasks.map((task) => (
                  <li key={task} className="text-[0.875rem] leading-snug">
                    {task}
                  </li>
                ))}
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
          <p className="footnote faint mt-3 border-t border-line pt-2">
            Lesson {slot}, estimated range, no timer
          </p>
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
      <p className="footnote faint mt-1">{meta}</p>
    </div>
  )
}
