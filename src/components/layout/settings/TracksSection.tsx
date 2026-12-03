import { Plus } from 'lucide-react'
import type { TrackStatus } from '../../../types/schema'
import { useAppStore } from '../../../store/AppStore'
import { useUiStore } from '../../../store/uiStore'
import { Badge, Button, SectionHead } from '../../ui/primitives'
import { ListGroup, ListRow } from '../../ui/List'

const STATUS_LABEL: Record<TrackStatus, string> = {
  active: 'Active',
  backlog: 'Later',
  archived: 'Archived',
}

/** Every track, the same rows the switcher uses, and the same actions sheet. */
export function TracksSection() {
  const subjects = useAppStore((state) => state.subjects)
  const activeId = useAppStore((state) => state.activeSubjectId)
  const openTrackActions = useUiStore((state) => state.openTrackActions)
  const openSubjectSheet = useUiStore((state) => state.openSubjectSheet)
  const openLoops = useUiStore((state) => state.openLoops)

  return (
    <>
      <section>
        <SectionHead
          title="Tracks"
          meta="Manage, archive or reset"
          action={<Badge tone="neutral">{subjects.length}</Badge>}
        />
        <ListGroup label="Your tracks">
          {subjects.map((subject) => (
            <ListRow
              key={subject.id}
              title={subject.name}
              detail={`${STATUS_LABEL[subject.status]}, ${subject.weeks.length} weeks, ${subject.loops.length} loops`}
              trailing={
                <Button size="sm" variant="ghost" onClick={() => openTrackActions(subject.id)}>
                  Manage
                </Button>
              }
              selected={subject.id === activeId}
            />
          ))}
        </ListGroup>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="soft" icon={<Plus size={13} />} onClick={openSubjectSheet}>
            Add a skill
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openLoops()}>
            Practice loops
          </Button>
        </div>
        <p className="faint mt-1.5 text-[0.75rem]">
          Archive hides a track from the switcher. Reset progress keeps the weeks and clears the evidence. Delete
          moves the whole track to Recently deleted.
        </p>
      </section>
    </>
  )
}
