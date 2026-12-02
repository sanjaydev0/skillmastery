import { useMemo, useState } from 'react'
import { BookMarked } from 'lucide-react'
import type { Concept } from '../../types/schema'
import type { ConceptBadge } from '../../engine/concepts'
import { useActiveSubject } from '../../store/AppStore'
import { conceptBadge, conceptsForWeek, dueConcepts, overallProof } from '../../engine/concepts'
import { percent } from '../../lib/utils'
import { formatShortDate } from '../../lib/dates'
import { EmptyState } from '../../components/ui/primitives'
import { FilterPills, SearchField } from '../../components/ui/Controls'
import { ListGroup, ListRow } from '../../components/ui/List'
import { ConceptSheet } from './ConceptSheet'

type ConceptFilter = 'all' | 'due' | 'shaky' | 'solid' | 'new'

const FILTERS: { id: ConceptFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'due', label: 'Due' },
  { id: 'shaky', label: 'Shaky' },
  { id: 'solid', label: 'Solid' },
  { id: 'new', label: 'Not proved' },
]

/** The status word a row carries. A state is never colour alone. */
const STATUS_TEXT: Record<ConceptBadge, string> = {
  new: 'Not proved',
  learning: 'Shaky',
  proved: 'Proved',
  due: 'Due',
}

function matchesFilter(concept: Concept, filter: ConceptFilter): boolean {
  const badge = conceptBadge(concept)
  if (filter === 'all') return true
  if (filter === 'due') return badge === 'due'
  if (filter === 'shaky') return badge === 'learning'
  if (filter === 'solid') return badge === 'proved'
  return badge === 'new'
}

/**
 * The concept index: one grouped list per week, a row per concept, a status
 * word on the right. Search and one filter axis narrow the same list.
 */
export function ConceptsView() {
  const subject = useActiveSubject()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ConceptFilter>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  const rows = useMemo(
    () =>
      [...subject.concepts].sort(
        (a, b) => a.weekNumber - b.weekNumber || a.term.localeCompare(b.term),
      ),
    [subject.concepts],
  )

  const filtered = rows.filter((concept) => {
    if (!matchesFilter(concept, filter)) return false
    if (!query.trim()) return true
    const hay = `${concept.term} ${concept.definition} ${concept.failureMode} ${concept.notes ?? ''}`
    return hay.toLowerCase().includes(query.trim().toLowerCase())
  })

  const due = dueConcepts(subject.concepts)
  const proved = subject.concepts.filter(
    (concept) => conceptBadge(concept) === 'proved' || conceptBadge(concept) === 'due',
  ).length

  // One section per week up to the last week that owns concepts. A week with
  // none keeps its place and says so, instead of quietly vanishing from the
  // record; weeks after the route's last concept stay hidden.
  const maxConceptWeek = rows.length > 0 ? rows[rows.length - 1]!.weekNumber : 0
  const sections = useMemo(
    () =>
      [...subject.weeks]
        .sort((a, b) => a.weekNumber - b.weekNumber)
        .filter((week) => week.weekNumber <= maxConceptWeek)
        .map((week) => ({
          week,
          all: conceptsForWeek(rows, week.weekNumber),
          shown: conceptsForWeek(filtered, week.weekNumber),
        })),
    [subject.weeks, rows, filtered, maxConceptWeek],
  )

  return (
    <div>
      <h2 className="h2">Concepts</h2>
      <p className="muted mt-2 max-w-[68ch] text-[0.875rem]">
        The route defines the concepts. Your proofs define their state. A concept is solid only after you recalled it
        without notes.
      </p>

      <section className="ledger mt-4" aria-label="Concept totals">
        <Total label="Concepts" value={subject.concepts.length} meta={`${sections.length} weeks covered`} />
        <Total label="Proved" value={proved} meta={`${percent(overallProof(subject.concepts))}% of the course`} />
        <Total
          label="Due"
          value={due.length}
          meta={due.length > 0 ? 'Open Practice to review' : 'Nothing due'}
        />
      </section>

      <SearchField
        className="mt-4"
        label="Search concepts"
        value={query}
        onChange={setQuery}
        placeholder="Search terms and definitions"
      />

      <FilterPills
        className="mt-3"
        label="Concept filters"
        value={filter}
        options={FILTERS.map((entry) => ({ value: entry.id, label: entry.label }))}
        onChange={(value) => setFilter(value as ConceptFilter)}
      />

      {rows.length === 0 ? (
        <div className="group mt-4">
          <EmptyState
            icon={<BookMarked size={18} aria-hidden />}
            title="No concepts recorded yet"
            description="Concepts come from the route. Generate a week and it adds its own."
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="group mt-4">
          <EmptyState
            icon={<BookMarked size={18} aria-hidden />}
            title="No concepts match"
            description="Clear the search or pick another filter."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {sections.map(({ week, all, shown }) => (
            <ListGroup
              key={week.id}
              header={`Week ${week.weekNumber}: ${week.title}`}
              label={`Week ${week.weekNumber} concepts`}
            >
              {shown.length === 0 ? (
                <p className="footnote faint px-4 py-3">
                  {all.length === 0
                    ? 'No concepts recorded for this week yet.'
                    : 'Nothing here matches the filter.'}
                </p>
              ) : (
                shown.map((concept) => (
                  <ConceptListRow
                    key={concept.id}
                    concept={concept}
                    onOpen={() => setOpenId(concept.id)}
                  />
                ))
              )}
            </ListGroup>
          ))}
        </div>
      )}

      {openId ? <ConceptSheet conceptId={openId} onClose={() => setOpenId(null)} /> : null}
    </div>
  )
}

function ConceptListRow({ concept, onOpen }: { concept: Concept; onOpen: () => void }) {
  const badge = conceptBadge(concept)
  const last = concept.checks[concept.checks.length - 1]
  return (
    <ListRow
      title={concept.term}
      detail={last ? `Last proof ${formatShortDate(last.at)}` : 'No proof recorded yet'}
      value={STATUS_TEXT[badge]}
      onClick={onOpen}
      chevron
    />
  )
}

function Total({ label, value, meta }: { label: string; value: number; meta: string }) {
  return (
    <div>
      <p className="footnote faint">{label}</p>
      <p className="num mt-0.5 text-[1rem] font-semibold">{value}</p>
      <p className="footnote faint mt-0.5">{meta}</p>
    </div>
  )
}
