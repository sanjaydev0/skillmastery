import { useMemo } from 'react'
import { CalendarDays, ChevronRight } from 'lucide-react'
import type { Phase, Week } from '../../types/schema'
import { useActiveSubject, useActiveWeek, useAppStore } from '../../store/AppStore'
import { weekStatus } from '../../engine/gating'
import { formatTotal, summariseSubject, summariseWeek, sumItems } from '../../engine/estimates'
import { blueprintFor } from '../../data/curriculum/blueprint'
import { buildItems } from '../../engine/learning'
import { navigate } from '../../lib/router'
import { cn, percent } from '../../lib/utils'
import { Badge, Button, ProgressBar, WeekBadge } from '../../components/ui/primitives'

export function PlanView() {
  const subject = useActiveSubject()
  const active = useActiveWeek()
  const overrides = useAppStore((state) => state.overrides)
  const startWeekday = useAppStore((state) => state.journey.startWeekday)

  const orderedWeeks = useMemo(
    () => [...subject.weeks].sort((a, b) => a.weekNumber - b.weekNumber),
    [subject.weeks],
  )
  const course = useMemo(() => summariseSubject(subject), [subject])
  const summaries = useMemo(
    () => new Map(orderedWeeks.map((week) => [week.id, summariseWeek(week, startWeekday)])),
    [orderedWeeks, startWeekday],
  )
  const cleared = orderedWeeks.filter((week) => week.gate.passedAt).length

  return (
    <div>
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="h1">Course</h1>
          <p className="muted mt-2 max-w-[68ch] text-[0.875rem]">
            A linear route through practical work. Explore supports each week; Build tasks and the checkpoint master it.
          </p>
          <p className="meta mt-2">
            {cleared} of {orderedWeeks.length} weeks mastered, {course.doneItems} of {course.items} Build tasks checked
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" icon={<CalendarDays size={15} />} onClick={() => navigate('#/today')}>Today</Button>
          {active ? (
            <Button variant="primary" icon={<ChevronRight size={15} />} onClick={() => navigate(`#/plan/${active.id}`)}>
              Continue Week {active.weekNumber}
            </Button>
          ) : null}
        </div>
      </header>

      <Syllabus subject={subject} />

      {orderedWeeks.length === 0 ? (
        <div className="card mt-5 p-6 text-center">
          <h2 className="h2">This track has no weeks yet</h2>
          <p className="muted mt-2 text-[0.875rem]">Use the advanced workshop to add a first week.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-7">
          {subject.phases.map((phase) => {
            const weeks = orderedWeeks.filter((week) => week.phaseId === phase.id)
            if (weeks.length === 0) return null
            return (
              <section key={phase.id} aria-labelledby={`phase-${phase.id}`}>
                <PhaseHeading phase={phase} weeks={weeks} />
                <div className="card mt-3 divide-y divide-line overflow-hidden">
                  {weeks.map((week) => (
                    <WeekPlanCard
                      key={week.id}
                      subjectId={subject.id}
                      week={week}
                      active={active?.id === week.id}
                      status={weekStatus(week, subject.weeks, overrides)}
                      summary={summaries.get(week.id)!}
                    />
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

function PhaseHeading({ phase, weeks }: { phase: Phase; weeks: Week[] }) {
  const cleared = weeks.filter((week) => week.gate.passedAt).length
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
      <div>
        <h2 id={`phase-${phase.id}`} className="h2">{phase.name.replace(/^Phase \d+ · /, '')}</h2>
        <p className="meta mt-1">{phase.subtitle}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="faint num text-[0.75rem]">{cleared}/{weeks.length} checkpoints</span>
        <ProgressBar value={weeks.length ? cleared / weeks.length : 0} className="w-20 !h-1.5" label={`${phase.name} checkpoints`} />
      </div>
    </div>
  )
}

function WeekPlanCard({
  subjectId,
  week,
  active,
  status,
  summary,
}: {
  subjectId: string
  week: Week
  active: boolean
  status: ReturnType<typeof weekStatus>
  summary: ReturnType<typeof summariseWeek>
}) {
  const practical = buildItems(week)
  const buildDone = sumItems(practical.filter((item) => item.done))
  const ratio = summary.build.max > 0 ? buildDone.max / summary.build.max : 0
  const doneTasks = practical.filter((item) => item.done).length
  const blueprint = blueprintFor(subjectId, week.weekNumber)

  return (
    <a
      href={`#/plan/${week.id}`}
      aria-label={`Open Week ${week.weekNumber}: ${week.title}`}
      aria-current={active ? 'page' : undefined}
      className={cn('group block px-3 py-4 transition-colors hover:bg-s2 sm:px-4', active && 'bg-accent-soft/45')}
    >
      <div className="flex items-start gap-3">
        <span className={cn('display num flex-none pt-0.5 text-[1.125rem] leading-none font-semibold', status === 'mastered' ? 'text-good' : status === 'locked' ? 'text-t3' : 'text-accent-strong')} aria-hidden>
          {String(week.weekNumber).padStart(2, '0')}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <WeekBadge status={status} />
            {active ? <Badge tone="accent">Current</Badge> : null}
            {week.capstone ? <Badge tone="warn">Capstone</Badge> : null}
            <span className="faint text-[0.75rem]">{doneTasks} of {practical.length} Build tasks</span>
          </div>
          <h3 className="mt-2 text-[1rem] leading-snug font-semibold">{week.title}</h3>
          <p className="faint mt-1 text-[0.75rem]">
            {status === 'mastered' ? `Checkpoint cleared, ${formatTotal(buildDone)} credited` : (blueprint?.project ?? week.bookFocus)}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <ProgressBar value={ratio} tone={week.gate.passedAt ? 'good' : 'accent'} className="max-w-[320px] flex-1 !h-1.5" label={`Week ${week.weekNumber} Build estimate done`} />
            <span className="faint num text-[0.75rem]">{formatTotal(buildDone)} of {formatTotal(summary.build)}, {percent(ratio)}%</span>
          </div>
        </div>
        <ChevronRight size={16} className="mt-1 flex-none text-t3" aria-hidden />
      </div>
    </a>
  )
}

function Syllabus({ subject }: { subject: ReturnType<typeof useActiveSubject> }) {
  const dayPlans = useAppStore((state) => state.dayPlans)
  const active = useActiveWeek()

  const stateOf = (week: Week): { label: string; tone: 'good' | 'info' | 'neutral' } => {
    const plans = dayPlans[week.id]
    if (plans?.length) {
      return plans[0]?.origin === 'authored' ? { label: 'Written', tone: 'good' } : { label: 'Generated', tone: 'info' }
    }
    return { label: 'Outline', tone: 'neutral' }
  }

  return (
    <details className="card mt-5 overflow-hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <div>
          <h2 className="h2">Course syllabus</h2>
          <p className="meta mt-1">Every week across Dart, Flutter and design</p>
        </div>
        <ChevronRight size={17} className="flex-none text-t3" aria-hidden />
      </summary>
      <div className="space-y-5 border-t border-line p-4">
        <p className="faint text-[0.75rem] leading-relaxed">
          A <span className="font-medium text-t2">Written</span> week has hand-authored day cards. A <span className="font-medium text-t2">Generated</span> week has a saved draft you reviewed. An <span className="font-medium text-t2">Outline</span> week has a brief and is still to write.
        </p>
        {subject.phases.map((phase) => {
          const weeks = subject.weeks.filter((week) => week.phaseId === phase.id).sort((a, b) => a.weekNumber - b.weekNumber)
          if (weeks.length === 0) return null
          return (
            <section key={phase.id} aria-label={`Syllabus: ${phase.name}`}>
              <h3 className="text-[0.875rem] font-semibold">{phase.name.replace(/^Phase \d+ · /, '')}</h3>
              <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
                {weeks.map((week) => {
                  const blueprint = blueprintFor(subject.id, week.weekNumber)
                  const state = stateOf(week)
                  const isCurrent = active?.id === week.id
                  return (
                    <li key={week.id} className={cn(isCurrent && 'bg-accent-soft/40')}>
                      <a href={`#/plan/${week.id}`} className="block px-3 py-3 transition-colors hover:bg-s2" aria-current={isCurrent ? 'page' : undefined} aria-label={`Open Week ${week.weekNumber}: ${week.title}`}>
                        <span className="flex items-baseline gap-2">
                          <span className="num flex-none text-[0.75rem] font-semibold text-t3">W{String(week.weekNumber).padStart(2, '0')}</span>
                          <span className="min-w-0 flex-1 text-[0.875rem] font-medium">{week.title}</span>
                          <Badge tone={state.tone} className="flex-none">{state.label}</Badge>
                        </span>
                        {blueprint ? (
                          <span className="mt-2 block space-y-1 pl-8">
                            <span className="faint block text-[0.75rem] leading-snug"><span className="font-medium text-t2">Dart</span> {blueprint.dart}</span>
                            <span className="faint block text-[0.75rem] leading-snug"><span className="font-medium text-t2">Flutter</span> {blueprint.flutter}</span>
                            <span className="faint block text-[0.75rem] leading-snug"><span className="font-medium text-t2">Design</span> {blueprint.design}</span>
                          </span>
                        ) : null}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </details>
  )
}
