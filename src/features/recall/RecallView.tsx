import { useState } from 'react'
import { ArrowRight, CalendarCheck2 } from 'lucide-react'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { dueCards } from '../../engine/srs'
import { dueConcepts } from '../../engine/concepts'
import { relativeDays } from '../../lib/dates'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/primitives'
import { Segmented } from '../../components/ui/Segmented'
import { ListGroup, ListRow } from '../../components/ui/List'
import { SrsPanel } from './SrsPanel'
import { DeckPanel } from './DeckPanel'
import { PromptHub } from './PromptHub'
import { ConceptSheet } from '../concepts/ConceptSheet'

type RecallTab = 'queue' | 'deck' | 'prompts'

export function RecallView({ quick }: { quick?: number } = {}) {
  const subject = useActiveSubject()
  const [tab, setTab] = useState<RecallTab>('queue')
  const [openConcept, setOpenConcept] = useState<string | null>(null)
  if (quick) return <QuickRecall count={quick} />
  const due = dueCards(subject.cards).length
  const dueList = dueConcepts(subject.concepts)
  const fresh = subject.cards.filter((card) => card.dueAt === 0).length
  const lapses = subject.cards.reduce((sum, card) => sum + card.lapses, 0)
  const dueCardList = dueCards(subject.cards)

  return (
    <div>
      <h2 className="h2">Practice</h2>
      <p className="muted mt-2 max-w-[68ch] text-[0.875rem]">
        The SRS queue, the Anki-compatible deck, and the prompt hub. Everything runs against local state.
      </p>

      <Segmented
        className="mt-4"
        label="Practice sections"
        value={tab}
        options={[
          { value: 'queue', label: 'Queue' },
          { value: 'deck', label: 'Deck' },
          { value: 'prompts', label: 'Prompts' },
        ]}
        onChange={(value) => setTab(value as RecallTab)}
      />

      <section className="ledger mt-4" aria-label="Practice totals">
        <RecallStat label="Due today" value={due + dueList.length} tone={due + dueList.length ? 'accent' : 'neutral'} />
        <RecallStat label="New cards" value={fresh} tone={fresh ? 'info' : 'neutral'} />
        <RecallStat label="Deck size" value={subject.cards.length} />
        <RecallStat label="Total lapses" value={lapses} tone={lapses ? 'bad' : 'neutral'} />
      </section>

      {dueList.length > 0 || dueCardList.length > 0 ? (
        <section className="mt-6" aria-labelledby="due-today-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="due-today-heading" className="h2 flex items-center gap-2">
              <CalendarCheck2 size={16} className="text-accent" aria-hidden />
              Due today
            </h2>
            <span className="footnote faint">
              {dueList.length} concept{dueList.length === 1 ? '' : 's'}, {dueCardList.length} card
              {dueCardList.length === 1 ? '' : 's'}
            </span>
          </div>
          <p className="muted mt-1 text-[0.875rem]">
            These came back on the schedule your own answers set. Answer honestly; the next date follows.
          </p>

          {dueList.length > 0 ? (
            <ListGroup className="mt-3" label="Due concepts">
              {dueList.slice(0, 8).map((concept) => (
                <ListRow
                  key={concept.id}
                  title={concept.term}
                  detail={`Week ${concept.weekNumber} concept`}
                  onClick={() => setOpenConcept(concept.id)}
                  chevron
                />
              ))}
            </ListGroup>
          ) : null}

          {dueCardList.length > 0 ? (
            <div className="mt-4">
              <p className="meta">Cards</p>
              <ListGroup className="mt-2" label="Due cards">
                {dueCardList.slice(0, 5).map((card) => (
                  <ListRow key={card.id} title={card.front} value={relativeDays(card.dueAt)} />
                ))}
              </ListGroup>
              <Button variant="ghost" size="sm" className="mt-2" onClick={() => setTab('queue')}>
                Open the card queue
                <ArrowRight size={12} aria-hidden />
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="mt-6">
        {tab === 'queue' ? <SrsPanel /> : null}
        {tab === 'deck' ? <DeckPanel /> : null}
        {tab === 'prompts' ? <PromptHub /> : null}
      </div>

      {openConcept ? (
        <ConceptSheet conceptId={openConcept} onClose={() => setOpenConcept(null)} />
      ) : null}
    </div>
  )
}

function RecallStat({
  label,
  value,
  tone = 'neutral',
}: {
  label: string
  value: number
  tone?: 'neutral' | 'accent' | 'info' | 'bad'
}) {
  const colour =
    tone === 'accent' ? 'text-accent' : tone === 'info' ? 'text-info' : tone === 'bad' ? 'text-bad' : 'text-t1'
  return (
    <div>
      <p className="meta truncate">{label}</p>
      <p className={cn('num mt-1 text-[1.1875rem] leading-none font-semibold', colour)}>{value}</p>
    </div>
  )
}

/**
 * `#/practice?quick=5` is the phone shortcut: a short burst of due cards with
 * no tabs, no stats and no deck management. The deck is captured once so a
 * grade cannot shift the card under the learner's thumb.
 */
function QuickRecall({ count }: { count: number }) {
  const subject = useActiveSubject()
  const reviewCard = useAppStore((state) => state.reviewCard)
  const [deck] = useState(() => dueCards(subject.cards).slice(0, count))
  const [index, setIndex] = useState(0)
  const [shown, setShown] = useState(false)
  const card = deck[index]

  if (deck.length === 0) {
    return (
      <div>
        <header>
          <p className="meta">Quick recall</p>
          <h1 className="h1 mt-1">Nothing due right now</h1>
          <p className="muted mt-2 max-w-[60ch] text-[0.875rem]">
            The queue is clear. Open Practice to add a card or read the deck.
          </p>
        </header>
        <div className="group group-pad mt-4">
          <a className="link text-[0.875rem]" href="#/practice">
            Back to Practice
          </a>
        </div>
      </div>
    )
  }

  if (!card) {
    return (
      <div>
        <header>
          <p className="meta">Quick recall</p>
          <h1 className="h1 mt-1">Burst done</h1>
          <p className="muted mt-2 max-w-[60ch] text-[0.875rem]">
            You reviewed {deck.length} card{deck.length === 1 ? '' : 's'}. The next review dates are set.
          </p>
        </header>
        <div className="group group-pad mt-4">
          <a className="link text-[0.875rem]" href="#/practice">
            Back to Practice
          </a>
        </div>
      </div>
    )
  }

  const grade = (value: 'again' | 'good') => {
    reviewCard(card.id, value)
    setShown(false)
    setIndex((current) => current + 1)
  }

  return (
    <div>
      <header>
        <p className="meta">Quick recall</p>
        <h1 className="h1 mt-1">A short burst</h1>
        <p className="muted mt-2 max-w-[60ch] text-[0.875rem]">
          Card {index + 1} of {deck.length}. Answer from memory, then reveal.
        </p>
      </header>
      <section className="group group-pad mt-4" aria-live="polite">
        <p className="display text-[1.3rem] leading-snug font-medium">{card.front}</p>
        {shown ? <p className="muted mt-3 text-[1rem] leading-relaxed">{card.back}</p> : null}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {shown ? (
            <>
              <Button variant="outline" onClick={() => grade('again')}>
                Not yet
              </Button>
              <Button variant="primary" onClick={() => grade('good')}>
                Got it
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => setShown(true)}>
              Show answer
            </Button>
          )}
          <a className="link ml-auto text-[0.8125rem]" href="#/practice">
            Leave
          </a>
        </div>
      </section>
    </div>
  )
}
