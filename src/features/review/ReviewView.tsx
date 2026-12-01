import { useState } from 'react'
import { useActiveSubject } from '../../store/AppStore'
import { dueConcepts } from '../../engine/concepts'
import { dueCards } from '../../engine/srs'
import { navigate } from '../../lib/router'
import { Tabs } from '../../components/ui/primitives'
import { ConceptsView } from '../concepts/ConceptsView'
import { RecallView } from '../recall/RecallView'

type ReviewTab = 'concepts' | 'practice'

export function ReviewView({
  initial = 'practice',
  quick,
}: {
  initial?: ReviewTab
  quick?: number
}) {
  const subject = useActiveSubject()
  const [tab, setTab] = useState<ReviewTab>(initial)
  if (quick) return <RecallView quick={quick} />

  const due = dueConcepts(subject.concepts).length + dueCards(subject.cards).length

  return (
    <div>
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="h1">Review</h1>
          <p className="muted mt-2 max-w-[68ch] text-[0.875rem]">
            Concepts, cards and practice in one place. Your answers set the next review date.
          </p>
          <p className="meta mt-1">Recall, not recognition</p>
        </div>
        <Tabs
          label="Review sections"
          items={[
            { id: 'concepts', label: 'Concepts' },
            { id: 'practice', label: 'Practice', count: due },
          ]}
          value={tab}
          onChange={(value) => {
            const next = value as ReviewTab
            setTab(next)
            navigate(next === 'concepts' ? '#/map' : '#/practice')
          }}
        />
      </header>

      <div className="mt-4">
        {tab === 'concepts' ? <ConceptsView /> : <RecallView />}
      </div>
    </div>
  )
}
