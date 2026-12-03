import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  ArchiveRestore,
  Database,
  Download,
  FileJson,
  FileText,
  HardDrive,
  NotebookPen,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import type { AppData } from '../../../types/schema'
import { useAppStore } from '../../../store/AppStore'
import { useUiStore } from '../../../store/uiStore'
import { migrateAppData, parseBackupJson } from '../../../services/validation'
import {
  isStorageTight,
  requestPersistentStorage,
  storageEstimate,
  type StorageEstimate,
} from '../../../services/storage'
import { exportBackupJson, exportObsidianMarkdown, exportRecordMarkdown } from '../../../services/exports'
import { formatBytes } from '../../../lib/utils'
import { formatDateTime } from '../../../lib/dates'
import { Alert, Badge, Button, ProgressBar, SectionHead, Spinner } from '../../ui/primitives'

const WEEK_MS = 7 * 86_400_000

interface PendingImport {
  data: AppData
  exportedAt?: string
}

/** Storage health, the three exports, restore, Recently deleted and reset. */
export function DataSection() {
  const schemaVersion = useAppStore((state) => state.schemaVersion)
  const seedVersion = useAppStore((state) => state.seedVersion)
  const prefs = useAppStore((state) => state.prefs)
  const importData = useAppStore((state) => state.importData)
  const trash = useAppStore((state) => state.trash)
  const resetToSeed = useAppStore((state) => state.resetToSeed)
  const activeSubject = useAppStore(
    (state) => state.subjects.find((subject) => subject.id === state.activeSubjectId) ?? state.subjects[0],
  )
  const toast = useUiStore((state) => state.toast)
  const openTrash = useUiStore((state) => state.openTrash)

  const inputRef = useRef<HTMLInputElement>(null)
  const [estimate, setEstimate] = useState<StorageEstimate | null>(null)
  const [estimateLoading, setEstimateLoading] = useState(true)
  const [protecting, setProtecting] = useState(false)
  const [pending, setPending] = useState<PendingImport | null>(null)
  const [importError, setImportError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    let alive = true
    void storageEstimate().then((value) => {
      if (!alive) return
      setEstimate(value)
      setEstimateLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  const backupStale = !prefs.lastExportAt || Date.now() - prefs.lastExportAt > WEEK_MS
  const tight = isStorageTight(estimate?.usage ?? 0, estimate?.quota ?? 0)

  const runBackup = () => {
    const result = exportBackupJson()
    toast(
      `Backup downloaded, ${result.subjects} track${result.subjects === 1 ? '' : 's'} included. Store it off-device.`,
      'success',
      6000,
    )
  }

  const runObsidian = () => {
    const result = exportObsidianMarkdown()
    toast(
      `Obsidian export downloaded, ${result.concepts} concept${result.concepts === 1 ? '' : 's'}.`,
      'success',
      5200,
    )
  }

  const runRecord = () => {
    exportRecordMarkdown()
    toast('The record downloaded as skillmastery-record.md. It is readable, not a backup.', 'success', 5600)
  }

  const protect = async () => {
    setProtecting(true)
    const granted = await requestPersistentStorage()
    const next = await storageEstimate()
    setEstimate(next)
    setProtecting(false)
    toast(
      granted
        ? 'Persistent storage granted. The browser will not evict this data automatically.'
        : 'The browser declined persistent storage. Export JSON backups regularly.',
      granted ? 'success' : 'info',
      6000,
    )
  }

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImportError('')
    setPending(null)
    try {
      const raw = await file.text()
      const parsed = parseBackupJson(raw)
      const migrated = migrateAppData(parsed.data)
      setPending({ data: migrated, exportedAt: parsed.exportedAt })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown validation error'
      setImportError(message.length > 260 ? `${message.slice(0, 260)}…` : message)
    }
  }

  const applyImport = (mode: 'replace' | 'merge') => {
    if (!pending) return
    const tracks = pending.data.subjects.length
    const concepts = pending.data.subjects.reduce((sum, entry) => sum + entry.concepts.length, 0)
    importData(pending.data, mode)
    setPending(null)
    toast(
      mode === 'replace'
        ? `Backup restored: ${tracks} track${tracks === 1 ? '' : 's'}, ${concepts} concept${concepts === 1 ? '' : 's'}.`
        : `Backup merged: ${tracks} track${tracks === 1 ? '' : 's'} reconciled by id.`,
      'success',
      6500,
    )
  }

  return (
    <>
      <section>
        <SectionHead title="Storage" meta="Truthful, local, exportable" />
        <div className="rounded-[var(--radius-item)] bg-s2 p-3">
          {estimateLoading ? (
            <div className="flex items-center gap-2 text-[0.75rem] text-t3">
              <Spinner size={14} /> Reading browser storage…
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HardDrive size={15} className="text-t2" aria-hidden />
                  <div>
                    <p className="text-[0.75rem] font-semibold">
                      {estimate?.usage ? formatBytes(estimate.usage) : 'No measurable data'}
                      {estimate?.quota ? (
                        <span className="faint font-normal"> of ~{formatBytes(estimate.quota)} quota</span>
                      ) : null}
                    </p>
                    <p className="faint text-[0.75rem]">Sharded IndexedDB, versioned JSON backups</p>
                  </div>
                </div>
                <Badge tone={estimate?.persisted ? 'good' : 'neutral'}>
                  {estimate?.persisted ? 'Persistent' : 'Best effort'}
                </Badge>
              </div>
              {estimate?.quota ? (
                <ProgressBar
                  value={estimate.usage / estimate.quota}
                  tone={estimate.usage / estimate.quota > 0.8 ? 'warn' : 'accent'}
                  className="mt-2.5"
                  label="Storage used"
                />
              ) : null}
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<ShieldCheck size={13} />}
                  onClick={() => void protect()}
                  loading={protecting}
                  disabled={estimate?.persisted}
                >
                  {estimate?.persisted ? 'Storage protected' : 'Request persistent storage'}
                </Button>
                <span className="faint self-center text-[0.75rem]">
                  Protection asks the browser to keep this origin from automatic eviction.
                </span>
              </div>
              <p className="faint mt-3 border-t border-line pt-2.5 text-[0.75rem] leading-relaxed">
                Progress is saved in shards: one per track, one per recall ledger, one per week of day cards. The
                browser reports how much of its own quota these use. Above 80% you get a reminder to export a
                backup. Nothing is deleted to meet a limit.
              </p>
              {tight ? (
                <p className="mt-2 rounded-lg border border-warn/30 bg-warn-soft px-2 py-1.5 text-[0.75rem] text-t1">
                  This device is close to its browser storage quota. Export a JSON backup, then delete a track or a
                  week you no longer need.
                </p>
              ) : null}
            </>
          )}
        </div>
      </section>

      <section>
        <SectionHead
          title="Backup & restore"
          meta="Your only safety net"
          action={
            <Badge tone={backupStale ? 'warn' : 'good'}>
              {prefs.lastExportAt ? formatDateTime(prefs.lastExportAt) : 'Never exported'}
            </Badge>
          }
        />
        {backupStale ? (
          <Alert tone="warn" icon={<Database size={15} />} title="A JSON backup is overdue">
            <p>
              Storage is device-local. A browser reset, profile wipe or uninstall removes this data. Export a backup
              and keep it outside this machine.
            </p>
          </Alert>
        ) : null}
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div className="rounded-[var(--radius-item)] bg-s2 p-3">
            <div className="flex items-center gap-2">
              <FileJson size={15} className="text-accent" aria-hidden />
              <p className="text-[0.75rem] font-semibold">Full JSON backup</p>
            </div>
            <p className="muted mt-1 text-[0.75rem] leading-relaxed">
              Every track, week, concept, card, SRS state, daily proof, checkpoint attempt, override and preference.
            </p>
            <Button size="sm" variant="primary" className="mt-2 w-full" icon={<Download size={13} />} onClick={runBackup}>
              Export backup
            </Button>
          </div>
          <div className="rounded-[var(--radius-item)] bg-s2 p-3">
            <div className="flex items-center gap-2">
              <FileText size={15} className="text-info" aria-hidden />
              <p className="text-[0.75rem] font-semibold">Obsidian notes</p>
            </div>
            <p className="muted mt-1 text-[0.75rem] leading-relaxed">
              Active track as Markdown: phases, weeks, concepts, proofs and the reading canon.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2 w-full"
              icon={<Download size={13} />}
              onClick={runObsidian}
            >
              Export .md
            </Button>
          </div>
        </div>

        <div className="mt-2 rounded-[var(--radius-item)] bg-s2 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2">
              <NotebookPen size={15} className="mt-0.5 flex-none text-good" aria-hidden />
              <div className="min-w-0">
                <p className="text-[0.75rem] font-semibold">The record</p>
                <p className="muted mt-1 text-[0.75rem] leading-relaxed">
                  A readable log of what you proved: each week&apos;s days, concepts, checkpoint and review note. It
                  is not a backup and cannot be imported.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="flex-none"
              icon={<Download size={13} />}
              onClick={runRecord}
            >
              Export the record
            </Button>
          </div>
        </div>

        <div className="mt-2 rounded-[var(--radius-item)] bg-s2 p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[0.75rem] font-semibold">Restore from a JSON backup</p>
              <p className="muted mt-0.5 text-[0.75rem]">
                Validated against the current schema before anything is written. Corrupt files are rejected.
              </p>
            </div>
            <Upload size={15} className="flex-none text-t3" aria-hidden />
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void readFile(event)}
          />
          <Button
            size="sm"
            variant="soft"
            className="mt-2"
            icon={<Upload size={13} />}
            onClick={() => inputRef.current?.click()}
          >
            Choose backup file
          </Button>

          {importError ? (
            <p
              className="mt-2 rounded-[var(--radius-item)] bg-bad-soft px-2.5 py-2 text-[0.75rem] leading-relaxed text-bad"
              role="alert"
            >
              Import rejected: {importError}
            </p>
          ) : null}

          {pending ? (
            <div className="mt-2 rounded-lg border border-accent/25 bg-accent-soft p-2.5">
              <p className="text-[0.75rem] font-semibold">Backup validated</p>
              <p className="muted mt-0.5 text-[0.75rem] leading-relaxed">
                {pending.data.subjects.length} track
                {pending.data.subjects.length === 1 ? '' : 's'},{' '}
                {pending.data.subjects.reduce((sum, entry) => sum + entry.concepts.length, 0)} concepts,{' '}
                {pending.data.subjects.reduce((sum, entry) => sum + entry.cards.length, 0)} cards
                {pending.exportedAt ? `, exported ${formatDateTime(Date.parse(pending.exportedAt))}` : ''}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="danger" onClick={() => applyImport('replace')}>
                  Replace everything
                </Button>
                <Button size="sm" variant="outline" onClick={() => applyImport('merge')}>
                  Merge by id
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section>
        <SectionHead
          title="Recently deleted"
          meta="Restore a week or a track"
          action={<Badge tone={trash.length > 0 ? 'warn' : 'neutral'}>{trash.length} saved</Badge>}
        />
        <div className="rounded-[var(--radius-item)] bg-s2 p-3">
          <p className="text-[0.75rem] font-semibold">Deleting is recoverable</p>
          <p className="faint mt-0.5 text-[0.75rem] leading-relaxed">
            A deleted week keeps its concepts, cards and graph edges. A deleted track keeps its weeks and loops. The
            last 20 deletions wait here on this device.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" icon={<ArchiveRestore size={13} />} onClick={openTrash}>
              {trash.length > 0 ? `Open recently deleted (${trash.length})` : 'Open recently deleted'}
            </Button>
            <span className="faint text-[0.75rem]">Nothing is sent anywhere.</span>
          </div>
        </div>
      </section>

      <section>
        <SectionHead title="Reset" meta="Danger zone" />
        <div className="rounded-[var(--radius-item)] bg-bad-soft p-3">
          <p className="text-[0.75rem] font-semibold text-bad">Reset to the seed curriculum</p>
          <p className="muted mt-1 text-[0.75rem] leading-relaxed">
            Deletes every custom track, concept, card, check-in, override and reading update, then restores the
            original 24-week track. Theme, text size and your usual session survive. Export first if you are unsure.
          </p>
          {confirmReset ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="danger"
                icon={<RotateCcw size={13} />}
                onClick={() => {
                  resetToSeed()
                  setConfirmReset(false)
                  toast('All data reset to the seed curriculum.', 'info', 6000)
                }}
              >
                Yes, reset everything
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="danger"
              className="mt-2"
              icon={<RotateCcw size={13} />}
              onClick={() => setConfirmReset(true)}
            >
              Reset to seed
            </Button>
          )}
        </div>
      </section>

      <div className="border-t border-line pt-3">
        <p className="faint text-[0.75rem] leading-relaxed">
          {activeSubject?.shortName ?? 'This track'}, schema v{schemaVersion}, seed v{seedVersion}. No account, no
          analytics, no network requests for app data. Exports are generated in your browser.
        </p>
      </div>
    </>
  )
}
