import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { DaySlot } from '../../types/schema'
import { useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { Button } from '../../components/ui/primitives'

export function ResetLearningMenu({ weekId, day }: { weekId: string; day?: DaySlot }) {
  const resetDayProgress = useAppStore((state) => state.resetDayProgress)
  const resetProgress = useAppStore((state) => state.resetProgress)
  const toast = useUiStore((state) => state.toast)
  const [armed, setArmed] = useState<'day' | 'week' | null>(null)
  const week = useAppStore((state) => state.subjects[0]?.weeks.find((entry) => entry.id === weekId))

  const run = (scope: 'day' | 'week') => {
    const result = scope === 'day' && day ? resetDayProgress(weekId, day) : resetProgress('week', weekId)
    toast(result.message, result.ok ? 'success' : 'error', 6000)
    setArmed(null)
  }

  return (
    <div className="mt-2 border-t border-line pt-2" aria-label="Review or reset">
      <div className="flex flex-wrap items-center gap-1.5">
        <a className="link text-[0.75rem]" href="#/practice">
          Review again
        </a>
        {day ? (
          <Button variant="ghost" size="sm" icon={<RotateCcw size={12} />} onClick={() => setArmed('day')}>
            Reset lesson {day}
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" icon={<RotateCcw size={12} />} onClick={() => setArmed('week')}>
          Reset week
        </Button>
      </div>

      {armed ? (
        <div role="alert" className="mt-2 rounded-lg border border-bad/30 bg-bad-soft px-2.5 py-2">
          <p className="text-[0.75rem] leading-relaxed">
            {armed === 'day' && day
              ? `Reset lesson ${day}: checks, its daily proof and Explore sessions are cleared. The week checkpoint and concept history stay.`
              : `Reset Week ${week?.weekNumber ?? ''}: checks, checkpoint mastery, concept proof progress, cards and Explore sessions for this week are cleared. Later weeks may lock again.`}
          </p>
          <p className="faint mt-1 text-[0.75rem]">Content is untouched. Undo restores it.</p>
          <div className="mt-1.5 flex gap-1.5">
            <Button variant="danger" size="sm" onClick={() => run(armed)}>
              Yes, reset
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setArmed(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
