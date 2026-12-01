import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, Hammer } from 'lucide-react'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { currentLearningPosition } from '../../engine/learning'
import { estimateOf, formatEstimate, sumItems } from '../../engine/estimates'
import { dayProofFor } from '../../engine/proofs'
import { navigate } from '../../lib/router'
import { Badge, Button, CheckRow } from '../../components/ui/primitives'
import { DayProofCard } from './DayProofCard'
import { WeekReviewCard } from './WeekReviewCard'
import { SessionComposer } from './SessionComposer'
import { paragraphs } from '../../content/style'

export function TodayView() {
  const subject = useActiveSubject()
  const overrides = useAppStore((state) => state.overrides)
  const dayPlans = useAppStore((state) => state.dayPlans)
  const toggleChecklist = useAppStore((state) => state.toggleChecklist)
  const toast = useUiStore((state) => state.toast)
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  const [now] = useState(() => Date.now())

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  const position = useMemo(
    () => currentLearningPosition(subject, overrides),
    [subject, overrides],
  )

  const dateLine = useMemo(
    () =>
      new Date(now).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    [now],
  )

  if (!position) {
    return (
      <div>
        <header>
          <h1 className="h1">The available route is complete</h1>
          <p className="muted mt-2 max-w-[62ch] text-[0.875rem]">
            Nothing practical is waiting. Keep older ideas current in Review, or read the record in Progress.
          </p>
          <p className="meta mt-2">{dateLine}</p>
        </header>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => navigate('#/practice')}>Open Review</Button>
          <Button variant="outline" onClick={() => navigate('#/progress')}>Open Progress</Button>
        </div>
      </div>
    )
  }

  const { week, day } = position
  const lessonDay = day ?? 1
  const plan = dayPlans[week.id]?.find((entry) => entry.day === lessonDay)
  const lessonItems = week.checklist.filter((item) => item.day === lessonDay)
  const lessonParagraphs = plan ? paragraphs(plan.summary) : []
  const lead = lessonParagraphs[0]
  const rest = lessonParagraphs.slice(1)
  const buildLeft = week.checklist.filter((item) => item.context === 'build' && !item.done).length

  const completeTask = (taskId: string) => {
    const task = week.checklist.find((item) => item.id === taskId)
    if (!task) return
    toggleChecklist(week.id, taskId)
    toast(
      task.done
        ? `Unchecked. ${formatEstimate(estimateOf(task))} removed from completed evidence.`
        : `Done. ${formatEstimate(estimateOf(task))} credited in ${task.context === 'build' ? 'Build' : 'Explore'} evidence.`,
      task.done ? 'info' : 'success',
      3200,
    )
  }

  return (
    <div>
      <SessionComposer online={online} />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="meta">{dateLine}</p>
        <div className="flex items-center gap-2">
          <span className="meta">
            {buildLeft === 0
              ? 'Practical work complete, checkpoint next'
              : `${buildLeft} Build ${buildLeft === 1 ? 'task' : 'tasks'} left this week`}
          </span>
          <Badge tone={week.gate.passedAt ? 'good' : 'info'}>
            {week.gate.passedAt ? 'Checkpoint cleared' : 'In progress'}
          </Badge>
        </div>
      </div>

      {day === null ? (
        <section className="card mt-5 p-4 sm:p-5" aria-label="Checkpoint ready">
          <h2 className="h2">Every Build task is checked</h2>
          <p className="muted mt-2 max-w-[68ch] text-[0.875rem]">
            Open the week and answer the four checkpoint questions when you can rebuild the work without notes.
          </p>
          <Button
            variant="primary"
            className="mt-4"
            icon={<ArrowRight size={15} />}
            onClick={() => navigate(`#/plan/${week.id}`)}
          >
            Open the checkpoint
          </Button>
        </section>
      ) : null}

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card p-4 sm:p-5" aria-labelledby="lesson-heading">
          <h2 id="lesson-heading" className="h2">
            {plan?.title ?? `Week ${week.weekNumber}, lesson ${lessonDay}`}
          </h2>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="meta">Lesson {lessonDay} of 7</p>
            <span className="faint num text-[0.75rem]">
              {lessonItems.length > 0 ? formatEstimate(sumItems(lessonItems)) : ''}
            </span>
          </div>

          {lead ? (
            <div className="callout callout--idea mt-4">
              <span className="callout-label">One idea</span>
              <p>{lead}</p>
            </div>
          ) : null}

          {rest.length > 0 ? (
            <details className="mt-4">
              <summary className="link inline-flex min-h-12 cursor-pointer sm:min-h-6 items-center text-[0.875rem]">Read the explanation</summary>
              <div className="lesson-copy mt-3 space-y-3">
                {rest.map((text) => <p key={text}>{text}</p>)}
              </div>
            </details>
          ) : null}

          {plan && plan.tasks.length > 0 ? (
            <div className="mt-5 border-t border-line pt-4">
              <h3 className="text-[0.875rem] font-semibold">Five-minute start</h3>
              <ol className="muted mt-2 list-decimal space-y-1.5 pl-5 text-[0.875rem] leading-relaxed">
                {plan.tasks.map((task) => <li key={task}>{task}</li>)}
              </ol>
            </div>
          ) : null}

          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-[0.875rem] font-semibold">This lesson&apos;s tasks</h3>
            {lessonItems.length === 0 ? (
              <p className="muted mt-2 text-[0.875rem]">No tasks on this lesson. Continue to the next one.</p>
            ) : (
              <div className="mt-2 space-y-0.5">
                {lessonItems.map((item) => (
                  <CheckRow
                    key={item.id}
                    checked={item.done}
                    onToggle={() => completeTask(item.id)}
                    label={item.label}
                    meta={`${item.context === 'build' ? 'Build' : 'Explore'}, ${formatEstimate(estimateOf(item))}`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="space-y-4">
          {lessonItems.length > 0 ? (
            <DayProofCard
              week={week}
              slot={lessonDay}
              items={lessonItems}
              proof={dayProofFor(subject, week.id, lessonDay)}
            />
          ) : null}

          <section className="card p-4 sm:p-5" aria-labelledby="next-links">
            <h2 id="next-links" className="h2">The rest of the programme</h2>
            <div className="mt-3 grid gap-1">
              <a className="link flex min-h-12 items-center sm:min-h-8 gap-2 text-[0.875rem]" href={`#/plan/${week.id}`}>
                <Hammer size={14} aria-hidden /> Week {week.weekNumber} lessons and checkpoint
              </a>
              <a className="link flex min-h-12 items-center sm:min-h-8 gap-2 text-[0.875rem]" href="#/practice">
                <BookOpen size={14} aria-hidden /> Review due ideas and cards
              </a>
              <a className="link flex min-h-12 items-center sm:min-h-8 gap-2 text-[0.875rem]" href="#/progress">
                <CheckCircle2 size={14} aria-hidden /> Progress and evidence
              </a>
            </div>
          </section>
        </div>
      </div>

      {week.checklist.filter((item) => item.context === 'build').every((item) => item.done) ? (
        <WeekReviewCard week={week} />
      ) : null}
    </div>
  )
}
