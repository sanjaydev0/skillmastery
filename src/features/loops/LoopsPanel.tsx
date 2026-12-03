import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useActiveSubject } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { ListGroup, ListRow } from '../../components/ui/List'
import { formatEstimate } from '../../engine/estimates'
import { loggedOn, loopDateAt, rhythmRatio } from '../../engine/loops'
import { LoopDetailSheet } from './LoopDetailSheet'
import { LoopFormSheet } from './LoopFormSheet'

const CADENCE_COPY: Record<string, string> = {
  daily: 'Every day',
  weekdays: 'Weekdays',
  flexible: 'Any time',
}

/**
 * The loop manager. Practice is horizontal: these drills support the week and
 * never count toward it, so nothing here has a streak, a deadline or a penalty.
 */
export function LoopsPanel() {
  const subject = useActiveSubject()
  const closeLoops = useUiStore((state) => state.closeLoops)
  const focusId = useUiStore((state) => state.loopsFocus)
  const [adding, setAdding] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(focusId)
  const [now] = useState(() => Date.now())

  if (adding) return <LoopFormSheet onClose={() => setAdding(false)} />
  if (detailId) return <LoopDetailSheet loopId={detailId} onClose={() => setDetailId(null)} />

  const loops = subject.loops ?? []
  const active = loops.filter((loop) => !loop.archived)
  const archived = loops.filter((loop) => loop.archived)
  const rhythm = rhythmRatio([subject], now)
  const today = loopDateAt(now)

  const detailFor = (loopId: string) => {
    const loop = loops.find((entry) => entry.id === loopId)
    if (!loop) return ''
    const parts = [
      CADENCE_COPY[loop.cadence] ?? 'Any time',
      formatEstimate(loop.estimate),
      `level ${loop.level}`,
    ]
    if (loggedOn(loop, today)) parts.push('logged today')
    return parts.join(', ')
  }

  return (
    <Sheet
      title="Practice loops"
      meta="Repeatable drills. They never unlock a week."
      onClose={closeLoops}
      footer={
        <Button variant="soft" icon={<Plus size={14} />} onClick={() => setAdding(true)} className="w-full">
          Add a loop
        </Button>
      }
    >
      <p className="muted mb-4 text-[0.875rem] leading-relaxed">
        {rhythm.days} of {rhythm.window} days had practice. A loop is a short drill you repeat, not a lesson you
        finish. It supports the week without counting toward it.
      </p>

      {active.length > 0 ? (
        <ListGroup label="Active loops">
          {active.map((loop) => (
            <ListRow
              key={loop.id}
              title={loop.title}
              detail={detailFor(loop.id)}
              onClick={() => setDetailId(loop.id)}
              chevron
            />
          ))}
        </ListGroup>
      ) : (
        <p className="muted text-[0.875rem]">
          No loops yet. Add one short drill you can repeat in five to fifteen minutes.
        </p>
      )}

      {archived.length > 0 ? (
        <div className="mt-5">
          <ListGroup label="Archived loops">
            {archived.map((loop) => (
              <ListRow
                key={loop.id}
                title={loop.title}
                detail="Archived. It never appears as due."
                onClick={() => setDetailId(loop.id)}
                chevron
              />
            ))}
          </ListGroup>
        </div>
      ) : null}
    </Sheet>
  )
}
