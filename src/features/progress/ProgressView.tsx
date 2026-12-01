import { useMemo } from 'react'
import {
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Circle,
  Crown,
  Swords,
  Target,
  Trophy,
} from 'lucide-react'
import type { Week } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { weekStatus } from '../../engine/gating'
import { overallProof } from '../../engine/concepts'
import { doneExploreSessions } from '../../engine/sessions'
import { buildItems } from '../../engine/learning'
import { formatTotal, summariseSubject, summariseWeek, sumItems } from '../../engine/estimates'
import { dueCards } from '../../engine/srs'
import { milestonesFor } from '../../engine/milestones'
import { gameStatsFor } from '../../engine/gamification'
import { formatShortDate } from '../../lib/dates'
import { percent } from '../../lib/utils'
import { navigate } from '../../lib/router'
import { Badge, Button, ProgressBar, WeekBadge } from '../../components/ui/primitives'

export function ProgressView() {
  const subject = useActiveSubject()
  const overrides = useAppStore((state) => state.overrides)
  const journey = useAppStore((state) => state.journey)
  const startWeekday = journey.startWeekday
  const gameLayer = journey.gameLayer

  const course = useMemo(() => summariseSubject(subject), [subject])
  const proved = subject.concepts.filter(
    (concept) => concept.checks[concept.checks.length - 1]?.outcome === 'cold',
  ).length
  const cleared = subject.weeks.filter((week) => week.gate.passedAt).length
  const due = useMemo(() => dueCards(subject.cards).length, [subject.cards])
  const taskRatio = course.items > 0 ? course.doneItems / course.items : 0
  const estimateRatio = course.planned.max > 0 ? course.done.max / course.planned.max : 0
  const orderedWeeks = useMemo(
    () => [...subject.weeks].sort((a, b) => a.weekNumber - b.weekNumber),
    [subject.weeks],
  )
  const summaries = useMemo(
    () => new Map(orderedWeeks.map((week) => [week.id, summariseWeek(week, startWeekday)])),
    [orderedWeeks, startWeekday],
  )
  const marks = useMemo(() => milestonesFor(subject), [subject])
  const earned = marks.filter((mark) => mark.earned).length
  const gameStats = useMemo(() => gameStatsFor(subject, journey), [subject, journey])
  const exploreHistory = doneExploreSessions(subject)

  return (
    <div>
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="h1">Progress</h1>
          <p className="muted mt-2 max-w-[68ch] text-[0.875rem]">
            Practical mastery leads. Explore history stays separate, and every estimate remains a range rather than a timer.
          </p>
          <p className="meta mt-1">Evidence, not vibes</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={<BrainCircuit size={14} />} onClick={() => navigate('#/practice')}>
            {due > 0 ? `Review ${due} due` : 'Practice'}
          </Button>
          <Button variant="primary" size="sm" icon={<Target size={14} />} onClick={() => navigate('#/plan')}>
            Open the course
          </Button>
        </div>
      </header>

      <section className="card mt-5 p-4 sm:p-5" aria-labelledby="course-progress-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="course-progress-heading" className="h2">
              {course.doneItems} of {course.items} Build tasks checked
            </h2>
            <p className="muted mt-1 text-[0.875rem]">
              {cleared} of {orderedWeeks.length} weeks mastered in {subject.shortName}
            </p>
          </div>
          <span className="num text-[1.75rem] leading-none font-semibold text-accent-strong">{percent(taskRatio)}%</span>
        </div>
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[0.875rem] font-medium">
            <span className="num">{formatTotal(course.done)}</span>
            <span className="faint"> of </span>
            <span className="num">{formatTotal(course.planned)}</span>
            <span className="faint"> Build estimate completed</span>
          </p>
          <span className="faint num text-[0.75rem]">{percent(estimateRatio)}%</span>
        </div>
        <ProgressBar value={estimateRatio} className="mt-2 !h-2" label="Course Build estimate completed" />
        <p className="faint mt-2 text-[0.75rem]">
          {formatTotal(course.remaining)} of estimated Build work remains. Checking credits a range; no time is measured.
        </p>
      </section>

      <section className="ledger mt-3" aria-label="Progress totals">
        <ProgressStat label="Build tasks" value={`${course.doneItems} of ${course.items}`} meta="Practical evidence" />
        <ProgressStat label="Mastered weeks" value={`${cleared} of ${orderedWeeks.length}`} meta="Build plus checkpoint" />
        <ProgressStat
          label="Concepts"
          value={`${proved} of ${subject.concepts.length}`}
          meta={`${percent(overallProof(subject.concepts))}% proved without notes`}
        />
        <ProgressStat
          label="Explore"
          value={String(exploreHistory.length)}
          meta={`${formatTotal(course.exploreDone)} of ${formatTotal(course.explorePlanned)} optional`}
        />
      </section>

      <section className="card mt-3 p-3.5" aria-labelledby="explore-history">
        <h2 id="explore-history" className="h2">Recent Explore</h2>
        <p className="meta mt-1">Separate from practical mastery</p>
        {exploreHistory.length === 0 ? (
          <p className="muted mt-1 text-[0.75rem]">
            No completed Explore sessions yet. They never count as practical Build evidence.
          </p>
        ) : (
          <ul className="mt-2 space-y-1">
            {exploreHistory.slice(0, 5).map((session) => (
              <li key={session.id} className="flex items-center justify-between gap-2 text-[0.75rem]">
                <span>
                  {session.note ?? `Lesson ${session.day}`}, Week{' '}
                  {subject.weeks.find((week) => week.id === session.weekId)?.weekNumber ?? '?'}
                </span>
                <span className="faint text-[0.75rem]">{session.allowance} min planned</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {gameLayer && (gameStats.xp > 0 || gameStats.quests.length > 0) && (
        <section className="card mt-4 p-4" aria-labelledby="game-stats-heading">
          <div className="flex items-start justify-between">
            <div>
              <p className="meta">Your journey</p>
              <h2 id="game-stats-heading" className="h2 mt-0.5">
                Level {gameStats.level}: {gameStats.title}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Trophy size={20} className="text-accent" />
              <span className="text-2xl font-bold num">{gameStats.xp}</span>
              <span className="faint text-sm">XP</span>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="faint">
                {gameStats.nextLevelAt !== null
                  ? `${gameStats.xp} / ${gameStats.nextLevelAt} XP`
                  : 'Max level reached'}
              </span>
              <span className="faint num">{percent(gameStats.levelProgress)}%</span>
            </div>
            <ProgressBar
              value={gameStats.levelProgress}
              className="mt-2 !h-2"
              label="Progress to next level"
            />
          </div>

          {gameStats.quests.length > 0 && (
            <div className="mt-5">
              <div className="flex items-center gap-2 mb-2">
                <Swords size={16} className="text-accent" />
                <p className="text-sm font-semibold">Active quests</p>
              </div>
              <p className="faint mb-2 text-[0.75rem]">
                A quest marks XP already inside your total. Clearing it pays nothing twice.
              </p>
              <div className="space-y-2">
                {gameStats.quests.map((quest) => (
                  <div
                    key={quest.id}
                    className={`rounded-lg border p-3 ${
                      quest.earned ? 'border-good/30 bg-good-soft' : 'border-line bg-s1'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[0.75rem] font-medium text-t3">
                            {quest.window === 'today' ? 'Today' : 'This week'}
                          </span>
                          {quest.earned && (
                            <Badge tone="good">
                              Complete
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-medium">{quest.title}</p>
                        <p className="mt-0.5 text-xs text-t3">{quest.detail}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="num text-sm font-semibold">Worth {quest.xp} XP</span>
                        {quest.progress.total > 0 && (
                          <span className="text-xs text-t3">
                            {quest.progress.done}/{quest.progress.total}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {gameStats.boss && (
            <div className="mt-5">
              <div className="flex items-center gap-2 mb-2">
                <Crown size={16} className="text-accent" />
                <p className="text-sm font-semibold">Boss fight</p>
              </div>
              <div
                className={`rounded-lg border p-3 ${
                  gameStats.boss.defeated
                    ? 'border-good/30 bg-good-soft'
                    : 'border-accent/30 bg-accent-soft'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{gameStats.boss.title}</p>
                    <p className="mt-0.5 text-xs text-t3">{gameStats.boss.detail}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="num text-sm font-semibold">Worth {gameStats.boss.xp} XP</span>
                    {gameStats.boss.defeated && (
                      <Badge tone="good">
                        Defeated
                      </Badge>
                    )}
                  </div>
                </div>
                {!gameStats.boss.defeated && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="faint">Progress</span>
                      <span className="faint num">
                        {gameStats.boss.progress.done}/{gameStats.boss.progress.total}
                      </span>
                    </div>
                    <ProgressBar
                      value={gameStats.boss.progress.done / gameStats.boss.progress.total}
                      className="!h-1.5"
                      label="Boss progress"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {gameLayer ? (
        <section className="card mt-4 p-3.5" aria-labelledby="marks-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="meta">Evidence you already earned</p>
              <h2 id="marks-heading" className="h2 mt-0.5">
                Marks
              </h2>
              <p className="faint mt-0.5 text-[0.75rem]">
                A mark records work you finished. No mark counts days, so a pause never takes one away.
              </p>
            </div>
            <span className="faint num text-[0.75rem]">
              {earned} of {marks.length}
            </span>
          </div>
          <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
            {marks.map((mark) => (
              <li
                key={mark.id}
                className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 ${
                  mark.earned ? 'border-good/30 bg-good-soft' : 'border-line bg-s1'
                }`}
              >
                {mark.earned ? (
                  <CheckCircle2 size={14} className="mt-0.5 flex-none text-good" aria-hidden />
                ) : (
                  <Circle size={14} className="mt-0.5 flex-none text-t3" aria-hidden />
                )}
                <span className="min-w-0">
                  <span className="block text-[0.75rem] font-medium">{mark.title}</span>
                  <span className="faint block text-[0.75rem] leading-snug">
                    {mark.earned
                      ? mark.earnedAt
                        ? `Earned ${formatShortDate(mark.earnedAt)}`
                        : 'Earned'
                      : mark.progress && mark.progress.total > 1
                        ? `${mark.detail} ${mark.progress.done} of ${mark.progress.total}.`
                        : mark.detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-4" aria-labelledby="phase-progress-heading">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-2">
          <div>
            <h2 id="phase-progress-heading" className="h2">Phase and week progress</h2>
            <p className="meta mt-1">The whole route</p>
          </div>
          <span className="faint text-[0.75rem]">{due} card{due === 1 ? '' : 's'} due now</span>
        </div>

        <div className="mt-2.5 space-y-4">
          {subject.phases.map((phase) => {
            const weeks = orderedWeeks.filter((week) => week.phaseId === phase.id)
            if (weeks.length === 0) return null
            const phaseDone = weeks.reduce((sum, week) => sum + doneCount(week), 0)
            const phaseTotal = weeks.reduce((sum, week) => sum + buildItems(week).length, 0)
            const phaseCleared = weeks.filter((week) => week.gate.passedAt).length
            return (
              <section key={phase.id} aria-label={phase.name}>
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div>
                    <p className="text-[0.75rem] font-semibold">{phase.name.replace(/^Phase \d+ · /, '')}</p>
                    <p className="faint text-[0.75rem]">{phase.subtitle}</p>
                  </div>
                  <span className="faint num text-[0.75rem]">
                    {phaseDone} of {phaseTotal} tasks, {phaseCleared} of {weeks.length} checkpoints
                  </span>
                </div>
                <div className="card mt-1.5 divide-y divide-line overflow-hidden">
                  {weeks.map((week) => {
                    const summary = summaries.get(week.id)!
                    const practical = buildItems(week)
                    const buildDone = practical.filter((item) => item.done)
                    const buildDoneEstimate = sumItems(buildDone)
                    const weekRatio = summary.build.max > 0 ? buildDoneEstimate.max / summary.build.max : 0
                    const status = weekStatus(week, subject.weeks, overrides)
                    const tasksDone = buildDone.length
                    return (
                      <a
                        key={week.id}
                        href={`#/plan/${week.id}`}
                        className="group flex items-center gap-2.5 px-3 py-2.5 transition hover:bg-s2"
                        aria-label={`Open Week ${week.weekNumber}: ${week.title}`}
                      >
                        <span className="num w-8 flex-none text-[0.75rem] font-semibold text-t3">
                          W{String(week.weekNumber).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-[0.875rem] font-medium">{week.title}</span>
                            {status === 'locked' ? <Badge tone="neutral">Locked</Badge> : null}
                          </span>
                          <span className="mt-1 flex items-center gap-2">
                            <ProgressBar
                              value={weekRatio}
                              tone={week.gate.passedAt ? 'good' : 'accent'}
                              className="max-w-[260px] flex-1 !h-1"
                              label={`Week ${week.weekNumber} estimate`}
                            />
                            <span className="faint num text-[0.75rem]">
                              {tasksDone} of {practical.length}, {formatTotal(buildDoneEstimate)} of{' '}
                              {formatTotal(summary.build)}
                            </span>
                          </span>
                        </span>
                        <span className="hidden flex-none sm:block">
                          <WeekBadge status={status} />
                        </span>
                        <ChevronRight
                          size={13}
                          className="flex-none text-t3 transition group-hover:translate-x-0.5 group-hover:text-accent"
                          aria-hidden
                        />
                      </a>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      </section>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-s1 px-3.5 py-2.5">
        <p className="faint text-[0.75rem]">
          Totals are local to this device. Export a JSON backup in Settings before clearing browser data.
        </p>
        <a href="#/help" className="link inline-flex items-center gap-1 text-[0.75rem]">
          How totals work
        </a>
      </div>
    </div>
  )
}

function doneCount(week: Week): number {
  return buildItems(week).filter((item) => item.done).length
}

function ProgressStat({ label, value, meta }: { label: string; value: string; meta: string }) {
  return (
    <div>
      <p className="meta truncate">{label}</p>
      <p className="num mt-1 text-[1.1875rem] leading-none font-semibold">{value}</p>
      <p className="faint mt-1 text-[0.75rem]">{meta}</p>
    </div>
  )
}
