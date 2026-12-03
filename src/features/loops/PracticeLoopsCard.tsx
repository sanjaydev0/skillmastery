import { useState } from 'react'
import type { LoopRating, Subject } from '../../types/schema'
import { useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { Button } from '../../components/ui/primitives'
import { ListGroup, ListRow } from '../../components/ui/List'
import { formatEstimate } from '../../engine/estimates'
import { levelSuggestion, rhythmRatio, todaysPractice } from '../../engine/loops'

const RATING_LABEL: Record<LoopRating, string> = {
  hard: 'Hard',
  steady: 'Steady',
  easy: 'Easy',
}

/**
 * Practice is horizontal. This card offers at most two drills beside the one
 * Build activity, logs them with one tap, and never claims a week.
 */
export function PracticeLoopsCard({ subject }: { subject: Subject }) {
  const logLoop = useAppStore((state) => state.logLoop)
  const updateLoop = useAppStore((state) => state.updateLoop)
  const openLoops = useUiStore((state) => state.openLoops)
  const toast = useUiStore((state) => state.toast)
  const [now] = useState(() => Date.now())

  const loops = todaysPractice(subject, now, true)
  const rhythm = rhythmRatio([subject], now)
  const all = subject.loops ?? []

  if (all.length === 0) return null

  const suggestion = all
    .map((loop) => ({ loop, kind: levelSuggestion(loop) }))
    .find((entry) => entry.kind !== null)

  const log = (loopId: string, rating: LoopRating) => {
    const result = logLoop(loopId, rating)
    toast(result.message, result.ok ? 'success' : 'error', 4600, {
      label: 'Add a note',
      onClick: () => openLoops(loopId),
    })
  }

  return (
    <div>
      <ListGroup
        label="Practice loops"
        header="Practice loops"
        footer={`${rhythm.days} of ${rhythm.window} days had practice.`}
      >
        {loops.map((loop) => (
          <ListRow
            key={loop.id}
            title={loop.title}
            detail={`${formatEstimate(loop.estimate)}, level ${loop.level}`}
            trailing={
              <span className="flex flex-none items-center gap-1">
                {(Object.keys(RATING_LABEL) as LoopRating[]).map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    className="rating-btn"
                    data-tone={rating}
                    aria-label={`Log ${loop.title} as ${RATING_LABEL[rating].toLowerCase()}`}
                    onClick={() => log(loop.id, rating)}
                  >
                    {RATING_LABEL[rating]}
                  </button>
                ))}
              </span>
            }
          />
        ))}
        <ListRow
          title={loops.length > 0 ? 'Manage loops' : 'No loop due today'}
          detail={
            loops.length > 0
              ? 'Add, edit or archive a drill'
              : 'Open practice to log one anyway, or add a drill'
          }
          onClick={() => openLoops()}
          chevron
        />
      </ListGroup>

      {suggestion ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 px-1">
          <p className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-t2">
            “{suggestion.loop.title}” has felt easy five times in a row.
          </p>
          {suggestion.kind === 'level-up' ? (
            <Button
              variant="soft"
              size="sm"
              onClick={() => {
                updateLoop(suggestion.loop.id, {
                  level: Math.min(5, suggestion.loop.level + 1),
                })
                toast('Level raised. The drill is a little harder now.', 'success', 4000)
              }}
            >
              Level +1
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              updateLoop(suggestion.loop.id, { cadence: 'flexible' })
              toast('Moved to any time. It no longer appears as due.', 'info', 4000)
            }}
          >
            Make it occasional
          </Button>
        </div>
      ) : null}
    </div>
  )
}
