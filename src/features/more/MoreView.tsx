import {
  ArchiveRestore,
  CalendarDays,
  Check,
  HelpCircle,
  Library,
  Redo2,
  Settings,
  TrendingUp,
  Undo2,
} from 'lucide-react'
import { ListGroup, ListRow } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAppStore } from '../../store/AppStore'
import { useSyncStore } from '../../store/syncStore'
import { useUiStore } from '../../store/uiStore'
import { useRedoDepth, useUndoDepth } from '../../hooks/useHistoryDepth'
import { CloudSyncButton } from '../../components/layout/CloudSyncButton'
import { SavedIndicator } from '../../components/layout/SavedIndicator'

/**
 * The phone's overflow screen. The four primary destinations live in the tab
 * bar; everything the learner reaches less often is a grouped list here, and
 * every row either navigates or opens a sheet the app already owns.
 */
export function MoreView() {
  const subjects = useAppStore((state) => state.subjects)
  const activeSubjectId = useAppStore((state) => state.activeSubjectId)
  const setActiveSubject = useAppStore((state) => state.setActiveSubject)
  const trash = useAppStore((state) => state.trash)
  const undo = useAppStore((state) => state.undo)
  const redo = useAppStore((state) => state.redo)
  const openSettings = useUiStore((state) => state.openSettings)
  const openTrash = useUiStore((state) => state.openTrash)
  const undoDepth = useUndoDepth()
  const redoDepth = useRedoDepth()
  const syncConfigured = useSyncStore((state) => state.configured)
  const syncPhase = useSyncStore((state) => state.phase)
  const syncEmail = useSyncStore((state) => state.email)

  const syncDetail = !syncConfigured
    ? 'Optional. This build has no cloud project connected.'
    : syncEmail
      ? `Signed in as ${syncEmail}`
      : 'Signed out. Progress stays on this device.'
  const syncValue = !syncConfigured || !syncEmail ? 'Off' : syncPhase === 'syncing' ? 'Syncing' : 'On'

  return (
    <>
      <PageHeader title="More" meta="Library, records and app controls" />

      <div className="space-y-6">
        <ListGroup header="Library and records">
          <ListRow
            href="#/library"
            title="Library"
            detail="Docs, videos and books"
            icon={<Library size={18} />}
            chevron
          />
          <ListRow
            href="#/progress"
            title="Progress"
            detail="Marks and exports"
            icon={<TrendingUp size={18} />}
            chevron
          />
          <ListRow
            href="#/help"
            title="Help"
            detail="How the app works"
            icon={<HelpCircle size={18} />}
            chevron
          />
        </ListGroup>

        <ListGroup header="Learning track" footer="Each track keeps its own weeks, concepts and deck.">
          {subjects.map((subject) => {
            const active = subject.id === activeSubjectId
            return (
              <ListRow
                key={subject.id}
                title={subject.name}
                detail={`${subject.weeks.length} weeks, ${subject.concepts.length} concepts`}
                selected={active}
                onClick={() => setActiveSubject(subject.id)}
                trailing={active ? <Check size={18} className="text-accent" aria-hidden /> : undefined}
              />
            )
          })}
        </ListGroup>

        <ListGroup header="App">
          <ListRow
            title="Settings"
            detail="Theme, backup and reset"
            icon={<Settings size={18} />}
            onClick={openSettings}
            chevron
          />
          <ListRow
            title="Recently deleted"
            detail="Restore a deleted week or card"
            icon={<ArchiveRestore size={18} />}
            onClick={openTrash}
            value={trash.length > 0 ? trash.length : 'Empty'}
            chevron
          />
          <ListRow
            href="#/start"
            title="Setup"
            detail="Session length and text size"
            icon={<CalendarDays size={18} />}
            chevron
          />
        </ListGroup>

        <ListGroup header="This device">
          <ListRow title="Saved on this device" detail="IndexedDB, offline first" trailing={<SavedIndicator compact />} />
          <ListRow title="Cloud sync" detail={syncDetail} value={syncValue} trailing={<CloudSyncButton />} />
        </ListGroup>

        <ListGroup header="This session" footer="History clears when the page reloads.">
          <ListRow
            title="Undo"
            icon={<Undo2 size={18} />}
            onClick={undo}
            disabled={undoDepth === 0}
            value={undoDepth > 0 ? undoDepth : undefined}
          />
          <ListRow
            title="Redo"
            icon={<Redo2 size={18} />}
            onClick={redo}
            disabled={redoDepth === 0}
            value={redoDepth > 0 ? redoDepth : undefined}
          />
        </ListGroup>
      </div>
    </>
  )
}
