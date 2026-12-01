import { useMemo, useState } from 'react'
import { BookOpen, ExternalLink, Hammer, Play } from 'lucide-react'
import type { ExploreActivityRef, LearningKind, SessionAllowance } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { currentLearningPosition } from '../../engine/learning'
import { composeSession, doneExploreSessions } from '../../engine/sessions'
import { formatEstimate } from '../../engine/estimates'
import { navigate } from '../../lib/router'
import { uniqueId } from '../../lib/utils'
import { Button, ProgressBar } from '../../components/ui/primitives'

const ALLOWANCES: SessionAllowance[] = [20, 45, 60, 120]

const KIND_COPY: Record<LearningKind, { label: string; detail: string }> = {
  build: { label: 'Build', detail: 'Practise or make something' },
  explore: { label: 'Explore', detail: 'Read, watch, review and compare' },
}

export function SessionComposer({ online = true }: { online?: boolean }) {
  const subject = useActiveSubject()
  const overrides = useAppStore((state) => state.overrides)
  const books = useAppStore((state) => state.books)
  const planner = useAppStore((state) => state.planner)
  const saveExploreSession = useAppStore((state) => state.saveExploreSession)
  const finishExploreSession = useAppStore((state) => state.finishExploreSession)
  const clearReadyExploreSession = useAppStore((state) => state.clearReadyExploreSession)
  const toast = useUiStore((state) => state.toast)
  const [kind, setKind] = useState<LearningKind>('build')
  const [allowance, setAllowance] = useState<SessionAllowance>(planner.sessionMinutes)
  const [justFinished, setJustFinished] = useState(false)
  const [now] = useState(() => Date.now())

  const position = useMemo(
    () => currentLearningPosition(subject, overrides),
    [subject, overrides],
  )

  const readySession = position
    ? subject.exploreSessions.find(
        (session) =>
          session.status === 'ready' &&
          session.weekId === position.week.id &&
          session.day === (position.day ?? 1),
      )
    : undefined

  const recommendation = useMemo(
    () =>
      position
        ? composeSession({
            subject,
            week: position.week,
            day: position.day,
            kind,
            allowance,
            now,
            online,
            books,
          })
        : null,
    [position, subject, kind, allowance, now, online, books],
  )

  const lastExplore = position ? doneExploreSessions(subject, position.week.id)[0] : undefined

  if (!position || !recommendation) {
    return (
      <section className="card p-5" aria-labelledby="composer-empty">
        <h1 id="composer-empty" className="h1">Every available week is complete</h1>
        <p className="muted mt-2 max-w-[62ch] text-[0.875rem]">
          Open Progress to review the record, or Review to keep the older ideas current.
        </p>
      </section>
    )
  }

  const resourceFor = (ref: ExploreActivityRef) =>
    ref.type === 'resource' ? subject.resources.find((resource) => resource.id === ref.id) : undefined

  const activityLink = (ref: ExploreActivityRef): string | undefined => {
    if (ref.type === 'resource') return resourceFor(ref)?.url
    if (ref.type === 'concept') return `#/concept/${ref.id}`
    if (ref.type === 'task') return `#/plan/${position.week.id}`
    return undefined
  }

  const startExplore = () => {
    const at = Date.now()
    saveExploreSession({
      id: uniqueId('explore'),
      weekId: position.week.id,
      day: position.day ?? 1,
      allowance,
      activities: recommendation.activities.map((activity) => activity.ref),
      status: 'ready',
      createdAt: at,
      updatedAt: at,
    })
    setJustFinished(false)
    toast('Explore session ready. It will wait if you leave.', 'success', 3200)
  }

  const finish = () => {
    if (!readySession) return
    const result = finishExploreSession(readySession.id)
    toast(result.message, result.ok ? 'success' : 'error', 4200)
    if (result.ok) setJustFinished(true)
  }

  const overflow = kind === 'build' && recommendation.overflow
  const count = recommendation.activities.length

  return (
    <section className="card overflow-hidden" aria-labelledby="session-heading" data-programme={kind}>
      <div className="p-4 sm:p-5">
        <h1 id="session-heading" className="h1">
          Week {position.week.weekNumber}: {position.week.title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="meta">
            {position.day === null ? 'Checkpoint ready' : `Lesson ${position.day} of 7`}
          </p>
          <a className="link inline-flex min-h-12 items-center text-[0.75rem] sm:min-h-6" href={`#/plan/${position.week.id}`}>Open week</a>
        </div>
        <p className="muted mt-3 max-w-[68ch] text-[0.875rem]">
          Choose a way to learn and the time you have. Your programme uses whole activities, never a timer.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="What kind of learning">
          {(Object.keys(KIND_COPY) as LearningKind[]).map((id) => {
            const copy = KIND_COPY[id]
            const Icon = id === 'build' ? Hammer : BookOpen
            const active = kind === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setKind(id)
                  setJustFinished(false)
                }}
                className={`flex min-h-12 items-start gap-2.5 rounded-xl border px-3 py-3 text-left transition-colors ${
                  active ? 'border-accent bg-accent-soft' : 'border-line bg-s1 hover:bg-s2'
                }`}
              >
                <Icon size={18} className="mt-0.5 flex-none" aria-hidden />
                <span>
                  <span className="block text-[1rem] font-semibold">{copy.label}</span>
                  <span className="faint mt-0.5 block text-[0.75rem] leading-snug">{copy.detail}</span>
                </span>
              </button>
            )
          })}
        </div>

        <fieldset className="mt-4">
          <legend className="text-[0.875rem] font-semibold">How much time do you have?</legend>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {ALLOWANCES.map((minutes) => (
              <label
                key={minutes}
                className={`inline-flex min-h-12 items-center justify-center rounded-[10px] border px-1 py-1 text-center transition-colors ${
                  allowance === minutes
                    ? 'border-accent bg-accent-soft font-semibold'
                    : 'border-line bg-s1 hover:bg-s2'
                }`}
              >
                <input
                  type="radio"
                  name="session-allowance"
                  value={minutes}
                  checked={allowance === minutes}
                  onChange={() => {
                    setAllowance(minutes)
                    setJustFinished(false)
                  }}
                  className="sr-only"
                  aria-label={`${minutes} minutes`}
                />
                <span aria-hidden className="num text-[0.875rem] leading-none">{minutes}<span className="mt-1 block text-[0.75rem] font-normal">min</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        {!online && kind === 'explore' ? (
          <p className="mt-3 rounded-[10px] border border-line bg-s2 px-3 py-2 text-[0.75rem] text-t2">
            Offline: local lessons, concepts and reviews are suggested. External resources need a connection.
          </p>
        ) : null}
      </div>

      <div className="border-t border-line bg-s1 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="h2">Suggested now</h2>
          <span className="meta num">{count} {count === 1 ? 'activity' : 'activities'}</span>
        </div>
        <p role="status" aria-live="polite" aria-atomic="true" className="muted mt-2 text-[0.875rem] leading-relaxed">
          {count === 0
            ? 'No whole activity fits this choice. Try more time or Explore.'
            : `${formatEstimate(recommendation.estimate)} suggested. ${recommendation.activities[0]!.reason}: ${recommendation.activities[0]!.title}.`}
        </p>

        {overflow ? (
          <p className="mt-3 rounded-[10px] border border-warn/30 bg-warn-soft px-3 py-2 text-[0.75rem] text-warn">
            The next Build task is longer than the time you chose. It stays first and honest; start it and finish later if you need to.
          </p>
        ) : null}

        {count > 0 ? (
          <ol className="programme-list mt-4" aria-label="Recommended learning programme">
            {recommendation.activities.map((activity, index) => {
              const href = activityLink(activity.ref)
              return (
                <li key={`${activity.ref.type}:${activity.ref.id}`} className="programme-item">
                  <span className="programme-number" aria-hidden>{index + 1}</span>
                  <div className="min-w-0">
                    <p className="text-[1rem] leading-snug font-semibold">{activity.title}</p>
                    <p className="faint mt-1 text-[0.75rem]">{activity.reason}, <span className="num">{formatEstimate(activity.estimate)}</span></p>
                    {href ? (
                      <a
                        href={href}
                        target={activity.external ? '_blank' : undefined}
                        rel={activity.external ? 'noreferrer' : undefined}
                        className="link mt-2 inline-flex min-h-12 items-center sm:min-h-6 gap-1.5 text-[0.75rem]"
                      >
                        Open
                        {activity.external ? <><ExternalLink size={12} aria-hidden /> Opens externally</> : null}
                      </a>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ol>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {kind === 'build' ? (
            <Button
              variant="primary"
              size="lg"
              className="w-full sm:w-auto"
              icon={<Play size={16} />}
              onClick={() => navigate(`#/plan/${position.week.id}`)}
              disabled={count === 0}
            >
              Open Build lesson
            </Button>
          ) : readySession ? (
            <>
              <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={finish}>Finish Explore</Button>
              <Button
                variant="ghost"
                onClick={() => {
                  clearReadyExploreSession(readySession.id)
                  setJustFinished(false)
                  toast('Ready Explore session cleared.', 'info', 2600)
                }}
              >
                Clear ready session
              </Button>
            </>
          ) : (
            <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={startExplore} disabled={count === 0}>
              Start Explore
            </Button>
          )}
        </div>

        {count > 0 ? (
          <div className="mt-4 flex items-center gap-3 border-t border-line pt-3">
            <ProgressBar
              value={Math.min(1, recommendation.estimate.max / allowance)}
              className="!h-1.5 flex-1"
              label="Suggested session fits your time"
            />
            <span className="faint num text-[0.75rem]">{formatEstimate(recommendation.estimate)} of {allowance} min</span>
          </div>
        ) : null}

        {justFinished ? (
          <p className="mt-3 rounded-[10px] border border-good/30 bg-good-soft px-3 py-2 text-[0.875rem]">
            Explore recorded. You can stop here. The next Build task is still waiting.
          </p>
        ) : null}

        {lastExplore && kind === 'build' ? (
          <p className="faint mt-3 border-t border-line pt-3 text-[0.75rem]">
            Last Explore: {lastExplore.note ?? `lesson ${lastExplore.day}`}. Your practical task is waiting.
          </p>
        ) : null}
      </div>
    </section>
  )
}
