import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { Button } from '../ui/primitives'
import { YouSection } from './settings/YouSection'
import { TracksSection } from './settings/TracksSection'
import { DataSection } from './settings/DataSection'
import { ConnectionsSection } from './settings/ConnectionsSection'

/**
 * One scroll, four groups: You, Tracks, Data, Connections.
 *
 * Every control is device-local or exportable; nothing here requires an
 * account. The sections own their own state so this file stays a shell.
 */
export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  return (
    <Sheet
      title="Settings"
      meta="Local-first control panel"
      onClose={onClose}
      footer={
        <>
          <span className="faint mr-auto hidden items-center gap-1.5 text-[0.75rem] sm:flex">
            {online ? <Wifi size={11} /> : <WifiOff size={11} />}
            {online ? 'Network available' : 'Offline'}, app data stays on this device
          </span>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <YouSection />
        <TracksSection />
        <DataSection />
        <ConnectionsSection />
      </div>
    </Sheet>
  )
}
