import { useMemo } from 'react'
import { ChevronRight, ChevronDown, Lock } from 'lucide-react'
import type { Phase, TrackStatus, Week } from '../../types/schema'
import { useActiveSubject, useActiveWeek, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { weekStatus } from '../../engine/gating'
import { formatTotal, summariseSubject, summariseWeek } from '../../engine/estimates'
import { blueprintFor } from '../../data/curriculum/blueprint'
import { navigate } from '../../lib/router'
import { Button } from '../../components/ui/primitives'
import { ListGroup, ListRow } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { WEEK_STATUS_TEXT } from './dayPlan'

/**
 * The course is one roadmap: a grouped list per stage, a row per week, and one
 * status word per row. The active week is the current step; a closed week says
 * so in words and carries a lock, never colour alone.
 */
export function PlanView() {
  const subject = useActiveSubject()
  const active = useActiveWeek()
  const overrides = useAppStore((state) => state.overrides)
  const startWeekday = useAppStore((state) => state.journey.startWeekday)
  const openTrackActions = useUiStore((state) => state.openTrackActions)
  const openLoops = useUiStore((state) => state.openLoops)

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
      <PageHeader
        title="Tracks"
        meta={`${cleared} of ${orderedWeeks.length} weeks mastered, ${course.doneItems} of ${course.items} Build tasks checked`}
        actions={
          active ? (
            <Button variant="primary" icon={<ChevronRight size={15} />} onClick={() => navigate(`#/plan/${active.id}`)}>
              Continue Week {active.weekNumber}
            </Button>
          ) : undefined
        }
      />
      <p className="muted max-w-[68ch] text-[0.875rem]">
        A linear route through practical work. Explore supports each week; Build tasks and the checkpoint master it.
      </p>

      <div className="mt-4">
        <ListGroup header="This track" label="This track">
          <ListRow
            title={subject.name}
            detail={`${STATUS_LABEL[subject.status]}, ${subject.loops.length} loops, ${subject.cards.length} recall cards`}
            trailing={
              <Button size="sm" variant="ghost" onClick={() => openTrackActions(subject.id)}>
                Manage
              </Button>
            }
          />
          <ListRow
            title="Practice loops"
            detail="Repeatable drills and their history"
            onClick={() => openLoops()}
            chevron
          />
          <ListRow
            title="Library"
            detail="Resources and books for this track"
            href="#/library"
            chevron
          />
        </ListGroup>
      </div>

      <Syllabus subject={subject} />

      {orderedWeeks.length === 0 ? (
        <div className="group group-pad mt-5 text-center">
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
                <ListGroup className="mt-3" label={`${weekStageName(phase)} weeks`}>
                  {weeks.map((week) => (
                    <ListRow
                      key={week.id}
                      href={`#/plan/${week.id}`}
                      title={`Week ${week.weekNumber} — ${week.title}`}
                      detail={`Build ${formatTotal(summaries.get(week.id)!.build)}, Explore ${formatTotal(summaries.get(week.id)!.explore)}`}
                      value={roadmapValue(weekStatus(week, subject.weeks, overrides))}
                      step={active?.id === week.id}
                      disabled={weekStatus(week, subject.weeks, overrides) === 'locked'}
                      chevron
                    />
                  ))}
                </ListGroup>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

const STATUS_LABEL: Record<TrackStatus, string> = {
  active: 'Active',
  backlog: 'Later',
  archived: 'Archived',
}

function weekStageName(phase: Phase): string {
  return phase.name.replace(/^Phase \d+ · /, '')
}

function roadmapValue(status: ReturnType<typeof weekStatus>) {
  const text = WEEK_STATUS_TEXT[status]
  if (status !== 'locked') return text
  return (
    <span className="inline-flex items-center gap-1">
      <Lock size={12} aria-hidden />
      {text}
    </span>
  )
}

function PhaseHeading({ phase, weeks }: { phase: Phase; weeks: Week[] }) {
  const cleared = weeks.filter((week) => week.gate.passedAt).length
  const name = weekStageName(phase)
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <div className="min-w-0">
        <h2 id={`phase-${phase.id}`} className="h2">
          {name}
        </h2>
        {phase.subtitle ? <p className="footnote faint mt-1">{phase.subtitle}</p> : null}
      </div>
      <span className="footnote faint num">
        {cleared} of {weeks.length} checkpoints
      </span>
    </div>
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
    <details className="group mt-5">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <div>
          <h2 className="h2">Syllabus</h2>
          <p className="meta mt-1">Every week across Dart, Flutter and design</p>
        </div>
        <ChevronDown size={18} className="flex-none text-t3" aria-hidden />
      </summary>
      <div className="space-y-5 border-t border-line p-4">
        <p className="footnote faint leading-relaxed">
          A <span className="font-medium text-t2">Written</span> week has hand-authored day cards. A{' '}
          <span className="font-medium text-t2">Generated</span> week has a saved draft you reviewed. An{' '}
          <span className="font-medium text-t2">Outline</span> week has a brief and is still to write.
        </p>
        {subject.phases.map((phase) => {
          const weeks = subject.weeks
            .filter((week) => week.phaseId === phase.id)
            .sort((a, b) => a.weekNumber - b.weekNumber)
          if (weeks.length === 0) return null
          return (
            <section key={phase.id} aria-label={`Syllabus: ${phase.name}`}>
              <h3 className="text-[0.875rem] font-semibold">{weekStageName(phase)}</h3>
              <ul className="mt-2 divide-y divide-line">
                {weeks.map((week) => {
                  const blueprint = blueprintFor(subject.id, week.weekNumber)
                  const state = stateOf(week)
                  const isCurrent = active?.id === week.id
                  return (
                    <li key={week.id} className={isCurrent ? 'bg-accent-soft/40' : undefined}>
                      <a
                        href={`#/plan/${week.id}`}
                        className="block px-2 py-3"
                        aria-current={isCurrent ? 'page' : undefined}
                        aria-label={`Open Week ${week.weekNumber}: ${week.title}`}
                      >
                        <span className="flex items-baseline gap-2">
                          <span className="num flex-none text-[0.75rem] font-semibold text-t3">
                            W{String(week.weekNumber).padStart(2, '0')}
                          </span>
                          <span className="min-w-0 flex-1 text-[0.875rem] font-medium">{week.title}</span>
                          <span className={`badge badge-${state.tone} flex-none`}>{state.label}</span>
                        </span>
                        {blueprint ? (
                          <span className="mt-2 block space-y-1 pl-8">
                            <span className="footnote faint block leading-snug">
                              <span className="font-medium text-t2">Dart</span> {blueprint.dart}
                            </span>
                            <span className="footnote faint block leading-snug">
                              <span className="font-medium text-t2">Flutter</span> {blueprint.flutter}
                            </span>
                            <span className="footnote faint block leading-snug">
                              <span className="font-medium text-t2">Design</span> {blueprint.design}
                            </span>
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
