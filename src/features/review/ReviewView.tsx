import { useState } from 'react'
import { useActiveSubject } from '../../store/AppStore'
import { dueConcepts } from '../../engine/concepts'
import { dueCards } from '../../engine/srs'
import { navigate } from '../../lib/router'
import { PageHeader } from '../../components/ui/PageHeader'
import { Segmented } from '../../components/ui/Segmented'
import { ConceptsView } from '../concepts/ConceptsView'
import { RecallView } from '../recall/RecallView'

type ReviewTab = 'concepts' | 'practice'

/**
 * Review is one screen with one switch: the concept index, or the practice
 * queue. Each side keeps its own ledger; the switch never changes the rules.
 */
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
      <PageHeader title="Review" meta="Concepts, cards and practice in one place" />

      <Segmented
        label="Review sections"
        value={tab}
        options={[
          { value: 'concepts', label: 'Concepts' },
          { value: 'practice', label: 'Practice', ariaLabel: `Practice, ${due} due` },
        ]}
        onChange={(value) => {
          const next = value as ReviewTab
          setTab(next)
          navigate(next === 'concepts' ? '#/map' : '#/practice')
        }}
      />

      <div className="mt-6">{tab === 'concepts' ? <ConceptsView /> : <RecallView />}</div>
    </div>
  )
}
