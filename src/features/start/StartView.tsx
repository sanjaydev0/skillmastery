import { useState } from 'react'
import { BookOpen, Hammer, Play, ShieldCheck, Trash2 } from 'lucide-react'
import type { SessionAllowance } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { navigate } from '../../lib/router'
import { useAiKey } from '../../hooks/useAiKey'
import { clearAiKey, setAiKey } from '../../services/ai'
import { Button, InlineError } from '../../components/ui/primitives'
import { PageHeader } from '../../components/ui/PageHeader'
import { Segmented } from '../../components/ui/Segmented'

const ALLOWANCES: SessionAllowance[] = [20, 45, 60, 120]
const STEP_COUNT = 3

/**
 * Day 0 is three questions, one per screen: what the week is made of, how long
 * a sitting is, and an optional AI key. Every step can be skipped, and both
 * finishing and skipping open Today — the setup never blocks the course.
 */
export function StartView() {
  const subject = useActiveSubject()
  const planner = useAppStore((state) => state.planner)
  const updatePlanner = useAppStore((state) => state.updatePlanner)
  const completeOnboarding = useAppStore((state) => state.completeOnboarding)
  const toast = useUiStore((state) => state.toast)
  const aiKey = useAiKey()
  const [step, setStep] = useState(0)
  const [keyDraft, setKeyDraft] = useState('')
  const [keyError, setKeyError] = useState('')

  const enter = () => {
    completeOnboarding()
    navigate('#/today')
  }

  const saveKey = () => {
    const key = keyDraft.trim()
    if (key.length < 8) {
      setKeyError('Paste the full Velona key. It is usually longer than eight characters.')
      return
    }
    setAiKey(key)
    setKeyDraft('')
    setKeyError('')
    toast('Velona key saved in this browser only. It is not part of your backups.', 'success', 6000)
  }

  const forgetKey = () => {
    clearAiKey()
    setKeyDraft('')
    setKeyError('')
    toast('Velona key removed from this browser.', 'info', 4500)
  }

  return (
    <div className="mx-auto max-w-[720px]">
      <PageHeader title="Setup" meta={`Step ${step + 1} of ${STEP_COUNT}`} />
      <div className="setup-dots" aria-hidden>
        {Array.from({ length: STEP_COUNT }, (_, index) => (
          <span key={index} className="setup-dot" data-active={index === step ? 'true' : 'false'} />
        ))}
      </div>

      <div className="mt-6">
        {step === 0 ? (
          <section aria-labelledby="start-week">
            <h2 id="start-week" className="h2">
              Your first week is ready
            </h2>
            <p className="muted mt-2 max-w-[62ch]">
              {subject.shortName} moves when you finish practical work, not when a calendar day passes. Every week
              holds the same two kinds of work.
            </p>
            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <Hammer size={18} className="mt-0.5 flex-none text-accent-strong" aria-hidden />
                <div className="min-w-0">
                  <p className="headline">Build proves</p>
                  <p className="muted mt-0.5 text-[0.875rem] leading-relaxed">
                    Practise or make something. Only Build evidence moves the week to its checkpoint.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <BookOpen size={18} className="mt-0.5 flex-none text-accent-strong" aria-hidden />
                <div className="min-w-0">
                  <p className="headline">Explore prepares</p>
                  <p className="muted mt-0.5 text-[0.875rem] leading-relaxed">
                    Read, watch, review and compare. It supports the week and never unlocks the next one.
                  </p>
                </div>
              </div>
            </div>
            <p className="footnote faint mt-5 flex items-start gap-2">
              <ShieldCheck size={14} className="mt-0.5 flex-none" aria-hidden />
              No account, no analytics. Progress lives in this browser, with a local backup you control.
            </p>
          </section>
        ) : null}

        {step === 1 ? (
          <section aria-labelledby="start-sitting">
            <h2 id="start-sitting" className="h2">
              How long is one sitting?
            </h2>
            <p className="muted mt-2 max-w-[62ch]">
              This only shapes Today&apos;s first suggestion. Today always lets you choose another session length.
            </p>
            <Segmented
              className="mt-4"
              label="Session length"
              value={String(planner.sessionMinutes)}
              options={ALLOWANCES.map((minutes) => ({
                value: String(minutes),
                label: `${minutes} min`,
                ariaLabel: `${minutes} minutes`,
              }))}
              onChange={(value) => updatePlanner({ sessionMinutes: Number(value) as SessionAllowance })}
            />
            <p className="footnote faint mt-3">
              Estimates are honest ranges. Nothing in this app runs a timer or counts down.
            </p>
          </section>
        ) : null}

        {step === 2 ? (
          <section aria-labelledby="start-ai">
            <h2 id="start-ai" className="h2">
              Optional: let the AI helper write weeks
            </h2>
            <p className="muted mt-2 max-w-[62ch]">
              Weeks 1 and 2 are written by hand. For later weeks, the helper can draft seven day cards from the course
              blueprint. You read every draft before it is saved.
            </p>
            <label className="label mt-4" htmlFor="start-ai-key">
              Velona API key
            </label>
            <input
              id="start-ai-key"
              className="input"
              type="password"
              value={keyDraft}
              onChange={(event) => {
                setKeyDraft(event.target.value)
                setKeyError('')
              }}
              placeholder={aiKey ? 'Saved key — paste a new one to replace it' : 'Paste your key from velona.in'}
              autoComplete="off"
              spellCheck={false}
            />
            {keyError ? <InlineError>{keyError}</InlineError> : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button variant="soft" onClick={saveKey} disabled={!keyDraft.trim()}>
                Save key
              </Button>
              {aiKey ? (
                <Button variant="outline" icon={<Trash2 size={13} />} onClick={forgetKey}>
                  Forget key
                </Button>
              ) : null}
              <a className="link text-[0.875rem]" href="https://velona.in" target="_blank" rel="noreferrer">
                Get a Velona key
              </a>
            </div>
            <p className="footnote faint mt-3 max-w-[62ch]">
              The key lives only in this browser, under skillmastery:ai-key. It never enters a backup, an export or
              your learning record, and Forget key removes it.
            </p>
          </section>
        ) : null}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        {step < STEP_COUNT - 1 ? (
          <Button variant="primary" size="lg" onClick={() => setStep(step + 1)}>
            Continue
          </Button>
        ) : (
          <Button variant="primary" size="lg" icon={<Play size={16} />} onClick={enter}>
            Open Today
          </Button>
        )}
        <Button variant="ghost" size="lg" onClick={enter}>
          Skip for now
        </Button>
      </div>
    </div>
  )
}
