import { useMemo, useState } from 'react'
import { ExternalLink, Play } from 'lucide-react'
import type { ExploreActivityRef, LearningKind, SessionAllowance } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { currentLearningPosition } from '../../engine/learning'
import { composeSession, doneExploreSessions } from '../../engine/sessions'
import { formatEstimate, formatTotal } from '../../engine/estimates'
import { navigate } from '../../lib/router'
import { uniqueId } from '../../lib/utils'
import { Button, ProgressBar } from '../../components/ui/primitives'
import { Segmented } from '../../components/ui/Segmented'

const ALLOWANCES: SessionAllowance[] = [20, 45, 60, 120]

const KIND_COPY: Record<LearningKind, { label: string; detail: string }> = {
  build: {
    label: 'Build',
    detail: 'Practise or make something. Build evidence moves the week.',
  },
  explore: {
    label: 'Explore',
    detail: 'Read, watch, review and compare. It supports the week and never unlocks one.',
  },
}

/**
 * The one recommendation for the current lesson: what to do next, how long it
 * honestly takes, and the single action that starts it. The action stays in
 * normal flow — never fixed or sticky — so nothing covers the page on a phone.
 */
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
      <section className="group group-pad" aria-labelledby="composer-empty">
        <h2 id="composer-empty" className="h2">
          Every available week is complete
        </h2>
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
  const checkpointReady = position.day === null && count === 0

  return (
    <section className="group group-pad" aria-label="Up next" data-programme={kind}>
      <h2 className="h2">
        Week {position.week.weekNumber}: {position.week.title}
      </h2>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="footnote faint">
          {position.day === null ? 'Checkpoint ready, every Build task is checked' : `Lesson ${position.day} of 7`}
        </p>
        <a className="link text-[0.8125rem]" href={`#/plan/${position.week.id}`}>
          Open week
        </a>
      </div>

      <Segmented
        className="mt-4"
        label="What kind of learning"
        value={kind}
        options={[
          { value: 'build', label: KIND_COPY.build.label },
          { value: 'explore', label: KIND_COPY.explore.label },
        ]}
        onChange={(next) => {
          setKind(next)
          setJustFinished(false)
        }}
      />
      <p className="footnote muted mt-2">{KIND_COPY[kind].detail}</p>

      <div className="mt-4">
        <Segmented
          label="Session length"
          value={String(allowance)}
          options={ALLOWANCES.map((minutes) => ({
            value: String(minutes),
            label: `${minutes} min`,
            ariaLabel: `${minutes} minutes`,
          }))}
          onChange={(value) => {
            setAllowance(Number(value) as SessionAllowance)
            setJustFinished(false)
          }}
        />
      </div>

      {!online && kind === 'explore' ? (
        <p className="footnote callout mt-3 text-t2">
          Offline: local lessons, concepts and reviews are suggested. External resources need a connection.
        </p>
      ) : null}

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="headline">Suggested now</h3>
          <span className="footnote faint num">
            {count} {count === 1 ? 'activity' : 'activities'}
          </span>
        </div>
        <p role="status" aria-live="polite" aria-atomic="true" className="muted mt-2 text-[0.875rem] leading-relaxed">
          {count === 0
            ? checkpointReady
              ? 'Every Build task is checked. Answer the four checkpoint questions when you can rebuild the work without notes.'
              : 'No whole activity fits this choice. Try more time or Explore.'
            : `${formatTotal(recommendation.estimate)} suggested. ${recommendation.activities[0]!.reason}: ${recommendation.activities[0]!.title}.`}
        </p>

        {overflow ? (
          <p className="footnote callout callout--warn mt-3">
            The next Build task is longer than the time you chose. It stays first and honest; start it and finish
            later if you need to.
          </p>
        ) : null}

        {count > 0 ? (
          <ol className="programme-list mt-4" aria-label="Recommended learning programme">
            {recommendation.activities.map((activity, index) => {
              const href = activityLink(activity.ref)
              return (
                <li key={`${activity.ref.type}:${activity.ref.id}`} className="programme-item">
                  <span className="programme-number" aria-hidden>
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[1rem] leading-snug font-semibold">{activity.title}</p>
                    <p className="footnote faint mt-1">
                      {activity.reason}, <span className="num">{formatEstimate(activity.estimate)}</span>
                    </p>
                    {href ? (
                      <a
                        href={href}
                        target={activity.external ? '_blank' : undefined}
                        rel={activity.external ? 'noreferrer' : undefined}
                        className="link mt-2 inline-flex min-h-12 items-center gap-1.5 text-[0.8125rem] sm:min-h-6"
                      >
                        Open
                        {activity.external ? (
                          <>
                            <ExternalLink size={12} aria-hidden /> Opens externally
                          </>
                        ) : null}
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
            count > 0 ? (
              <Button
                variant="primary"
                size="lg"
                className="w-full sm:w-auto"
                icon={<Play size={16} />}
                onClick={() => navigate(`#/plan/${position.week.id}`)}
              >
                Open Build lesson
              </Button>
            ) : (
              <Button
                variant="primary"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => navigate(`#/plan/${position.week.id}`)}
              >
                Open the checkpoint
              </Button>
            )
          ) : readySession ? (
            <>
              <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={finish}>
                Finish Explore
              </Button>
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
            <Button
              variant="primary"
              size="lg"
              className="w-full sm:w-auto"
              onClick={startExplore}
              disabled={count === 0}
            >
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
            <span className="footnote faint num">
              {formatTotal(recommendation.estimate)} of {allowance} min
            </span>
          </div>
        ) : null}

        {justFinished ? (
          <p className="callout callout--transfer mt-3 text-[0.875rem]">
            Explore recorded. You can stop here. The next Build task is still waiting.
          </p>
        ) : null}

        {lastExplore && kind === 'build' ? (
          <p className="footnote faint mt-3 border-t border-line pt-3">
            Last Explore: {lastExplore.note ?? `lesson ${lastExplore.day}`}. Your practical task is waiting.
          </p>
        ) : null}
      </div>
    </section>
  )
}
