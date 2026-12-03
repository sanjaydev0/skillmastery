import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Circle, Hammer } from 'lucide-react'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { currentLearningPosition } from '../../engine/learning'
import { estimateOf, formatEstimate, formatTotal, summariseWeek } from '../../engine/estimates'
import { dayProofFor } from '../../engine/proofs'
import { navigate } from '../../lib/router'
import { Button } from '../../components/ui/primitives'
import { ListGroup, ListRow } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { Disclosure } from '../../components/ui/Controls'
import { DayProofCard } from './DayProofCard'
import { PracticeLoopsCard } from '../loops/PracticeLoopsCard'
import { WeekReviewCard } from './WeekReviewCard'
import { SessionComposer } from './SessionComposer'

/**
 * Today answers one question first: what do I do now. The recommendation and
 * its one action lead; the day's drills, the week's progress and the rules
 * behind the choice all sit below it, quiet.
 */
export function TodayView() {
  const subject = useActiveSubject()
  const overrides = useAppStore((state) => state.overrides)
  const dayPlans = useAppStore((state) => state.dayPlans)
  const journey = useAppStore((state) => state.journey)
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
        <PageHeader title="Today" meta={dateLine} />
        <section className="group group-pad" aria-label="The available route is complete">
          <h2 className="h2">The available route is complete</h2>
          <p className="muted mt-2 max-w-[62ch] text-[0.875rem]">
            Nothing practical is waiting. Keep older ideas current in Review, or read the record in Progress.
          </p>
        </section>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => navigate('#/practice')}>
            Open Review
          </Button>
          <Button variant="outline" onClick={() => navigate('#/progress')}>
            Open Progress
          </Button>
        </div>
      </div>
    )
  }

  const { week, day } = position
  const lessonDay = day ?? 1
  const plan = dayPlans[week.id]?.find((entry) => entry.day === lessonDay)
  const lessonItems = week.checklist.filter((item) => item.day === lessonDay)
  const drills = lessonItems.filter((item) => !item.done)
  const summary = summariseWeek(week, journey.startWeekday)
  const tasksDone = week.checklist.filter((item) => item.done).length
  const buildAllDone = week.checklist.filter((item) => item.context === 'build').every((item) => item.done)
  const drillHeader = plan ? `Today's drills, lesson ${lessonDay}: ${plan.title}` : `Today's drills, lesson ${lessonDay} of 7`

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
      <PageHeader title="Today" meta={dateLine} />

      <SessionComposer online={online} />

      <div className="mt-4">
        <PracticeLoopsCard subject={subject} />
      </div>

      <div className="mt-6 space-y-6">
        {drills.length > 0 ? (
          <ListGroup label="Today's drills" header={drillHeader}>
            {drills.map((item) => (
              <ListRow
                key={item.id}
                title={item.label}
                value={formatEstimate(estimateOf(item))}
                icon={
                  item.context === 'build' ? (
                    <Hammer size={17} aria-hidden />
                  ) : (
                    <BookOpen size={17} aria-hidden />
                  )
                }
                trailing={<Circle size={18} className="text-t3" aria-hidden />}
                onClick={() => completeTask(item.id)}
              />
            ))}
          </ListGroup>
        ) : null}

        {lessonItems.length > 0 ? (
          <DayProofCard
            week={week}
            slot={lessonDay}
            items={lessonItems}
            proof={dayProofFor(subject, week.id, lessonDay)}
          />
        ) : null}

        <ListGroup header="This week">
          <ListRow
            href="#/tracks"
            title={`Week ${week.weekNumber}: ${week.title}`}
            detail={`${formatTotal(summary.done)} credited of ${formatTotal(summary.planned)}`}
            value={`${tasksDone} of ${week.checklist.length} tasks`}
            chevron
          />
        </ListGroup>

        {buildAllDone ? <WeekReviewCard week={week} /> : null}

        <Disclosure title="How Today decides">
          <div className="space-y-3 text-[0.875rem] leading-relaxed text-t2">
            <p>
              Your current lesson is the first unfinished Build task in the first open week. A calendar date never
              chooses it, and nothing is due because time passed.
            </p>
            <p>
              Checking a task credits its whole estimate range to the evidence for that week. Unchecking removes the
              same range again.
            </p>
            <p>
              Explore prepares the work but never unlocks a week. Only Build evidence and the four checkpoint answers
              do that.
            </p>
            <p>
              Practice loops are short drills you repeat. A tap logs how it felt, never how long it took, and a loop
              never counts toward a week. Recall appears first when cards are due.
            </p>
          </div>
        </Disclosure>
      </div>
    </div>
  )
}
