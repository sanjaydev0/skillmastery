import { useState } from 'react'
import type { FormEvent } from 'react'
import type { LoopCadence, PracticeLoop } from '../../types/schema'
import { useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Field, InlineError } from '../../components/ui/primitives'
import { Segmented } from '../../components/ui/Segmented'

const CADENCES: { value: LoopCadence; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'flexible', label: 'Any time' },
]

/**
 * A practice loop is a short repeatable drill. It has an honest estimate range,
 * never a duration, and no completion requirement.
 */
export function LoopFormSheet({ loop, onClose }: { loop?: PracticeLoop; onClose: () => void }) {
  const addLoop = useAppStore((state) => state.addLoop)
  const updateLoop = useAppStore((state) => state.updateLoop)
  const toast = useUiStore((state) => state.toast)
  const [title, setTitle] = useState(loop?.title ?? '')
  const [instruction, setInstruction] = useState(loop?.instruction ?? '')
  const [cadence, setCadence] = useState<LoopCadence>(loop?.cadence ?? 'flexible')
  const [min, setMin] = useState(String(loop?.estimate.min ?? 5))
  const [max, setMax] = useState(String(loop?.estimate.max ?? 10))
  const [error, setError] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setError('')
    const estimate = { min: Number(min), max: Number(max) }
    if (
      !Number.isFinite(estimate.min) ||
      !Number.isFinite(estimate.max) ||
      estimate.min < 0 ||
      estimate.max < estimate.min
    ) {
      setError('Use a range such as 5 to 10 minutes.')
      return
    }
    if (!title.trim()) {
      setError('Give the drill a name first.')
      return
    }
    if (loop) {
      updateLoop(loop.id, {
        title: title.trim(),
        instruction: instruction.trim(),
        cadence,
        estimate,
      })
      toast('Loop updated.', 'success', 3000)
    } else {
      const result = addLoop({ title, instruction, cadence, estimate })
      if (!result.ok) {
        setError(result.message)
        return
      }
      toast(result.message, 'success', 4000)
    }
    onClose()
  }

  return (
    <Sheet
      title={loop ? 'Edit practice loop' : 'Add a practice loop'}
      meta="A short drill you repeat. Never a timer."
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="loop-form">
            {loop ? 'Save loop' : 'Add loop'}
          </Button>
        </>
      }
    >
      <form id="loop-form" onSubmit={submit} className="space-y-4">
        <Field label="Loop name" hint="Name the drill, not the outcome.">
          <input
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Say the widget tree out loud"
            maxLength={80}
            data-autofocus
            required
          />
        </Field>

        <Field label="Instruction" hint="One or two lines. What exactly do you do?">
          <textarea
            className="input min-h-[88px]"
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            placeholder="Pick one screen. Name its parent, its children and what rebuilds."
            maxLength={280}
          />
        </Field>

        <Field label="How often" hint="Any time means it never appears as due.">
          <Segmented label="How often" value={cadence} options={CADENCES} onChange={setCadence} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Shortest" hint="Minutes">
            <input
              className="input num"
              type="number"
              inputMode="numeric"
              min={0}
              max={120}
              value={min}
              onChange={(event) => setMin(event.target.value)}
            />
          </Field>
          <Field label="Longest" hint="Minutes">
            <input
              className="input num"
              type="number"
              inputMode="numeric"
              min={0}
              max={180}
              value={max}
              onChange={(event) => setMax(event.target.value)}
            />
          </Field>
        </div>

        <InlineError>{error}</InlineError>
      </form>
    </Sheet>
  )
}
