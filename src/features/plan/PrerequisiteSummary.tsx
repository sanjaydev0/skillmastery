import { useMemo } from 'react'
import { CircleCheck, CircleDot, Circle, LockKeyhole } from 'lucide-react'
import type { Week } from '../../types/schema'
import { useActiveSubject } from '../../store/AppStore'
import { prerequisitesFor } from '../../engine/learning'

const STATE_COPY = {
  cold: { label: 'Without notes', icon: CircleCheck, className: 'text-good' },
  warm: { label: 'With notes', icon: CircleDot, className: 'text-info' },
  unproved: { label: 'Not yet', icon: Circle, className: 'text-t3' },
} as const

export function PrerequisiteSummary({ week }: { week: Week }) {
  const subject = useActiveSubject()
  const summary = useMemo(
    () => prerequisitesFor(week, subject.weeks, subject.concepts),
    [week, subject.weeks, subject.concepts],
  )

  if (week.prerequisiteWeekIds.length === 0) return null

  return (
    <section className="card mt-2 p-3.5" aria-labelledby="before-you-begin">
      <h2 id="before-you-begin" className="h2">What this week assumes</h2>
      <p className="meta mt-1">Before you begin</p>
      <p className="muted mt-1 text-[0.75rem]">
        {summary.required.length > 0
          ? `Required to unlock: finish Week ${summary.required.map((entry) => entry.weekNumber).join(', ')}.`
          : 'Required to unlock: satisfied. Everything below is recommended review.'}
      </p>
      <p className="faint mt-1 text-[0.75rem]">Recommended review, not a second lock.</p>

      {summary.outcomes.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {summary.outcomes.map((outcome) => (
            <li key={outcome} className="text-[0.75rem] leading-relaxed">
              {outcome}
            </li>
          ))}
        </ul>
      ) : null}

      {summary.concepts.length > 0 ? (
        <div className="mt-2.5 border-t border-line pt-2">
          <p className="text-[0.75rem] font-medium">Knowledge to double-check</p>
          <ul className="mt-1.5 space-y-1">
            {summary.concepts.map(({ concept, state }) => {
              const copy = STATE_COPY[state]
              const Icon = copy.icon
              return (
                <li key={concept.id}>
                  <a
                    href={`#/concept/${concept.id}`}
                    className="flex min-h-12 items-center gap-2 rounded-lg border border-line bg-s1 px-2.5 py-1.5"
                  >
                    <Icon size={13} className={`flex-none ${copy.className}`} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-[0.75rem]">{concept.term}</span>
                    <span className="faint flex-none text-[0.75rem]">{copy.label}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {summary.required.length > 0 ? (
        <p className="mt-2 flex items-center gap-1.5 text-[0.75rem] text-warn">
          <LockKeyhole size={12} aria-hidden /> The checkpoint in the previous week is still open.
        </p>
      ) : null}
    </section>
  )
}
