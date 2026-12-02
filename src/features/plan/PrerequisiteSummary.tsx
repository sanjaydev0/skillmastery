import { useMemo } from 'react'
import { CircleCheck, CircleDot, Circle, LockKeyhole } from 'lucide-react'
import type { Week } from '../../types/schema'
import { useActiveSubject } from '../../store/AppStore'
import { prerequisitesFor } from '../../engine/learning'
import { ListGroup, ListRow } from '../../components/ui/List'

const STATE_COPY = {
  cold: { label: 'Without notes', icon: CircleCheck, className: 'text-good' },
  warm: { label: 'With notes', icon: CircleDot, className: 'text-info' },
  unproved: { label: 'Not yet', icon: Circle, className: 'text-t3' },
} as const

/**
 * What a week assumes from the ones before it. Required review is a lock; the
 * listed concepts are recommended review only, never a second gate.
 */
export function PrerequisiteSummary({ week }: { week: Week }) {
  const subject = useActiveSubject()
  const summary = useMemo(
    () => prerequisitesFor(week, subject.weeks, subject.concepts),
    [week, subject.weeks, subject.concepts],
  )

  if (week.prerequisiteWeekIds.length === 0) return null

  return (
    <section className="group group-pad" aria-labelledby="before-you-begin">
      <h2 id="before-you-begin" className="h2">
        What this week assumes
      </h2>
      <p className="meta mt-1">Before you begin</p>
      <p className="muted mt-1 text-[0.875rem]">
        {summary.required.length > 0
          ? `Required to unlock: finish Week ${summary.required.map((entry) => entry.weekNumber).join(', ')}.`
          : 'Required to unlock: satisfied. Everything below is recommended review.'}
      </p>
      <p className="footnote faint mt-1">Recommended review, not a second lock.</p>

      {summary.outcomes.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {summary.outcomes.map((outcome) => (
            <li key={outcome} className="text-[0.875rem] leading-relaxed">
              {outcome}
            </li>
          ))}
        </ul>
      ) : null}

      {summary.concepts.length > 0 ? (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[0.875rem] font-medium">Knowledge to double-check</p>
          <ListGroup className="mt-2" label="Knowledge to double-check">
            {summary.concepts.map(({ concept, state }) => {
              const copy = STATE_COPY[state]
              const Icon = copy.icon
              return (
                <ListRow
                  key={concept.id}
                  href={`#/concept/${concept.id}`}
                  title={concept.term}
                  icon={<Icon size={16} className={copy.className} aria-hidden />}
                  value={copy.label}
                  chevron
                />
              )
            })}
          </ListGroup>
        </div>
      ) : null}

      {summary.required.length > 0 ? (
        <p className="mt-3 flex items-center gap-1.5 text-[0.875rem] text-warn">
          <LockKeyhole size={12} aria-hidden /> The checkpoint in the previous week is still open.
        </p>
      ) : null}
    </section>
  )
}
