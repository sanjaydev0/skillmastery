import { useState } from 'react'
import type { TrackStatus } from '../../types/schema'
import { useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { ListGroup, ListRow } from '../../components/ui/List'
import { Segmented } from '../../components/ui/Segmented'

const STATUS_OPTIONS: { value: TrackStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'backlog', label: 'Later' },
  { value: 'archived', label: 'Archived' },
]

const STATUS_COPY: Record<TrackStatus, string> = {
  active: 'In the switcher, part of the current focus.',
  backlog: 'In the switcher, marked as not now. Nothing is deleted.',
  archived: 'Out of the switcher. Nothing is deleted, and you can restore it here.',
}

/**
 * Three verbs, nothing else: archive, reset progress, delete.
 *
 * Reset and delete both arm first and say exactly what changes. Neither is a
 * permanent loss: reset is undoable, delete sits in Recently deleted.
 */
export function TrackActionsSheet({ trackId, onClose }: { trackId: string; onClose: () => void }) {
  const subject = useAppStore((state) => state.subjects.find((entry) => entry.id === trackId))
  const total = useAppStore((state) => state.subjects.length)
  const setSubjectStatus = useAppStore((state) => state.setSubjectStatus)
  const resetTrackProgress = useAppStore((state) => state.resetTrackProgress)
  const deleteSubject = useAppStore((state) => state.deleteSubject)
  const toast = useUiStore((state) => state.toast)
  const openTrash = useUiStore((state) => state.openTrash)
  const [armed, setArmed] = useState<'reset' | 'delete' | null>(null)

  if (!subject) return null
  const lastTrack = total <= 1

  return (
    <Sheet
      title={subject.name}
      meta="Track settings"
      onClose={onClose}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Done
        </Button>
      }
    >
      <ListGroup label="What this track holds" header="What this track holds">
        <ListRow title="Weeks" value={String(subject.weeks.length)} />
        <ListRow title="Concepts" value={String(subject.concepts.length)} />
        <ListRow title="Recall cards" value={String(subject.cards.length)} />
        <ListRow title="Practice loops" value={String(subject.loops.length)} />
      </ListGroup>

      <div className="mt-5">
        <p className="label">Where this track sits</p>
        <Segmented
          label="Track status"
          value={subject.status}
          options={STATUS_OPTIONS}
          onChange={(status) => {
            setSubjectStatus(subject.id, status)
            toast(
              status === 'archived'
                ? 'Track archived. It is out of the switcher and nothing was deleted.'
                : status === 'backlog'
                  ? 'Track moved to Later. It stays in the switcher.'
                  : 'Track is active again.',
              'info',
              4200,
            )
          }}
        />
        <p className="faint mt-1.5 text-[0.75rem]">{STATUS_COPY[subject.status]}</p>
      </div>

      <div className="mt-5 space-y-2 border-t border-line pt-4">
        <Button
          variant="outline"
          className="w-full"
          disabled={lastTrack}
          onClick={() => setArmed('reset')}
        >
          Reset progress
        </Button>
        <p className="faint text-[0.75rem]">Keeps every week, note, day card and loop. Clears the evidence.</p>

        <Button variant="ghost" className="w-full" disabled={lastTrack} onClick={() => setArmed('delete')}>
          Delete track
        </Button>
        {lastTrack ? (
          <p className="faint text-[0.75rem]">
            This is the only track. Reset progress instead, or create another track first.
          </p>
        ) : (
          <p className="faint text-[0.75rem]">Moves the whole track to Recently deleted, with its loops.</p>
        )}
      </div>

      {armed ? (
        <div role="alert" className="mt-3 rounded-lg border border-bad/30 bg-bad-soft px-2.5 py-2">
          <p className="text-[0.75rem] leading-relaxed">
            {armed === 'reset'
              ? `Reset ${subject.shortName}: checks, checkpoints, day proofs, concept progress, card scheduling, Explore sessions and loop history clear. The current lesson returns to Week 1. Weeks, notes, day cards and loop definitions stay.`
              : `Delete ${subject.shortName}: ${subject.weeks.length} weeks, ${subject.concepts.length} concepts, ${subject.cards.length} cards and ${subject.loops.length} loops move to Recently deleted.`}
          </p>
          <p className="faint mt-1 text-[0.75rem]">
            {armed === 'reset' ? 'Undo restores it.' : 'You can restore it from Recently deleted.'}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (armed === 'reset') {
                  const result = resetTrackProgress(subject.id)
                  toast(result.message, result.ok ? 'success' : 'error', 6000)
                } else {
                  const result = deleteSubject(subject.id)
                  if (!result.ok) {
                    toast(result.message, 'error', 5000)
                  } else {
                    toast(result.message, 'success', 6000, { label: 'Open Recently deleted', onClick: openTrash })
                    onClose()
                    return
                  }
                }
                setArmed(null)
              }}
            >
              {armed === 'reset' ? 'Yes, reset progress' : 'Yes, delete track'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setArmed(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </Sheet>
  )
}
