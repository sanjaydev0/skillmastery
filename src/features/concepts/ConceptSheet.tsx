import { useState } from 'react'
import { BookMarked } from 'lucide-react'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { conceptBadge } from '../../engine/concepts'
import { PROOF_INTERVALS, proofLabel } from '../../engine/proofs'
import { formatShortDate, relativeDays } from '../../lib/dates'
import { Sheet } from '../../components/ui/Sheet'
import { Button, ConceptBadgePill, SectionHead } from '../../components/ui/primitives'
import { ListGroup, ListRow } from '../../components/ui/List'

/**
 * One concept: the definition the route teaches, the mistake it prevents, the
 * proof history, and the three answers that schedule the next review.
 */
export function ConceptSheet({ conceptId, onClose }: { conceptId: string; onClose: () => void }) {
  const subject = useActiveSubject()
  const checkConcept = useAppStore((state) => state.checkConcept)
  const toast = useUiStore((state) => state.toast)

  const concept = subject.concepts.find((entry) => entry.id === conceptId)

  if (!concept) {
    return (
      <Sheet title="Concept" meta="Not found" onClose={onClose}>
        <p className="muted text-[0.875rem]">
          That concept is not in the active track. It may have been deleted, or it belongs to another track.
        </p>
      </Sheet>
    )
  }

  const week = subject.weeks.find((entry) => entry.id === concept.weekId)
  const badge = conceptBadge(concept)
  const scheduled = concept.dueAt > 0

  const answer = (outcome: 'cold' | 'warm' | 'failed') => {
    const result = checkConcept(concept.id, outcome)
    toast(result.message, result.ok ? 'success' : 'error', 3800)
  }

  return (
    <Sheet
      title={concept.term}
      meta={week ? `Week ${week.weekNumber}, ${subject.shortName}` : subject.shortName}
      onClose={onClose}
      headerExtra={<ConceptBadgePill status={badge} />}
      footer={
        <Button variant="soft" onClick={onClose}>
          Close
        </Button>
      }
    >
      {concept.definition ? (
        <section>
          <SectionHead title="What it means" meta="From the route" />
          <p className="text-[0.875rem] leading-relaxed text-t2">{concept.definition}</p>
        </section>
      ) : null}

      {concept.failureMode ? (
        <section className="mt-4">
          <SectionHead title="The mistake it prevents" meta="Why this concept exists" />
          <p className="text-[0.875rem] leading-relaxed text-t2">{concept.failureMode}</p>
        </section>
      ) : null}

      <section className="mt-4">
        <SectionHead
          title="Review it now"
          meta={concept.dueAt > 0 ? `due ${relativeDays(concept.dueAt)}` : 'not scheduled yet'}
        />
        <p className="muted mb-2 text-[0.875rem]">
          Answer honestly. The schedule follows your answer, nothing else.
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          <Button variant="primary" onClick={() => answer('cold')}>
            Recalled
          </Button>
          <Button variant="outline" onClick={() => answer('warm')}>
            Shaky
          </Button>
          <Button variant="outline" onClick={() => answer('failed')}>
            No idea
          </Button>
        </div>
        <p className="footnote faint mt-2">
          {badge === 'new'
            ? 'A first honest recall schedules tomorrow’s review.'
            : scheduled
              ? `Next review in ${PROOF_INTERVALS[Math.min(concept.step, PROOF_INTERVALS.length - 1)]} days.`
              : 'Review tomorrow.'}
        </p>
      </section>

      <section className="mt-4">
        <SectionHead title="Proof history" meta={`${concept.checks.length} recorded`} />
        {concept.checks.length === 0 ? (
          <div className="group group-pad flex items-center gap-2">
            <BookMarked size={13} className="flex-none text-t3" aria-hidden />
            <p className="footnote faint">Not proved yet. The first review starts the record.</p>
          </div>
        ) : (
          <ListGroup label="Proof history">
            {[...concept.checks].reverse().map((check, index) => (
              <ListRow
                key={`${check.at}-${index}`}
                title={proofLabel(check.outcome)}
                detail={check.note}
                value={formatShortDate(check.at)}
              />
            ))}
          </ListGroup>
        )}
      </section>

      {week ? (
        <section className="mt-4">
          <SectionHead title="Where it lives" meta="The route" />
          <ListGroup label="Where it lives">
            <ListRow
              href={`#/plan/${week.id}`}
              title={`Week ${week.weekNumber}: ${week.title}`}
              chevron
            />
          </ListGroup>
        </section>
      ) : null}

      <NoteEditor key={concept.id} conceptId={concept.id} term={concept.term} initial={concept.notes ?? ''} />
    </Sheet>
  )
}

/** The optional note. Keyed by concept, so a new record starts blank instead of
 * carrying the last note across. */
function NoteEditor({
  conceptId,
  term,
  initial,
}: {
  conceptId: string
  term: string
  initial: string
}) {
  const setConceptNote = useAppStore((state) => state.setConceptNote)
  const [note, setNote] = useState(initial)

  return (
    <section className="mt-4">
      <SectionHead title="Your note" meta="Optional" />
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        onBlur={() => setConceptNote(conceptId, note)}
        rows={3}
        aria-label={`Note about ${term}`}
        placeholder="One line for future you"
        className="textarea"
      />
    </section>
  )
}
