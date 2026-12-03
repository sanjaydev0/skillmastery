import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react'
import type { Subject, Week } from '../../types/schema'
import { useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { useAiKey } from '../../hooks/useAiKey'
import { blueprintFor } from '../../data/curriculum/blueprint'
import {
  buildGenerationPrompt,
  buildWeekBrief,
  GENERATION_MAX_TOKENS,
  GENERATION_PROMPT_MAX_CHARS,
} from '../../engine/generation'
import { AiError } from '../../services/ai'
import { paragraphs } from '../../content/style'
import {
  cancelGeneration,
  checkInterruptedGeneration,
  clearInterruptedGeneration,
  generateWeekFor,
  type GenerateWeekResult,
} from '../../services/generateWeek'
import { Alert, Badge, Button, InlineError, Spinner } from '../../components/ui/primitives'

/**
 * The generation surface for one week.
 *
 * The panel never saves on its own. A generated week is a draft: the learner
 * reads it, sees what the checker found, and presses Save. Week 1 is authored,
 * so it says so instead of offering a rewrite.
 */
export function GenerateWeekPanel({
  subject,
  week,
  hasCards,
}: {
  subject: Subject
  week: Week
  hasCards: boolean
}) {
  const journey = useAppStore((state) => state.journey)
  const planner = useAppStore((state) => state.planner)
  const saveDayPlans = useAppStore((state) => state.saveDayPlans)
  const toast = useUiStore((state) => state.toast)
  const openSettings = useUiStore((state) => state.openSettings)
  const aiKey = useAiKey()

  const [phase, setPhase] = useState<'idle' | 'confirm' | 'preview' | 'running' | 'review'>('idle')
  const [result, setResult] = useState<GenerateWeekResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [previewBrief, setPreviewBrief] = useState<ReturnType<typeof buildWeekBrief> | null>(null)
  const [interruptedWeekId, setInterruptedWeekId] = useState<string | null>(() => {
    const id = checkInterruptedGeneration()
    return id === `${subject.id}:${week.weekNumber}` ? id : null
  })

  const blueprint = blueprintFor(subject.id, week.weekNumber)

  // A marker left by a different week is stale, so clear it without a render pass.
  useEffect(() => {
    const interruptedId = checkInterruptedGeneration()
    if (interruptedId && interruptedId !== `${subject.id}:${week.weekNumber}`) {
      clearInterruptedGeneration()
    }
  }, [subject.id, week.weekNumber])

  const dismissInterrupted = () => {
    clearInterruptedGeneration()
    setInterruptedWeekId(null)
  }

  const blocked = result !== null && result.issues.length > 0
  const hasBuildEvidence = week.checklist.some((item) => item.context === 'build')
  const prompt = previewBrief ? buildGenerationPrompt(previewBrief) : ''

  const copyPrompt = async () => {
    if (!prompt) return
    try {
      await navigator.clipboard.writeText(prompt)
      toast('Prompt copied. Paste it into OpenCode to write this week.', 'success', 4000)
    } catch {
      toast('Could not copy. Select the prompt text and copy it yourself.', 'error', 5000)
    }
  }

  // Wake lock for mobile resilience during generation
  useEffect(() => {
    if (phase !== 'running') return

    let wakeLock: WakeLockSentinel | null = null
    let released = false

    const requestWakeLock = async () => {
      if (!('wakeLock' in navigator)) return
      try {
        wakeLock = await navigator.wakeLock.request('screen')
        wakeLock.addEventListener('release', () => {
          // Lock was released (e.g., by system)
        })
      } catch {
        // Wake lock request failed (e.g., low battery, not supported)
      }
    }

    const handleVisibilityChange = async () => {
      if (document.hidden || released) return
      // Reacquire lock if it was released
      if (wakeLock === null || wakeLock.released) {
        await requestWakeLock()
      }
    }

    requestWakeLock()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      released = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (wakeLock !== null && !wakeLock.released) {
        wakeLock.release()
      }
    }
  }, [phase])

  if (!blueprint) return null

  const buildBrief = () => {
    return buildWeekBrief(subject, week, journey, planner.sessionMinutes)
  }

  const run = async () => {
    setError(null)
    setPhase('running')
    try {
      const brief = previewBrief ?? buildBrief()
      setResult(await generateWeekFor(brief))
      setPhase('review')
    } catch (caught) {
      if (caught instanceof AiError && caught.code === 'aborted') {
        setPhase('idle')
        return
      }
      setError(caught instanceof Error ? caught.message : 'The week could not be written.')
      setPhase('idle')
    } finally {
      setPreviewBrief(null)
    }
  }

  const showPreview = () => {
    setPreviewBrief(buildBrief())
    setPhase('preview')
  }

  const cancel = () => {
    cancelGeneration()
    setResult(null)
    setPhase('idle')
  }

  const save = () => {
    if (!result || blocked) return
    const outcome = saveDayPlans(week.id, result.plans, 'ai')
    toast(outcome.message, outcome.ok ? 'success' : 'error', 6000)
    if (outcome.ok) {
      setResult(null)
      setPhase('idle')
    }
  }

  return (
    <section className="group group-pad mt-4" aria-labelledby="write-week-heading">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id="write-week-heading" className="h2 flex items-center gap-2">
            <Sparkles size={15} aria-hidden />
            {week.weekNumber === 1 ? 'Written by hand' : hasCards ? 'Rewrite this week' : 'Write this week'}
          </h3>
          <p className="meta mt-1">Day cards</p>
        </div>
        <Badge tone={week.weekNumber === 1 ? 'good' : 'neutral'}>
          {week.weekNumber === 1 ? 'Authored' : hasCards ? 'Seven cards saved' : 'No cards yet'}
        </Badge>
      </div>

      {week.weekNumber === 1 ? (
        <p className="muted mt-1.5 text-[0.75rem] leading-relaxed">
          Week 1 is authored, not generated. Seven lessons explain the first Dart program, the money rule and the
          first push. Open a day below to read it.
        </p>
      ) : (
        <>
          <p className="muted mt-1.5 text-[0.75rem] leading-relaxed">
            The writer reads this week's blueprint, your earlier checkpoints and the failure modes you already met. It
            returns seven draft cards. Nothing is saved until you read them and press Save.
          </p>

          {!hasBuildEvidence ? (
            <p className="mt-2 rounded-lg border border-warn/30 bg-warn-soft px-2.5 py-2 text-[0.75rem] text-warn">
              Add at least one Build task in the Advanced workshop before writing cards. Day cards explain the
              evidence; they cannot create it, and a week with no Build work cannot be mastered.
            </p>
          ) : null}

          {error ? <InlineError>{error}</InlineError> : null}
          {interruptedWeekId ? (
            <div className="mt-2">
              <Alert tone="warn" title="Generation was interrupted">
                <p className="text-[0.75rem]">
                  The previous generation didn't finish. Nothing was saved. You can try again or dismiss this message.
                </p>
                <div className="mt-2 flex gap-2">
                  <Button variant="outline" size="sm" onClick={dismissInterrupted}>
                    Dismiss
                  </Button>
                  <Button variant="soft" size="sm" onClick={showPreview}>
                    Try again
                  </Button>
                </div>
              </Alert>
            </div>
          ) : null}
          {!aiKey && phase !== 'review' ? (
            <p className="faint mt-1.5 text-[0.75rem]">
              Connect an AI provider in Settings to write a week. The key stays on this device.
            </p>
          ) : null}

          {phase === 'idle' ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {hasCards ? (
                <Button variant="outline" size="sm" icon={<Sparkles size={13} />} onClick={() => setPhase('confirm')} disabled={!hasBuildEvidence}>
                  Replace the seven cards
                </Button>
              ) : (
                <Button
                  variant="soft"
                  size="sm"
                  icon={<Sparkles size={13} />}
                  disabled={!aiKey || !hasBuildEvidence}
                  onClick={showPreview}
                >
                  Write the seven cards
                </Button>
              )}
              {!aiKey ? (
                <Button variant="ghost" size="sm" onClick={openSettings}>
                  Open Settings
                </Button>
              ) : null}
            </div>
          ) : null}

          {phase === 'confirm' ? (
            <div className="mt-2 rounded-lg border border-warn/30 bg-warn-soft p-2.5">
              <p className="text-[0.75rem] font-medium">Replace the saved cards with a new draft?</p>
              <p className="faint mt-0.5 text-[0.75rem]">
                The checklists and your checked tasks stay. Only the seven day cards change, after you save.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button variant="primary" size="sm" onClick={showPreview} disabled={!hasBuildEvidence}>
                  Preview what will be sent
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPhase('idle')}>
                  Keep the current cards
                </Button>
              </div>
            </div>
          ) : null}

          {phase === 'preview' && previewBrief ? (
            <div className="mt-2 rounded-lg border border-line bg-s2 p-2.5">
              <p className="text-[0.75rem] font-medium">This is what will be sent to the AI:</p>
              <div className="mt-2 space-y-2 text-[0.75rem]">
                <div>
                  <p className="font-semibold text-t2">Week {previewBrief.week.weekNumber} blueprint:</p>
                  <p className="faint mt-0.5">{previewBrief.week.theme}</p>
                  <p className="faint mt-0.5">Project: {previewBrief.week.project}</p>
                  <p className="faint mt-0.5">Checkpoint: {previewBrief.week.checkpoint}</p>
                  <p className="faint mt-0.5">
                    Build tasks: {previewBrief.week.checklist.filter((item) => item.mode === 'build').length}, Explore
                    tasks: {previewBrief.week.checklist.filter((item) => item.mode === 'explore').length}
                  </p>
                  <p className="faint mt-0.5">
                    Session suggestion: {previewBrief.sessionMinutes} min, advisory only
                  </p>
                </div>
                {previewBrief.history.length > 0 && (
                  <div>
                    <p className="font-semibold text-t2">Previous weeks:</p>
                    <ul className="faint mt-0.5 list-disc pl-4">
                      {previewBrief.history.map((w) => (
                        <li key={w.weekNumber}>
                          Week {w.weekNumber}: {w.title}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {previewBrief.mastered.length > 0 && (
                  <div>
                    <p className="font-semibold text-t2">Mastered concepts ({previewBrief.mastered.length}):</p>
                    <p className="faint mt-0.5">{previewBrief.mastered.join(', ')}</p>
                  </div>
                )}
                {previewBrief.failures.length > 0 && (
                  <div>
                    <p className="font-semibold text-t2">Failure patterns to address:</p>
                    <ul className="faint mt-0.5 list-disc pl-4">
                      {previewBrief.failures.slice(0, 5).map((pattern, i) => (
                        <li key={i}>{pattern}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <details className="mt-2 rounded-lg border border-line bg-s1 p-2.5">
                <summary className="link cursor-pointer text-[0.75rem]">
                  Read the exact prompt ({prompt.length.toLocaleString()} of{' '}
                  {GENERATION_PROMPT_MAX_CHARS.toLocaleString()} characters)
                </summary>
                <p className="faint mt-1.5 text-[0.75rem]">
                  Output cap: {GENERATION_MAX_TOKENS.toLocaleString()} tokens. Nothing is sent until you press Generate.
                </p>
                <pre className="scroll-thin mt-2 max-h-[40vh] overflow-y-auto whitespace-pre-wrap font-mono text-[0.75rem] leading-relaxed text-t2">
                  {prompt}
                </pre>
                <div className="mt-2">
                  <Button variant="outline" size="sm" onClick={() => void copyPrompt()}>
                    Copy prompt
                  </Button>
                </div>
              </details>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button variant="primary" size="sm" onClick={() => void run()}>
                  Generate the week
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPhase('idle')}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}

          {phase === 'running' ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-s2 px-2.5 py-2">
              <Spinner size={14} />
              <span className="text-[0.75rem]">Writing seven cards. This can take a few minutes.</span>
              <Button variant="ghost" size="sm" onClick={cancel}>
                Cancel
              </Button>
            </div>
          ) : null}

          {phase === 'review' && result ? (
            <div className="mt-2">
              <p className="text-[0.75rem] font-medium">
                Draft ready: {result.plans.length} cards. Task estimate ranges come from the checklist.
              </p>
              <div className="mt-1.5 divide-y divide-line rounded-lg border border-line">
                {result.plans.map((plan) => (
                  <details key={plan.day} className="p-2.5">
                    <summary className="flex cursor-pointer items-start justify-between gap-2 text-[0.75rem]">
                      <span className="min-w-0">
                        <span className="num text-t3">Day {plan.day}</span> {plan.title}
                      </span>
                    </summary>
                    <div className="mt-2 space-y-2 text-[0.75rem] leading-relaxed">
                      <div>
                        <p className="meta">Summary</p>
                        {paragraphs(plan.summary).map((paragraph, index) => (
                          <p key={index} className="muted mt-1">
                            {paragraph}
                          </p>
                        ))}
                      </div>
                      <div>
                        <p className="meta">Tasks</p>
                        <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                          {plan.tasks.map((task, index) => (
                            <li key={index}>{task}</li>
                          ))}
                        </ol>
                      </div>
                      <div>
                        <p className="meta">Do this, not that</p>
                        <p className="muted mt-1">{plan.direction}</p>
                      </div>
                      <div>
                        <p className="meta">Design note</p>
                        <p className="muted mt-1">{plan.designNote}</p>
                      </div>
                      <div>
                        <p className="meta">Resources</p>
                        <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                          {plan.resources.map((resource) => (
                            <li key={`${resource.label}-${resource.url ?? ''}`}>
                              {resource.url ? (
                                <a
                                  className="link text-[0.75rem]"
                                  href={resource.url}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {resource.label}
                                </a>
                              ) : (
                                <span className="faint text-[0.75rem]">{resource.label}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </details>
                ))}
              </div>

              {blocked ? (
                <div className="mt-2">
                  <Alert tone="bad" title="Fix these before saving">
                    <ul className="list-disc space-y-0.5 pl-4 text-[0.75rem]">
                      {result.issues.slice(0, 8).map((issue) => (
                        <li key={`${issue.field}-${issue.code}-${issue.message}`}>
                          {issue.field}: {issue.message}
                        </li>
                      ))}
                    </ul>
                  </Alert>
                </div>
              ) : (
                <p className="mt-2 flex items-center gap-1.5 text-[0.75rem] text-good">
                  <CheckCircle2 size={13} aria-hidden /> All seven cards meet the prose standard.
                </p>
              )}

              {result.flags.length > 0 || result.gaps.length > 0 ? (
                <div className="mt-2 rounded-lg border border-warn/30 bg-warn-soft p-2.5">
                  <p className="flex items-center gap-1.5 text-[0.75rem] font-medium">
                    <AlertTriangle size={13} aria-hidden /> Check these by eye
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[0.75rem]">
                    {[...result.flags, ...result.gaps].map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button variant="primary" size="sm" disabled={blocked} onClick={save}>
                  Save the seven cards
                </Button>
                <Button variant="ghost" size="sm" onClick={cancel}>
                  Discard the draft
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}
