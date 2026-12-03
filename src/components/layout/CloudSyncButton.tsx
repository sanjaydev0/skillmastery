import { Cloud, CloudOff, RefreshCw, TriangleAlert } from 'lucide-react'
import { IconButton } from '../ui/primitives'
import { useSyncStore } from '../../store/syncStore'
import { useUiStore } from '../../store/uiStore'
import { signInWithGoogle, syncNow } from '../../services/cloudSync'
import { cn } from '../../lib/utils'

/**
 * Sync sits beside Settings, on the phone and on the rail. Signed out, it is the
 * one accented utility: signing in is the only way to reach the feature. Signed
 * in, it is quiet. A failure turns it amber and says what to fix.
 */
export function CloudSyncButton() {
  const phase = useSyncStore((state) => state.phase)
  const configured = useSyncStore((state) => state.configured)
  const email = useSyncStore((state) => state.email)
  const error = useSyncStore((state) => state.error)
  const openSettings = useUiStore((state) => state.openSettings)

  if (!configured) return null

  const syncing = phase === 'syncing'
  const failed = phase === 'error'
  const signedIn = Boolean(email) && phase !== 'signed-out'
  const signedOut = !signedIn && !failed

  const label = syncing
    ? 'Syncing progress'
    : failed
      ? `Cloud sync needs attention. ${error ?? 'Open Settings for details.'}`
      : signedIn
        ? `Synced as ${email}. Sync now.`
        : 'Sign in to sync progress across devices'

  const onClick = () => {
    if (syncing) return
    if (failed) {
      openSettings()
      return
    }
    if (signedIn) {
      void syncNow()
      return
    }
    void signInWithGoogle()
  }

  return (
    <IconButton
      label={label}
      title={label}
      onClick={onClick}
      className={cn(
        signedOut && 'border-accent/30 bg-accent-soft text-accent',
        failed && 'border-warn/40 bg-warn-soft text-warn',
      )}
    >
      {syncing ? (
        <RefreshCw size={17} className="animate-spin motion-reduce:animate-none" />
      ) : failed ? (
        <TriangleAlert size={17} />
      ) : signedIn ? (
        <Cloud size={17} />
      ) : (
        <CloudOff size={17} />
      )}
    </IconButton>
  )
}
