import { useState } from 'react'
import { Archive, ArchiveRestore, Minus, Plus, Trash2 } from 'lucide-react'
import type { LoopRating } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { formatEstimate } from '../../engine/estimates'
import { MAX_LOOP_NOTE_CHARS } from '../../engine/loops'
import { LoopFormSheet } from './LoopFormSheet'

const RATINGS: { value: LoopRating; label: string }[] = [
  { value: 'hard', label: 'Hard' },
  { value: 'steady', label: 'Steady' },
  { value: 'easy', label: 'Easy' },
]

const CADENCE_COPY: Record<string, string> = {
  daily: 'Every day',
  weekdays: 'Weekdays',
  flexible: 'Any time',
}

export function LoopDetailSheet({ loopId, onClose }: { loopId: string; onClose: () => void }) {
  const subject = useActiveSubject()
  const logLoop = useAppStore((state) => state.logLoop)
  const updateLoop = useAppStore((state) => state.updateLoop)
  const setLoopArchived = useAppStore((state) => state.setLoopArchived)
  const deleteLoop = useAppStore((state) => state.deleteLoop)
  const toast = useUiStore((state) => state.toast)
  const [note, setNote] = useState('')
  const [armed, setArmed] = useState(false)
  const [editing, setEditing] = useState(false)

  const loop = subject.loops.find((entry) => entry.id === loopId)
  if (!loop) return null
  if (editing) return <LoopFormSheet loop={loop} onClose={() => setEditing(false)} />

  const log = (rating: LoopRating) => {
    const result = logLoop(loop.id, rating, note)
    toast(result.message, result.ok ? 'success' : 'error', 4000)
    if (result.ok) onClose()
  }

  return (
    <Sheet
      title={loop.title}
      meta={`${CADENCE_COPY[loop.cadence] ?? 'Any time'}, ${formatEstimate(loop.estimate)}, level ${loop.level}`}
      onClose={onClose}
      footer={
        <Button variant="soft" onClick={() => setEditing(true)}>
          Edit this loop
        </Button>
      }
    >
      {loop.instruction ? (
        <p className="mb-4 text-[0.9375rem] leading-relaxed text-t2">{loop.instruction}</p>
      ) : null}

      <p className="label">How did it feel?</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {RATINGS.map((rating) => (
          <button
            key={rating.value}
            type="button"
            className="btn btn-outline"
            data-tone={rating.value}
            onClick={() => log(rating.value)}
          >
            {rating.label}
          </button>
        ))}
      </div>
      <p className="faint mt-2 text-[0.75rem]">
        One tap is the whole log. A second tap today replaces the rating.
      </p>

      <label className="label mt-4 block" htmlFor="loop-note">
        Add a note, if you want one
      </label>
      <textarea
        id="loop-note"
        className="input mt-1.5 min-h-[72px]"
        value={note}
        maxLength={MAX_LOOP_NOTE_CHARS}
        onChange={(event) => setNote(event.target.value)}
        placeholder="What was hard, or what clicked?"
      />

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4">
        <div>
          <p className="text-[0.875rem] font-semibold">Level {loop.level}</p>
          <p className="faint text-[0.75rem]">
            {loop.consecutiveEasyCount} easy in a row. Five is a signal to tighten the drill.
          </p>
        </div>
        <div className="flex flex-none gap-1">
          <Button
            variant="ghost"
            size="sm"
            aria-label="Lower the level"
            disabled={loop.level <= 1}
            onClick={() => updateLoop(loop.id, { level: Math.max(1, loop.level - 1) })}
          >
            <Minus size={14} aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Raise the level"
            disabled={loop.level >= 5}
            onClick={() => updateLoop(loop.id, { level: Math.min(5, loop.level + 1) })}
          >
            <Plus size={14} aria-hidden />
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          icon={loop.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
          onClick={() => {
            setLoopArchived(loop.id, !loop.archived)
            toast(loop.archived ? 'Loop restored.' : 'Loop archived. It stops appearing as due.', 'info', 4000)
            onClose()
          }}
        >
          {loop.archived ? 'Restore loop' : 'Archive loop'}
        </Button>
        <Button variant="ghost" size="sm" icon={<Trash2 size={14} />} onClick={() => setArmed(true)}>
          Delete loop
        </Button>
      </div>

      {armed ? (
        <div role="alert" className="mt-3 rounded-lg border border-bad/30 bg-bad-soft px-2.5 py-2">
          <p className="text-[0.75rem] leading-relaxed">
            Delete “{loop.title}” and its {loop.logs.length} logged
            {loop.logs.length === 1 ? ' session' : ' sessions'}? Undo restores both.
          </p>
          <div className="mt-1.5 flex gap-1.5">
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                deleteLoop(loop.id)
                toast('Loop deleted. Undo restores it.', 'success', 4000)
                onClose()
              }}
            >
              Yes, delete
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setArmed(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </Sheet>
  )
}
