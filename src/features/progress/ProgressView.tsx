import { useMemo } from 'react'
import {
  CheckCircle2,
  Circle,
  Download,
  FileText,
  NotebookPen,
  Target,
} from 'lucide-react'
import type { Week } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { weekStatus } from '../../engine/gating'
import { overallProof } from '../../engine/concepts'
import { doneExploreSessions } from '../../engine/sessions'
import { buildItems } from '../../engine/learning'
import { formatTotal, summariseSubject, summariseWeek, sumItems } from '../../engine/estimates'
import { dueCards } from '../../engine/srs'
import { milestonesFor } from '../../engine/milestones'
import { gameStatsFor } from '../../engine/gamification'
import { consistency } from '../../lib/courseClock'
import { formatShortDate } from '../../lib/dates'
import { percent } from '../../lib/utils'
import { navigate } from '../../lib/router'
import { exportBackupJson, exportObsidianMarkdown, exportRecordMarkdown } from '../../services/exports'
import { Badge, Button, ProgressBar } from '../../components/ui/primitives'
import { PageHeader } from '../../components/ui/PageHeader'
import { ListGroup, ListRow } from '../../components/ui/List'
import { WEEK_STATUS_TEXT } from '../plan/dayPlan'

/**
 * Progress is the record, not a scoreboard: one summary strip, the marks the
 * evidence already earned, a consistency ratio, and the exports you keep. No
 * streak, no timer, and nothing is stored that is not derived from a check or
 * a proof.
 */
export function ProgressView() {
  const subject = useActiveSubject()
  const overrides = useAppStore((state) => state.overrides)
  const journey = useAppStore((state) => state.journey)
  const dailyLog = useAppStore((state) => state.dailyLog)
  const toast = useUiStore((state) => state.toast)
  const startWeekday = journey.startWeekday
  const gameLayer = journey.gameLayer

  const course = useMemo(() => summariseSubject(subject), [subject])
  const proved = subject.concepts.filter(
    (concept) => concept.checks[concept.checks.length - 1]?.outcome === 'cold',
  ).length
  const cleared = subject.weeks.filter((week) => week.gate.passedAt).length
  const due = useMemo(() => dueCards(subject.cards).length, [subject.cards])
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
  const streakless = useMemo(
    () => consistency(journey, dailyLog, [subject]),
    [journey, dailyLog, subject],
  )

  const runObsidian = () => {
    const result = exportObsidianMarkdown()
    toast(
      `Obsidian export downloaded, ${result.concepts} concept${result.concepts === 1 ? '' : 's'}.`,
      'success',
      5200,
    )
  }

  const runRecord = () => {
    exportRecordMarkdown()
    toast('The record downloaded as skillmastery-record.md. It is readable, not a backup.', 'success', 5600)
  }

  const runBackup = () => {
    const result = exportBackupJson()
    toast(
      `Backup downloaded, ${result.subjects} track${result.subjects === 1 ? '' : 's'} included. Store it off-device.`,
      'success',
      6000,
    )
  }

  return (
    <div>
      <PageHeader
        title="Progress"
        meta="Evidence, not vibes"
        actions={
          <Button variant="soft" size="sm" icon={<Target size={14} />} onClick={() => navigate('#/plan')}>
            Open the course
          </Button>
        }
      />
      <p className="muted max-w-[68ch] text-[0.875rem]">
        Practical mastery leads. Explore history stays separate, and every estimate remains a range rather than a
        timer.
      </p>

      <section className="ledger mt-4" aria-label="Progress totals">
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

      <div className="group group-pad mt-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[0.875rem] font-medium">
            <span className="num">{formatTotal(course.done)}</span>
            <span className="faint"> of </span>
            <span className="num">{formatTotal(course.planned)}</span>
            <span className="faint"> Build estimate completed</span>
          </p>
          <span className="footnote faint num">{percent(estimateRatio)}%</span>
        </div>
        <ProgressBar value={estimateRatio} className="mt-2 !h-2" label="Course Build estimate completed" />
        <p className="footnote faint mt-2">
          {formatTotal(course.remaining)} of estimated Build work remains. Checking credits a range; no time is
          measured.
        </p>
      </div>

      <section className="mt-8" aria-labelledby="explore-history">
        <h2 id="explore-history" className="h2">
          Recent Explore
        </h2>
        <p className="meta mt-1">Separate from practical mastery</p>
        {exploreHistory.length === 0 ? (
          <div className="group group-pad mt-3">
            <p className="footnote faint">
              No completed Explore sessions yet. They never count as practical Build evidence.
            </p>
          </div>
        ) : (
          <ListGroup className="mt-3" label="Recent Explore">
            {exploreHistory.slice(0, 5).map((session) => (
              <ListRow
                key={session.id}
                title={session.note ?? `Lesson ${session.day}`}
                detail={`Week ${subject.weeks.find((week) => week.id === session.weekId)?.weekNumber ?? '?'}`}
                value={`${session.allowance} min planned`}
              />
            ))}
          </ListGroup>
        )}
      </section>

      {gameLayer ? (
        <section className="mt-8" aria-labelledby="marks-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="marks-heading" className="h2">
                Marks
              </h2>
              <p className="meta mt-1">Evidence you already earned</p>
            </div>
            <span className="footnote faint num">
              {earned} of {marks.length}
            </span>
          </div>
          <p className="footnote faint mt-1">
            A mark records work you finished. No mark counts days, so a pause never takes one away.
          </p>
          <ListGroup className="mt-3" label="Marks">
            {marks.map((mark) => (
              <ListRow
                key={mark.id}
                title={mark.title}
                detail={
                  mark.earned
                    ? mark.earnedAt
                      ? `Earned ${formatShortDate(mark.earnedAt)}`
                      : 'Earned'
                    : mark.progress && mark.progress.total > 1
                      ? `${mark.detail} ${mark.progress.done} of ${mark.progress.total}.`
                      : mark.detail
                }
                trailing={
                  mark.earned ? (
                    <CheckCircle2 size={16} className="flex-none text-good" aria-hidden />
                  ) : (
                    <Circle size={16} className="flex-none text-t3" aria-hidden />
                  )
                }
              />
            ))}
          </ListGroup>
        </section>
      ) : null}

      <section className="mt-8" aria-labelledby="consistency-heading">
        <h2 id="consistency-heading" className="h2">
          Consistency
        </h2>
        <p className="meta mt-1">A ratio of days with evidence, never a streak</p>
        <ListGroup className="mt-3" label="Consistency">
          <ListRow
            title={`${streakless.kept} of ${streakless.elapsed} days recorded`}
            detail="A checked task or a logged habit counts. A missed day lowers the ratio; nothing resets to zero."
            value={`${percent(streakless.ratio)}%`}
          />
        </ListGroup>
      </section>

      {gameLayer && (gameStats.xp > 0 || gameStats.quests.length > 0) ? (
        <section className="mt-8" aria-labelledby="game-stats-heading">
          <div className="group group-pad">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="meta">Your journey</p>
                <h2 id="game-stats-heading" className="h2 mt-0.5">
                  Level {gameStats.level}: {gameStats.title}
                </h2>
              </div>
              <span className="num text-[1.75rem] leading-none font-semibold">{gameStats.xp} XP</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-[0.875rem]">
              <span className="faint">
                {gameStats.nextLevelAt !== null
                  ? `${gameStats.xp} / ${gameStats.nextLevelAt} XP`
                  : 'Max level reached'}
              </span>
              <span className="faint num">{percent(gameStats.levelProgress)}%</span>
            </div>
            <ProgressBar value={gameStats.levelProgress} className="mt-2 !h-2" label="Progress to next level" />
          </div>

          {gameStats.quests.length > 0 ? (
            <div className="mt-6">
              <h3 className="h3">Active quests</h3>
              <p className="footnote faint mt-1">
                A quest marks XP already inside your total. Clearing it pays nothing twice.
              </p>
              <ListGroup className="mt-3" label="Active quests">
                {gameStats.quests.map((quest) => (
                  <ListRow
                    key={quest.id}
                    title={quest.title}
                    detail={`${quest.window === 'today' ? 'Today' : 'This week'}, ${quest.detail}`}
                    value={`Worth ${quest.xp} XP`}
                    trailing={
                      quest.earned ? (
                        <Badge tone="good">Complete</Badge>
                      ) : quest.progress.total > 0 ? (
                        <span className="footnote faint num">
                          {quest.progress.done}/{quest.progress.total}
                        </span>
                      ) : undefined
                    }
                  />
                ))}
              </ListGroup>
            </div>
          ) : null}

          {gameStats.boss ? (
            <div className="mt-6">
              <h3 className="h3">Boss fight</h3>
              <ListGroup className="mt-3" label="Boss fight">
                <ListRow
                  title={gameStats.boss.title}
                  detail={gameStats.boss.detail}
                  value={`Worth ${gameStats.boss.xp} XP`}
                  trailing={gameStats.boss.defeated ? <Badge tone="good">Defeated</Badge> : undefined}
                />
              </ListGroup>
              {!gameStats.boss.defeated ? (
                <div className="group group-pad mt-2">
                  <div className="flex items-center justify-between text-[0.875rem]">
                    <span className="faint">Progress</span>
                    <span className="faint num">
                      {gameStats.boss.progress.done}/{gameStats.boss.progress.total}
                    </span>
                  </div>
                  <ProgressBar
                    value={gameStats.boss.progress.done / gameStats.boss.progress.total}
                    className="mt-2 !h-1.5"
                    label="Boss progress"
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="mt-8" aria-labelledby="phase-progress-heading">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="phase-progress-heading" className="h2">
              Phase and week progress
            </h2>
            <p className="meta mt-1">The whole route</p>
          </div>
          <span className="footnote faint">
            {due} card{due === 1 ? '' : 's'} due now
          </span>
        </div>

        <div className="mt-4 space-y-6">
          {subject.phases.map((phase) => {
            const weeks = orderedWeeks.filter((week) => week.phaseId === phase.id)
            if (weeks.length === 0) return null
            const phaseDone = weeks.reduce((sum, week) => sum + doneCount(week), 0)
            const phaseTotal = weeks.reduce((sum, week) => sum + buildItems(week).length, 0)
            const phaseCleared = weeks.filter((week) => week.gate.passedAt).length
            const name = phase.name.replace(/^Phase \d+ · /, '')
            return (
              <ListGroup
                key={phase.id}
                header={`${name}: ${phaseDone} of ${phaseTotal} tasks, ${phaseCleared} of ${weeks.length} checkpoints`}
                label={`${name} weeks`}
              >
                {weeks.map((week) => {
                  const summary = summaries.get(week.id)!
                  const practical = buildItems(week)
                  const buildDone = practical.filter((item) => item.done)
                  const buildDoneEstimate = sumItems(buildDone)
                  const status = weekStatus(week, subject.weeks, overrides)
                  return (
                    <ListRow
                      key={week.id}
                      href={`#/plan/${week.id}`}
                      title={`Week ${week.weekNumber}: ${week.title}`}
                      detail={`${buildDone.length} of ${practical.length} tasks, ${formatTotal(buildDoneEstimate)} of ${formatTotal(summary.build)}`}
                      value={WEEK_STATUS_TEXT[status]}
                      chevron
                    />
                  )
                })}
              </ListGroup>
            )
          })}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="exports-heading">
        <h2 id="exports-heading" className="h2">
          Exports
        </h2>
        <p className="meta mt-1">Files you keep; nothing leaves this device on its own</p>
        <ListGroup className="mt-3" label="Exports">
          <ListRow
            title="Obsidian notes"
            detail="Concepts, definitions, proof history and notes as Markdown"
            icon={<FileText size={16} aria-hidden />}
            value="Markdown"
            onClick={runObsidian}
            chevron
          />
          <ListRow
            title="The record"
            detail="Weeks, proofs and checkpoint attempts as one readable Markdown file"
            icon={<NotebookPen size={16} aria-hidden />}
            value="Markdown"
            onClick={runRecord}
            chevron
          />
          <ListRow
            title="JSON backup"
            detail="Every track, check, note and day card, ready to import on another device"
            icon={<Download size={16} aria-hidden />}
            value="JSON"
            onClick={runBackup}
            chevron
          />
        </ListGroup>
      </section>

      <p className="footnote faint mt-6">
        Totals are local to this device. Export a JSON backup before clearing browser data.{' '}
        <a href="#/help" className="link">
          How totals work
        </a>
      </p>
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
      <p className="footnote faint mt-1">{meta}</p>
    </div>
  )
}
