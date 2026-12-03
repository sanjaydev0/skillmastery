import { useState } from 'react'
import type { FormEvent } from 'react'
import { ClipboardCopy, Sparkles, Wand2 } from 'lucide-react'
import type { SubjectAccent } from '../../types/schema'
import { useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { useAiKey } from '../../hooks/useAiKey'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Field, InlineError } from '../../components/ui/primitives'
import { Segmented } from '../../components/ui/Segmented'
import { cn } from '../../lib/utils'
import { navigate } from '../../lib/router'
import { SKILL_TEMPLATES, type TemplateLoop } from '../../data/templates'
import {
  BLUEPRINT_MAX_TOKENS,
  blueprintPrompt,
  parseBlueprint,
  type SkillBlueprint,
} from '../../services/skillBlueprint'
import { AiError, runAi } from '../../services/ai'

const ACCENTS: { id: SubjectAccent; label: string }[] = [
  { id: 'cobalt', label: 'Cobalt' },
  { id: 'sky', label: 'Sky' },
  { id: 'emerald', label: 'Emerald' },
  { id: 'violet', label: 'Violet' },
  { id: 'amber', label: 'Amber' },
]

const STARTER_LOOPS: TemplateLoop[] = [
  {
    title: 'Five minutes of recall',
    instruction: 'Say what you remember before you look anything up.',
    cadence: 'daily',
    min: 3,
    max: 5,
  },
  {
    title: 'Build one small piece from memory',
    instruction: 'Close the notes and recreate the last thing you made.',
    cadence: 'weekdays',
    min: 10,
    max: 15,
  },
  {
    title: 'Read one example slowly',
    instruction: 'One worked example, read twice, then explained out loud.',
    cadence: 'weekdays',
    min: 5,
    max: 10,
  },
]

type Path = 'quick' | 'ai' | 'paste'

const PATHS: { value: Path; label: string }[] = [
  { value: 'quick', label: 'Quick' },
  { value: 'ai', label: 'From a goal' },
  { value: 'paste', label: 'Paste' },
]

/**
 * Adding a skill in under a minute. Quick Start is one name and an optional
 * drill; the AI path is one request that returns a small, validated blueprint;
 * the paste path is the same blueprint written by any other assistant.
 */
export function AddSkillSheet({ onClose }: { onClose: () => void }) {
  const applySkillBlueprint = useAppStore((state) => state.applySkillBlueprint)
  const toast = useUiStore((state) => state.toast)
  const aiKey = useAiKey()

  const [path, setPath] = useState<Path>('quick')
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [tagline, setTagline] = useState('')
  const [accent, setAccent] = useState<SubjectAccent>('violet')
  const [milestone, setMilestone] = useState('')
  const [chosen, setChosen] = useState<Record<string, boolean>>({
    'Five minutes of recall': true,
  })
  const [goal, setGoal] = useState('')
  const [draft, setDraft] = useState<SkillBlueprint | null>(null)
  const [pasted, setPasted] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loops = STARTER_LOOPS.filter((loop) => chosen[loop.title])

  const applyTemplate = (templateId: string) => {
    const template = SKILL_TEMPLATES.find((entry) => entry.id === templateId)
    if (!template) return
    setName(template.name)
    setShortName(template.shortName)
    setTagline(template.tagline)
    setChosen(Object.fromEntries(STARTER_LOOPS.map((loop) => [loop.title, false])))
  }

  const save = (blueprint: SkillBlueprint) => {
    const result = applySkillBlueprint({ ...blueprint, accent })
    if (!result.ok) {
      setError(result.message)
      return
    }
    toast(result.message, 'success', 6000)
    onClose()
    navigate('#/tracks')
  }

  const submitQuick = (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('Give the skill a name first.')
      return
    }
    const weekTitle = milestone.trim() || `First week of ${name.trim()}`
    save({
      name,
      shortName: shortName.trim() || name.trim().split(/\s+/)[0] || 'Skill',
      tagline,
      loops,
      weeks: [
        {
          title: weekTitle,
          anchor: `Start with the smallest real piece of ${name.trim()}.`,
          outcomes: [weekTitle],
          buildTasks: [
            `Sketch the smallest version of ${milestone.trim() || name.trim()}`,
            `Build it once without notes, then finish the rough edges`,
          ],
        },
      ],
      recallSeed: [],
    })
  }

  const generate = async () => {
    setError('')
    if (!aiKey) {
      setPath('paste')
      return
    }
    setBusy(true)
    try {
      const result = await runAi(blueprintPrompt(goal || name), { maxTokens: BLUEPRINT_MAX_TOKENS })
      const parsed = parseBlueprint(result.content)
      if (!parsed.ok) {
        setError(parsed.error)
        return
      }
      setDraft(parsed.blueprint)
      if (!name.trim()) setName(parsed.blueprint.name)
      if (!shortName.trim()) setShortName(parsed.blueprint.shortName)
      if (!tagline.trim()) setTagline(parsed.blueprint.tagline)
    } catch (caught) {
      setError(caught instanceof AiError ? caught.message : 'The blueprint could not be written just now.')
    } finally {
      setBusy(false)
    }
  }

  const readPasted = () => {
    setError('')
    const parsed = parseBlueprint(pasted)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    setDraft(parsed.blueprint)
    if (!name.trim()) setName(parsed.blueprint.name)
    if (!tagline.trim()) setTagline(parsed.blueprint.tagline)
    toast('Blueprint checked. Review it, then save.', 'success', 4200)
  }

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(blueprintPrompt(goal || name))
      toast('Architect prompt copied. Paste it into any assistant.', 'success', 5000)
    } catch {
      setError('Could not copy. Select the prompt text and copy it by hand.')
    }
  }

  return (
    <Sheet
      title="Add a skill"
      meta="Quick start, a goal, or a pasted blueprint"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {path === 'quick' ? (
            <Button variant="primary" type="submit" form="add-skill-form" icon={<Sparkles size={14} />}>
              Create skill
            </Button>
          ) : draft ? (
            <Button variant="primary" onClick={() => save(draft)}>
              Save this skill
            </Button>
          ) : path === 'ai' ? (
            <Button variant="primary" onClick={() => void generate()} loading={busy} icon={<Wand2 size={14} />}>
              Write a blueprint
            </Button>
          ) : (
            <Button variant="primary" onClick={readPasted}>
              Check and preview
            </Button>
          )}
        </>
      }
    >
      <Segmented
        label="How to add a skill"
        value={path}
        options={PATHS}
        onChange={(next) => {
          setError('')
          setPath(next)
        }}
      />

      {error ? (
        <div className="mt-3">
          <InlineError>{error}</InlineError>
        </div>
      ) : null}

      {path === 'quick' ? (
        <form id="add-skill-form" onSubmit={submitQuick} className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {SKILL_TEMPLATES.map((template) => (
              <Button key={template.id} variant="outline" size="sm" onClick={() => applyTemplate(template.id)}>
                {template.shortName}
              </Button>
            ))}
            <span className="faint self-center text-[0.75rem]">Start from a template, or type your own.</span>
          </div>

          <Field label="Skill name">
            <input
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Rust, systems and low-level craft"
              maxLength={80}
              data-autofocus
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Short name" hint="Shown in the switcher.">
              <input
                className="input"
                value={shortName}
                onChange={(event) => setShortName(event.target.value)}
                placeholder="Rust"
                maxLength={24}
              />
            </Field>
            <Field label="Accent colour">
              <div className="flex h-11 items-center gap-1.5" role="group" aria-label="Accent colour">
                {ACCENTS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-label={option.label}
                    aria-pressed={accent === option.id}
                    title={option.label}
                    onClick={() => setAccent(option.id)}
                    className={cn(
                      'grid h-11 w-11 place-items-center rounded-full border-2',
                      accent === option.id ? 'border-t1 scale-105' : 'border-transparent',
                    )}
                  >
                    <span
                      className="h-5 w-5 rounded-full"
                      style={{ background: `var(--swatch-${option.id}, var(--surface-3))` }}
                      aria-hidden
                    />
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <Field label="One-line goal" hint="Optional. What should be different in six months?">
            <input
              className="input"
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              placeholder="Own the machine: memory, concurrency and legible systems."
              maxLength={220}
            />
          </Field>

          <Field label="First milestone" hint="Optional. Becomes Week 1.">
            <input
              className="input"
              value={milestone}
              onChange={(event) => setMilestone(event.target.value)}
              placeholder="Ship a small command-line tool"
              maxLength={80}
            />
          </Field>

          <div>
            <p className="label">Starter practice loops</p>
            <div className="mt-1.5 space-y-1.5">
              {STARTER_LOOPS.map((loop) => (
                <label key={loop.title} className="flex items-start gap-2.5 text-[0.875rem]">
                  <input
                    type="checkbox"
                    className="checkbox mt-0.5"
                    checked={chosen[loop.title] ?? false}
                    onChange={(event) =>
                      setChosen((current) => ({ ...current, [loop.title]: event.target.checked }))
                    }
                  />
                  <span>
                    <span className="font-semibold">{loop.title}</span>
                    <span className="faint block text-[0.75rem]">{loop.instruction}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </form>
      ) : null}

      {path === 'ai' ? (
        <div className="mt-4 space-y-4">
          <Field label="What do you want to be able to do?" hint="One sentence is enough.">
            <input
              className="input"
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              placeholder="Build and ship a small offline-first mobile app"
              maxLength={220}
              data-autofocus
            />
          </Field>
          <p className="faint text-[0.75rem] leading-relaxed">
            One request returns a name, a goal, one to three practice loops, one or two weeks with real Build
            tasks, and a few seed recall cards. Later weeks use the week writer on the Tracks screen.
          </p>
          {!aiKey ? (
            <p className="text-[0.8125rem] leading-relaxed text-t2">
              No AI provider connected on this device. Use <strong>Paste</strong> instead: copy the architect prompt, ask any
              assistant, then paste the JSON back here.
            </p>
          ) : null}
        </div>
      ) : null}

      {path === 'paste' ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" icon={<ClipboardCopy size={13} />} onClick={() => void copyPrompt()}>
              Copy architect prompt
            </Button>
            <span className="faint self-center text-[0.75rem]">
              Any assistant can answer it. Paste the JSON below.
            </span>
          </div>
          <Field label="Blueprint JSON">
            <textarea
              className="input min-h-[140px] font-mono text-[0.8125rem]"
              value={pasted}
              onChange={(event) => setPasted(event.target.value)}
              placeholder='{"name":"...","weeks":[...],"loops":[...]}'
              spellCheck={false}
            />
          </Field>
        </div>
      ) : null}

      {draft ? (
        <div className="mt-4 rounded-xl border border-line bg-s2 p-3">
          <p className="meta mb-1.5">Preview</p>
          <p className="text-[0.9375rem] font-semibold">{draft.name}</p>
          <p className="faint mt-0.5 text-[0.75rem]">
            {draft.loops.length} loops, {draft.weeks.length} weeks, {draft.recallSeed.length} seed cards
          </p>
          <div className="mt-2 space-y-1.5">
            {draft.weeks.map((week) => (
              <div key={week.title}>
                <p className="text-[0.8125rem] font-semibold">{week.title}</p>
                <ul className="faint mt-0.5 list-disc pl-4 text-[0.75rem]">
                  {week.buildTasks.map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Sheet>
  )
}
