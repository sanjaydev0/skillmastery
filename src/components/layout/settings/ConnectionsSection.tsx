import { useState, useSyncExternalStore } from 'react'
import { KeyRound, Smartphone, Sparkles, Trash2 } from 'lucide-react'
import { useUiStore } from '../../../store/uiStore'
import { useAiKey } from '../../../hooks/useAiKey'
import {
  AI_MAX_OUTPUT_TOKENS,
  AI_MAX_PROMPT_CHARS,
  AI_MODEL_LABEL,
  clearAiKey,
  setAiKey,
} from '../../../services/ai'
import { getInstallState, promptInstall, subscribeInstall } from '../../../services/install'
import { Badge, Button, InlineError, SectionHead } from '../../ui/primitives'
import { CloudSyncSection } from '../CloudSyncSection'

/** Optional integrations: the AI key, cloud sync and the install prompt. */
export function ConnectionsSection() {
  const toast = useUiStore((state) => state.toast)
  const aiKey = useAiKey()
  const install = useSyncExternalStore(subscribeInstall, getInstallState)
  const [aiDraft, setAiDraft] = useState('')
  const [aiError, setAiError] = useState('')
  const [installing, setInstalling] = useState(false)

  const saveAiKey = () => {
    const key = aiDraft.trim()
    if (key.length < 8) {
      setAiError('Paste the full Velona key. It is usually longer than eight characters.')
      return
    }
    setAiKey(key)
    setAiDraft('')
    setAiError('')
    toast('Velona key saved in this browser only. It is not part of your backups.', 'success', 6000)
  }

  const forgetAiKey = () => {
    clearAiKey()
    setAiDraft('')
    setAiError('')
    toast('Velona key removed from this browser.', 'info', 4500)
  }

  const runInstall = async () => {
    setInstalling(true)
    const outcome = await promptInstall()
    setInstalling(false)
    if (outcome === 'accepted') {
      toast('Install accepted. SkillMastery will appear on your home screen.', 'success', 6000)
    } else if (outcome === 'dismissed') {
      toast('Install cancelled. You can use the browser menu to add it later.', 'info', 5000)
    } else {
      toast('The install prompt is not ready yet. Use the browser menu, Add to Home screen.', 'info', 6500)
    }
  }

  return (
    <>
      <section>
        <SectionHead
          title="AI helper"
          meta="Velona, optional"
          action={<Badge tone={aiKey ? 'good' : 'neutral'}>{aiKey ? 'Key saved' : 'Not configured'}</Badge>}
        />
        <div className="rounded-[var(--radius-item)] bg-s2 p-3">
          <div className="flex items-start gap-2.5">
            <span className="grid h-9 w-9 flex-none place-items-center rounded-xl border border-accent/25 bg-accent-soft text-accent">
              <Sparkles size={17} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <KeyRound size={13} className="text-t3" aria-hidden />
                <p className="text-[0.75rem] font-semibold">Prompt runner and skill blueprints</p>
              </div>
              <p className="muted mt-1 text-[0.75rem] leading-relaxed">
                Optional. Run a rendered prompt against {AI_MODEL_LABEL} from the Practice, Prompts tab, or write a
                small skill blueprint when you add a track. The key is stored in this browser and sent to Velona only
                when you press Run.
              </p>
              <label className="label mt-2.5" htmlFor="ai-key">
                Velona API key
              </label>
              <input
                id="ai-key"
                className="input"
                type="password"
                value={aiDraft}
                onChange={(event) => {
                  setAiDraft(event.target.value)
                  setAiError('')
                }}
                placeholder={aiKey ? 'Saved key, paste a new one to replace it' : 'Paste your key from velona.in'}
                autoComplete="off"
                spellCheck={false}
              />
              {aiError ? <InlineError>{aiError}</InlineError> : null}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button size="sm" variant="primary" onClick={saveAiKey} disabled={!aiDraft.trim()}>
                  Save key
                </Button>
                {aiKey ? (
                  <Button size="sm" variant="outline" icon={<Trash2 size={13} />} onClick={forgetAiKey}>
                    Forget key
                  </Button>
                ) : null}
                <a className="link text-[0.75rem]" href="https://velona.in" target="_blank" rel="noreferrer">
                  Get a Velona key
                </a>
              </div>
              <p className="faint mt-1.5 text-[0.75rem] leading-relaxed">
                Prompt cap {AI_MAX_PROMPT_CHARS.toLocaleString()} characters, output cap{' '}
                {AI_MAX_OUTPUT_TOKENS.toLocaleString()} tokens. The same-origin proxy forwards the key per request
                and does not store or log it. Keys never enter JSON backups or Obsidian exports.
              </p>
            </div>
          </div>
        </div>
      </section>

      <CloudSyncSection />

      <section>
        <SectionHead title="Install app" meta="Home screen, offline" />
        <div className="rounded-[var(--radius-item)] bg-s2 p-3">
          <div className="flex items-start gap-2.5">
            <span className="grid h-9 w-9 flex-none place-items-center rounded-xl border border-accent/25 bg-accent-soft text-accent">
              <Smartphone size={17} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[0.75rem] font-semibold">SkillMastery on this device</p>
                <Badge tone={install.installed ? 'good' : install.canInstall ? 'accent' : 'neutral'}>
                  {install.installed ? 'Installed' : install.canInstall ? 'Ready' : 'Browser install'}
                </Badge>
              </div>
              <p className="muted mt-1 text-[0.75rem] leading-relaxed">
                {install.installed
                  ? 'Running as an installed app. Launch it from your home screen; it opens offline after the first load.'
                  : 'Adds a standalone home-screen icon and caches the app shell so your local study data opens without a connection.'}
              </p>
              {install.canInstall ? (
                <Button
                  size="sm"
                  variant="primary"
                  className="mt-2"
                  icon={<Smartphone size={13} />}
                  loading={installing}
                  onClick={() => void runInstall()}
                >
                  Install app
                </Button>
              ) : null}
              {!install.installed && !install.canInstall ? (
                <div className="mt-2 rounded-lg border border-line bg-s1 px-2.5 py-2">
                  <p className="faint text-[0.75rem] leading-relaxed">
                    <strong className="text-t2">Android Chrome:</strong> menu, Add to Home screen (or Install app).{' '}
                    <strong className="text-t2">iPhone Safari:</strong> Share, Add to Home Screen.
                  </p>
                  <p className="faint mt-1 text-[0.75rem] leading-relaxed">
                    Chrome offers its install prompt once the app has been opened over HTTPS or localhost and the
                    offline service worker is active.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
