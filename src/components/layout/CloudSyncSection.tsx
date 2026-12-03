import { useState } from 'react'
import { Activity, Cloud, Copy, LogOut, RefreshCw } from 'lucide-react'
import { Badge, Button, SectionHead } from '../ui/primitives'
import type { Tone } from '../ui/primitives'
import { useSyncStore } from '../../store/syncStore'
import { useUiStore } from '../../store/uiStore'
import {
  signInWithGoogle,
  signOutOfCloud,
  syncNow,
  testSyncAccess,
  type SyncTestResult,
} from '../../services/cloudSync'
import { diagnosisReport, type SyncVerdict } from '../../services/syncDiagnostics'

const VERDICT_TONE: Record<SyncVerdict, Tone> = {
  'not-configured': 'warn',
  'signed-out': 'neutral',
  'read-ok': 'good',
  'rules-denied': 'bad',
  'database-missing': 'bad',
  network: 'warn',
  unknown: 'warn',
}

const VERDICT_LABEL: Record<SyncVerdict, string> = {
  'not-configured': 'Not configured',
  'signed-out': 'Signed out',
  'read-ok': 'Connection good',
  'rules-denied': 'Rules blocked',
  'database-missing': 'No database',
  network: 'Unreachable',
  unknown: 'Needs a look',
}

function timeLabel(at?: number): string {
  if (!at) return 'not yet'
  return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function CloudSyncSection() {
  const { phase, configured, email, lastSyncedAt, error } = useSyncStore()
  const toast = useUiStore((state) => state.toast)
  const [busy, setBusy] = useState(false)
  const [testing, setTesting] = useState(false)
  const [test, setTest] = useState<SyncTestResult | null>(null)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  const runTest = async () => {
    setTesting(true)
    try {
      setTest(await testSyncAccess())
    } finally {
      setTesting(false)
    }
  }

  const copyReport = async () => {
    if (!test) return
    const text = diagnosisReport({
      projectId: test.projectId,
      email: test.email,
      uid: test.uid,
      verdict: test.verdict,
      message: test.message,
      code: test.code,
      lastSyncedAt,
    })
    try {
      await navigator.clipboard.writeText(text)
      toast('Connection details copied.', 'success', 3200)
    } catch {
      toast('Could not copy automatically. Select the details by hand.', 'error', 4200)
    }
  }

  const signedIn = phase === 'synced' || phase === 'syncing' || (phase === 'error' && Boolean(email))

  return (
    <section aria-labelledby="cloud-sync-heading">
      <SectionHead
        title={<span id="cloud-sync-heading">Cloud sync</span>}
        meta="Optional, local-first"
        description="The app works offline with no account. Sign in only if you want the same progress on your laptop and phone."
      />

      <div className="rounded-xl border border-line bg-s2 p-3">
        {!configured ? (
          <>
            <p className="text-[0.75rem] font-semibold">Not configured on this build</p>
            <p className="faint mt-1 text-[0.75rem] leading-relaxed">
              Add the four public Firebase values (project settings, web app) as Vercel environment
              variables, then redeploy. Nothing is uploaded until those values exist.
            </p>
          </>
        ) : signedIn ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud size={15} className="text-t2" aria-hidden />
                <div>
                  <p className="text-[0.75rem] font-semibold">{email ?? 'Signed in'}</p>
                  <p className="faint text-[0.75rem]">
                    Last sync {timeLabel(lastSyncedAt)}, merged, never overwritten
                  </p>
                </div>
              </div>
              <Badge
                tone={
                  phase === 'synced'
                    ? 'good'
                    : phase === 'error'
                      ? 'bad'
                      : 'neutral'
                }
              >
                {phase === 'syncing' ? 'Syncing' : phase === 'error' ? 'Error' : 'Synced'}
              </Badge>
            </div>

            {error ? (
              <p className="mt-2 rounded-lg border border-bad/30 bg-bad-soft px-2 py-1.5 text-[0.75rem] text-t1">
                {error}
              </p>
            ) : null}

            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                icon={<RefreshCw size={13} />}
                loading={busy || phase === 'syncing'}
                onClick={() => void run(syncNow)}
              >
                Sync now
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<LogOut size={13} />}
                onClick={() => void run(signOutOfCloud)}
              >
                Sign out
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[0.75rem] font-semibold">Keep progress across devices</p>
            <p className="faint mt-1 text-[0.75rem] leading-relaxed">
              Use the same Google account on any number of phones and laptops. Checks, proofs,
              cards and day cards merge. Your planner, theme and AI key stay on each device.
            </p>
            <p className="faint mt-1.5 text-[0.75rem] leading-relaxed">
              Android: if sign-in keeps returning to the app, sign in once in Chrome at
              skillmastery-jay.vercel.app, then reopen the installed app.
            </p>
            {error ? (
              <p className="mt-2 rounded-lg border border-bad/30 bg-bad-soft px-2 py-1.5 text-[0.75rem] text-t1">
                {error}
              </p>
            ) : null}
            <Button
              className="mt-2.5"
              size="sm"
              variant="primary"
              icon={<Cloud size={13} />}
              loading={busy}
              onClick={() => void run(signInWithGoogle)}
            >
              Sign in with Google
            </Button>
          </>
        )}

        <div className="mt-3 border-t border-line pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              icon={<Activity size={13} />}
              loading={testing}
              onClick={() => void runTest()}
            >
              Test connection
            </Button>
            {test ? <Badge tone={VERDICT_TONE[test.verdict]}>{VERDICT_LABEL[test.verdict]}</Badge> : null}
          </div>
          {test ? (
            <>
              <p className="mt-2 text-[0.75rem] leading-relaxed text-t1">{test.message}</p>
              <p className="faint mt-1 text-[0.75rem]">
                Project {test.projectId || 'not configured'}, {test.email ?? 'signed out'}
                {test.code ? `, ${test.code}` : ''}.
              </p>
              <Button size="sm" variant="ghost" icon={<Copy size={13} />} className="mt-1" onClick={() => void copyReport()}>
                Copy details
              </Button>
            </>
          ) : (
            <p className="faint mt-1.5 text-[0.75rem] leading-relaxed">
              Checks the configuration, the signed-in account and the Firestore rules in one read. Sign in first for a
              full result.
            </p>
          )}
        </div>

        <p className="faint mt-3 border-t border-line pt-2.5 text-[0.75rem] leading-relaxed">
          Only progress and day cards are uploaded. The AI key never leaves this device.
          Deleting a week is honoured by the merge; a permanent purge is final.
        </p>
      </div>
    </section>
  )
}
